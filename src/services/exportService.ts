import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { PiscinaPersonalizadaPayload } from '../types';

/**
 * Helper to flat quote data for tabular export
 */
const prepareExportData = (quotes: PiscinaPersonalizadaPayload[]) => {
  return quotes.map(q => ({
    ID: q.id?.substring(0, 8).toUpperCase() || 'N/A',
    Fecha: q.fecha?.seconds
      ? new Date(q.fecha.seconds * 1000).toLocaleDateString('es-ES')
      : new Date().toLocaleDateString('es-ES'),
    Cliente: q.clienteNombre || 'Sin Nombre',
    Email: q.clienteEmail || '-',
    Telefono: q.clienteTelefono || '-',
    VendedorID: q.usuarioId || 'Sistema',
    Estado: q.estado,
    Dimensiones: `${q.largo}x${q.ancho}m`,
    Calidad: q.calidad,
    Vaso: q.costes.vaso,
    Equipamiento: q.costes.equipamiento,
    Extras: q.costes.extras,
    'Subtotal Neto': q.costes.totalNeto,
    'Dto Valor': q.descuentoAprobado?.valor || 0,
    'Dto Tipo': q.descuentoAprobado?.tipo || '',
    IVA: q.costes.iva,
    TOTAL: q.costes.total,
    Actualizado: q.updatedAt?.seconds
      ? new Date(q.updatedAt.seconds * 1000).toLocaleString('es-ES')
      : '-',
  }));
};

/**
 * Export quotes to CSV format
 */
export const exportQuotesToCSV = (quotes: PiscinaPersonalizadaPayload[]) => {
  const data = prepareExportData(quotes);
  const worksheet = XLSX.utils.json_to_sheet(data);
  const csv = XLSX.utils.sheet_to_csv(worksheet);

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
};

/**
 * Export quotes to Excel (XLSX) format
 */
export const exportQuotesToXLSX = (quotes: PiscinaPersonalizadaPayload[]) => {
  const data = prepareExportData(quotes);
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Presupuestos');

  // Create binary string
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
};

/**
 * Export a Summary PDF table
 */
export const exportSummaryPDF = async (quotes: PiscinaPersonalizadaPayload[]) => {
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
  doc.text(`Total registros: ${quotes.length}`, 15, 27);

  const tableData = quotes.map(q => [
    q.id?.substring(0, 6).toUpperCase() || 'N/A',
    q.fecha?.seconds ? new Date(q.fecha.seconds * 1000).toLocaleDateString('es-ES') : '-',
    q.clienteNombre || 'Sin nombre',
    q.estado,
    `${q.largo}x${q.ancho}`,
    q.calidad,
    `${q.costes.totalNeto.toFixed(0)}€`,
    `${q.costes.total.toFixed(0)}€`,
  ]);

  autoTable(doc, {
    startY: 35,
    head: [['ID', 'Fecha', 'Cliente', 'Estado', 'Dim.', 'Calidad', 'Neto', 'TOTAL']],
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

  // Simple Summary Stats at the bottom
  // @ts-expect-error - jspdf-autotable adds lastAutoTable to doc
  const finalY = doc.lastAutoTable.finalY + 10;

  const totalImporte = quotes.reduce((acc, q) => acc + (q.costes.total || 0), 0);
  const aceptados = quotes.filter(q => q.estado === 'Aceptado Cliente').length;

  doc.setFont('helvetica', 'bold');
  doc.text(
    `Suma Total Aceptada: ${quotes
      .filter(q => q.estado === 'Aceptado Cliente')
      .reduce((acc, q) => acc + (q.costes.total || 0), 0)
      .toFixed(0)} €`,
    15,
    finalY
  );
  doc.text(`Suma Total Presupuestada: ${totalImporte.toFixed(0)} €`, 15, finalY + 5);
  doc.text(
    `Tasa de Aceptación: ${((aceptados / (quotes.length || 1)) * 100).toFixed(1)}%`,
    15,
    finalY + 10
  );

  doc.save(`Resumen_Presupuestos_${new Date().toISOString().split('T')[0]}.pdf`);
};
