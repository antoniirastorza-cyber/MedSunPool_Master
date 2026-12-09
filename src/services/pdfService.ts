import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BusinessInsights,
  ConfiguracionGeneral,
  Manual,
  MetodoPago,
  PiscinaPersonalizadaPayload,
  Product,
  UnifiedCatalogItem,
} from '../types';
import { sortMetodosPago } from './configuracionService';

// Helper to format currency
const fmt = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

// Helper to load image as Data URL for PDF embedding
const getLogoDataUrl = async (): Promise<string | null> => {
  try {
    const baseUrl = (
      (import.meta as unknown as { env?: { BASE_URL?: string } })?.env?.BASE_URL || './'
    ).replace(/\/?$/, '/');
    const response = await fetch(`${baseUrl}logo.png`);
    if (!response.ok) throw new Error('Logo not found');
    const blob = await response.blob();
    return new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.warn('Could not load logo for PDF:', e);
    return null;
  }
};

const resolveProjectImageForPdf = async (
  src?: string
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG'; width: number; height: number } | null> => {
  if (!src) return null;
  try {
    let dataUrl = src;
    if (!src.startsWith('data:image/')) {
      const resp = await fetch(src);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Error leyendo imagen para PDF'));
        reader.readAsDataURL(blob);
      });
    }
    const format: 'PNG' | 'JPEG' = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    const dims = await new Promise<{ width: number; height: number }>(resolve => {
      const img = new Image();
      img.onload = () =>
        resolve({ width: img.naturalWidth || 1600, height: img.naturalHeight || 900 });
      img.onerror = () => resolve({ width: 1600, height: 900 });
      img.src = dataUrl;
    });
    return { dataUrl, format, width: dims.width, height: dims.height };
  } catch (err) {
    console.warn('No se pudo incrustar la visualización en el PDF:', err);
    return null;
  }
};

