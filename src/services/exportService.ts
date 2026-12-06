import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  normalizeQuoteForReporting,
  reportingQuoteToLegacyPayload,
} from '../features/presupuestos/utils/kpiHelpers';
import { PiscinaPersonalizadaPayload } from '../types';

/**
 * Helper to flat quote data for tabular export (supports both V3 Presupuesto & Legacy Payload)
 */
const prepareExportData = (quotes: Array<PiscinaPersonalizadaPayload | any>) => {
  return quotes.map(raw => {
    const q = normalizeQuoteForReporting(raw, raw?.id);
    return {
      ID: q.id?.substring(0, 8).toUpperCase() || 'N/A',
      Fecha: q.fechaDate.toLocaleDateString('es-ES'),
      Modalidad:
        q.modo === 'producto_suelto'
          ? 'Producto Suelto'
          : q.modo === 'piscina_completa'
            ? 'Piscina Completa'
            : 'Personalizada',
      Cliente: q.clienteNombre || 'Sin Nombre',
      Email: q.clienteEmail || '-',
      Telefono: q.clienteTelefono || '-',
      VendedorID: q.vendedorId || 'Sistema',
      Estado: q.estadoRaw,
      Dimensiones: q.dimensionesLabel,
      Calidad: q.calidad,
      Vaso: q.vaso,
      Equipamiento: q.equipamiento,
      Extras: q.extras,
      'Base Imponible': q.baseImponible,
      IVA: q.iva,
      TOTAL: q.total,
    };
  });
};

/**
 * Export quotes to CSV format (UTF-8 BOM for Excel)
 */
export const exportQuotesToCSV = (quotes: Array<PiscinaPersonalizadaPayload | any>) => {
  const data = prepareExportData(quotes);
  const worksheet = XLSX.utils.json_to_sheet(data);
  const csv = `\uFEFF${XLSX.utils.sheet_to_csv(worksheet)}`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Presupuestos_MedSunPool_${new Date().toISOString().split('T')[0]}.csv`
  );
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Export quotes to Excel (XLSX) format
 */
export const exportQuotesToXLSX = (quotes: Array<PiscinaPersonalizadaPayload | any>) => {
  const data = prepareExportData(quotes);
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Presupuestos');

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Presupuestos_MedSunPool_${new Date().toISOString().split('T')[0]}.xlsx`
  );
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Export a Summary PDF table (supports both V3 & legacy records)
 */
export const exportSummaryPDF = async (quotes: Array<PiscinaPersonalizadaPayload | any>) => {
  const normalized = quotes.map(q => normalizeQuoteForReporting(q, q?.id));
  const legacyList = normalized.map(reportingQuoteToLegacyPayload);

  const doc = new jsPDF('l', 'mm', 'a4'); // Landscape
  const primaryColor = '#1B3A5F';

  doc.setTextColor(primaryColor);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumen de Presupuestos - MedSunPool', 15, 15);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(`Generado el: ${new Date().toLocaleString('es-ES')}`, 15, 22);
  doc.text(`Total registros: ${normalized.length}`, 15, 27);

  const tableData = normalized.map(q => [
    q.id?.substring(0, 6).toUpperCase() || 'N/A',
    q.fechaDate.toLocaleDateString('es-ES'),
    q.clienteNombre || 'Sin nombre',
    q.estadoRaw,
    q.dimensionesLabel,
    q.calidad,
    `${q.baseImponible.toFixed(2)}€`,
    `${q.total.toFixed(2)}€`,
  ]);

  autoTable(doc, {
    startY: 35,
    head: [['ID', 'Fecha', 'Cliente', 'Estado', 'Modalidad / Dim.', 'Calidad', 'Neto', 'TOTAL']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: primaryColor },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 25 },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
  });

  // @ts-expect-error - jspdf-autotable adds lastAutoTable to doc
  const finalY = doc.lastAutoTable.finalY + 10;

  const totalImporte = legacyList.reduce((acc, q) => acc + (q.costes.total || 0), 0);
  const aceptados = normalized.filter(q => q.estadoNormalizado === 'APROBADO');

  doc.setFont('helvetica', 'bold');
  doc.text(
    `Suma Total Aceptada / Aprobada: ${aceptados
      .reduce((acc, q) => acc + (q.total || 0), 0)
      .toFixed(2)} €`,
    15,
    finalY
  );
  doc.text(`Suma Total Presupuestada: ${totalImporte.toFixed(2)} €`, 15, finalY + 5);
  doc.text(
    `Tasa de Aceptación: ${((aceptados.length / (normalized.length || 1)) * 100).toFixed(1)}%`,
    15,
    finalY + 10
  );

  doc.save(`Resumen_Presupuestos_${new Date().toISOString().split('T')[0]}.pdf`);
};
