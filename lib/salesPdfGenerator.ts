import jsPDF from 'jspdf';

const formatDateDDMMYYYY = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const formatN = (num: any, decimals = 2) => {
  const n = Number(num) || 0;
  return n.toLocaleString('es-AR', { 
    minimumFractionDigits: decimals, 
    maximumFractionDigits: decimals,
    useGrouping: true 
  });
};

export const generateSalesPDF = (saleOrSales: any | any[], options: { printOnly?: boolean, companyData?: any } = {}) => {
  const salesArray = Array.isArray(saleOrSales) ? saleOrSales : [saleOrSales];
  if (salesArray.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const { companyData } = options;

  const MARGIN = 5;
  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
  
  const EMERALD_DARK = '#059669'; 
  const EMERALD_LIGHT = '#F0FDF4'; 
  const TEXT_BLACK = '#000000';

  const FIXED_ROWS = 19; // 19 filas solicitadas
  const FOOTER_HEIGHT = 20; 
  const FOOTER_Y = PAGE_HEIGHT - MARGIN - FOOTER_HEIGHT; 
  
  const drawRoundedRect = (d: jsPDF, x: number, y: number, w: number, h: number, radius: number = 3, style: string = 'D') => {
    d.roundedRect(x, y, w, h, radius, radius, style);
  };

  const drawHeader = (d: jsPDF, sale: any, startY: number) => {
    let y = startY;
    
    // 1. ENCABEZADO (Altura optimizada para 19 filas)
    const headerH = 30; 
    d.setFillColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, headerH, 4, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(16);
    d.setFont('helvetica', 'bold');
    const nombreEmpresa = (companyData?.nombre || "DISTRIBUIDORA JM").toUpperCase();
    d.text(nombreEmpresa, MARGIN + 6, y + 9);
    
    d.setFontSize(11);
    d.setFont('helvetica', 'normal');
    const telEmpresa = companyData?.telefono || '11-4171-2007';
    const locEmpresa = (companyData?.localidad || 'C.A.B.A').toUpperCase();
    d.text(`TEL: ${telEmpresa}`, MARGIN + 6, y + 16);
    d.text(`LOC: ${locEmpresa}`, MARGIN + 6, y + 22);

    d.setFontSize(14);
    d.setFont('helvetica', 'bold');
    const fecha = formatDateDDMMYYYY(sale.fecha);
    const nro = String(sale.numero || sale.presupuesto_id || '0').padStart(8, '0');
    d.text(`FECHA: ${fecha}`, PAGE_WIDTH - MARGIN - 6, y + 9, { align: 'right' });
    d.text(`NRO: ${nro}`, PAGE_WIDTH - MARGIN - 6, y + 16, { align: 'right' });
    d.text(`ESTADO: ${(sale.estado || 'PENDIENTE').toUpperCase()}`, PAGE_WIDTH - MARGIN - 6, y + 22, { align: 'right' });

    d.setFontSize(10);
    d.setFont('helvetica', 'normal');
    d.text("DOCUMENTO NO VALIDO COMO FACTURA", PAGE_WIDTH / 2, y + 28, { align: 'center' });

    y += headerH + 0.5; // Espacio corregido a 0.5mm

    // 2. DATOS DEL CLIENTE
    const clientH = 22; 
    d.setDrawColor(EMERALD_DARK);
    d.setLineWidth(0.3);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, clientH, 4, 'D');
    d.setTextColor(TEXT_BLACK);
    d.setFont('helvetica', 'bold');
    d.setFontSize(11);
    
    d.text(`NRO CLIENTE: ${String(sale.cliente_id || '0').padStart(4, '0')}`, MARGIN + 5, y + 6.5);
    d.text(`TEL: ${sale.cliente_tel || sale.telefono || 'S/D'}`, PAGE_WIDTH - MARGIN - 5, y + 6.5, { align: 'right' });
    d.text(`NOMBRE: ${(sale.nombre_comercial || sale.cliente || 'CONSUMIDOR FINAL').toUpperCase()}`, MARGIN + 5, y + 12);
    d.text(`LOCALIDAD: ${(sale.cliente_localidad || sale.localidad || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 12, { align: 'right' });
    d.text(`DIRECCIÓN: ${(sale.direccion || 'S/D').toUpperCase()}`, MARGIN + 5, y + 18);
    d.text(`HORARIO: ${(sale.cliente_horario || sale.horario || 'S/D').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 18, { align: 'right' });

    y += clientH + 0.5; // Espacio corregido a 0.5mm

    // 3. SECCIÓN AGENTE / LOGÍSTICA
    const agentH = 10;
    d.setFillColor(EMERALD_LIGHT);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, agentH, 2, 'F');
    d.setFont('helvetica', 'bold');
    d.setTextColor(TEXT_BLACK);
    
    d.setFontSize(10);
    const agenteStr = (sale.agente_nombre || sale.agente || 'SIN ASIGNAR').toUpperCase();
    d.text(`AGENTE: ${agenteStr}`, MARGIN + 5, y + 6.5);
    
    const agenteTel = sale.agente_tel || '-';
    d.text(`TEL: ${agenteTel}`, MARGIN + 85, y + 6.5);
    
    const logistica = (sale.transportista_nombre || sale.transportista || 'REPARTO PROPIO').toUpperCase();
    d.text(`LOGÍSTICA: ${logistica}`, PAGE_WIDTH - MARGIN - 5, y + 6.5, { align: 'right' });

    y += agentH + 0.5; // Espacio corregido a 0.5mm

    // 4. CABECERA DE LA TABLA (AJUSTE SOLICITADO: MAXIMIZAR DETALLE, MINIMIZAR NÚMEROS)
    // Detalle: 118, Bult: 10, Cant: 10, P.Unit: 26, D-%: 9, Total: 27. Total: 200mm
    const tableHeaderH = 9;
    d.setFillColor(EMERALD_DARK);
    d.roundedRect(MARGIN, y, CONTENT_WIDTH, tableHeaderH, 2, 2, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(10);
    
    const colWidths = [118, 10, 10, 26, 9, 27]; 
    const colX = [MARGIN, MARGIN + 118, MARGIN + 128, MARGIN + 138, MARGIN + 164, MARGIN + 173]; 
    
    d.text("DETALLE", colX[0] + 5, y + 6, { align: 'left' });
    d.text("BULT", colX[1] + (colWidths[1]/2), y + 6, { align: 'center' });
    d.text("CANT", colX[2] + (colWidths[2]/2), y + 6, { align: 'center' });
    d.text("P. UNIT", colX[3] + (colWidths[3]/2), y + 6, { align: 'center' });
    d.text("D-%", colX[4] + (colWidths[4]/2), y + 6, { align: 'center' });
    d.text("TOTAL", colX[5] + (colWidths[5]/2), y + 6, { align: 'center' });

    y += tableHeaderH;

    return { y, colX, colWidths };
  };

  const drawFooter = (d: jsPDF, sale: any, items: any[]) => {
    d.setFillColor(EMERALD_DARK);
    drawRoundedRect(d, MARGIN, FOOTER_Y, CONTENT_WIDTH, FOOTER_HEIGHT, 4, 'F');
    d.setTextColor(255, 255, 255);
    
    const subtotalVal = items.reduce((a, b) => a + (Number(b.totalLinea) || 0), 0);
    const descPercent = Number(sale.descuento_global || 0);
    const descTotalVal = (subtotalVal * descPercent) / 100;
    const totalVal = Number(sale.total || (subtotalVal - descTotalVal));

    const line1Y = FOOTER_Y + 7;
    const line2Y = FOOTER_Y + 15;
    
    d.setFont('helvetica', 'bold');
    d.setFontSize(14); 
    d.text(`SUBTOTAL: $ ${formatN(subtotalVal)}`, MARGIN + 5, line1Y);
    
    d.setFontSize(13);
    const descText = `DESCUENTO DE ${descPercent}% - $ ${formatN(descTotalVal)}`;
    d.text(descText, MARGIN + 5, line2Y);
    
    d.setFontSize(17);
    const totalText = `TOTAL: $ ${formatN(totalVal)}`;
    d.text(totalText, PAGE_WIDTH - MARGIN - 5, FOOTER_Y + 12, { align: 'right' });
  };

  salesArray.forEach((sale, saleIndex) => {
    if (saleIndex > 0) doc.addPage();
    let { y: currentY, colX, colWidths } = drawHeader(doc, sale, MARGIN);
    const tableStartY = currentY;

    let rawItems = sale.items;
    if (typeof rawItems === 'string') {
      try { rawItems = JSON.parse(rawItems); } catch (e) { rawItems = []; }
    }
    const itemsList = Array.isArray(rawItems) ? rawItems : [];

    const availableTableHeight = FOOTER_Y - 0.5 - tableStartY; // Gap tabla-footer ajustado a 0.5mm
    const rowH = availableTableHeight / FIXED_ROWS;
    
    let currentItemIdx = 0;

    // Bucle por páginas basado en 19 filas fijas
    while (currentItemIdx < itemsList.length || (saleIndex === 0 && currentItemIdx === 0)) {
      for (let i = 0; i < FIXED_ROWS; i++) {
        const rowY = tableStartY + (i * rowH);
        
        // Mantener líneas horizontales divisorias
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.1);
        doc.line(MARGIN, rowY + rowH, PAGE_WIDTH - MARGIN, rowY + rowH);

        const item = itemsList[currentItemIdx];
        if (item) {
          // CONTENIDO: TAMAÑO 12 Y NEGRITA SOLICITADO
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(TEXT_BLACK);

          // Ajuste de texto descripción (margen interno de 2.5mm)
          const desc = String(item.descripcion || '-').toUpperCase();
          const detailLines = doc.splitTextToSize(desc, colWidths[0] - 5);
          doc.text(detailLines[0], colX[0] + 2.5, rowY + (rowH / 2) + 1.5);

          const valueY = rowY + (rowH / 2) + 1.5;
          doc.text(String(item.bultos || '0'), colX[1] + (colWidths[1]/2), valueY, { align: 'center' });
          doc.text(String(item.cantidad || '0'), colX[2] + (colWidths[2]/2), valueY, { align: 'center' });
          
          // Precios y Totales con margen interno para no tocar bordes verticales
          doc.text(formatN(item.precioUnitario || 0), colX[3] + colWidths[3] - 2, valueY, { align: 'right' });
          doc.text(`${item.descuento || '0'}%`, colX[4] + (colWidths[4]/2), valueY, { align: 'center' });
          doc.text(formatN(item.totalLinea || 0), colX[5] + colWidths[5] - 2, valueY, { align: 'right' });

          currentItemIdx++;
        }
      }

      // Cerrar cuadrícula vertical con los nuevos anchos
      doc.setDrawColor(EMERALD_DARK);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, tableStartY, MARGIN, FOOTER_Y - 0.5);
      doc.line(PAGE_WIDTH - MARGIN, tableStartY, PAGE_WIDTH - MARGIN, FOOTER_Y - 0.5);
      [colX[1], colX[2], colX[3], colX[4], colX[5]].forEach(x => doc.line(x, tableStartY, x, FOOTER_Y - 0.5));
      doc.line(MARGIN, FOOTER_Y - 0.5, PAGE_WIDTH - MARGIN, FOOTER_Y - 0.5);

      if (currentItemIdx < itemsList.length) {
        doc.addPage();
        const nextH = drawHeader(doc, sale, MARGIN);
      } else {
        break;
      }
    }

    drawFooter(doc, sale, itemsList);
  });

  if (options.printOnly) {
    doc.autoPrint();
    const pdfBlob = doc.output('bloburl');
    window.open(pdfBlob, '_blank')?.focus();
  } else {
    doc.save(`VENTA_${Date.now()}.pdf`);
  }
};