export const generateQuotePDF = async (
  quote: PiscinaPersonalizadaPayload,
  config: ConfiguracionGeneral,
  items: UnifiedCatalogItem[],
  metodosPago: MetodoPago[] = []
) => {
  const doc = new jsPDF();
  const primaryColor = '#1B3A5F'; // Navy

  // --- 1. Header & Branding ---

  // Attempt to load logo
  const logoData = await getLogoDataUrl();

  if (logoData) {
    // Add logo
    doc.addImage(logoData, 'PNG', 15, 10, 40, 20);
  } else {
    // Fallback Text Logo
    doc.setTextColor(primaryColor);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('MedSunPool', 15, 25);
  }

  // Company Info (Right side)
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(config.datosEmpresa.nombre || 'MedSunPool S.L.', 195, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(config.datosEmpresa.direccion || '', 195, 20, { align: 'right' });
  doc.text(config.datosEmpresa.email || '', 195, 25, { align: 'right' });
  doc.text(config.datosEmpresa.telefono || '', 195, 30, { align: 'right' });
  if (config.datosEmpresa.web) doc.text(config.datosEmpresa.web, 195, 35, { align: 'right' });

  // Header Line
  doc.setDrawColor(primaryColor);
  doc.setLineWidth(0.5);
  doc.line(15, 40, 195, 40);

  // --- 2. Client & Quote Info ---
  doc.setTextColor(primaryColor);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('PRESUPUESTO', 15, 55);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Ref: ${quote.id ? quote.id.substring(0, 8).toUpperCase() : 'BORRADOR'}`, 15, 62);
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-ES')}`, 15, 67);
  doc.text(`Validez: 15 días`, 15, 72);

  doc.setFont('helvetica', 'bold');
  doc.text('CLIENTE:', 110, 55);
  doc.setFont('helvetica', 'normal');
  doc.text(quote.clienteNombre || 'N/A', 110, 62);
  if (quote.clienteEmail) doc.text(quote.clienteEmail, 110, 67);
  if (quote.clienteTelefono) doc.text(quote.clienteTelefono, 110, 72);

  // --- 3. Pool Details ---
  doc.setFillColor(245, 245, 245);
  doc.rect(15, 80, 180, 30, 'F');

  const isProductoSuelto = quote.modo === 'producto_suelto' || (quote.largo <= 0 && quote.ancho <= 0);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryColor);
  doc.text(
    isProductoSuelto
      ? 'Presupuesto de Productos y Equipamiento'
      : `Configuración Piscina ${quote.largo}x${quote.ancho}m`,
    20,
    88
  );

  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');

  const detailsLeft = isProductoSuelto
    ? [`Modalidad: Producto Suelto`, `Partidas incluidas: ${quote.lineasDetalle?.length || 0}`]
    : [
        `Modelo: Personalizada ${quote.forma || 'rectangular'}`,
        `Profundidad: ${quote.profundidadMin}m - ${quote.profundidadMax}m`,
        `Volumen: ${quote.volumen} m³`,
      ];
  const detailsRight = isProductoSuelto
    ? [`Calidad: ${quote.calidad || 'Estándar'}`, `Estado: ${quote.estado}`]
    : [
        `Superficie Vaso: ${quote.superficie} m²`,
        `Perímetro: ${quote.perimetro} ml`,
        `Calidad: ${quote.calidad}${quote.tipoPresupuesto ? ` (${quote.tipoPresupuesto})` : ''}`,
      ];

  let yPos = 95;
  detailsLeft.forEach(d => {
    doc.text(`• ${d}`, 20, yPos);
    yPos += 5;
  });
  yPos = 95;
  detailsRight.forEach(d => {
    doc.text(`• ${d}`, 110, yPos);
    yPos += 5;
  });

  // --- 4. Items Table ---

  const getProductWithComments = (id?: string): string => {
    const item = items.find(i => i.id === id);
    if (!item) return 'N/D';

    let text = item.nombre;

    // Access original data for extended fields
    const original = item.originalData as Product | undefined;

    // 1. Variant Info
    // Only products have variants
    if (original && original.variantesCalidad) {
      const variantId = quote.seleccionVariantes?.[item.id];
      const variant = original.variantesCalidad?.find(v => v.id === variantId);
      if (variant) {
        text += ` - ${variant.calidad} (${variant.marca})`;
        // 3. Variant Technical Comments
        if (variant.comentarios) {
          text += `\n• ${variant.comentarios}`;
        }
      }
    }

    // 2. Product Technical Comments
    if (original && original.comentarios) {
      text += `\n• ${original.comentarios}`;
    }

    return text;
  };

  const tableData: any[] = [];

  if (quote.desgloseCompleto && quote.lineasDetalle && quote.lineasDetalle.length > 0) {
    quote.lineasDetalle.forEach(linea => {
      const descText = linea.descripcion ? `${linea.concepto}\n${linea.descripcion}` : linea.concepto;
      tableData.push([
        descText,
        `${linea.cantidad} ${linea.unidad}`,
        fmt(linea.subtotal),
      ]);
    });
  } else {
    tableData.push(
      ['Vaso y Estructura (Hormigón Gunitado)', 'Global', fmt(quote.costes.vaso)],
      [
        `Sistema de Filtración\n(${getProductWithComments(quote.bombaId)} + ${getProductWithComments(quote.filtroId)})`,
        'Kit',
        fmt(quote.costes.equipamiento),
      ],
      [
        `Recubrimiento:\n${getProductWithComments(quote.recubrimientoId)}`,
        `${quote.superficie} m²`,
        fmt(quote.costes.recubrimiento),
      ],
      [
        `Coronación:\n${getProductWithComments(quote.coronacionId)}`,
        `${quote.perimetro} ml`,
        fmt(quote.costes.coronacion),
      ]
    );

    // Add Extras
    if (quote.extrasIds && quote.extrasIds.length > 0) {
      quote.extrasIds.forEach(id => {
        const item = items.find(i => i.id === id);
        if (item) {
          tableData.push([`Extra: ${getProductWithComments(item.id)}`, 'Unidad', fmt(item.precio)]);
        }
      });
    }
  }

  // Add Gifts (Phase F logic)
  if (quote.regalos && quote.regalos.length > 0) {
    // Header row for Gifts
    tableData.push([
      {
        content: '🎁 PROMOCIONES Y REGALOS INCLUIDOS',
        colSpan: 3,
        styles: { fontStyle: 'bold', fillColor: '#eef2f7', textColor: primaryColor },
      },
    ]);

    quote.regalos.forEach(gift => {
      const item = items.find(i => i.id === gift.productId);
      if (item) {
        let giftText = item.nombre;
        const original = item.originalData as Product | undefined;
        // Add description/condition from catalog if available
        if (original && original.descripcionRegalo) giftText += `\n${original.descripcionRegalo}`;
        // Add custom comment from selection
        if (gift.comentario) giftText += `\nNota: ${gift.comentario}`;

        tableData.push([giftText, '1', 'GRATIS']);
      }
    });
  }

  // Calculate Discount & Totals (preserve exact penny-level parity for unified desglose)
  const useUnifiedTotals = Boolean(quote.desgloseCompleto);
  let discountVal = 0;
  let subtotalBruto = quote.costes.totalNeto;
  let finalNeto = quote.costes.totalNeto;
  let finalIVA = finalNeto * (config.iva / 100);
  let finalTotal = finalNeto + finalIVA;

  if (useUnifiedTotals) {
    subtotalBruto = quote.costes.subtotalPartidas ?? quote.costes.totalNeto;
    discountVal = quote.costes.descuento ?? 0;
    finalNeto = quote.costes.totalNeto;
    finalIVA = quote.costes.iva;
    finalTotal = quote.costes.total;
  } else {
    if (quote.descuentoAprobado) {
      if (quote.descuentoAprobado.tipo === '€') discountVal = quote.descuentoAprobado.valor;
      else discountVal = quote.costes.totalNeto * (quote.descuentoAprobado.valor / 100);
    }
    finalNeto = quote.costes.totalNeto - discountVal;
    finalIVA = finalNeto * (config.iva / 100);
    finalTotal = finalNeto + finalIVA;
  }

  autoTable(doc, {
    startY: 120,
    head: [['Concepto / Producto', 'Cantidad / Medida', 'Importe']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: primaryColor },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 110 },
      2: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // --- 5. Totals ---

  // @ts-expect-error - lastAutoTable property added by autoTable plugin
  let totalsY = doc.lastAutoTable.finalY + 10;

  doc.setFontSize(10);
  doc.text(useUnifiedTotals ? 'Subtotal Partidas:' : 'Subtotal Neto:', 135, totalsY);
  doc.text(fmt(subtotalBruto), 195, totalsY, { align: 'right' });
  totalsY += 6;

  if (useUnifiedTotals && quote.costes.ajusteCalidad && quote.costes.ajusteCalidad !== 0) {
    doc.text(`Ajuste Calidad (${quote.calidad}):`, 135, totalsY);
    doc.text(
      `${quote.costes.ajusteCalidad > 0 ? '+' : ''}${fmt(quote.costes.ajusteCalidad)}`,
      195,
      totalsY,
      { align: 'right' }
    );
    totalsY += 6;
  }

  if (discountVal > 0) {
    doc.setTextColor(220, 50, 50);
    const label =
      quote.descuentoAprobado?.tipo === '%'
        ? `Descuento (${quote.descuentoAprobado.valor}%)`
        : `Descuento Especial`;
    doc.text(label, 135, totalsY);
    doc.text(`- ${fmt(discountVal)}`, 195, totalsY, { align: 'right' });
    totalsY += 5;

    if (quote.descuentoAprobado?.motivo) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text(`(${quote.descuentoAprobado.motivo})`, 135, totalsY);
      totalsY += 5;
    }

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
  }

  if (useUnifiedTotals) {
    doc.setFont('helvetica', 'bold');
    doc.text('Base Imponible:', 135, totalsY);
    doc.text(fmt(finalNeto), 195, totalsY, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    totalsY += 6;
  }

  doc.text(`IVA (${config.iva}%):`, 135, totalsY);
  doc.text(fmt(finalIVA), 195, totalsY, { align: 'right' });
  totalsY += 9;

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryColor);
  doc.text(`TOTAL:`, 135, totalsY);
  doc.text(fmt(finalTotal), 195, totalsY, { align: 'right' });
  const finalY = totalsY;

  let nextSectionY = finalY + 12;

  // --- 5.1 Visualización del Proyecto (si existe) ---
  if (quote.imagenProyectoUrl) {
    const projectImg = await resolveProjectImageForPdf(quote.imagenProyectoUrl);
    if (projectImg) {
      let imgSectionY = nextSectionY;
      if (imgSectionY > 180) {
        doc.addPage();
        imgSectionY = 20;
      }

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(primaryColor);
      doc.text(
        `VISUALIZACIÓN DEL PROYECTO${quote.imagenProyectoEtiqueta ? ` — ${quote.imagenProyectoEtiqueta}` : ''}`,
        15,
        imgSectionY
      );

      const maxBoxW = 160;
      const maxBoxH = 78;
      const ratio = Math.min(maxBoxW / projectImg.width, maxBoxH / projectImg.height);
      const drawW = Math.max(40, projectImg.width * ratio);
      const drawH = Math.max(25, projectImg.height * ratio);

      doc.addImage(projectImg.dataUrl, projectImg.format, 15, imgSectionY + 5, drawW, drawH);
      doc.setTextColor(0, 0, 0);
      nextSectionY = imgSectionY + 5 + drawH + 10;
    }
  }

  // --- 5.2 Attached Catalogs Section (Phase D) ---
  if (quote.catalogosIncluidosIds && quote.catalogosIncluidosIds.length > 0) {
    if (nextSectionY > 250) {
      doc.addPage();
      nextSectionY = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor);
    doc.text('DOCUMENTACIÓN ADJUNTA', 15, nextSectionY);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 255); // Blue links

    doc.text(
      `Se han adjuntado ${quote.catalogosIncluidosIds.length} catálogos técnicos al email.`,
      15,
      nextSectionY + 7
    );
    doc.setTextColor(0, 0, 0);
    nextSectionY += 16;
  }

  // --- 5.3 Condiciones y Métodos de Pago (ordenados por campo 'orden') ---
  const activePaymentMethods = sortMetodosPago(
    (metodosPago || []).filter(mp => mp.activo !== false)
  );
  if (activePaymentMethods.length > 0) {
    if (nextSectionY > 240) {
      doc.addPage();
      nextSectionY = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor);
    doc.text('CONDICIONES Y MÉTODOS DE PAGO', 15, nextSectionY);
    nextSectionY += 6;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 50, 50);

    for (let i = 0; i < activePaymentMethods.length; i++) {
      const mp = activePaymentMethods[i];
      const pct = mp.porcentaje ? ` (${mp.porcentaje}%)` : '';
      const desc = mp.descripcion ? `: ${mp.descripcion}` : '';
      const lineText = `${i + 1}. ${mp.nombre}${pct}${desc}`;
      const wrapped = doc.splitTextToSize(lineText, 180);
      if (nextSectionY + wrapped.length * 4.5 > 270) {
        doc.addPage();
        nextSectionY = 20;
      }
      doc.text(wrapped, 15, nextSectionY);
      nextSectionY += wrapped.length * 4.5 + 1.5;
    }
    doc.setTextColor(0, 0, 0);
  }

  // --- 6. Footer & Legal ---
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const footerY = 280;
  doc.text(
    'Este presupuesto tiene carácter informativo. La aceptación requiere firma y abono del 40%.',
    105,
    footerY,
    { align: 'center' }
  );
  doc.text(
    `${config.datosEmpresa.nombre} - CIF: ${config.datosEmpresa.cif} - ${config.datosEmpresa.direccion}`,
    105,
    footerY + 5,
    { align: 'center' }
  );

  doc.save(
    `Presupuesto_${quote.clienteNombre || 'Cliente'}_${new Date().toISOString().split('T')[0]}.pdf`
  );
};

