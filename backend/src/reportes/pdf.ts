import PDFDocument = require('pdfkit');
import { Reporte } from './reportes.service';

const MARRON = '#3b2418', VINO = '#b3263e', DORADO = '#c9a24b', CREMA = '#f4e8e2';

/** Dibuja el reporte en PDF: encabezado, gráfico de barras (dibujado a mano), tabla paginada y pie con número de página. */
export function dibujarPdf(r: Reporte): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true, info: { Title: r.titulo, Author: 'CANELLIA' } });
  const ancho = doc.page.width - 80;

  // ---- Encabezado ----
  doc.rect(0, 0, doc.page.width, 70).fill(MARRON);
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(22).text('CANELLIA', 40, 20);
  doc.font('Helvetica').fontSize(10).fillColor(DORADO).text('Pastelería artesanal', 40, 46);
  doc.fillColor(MARRON).font('Helvetica-Bold').fontSize(15).text(r.titulo, 40, 90, { width: ancho });
  doc.font('Helvetica').fontSize(9).fillColor('#666')
    .text(`Período: ${r.desde} a ${r.hasta}  ·  ${r.filas.length} de ${r.total} registros  ·  Generado: ${new Date().toLocaleString('es-BO')}`, 40, doc.y + 2, { width: ancho });

  // ---- Gráfico estadístico (barras) ----
  let y = doc.y + 14;
  doc.font('Helvetica-Bold').fontSize(10).fillColor(MARRON).text(r.etiquetaGrafico, 40, y);
  y += 16;
  const altoG = 120, base = y + altoG;
  if (r.grafico.length) {
    const max = Math.max(...r.grafico.map(g => g.y), 1);
    const paso = ancho / r.grafico.length, barra = Math.min(34, paso * 0.62);
    doc.moveTo(40, base).lineTo(40 + ancho, base).strokeColor('#bbb').lineWidth(0.6).stroke();
    r.grafico.forEach((g, i) => {
      const h = Math.max(1, (g.y / max) * (altoG - 18));
      const x = 40 + i * paso + (paso - barra) / 2;
      doc.rect(x, base - h, barra, h).fill(i % 2 ? DORADO : VINO);
      doc.fillColor(MARRON).font('Helvetica').fontSize(7)
        .text(Number.isInteger(g.y) ? String(g.y) : g.y.toFixed(0), x - 8, base - h - 9, { width: barra + 16, align: 'center', lineBreak: false });
      doc.fillColor('#555').fontSize(6.5)
        .text(String(g.x), 40 + i * paso, base + 3, { width: paso, align: 'center', height: 9, ellipsis: true, lineBreak: false });
    });
  } else {
    doc.font('Helvetica-Oblique').fontSize(9).fillColor('#888').text('No hay datos para el período elegido.', 40, y + 40);
  }
  y = base + 22;

  // ---- Tabla ----
  const n = r.columnas.length, w = ancho / n, alto = 17;
  const cabecera = (yy: number) => {
    doc.rect(40, yy, ancho, alto).fill(MARRON);
    doc.fillColor('#fff').font('Helvetica-Bold').fontSize(8);
    r.columnas.forEach((c, i) => doc.text(c, 44 + i * w, yy + 5, { width: w - 8, height: 10, ellipsis: true, lineBreak: false }));
    return yy + alto;
  };
  y = cabecera(y);
  r.filas.forEach((f, k) => {
    if (y + alto > doc.page.height - 50) { doc.addPage(); y = cabecera(40); }
    if (k % 2 === 0) doc.rect(40, y, ancho, alto).fill(CREMA);
    doc.fillColor('#222').font('Helvetica').fontSize(8);
    f.forEach((c, i) => doc.text(String(c), 44 + i * w, y + 5, { width: w - 8, height: 10, ellipsis: true, lineBreak: false }));
    y += alto;
  });

  // ---- Pie con numeración ----
  const rango = doc.bufferedPageRange();
  for (let i = 0; i < rango.count; i++) {
    doc.switchToPage(rango.start + i);
    doc.page.margins.bottom = 0; // evita que pdfkit cree una página nueva al escribir el pie
    doc.font('Helvetica').fontSize(8).fillColor('#888')
      .text(`CANELLIA · Página ${i + 1} de ${rango.count}`, 40, doc.page.height - 30, { width: ancho, align: 'center', lineBreak: false });
  }
  return doc;
}