/**
 * Generate Corporate Manual PDF
 * Renders a structured manual into a branded PDF
 */
export const generateManualPDF = async (manual: Manual, config: ConfiguracionGeneral) => {
  const doc = new jsPDF();
  const primaryColor = '#1B3A5F'; // Navy

  // Load logo if available
  const logoData = await getLogoDataUrl();

  // --- Cover Page ---
  doc.setFillColor(primaryColor);
  doc.rect(0, 0, 210, 297, 'F'); // Full background

  // White Logo on Cover
  // Note: If original is JPG with background, it might look boxy.
  // Ideally use transparent PNG. For now, placing it inside a white box if needed or direct.
  if (logoData) {
    doc.setFillColor(255, 255, 255);
    doc.rect(75, 40, 60, 35, 'F'); // White container for logo
    doc.addImage(logoData, 'PNG', 80, 45, 50, 25);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(36);
  doc.setFont('helvetica', 'bold');
  doc.text('MANUAL DE USUARIO', 105, 120, { align: 'center' });

  doc.setFontSize(24);
  doc.setFont('helvetica', 'normal');
  doc.text(manual.titulo, 105, 140, { align: 'center' });

  doc.setFontSize(16);
  doc.text(manual.categoria, 105, 155, { align: 'center' });

  doc.setFontSize(12);
  doc.text(config.datosEmpresa.nombre, 105, 260, { align: 'center' });
  doc.text('www.medsunpool.com', 105, 268, { align: 'center' });

  // --- Content Pages ---
  let yPos = 20;
  let pageNum = 1;

  const addHeader = () => {
    doc.addPage();
    pageNum++;
    yPos = 20;

    // Header
    doc.setFillColor(primaryColor);
    doc.rect(0, 0, 210, 15, 'F');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('MedSunPool - ' + manual.titulo, 10, 10);
    doc.text('Página ' + pageNum, 190, 10);
    doc.setTextColor(0, 0, 0);
  };

  // Iterate sections
  if (manual.secciones && manual.secciones.length > 0) {
    manual.secciones
      .sort((a, b) => a.orden - b.orden)
      .forEach(section => {
        addHeader();

        // Section Title
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryColor);
        doc.text(section.titulo, 15, yPos + 10);
        yPos += 20;

        // Special Styling based on Type
        if (section.tipo === 'advertencia') {
          doc.setFillColor(255, 240, 240); // Light Red
          doc.setDrawColor(220, 50, 50);
          doc.roundedRect(15, yPos, 180, 30, 3, 3, 'FD');
          doc.setTextColor(200, 50, 50);
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text('⚠️ ADVERTENCIA:', 20, yPos + 8);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
          const splitText = doc.splitTextToSize(section.contenido, 170);
          doc.text(splitText, 20, yPos + 15);
          yPos += 35;
        } else if (section.tipo === 'tip') {
          doc.setFillColor(240, 250, 255); // Light Blue
          doc.setDrawColor(23, 162, 184);
          doc.roundedRect(15, yPos, 180, 30, 3, 3, 'FD');
          doc.setTextColor(23, 162, 184);
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text('💡 CONSEJO PROFESIONAL:', 20, yPos + 8);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
          const splitText = doc.splitTextToSize(section.contenido, 170);
          doc.text(splitText, 20, yPos + 15);
          yPos += 35;
        } else {
          // Normal Text
          doc.setFontSize(11);
          doc.setTextColor(0, 0, 0);
          doc.setFont('helvetica', 'normal');
          const splitText = doc.splitTextToSize(section.contenido, 180);
          doc.text(splitText, 15, yPos);
          yPos += splitText.length * 5 + 10;
        }
      });
  } else {
    addHeader();
    doc.text(
      'Este manual es un archivo adjunto. Por favor descárguelo desde la aplicación.',
      15,
      40
    );
  }

  doc.save(`Manual_${manual.titulo.replace(/\s/g, '_')}.pdf`);
};

/**
 * Generate Business Insights Report (Admin Only)
 */
export const generateInsightsPDF = async (insights: BusinessInsights) => {
  const doc = new jsPDF();
  const primaryColor = '#1B3A5F';

  const logoData = await getLogoDataUrl();

  // Header
  doc.setFillColor(primaryColor);
  doc.rect(0, 0, 210, 30, 'F');

  if (logoData) {
    doc.addImage(logoData, 'PNG', 170, 5, 30, 15);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Informe Estratégico MedSunPool', 15, 15);
  doc.setFontSize(10);
  doc.text(
    `Generado por Gemini Business Intelligence - ${new Date().toLocaleDateString()}`,
    15,
    22
  );

  let y = 45;

  // Summary
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumen Ejecutivo', 15, y);
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const summaryLines = doc.splitTextToSize(insights.summary, 180);
  doc.text(summaryLines, 15, y);
  y += summaryLines.length * 5 + 10;

  // 1. Optimization
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryColor);
  doc.text('1. Optimización de Precios', 15, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Categoría', 'Acción Sugerida', 'Impacto', 'Razonamiento']],
    body: insights.optimizations.map(o => [
      o.productCategory,
      o.suggestedAction === 'Increase'
        ? 'Subir Precio'
        : o.suggestedAction === 'Decrease'
          ? 'Bajar Precio'
          : 'Mantener',
      o.potentialRevenueImpact,
      o.reasoning,
    ]),
    theme: 'grid',
    headStyles: { fillColor: '#28a745' }, // Green
    styles: { fontSize: 9 },
  });

  // @ts-expect-error - lastAutoTable property added by autoTable plugin
  y = doc.lastAutoTable.finalY + 15;

  // 2. Predictions
  doc.text('2. Predicción de Cierre (Presupuestos Pendientes)', 15, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['ID Presupuesto', 'Probabilidad', 'Factores Clave']],
    body: insights.predictions.map(p => [
      p.quoteId.substring(0, 8),
      `${p.closeProbability}%`,
      p.keyFactors.join(', '),
    ]),
    theme: 'grid',
    headStyles: { fillColor: '#007bff' }, // Blue
    styles: { fontSize: 9 },
  });

  // @ts-expect-error - lastAutoTable property added by autoTable plugin
  y = doc.lastAutoTable.finalY + 15;

  // 3. Anomalies
  doc.text('3. Detección de Anomalías', 15, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Tipo', 'Severidad', 'Descripción']],
    body: insights.anomalies.map(a => [a.type, a.severity, a.description]),
    theme: 'grid',
    headStyles: { fillColor: '#dc3545' }, // Red
    styles: { fontSize: 9 },
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Documento confidencial de uso interno exclusivo.', 105, 290, { align: 'center' });

  doc.save(`Insights_MedSunPool_${new Date().toISOString().split('T')[0]}.pdf`);
};
