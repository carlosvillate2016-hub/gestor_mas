/* 
 * ATENTION DEVELOPER: Strictly modified Order PDF Generator according to exact specifications.
 * - CUSTOM SORT: Precise category and keyword order as requested.
 */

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

const formatN = (num: any) => {
  const n = Number(num) || 0;
  return n.toLocaleString('es-AR', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2,
    useGrouping: true 
  });
};

export const generateOrderPDF = (orderOrOrders: any | any[], options: { printOnly?: boolean, companyData?: any } = {}) => {
  const orders = Array.isArray(orderOrOrders) ? orderOrOrders : [orderOrOrders];
  if (orders.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const { companyData } = options;

  const MARGIN = 5;
  const BOTTOM_MARGIN = 3; 
  const PAGE_WIDTH = 210;
  const PAGE_HEIGHT = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
  
  const APP_COLOR = '#059669'; 
  const DARK_APP_COLOR = '#065f46'; 

  const FIXED_ROWS = 19; 
  const FOOTER_HEIGHT = 12; 
  const GAP_TABLE_FOOTER = 0.3; 
  
  const FOOTER_Y = PAGE_HEIGHT - BOTTOM_MARGIN - FOOTER_HEIGHT; 
  const TABLE_END_Y = FOOTER_Y - GAP_TABLE_FOOTER; 

  const drawRoundedRect = (d: jsPDF, x: number, y: number, w: number, h: number, radius: number = 3, style: string = 'D') => {
    d.roundedRect(x, y, w, h, radius, radius, style);
  };

  const drawHeaderAndProvider = (d: jsPDF, order: any, startY: number) => {
    let y = startY;
    const headerHeight = 28; 
    d.setFillColor(APP_COLOR);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, headerHeight, 4, 'F');
    d.setTextColor(255, 255, 255);
    d.setFont('helvetica', 'bold');
    d.setFontSize(14);
    
    const nombreEmpresa = companyData?.nombre || "GESTOR-MAS DISTRIBUCIÓN";
    const actividadEmpresa = companyData?.actividad || "SISTEMA DE GESTIÓN EMPRESARIAL";
    
    d.text(nombreEmpresa.toUpperCase(), MARGIN + 5, y + 9);
    d.setFontSize(9);
    d.text(actividadEmpresa.toUpperCase(), MARGIN + 5, y + 16.5);
    d.text("ORDEN DE COMPRA A PROVEEDOR", MARGIN + 5, y + 23);

    const nroPedido = String(order.id || order.numero || '0000').padStart(8, '0');
    const fechaFormatted = formatDateDDMMYYYY(order.fecha || order.created_at || new Date().toISOString());

    d.setFontSize(13);
    d.text(`FECHA: ${fechaFormatted}`, PAGE_WIDTH - MARGIN - 5, y + 9, { align: 'right' });
    d.text(`ORDEN: ${nroPedido}`, PAGE_WIDTH - MARGIN - 5, y + 16.5, { align: 'right' });
    d.text(`ESTADO: ${String(order.estado || 'PENDIENTE').toUpperCase()}`, PAGE_WIDTH - MARGIN - 5, y + 23, { align: 'right' });

    y += headerHeight + 0.3;

    const provHeight = 26; 
    d.setDrawColor(APP_COLOR);
    d.setLineWidth(0.4);
    drawRoundedRect(d, MARGIN, y, CONTENT_WIDTH, provHeight, 4, 'D');
    
    const provNom = order.proveedor || order.proveedor_nombre || '-';
    d.setTextColor(30, 41, 59);
    d.setFontSize(14);
    d.setFont('helvetica', 'bold');
    d.text(`PROVEEDOR: ${provNom.toUpperCase()}`, MARGIN + 5, y + 9);
    d.setFontSize(12);
    d.setFont('helvetica', 'normal');
    d.text(`DIR: ${order.proveedor_direccion || '-'}`, MARGIN + 5, y + 16);
    d.text(`TEL: ${order.proveedor_telefono || '-'}`, MARGIN + 5, y + 23);
    d.text(`LOC: ${order.proveedor_localidad || '-'}`, PAGE_WIDTH - MARGIN - 5, y + 23, { align: 'right' });

    y += provHeight + 0.3;

    const tableHeaderHeight = 9.5;
    const colWidths = [110, 12, 12, 33, 33]; 
    const colPos = [MARGIN, MARGIN + 110, MARGIN + 122, MARGIN + 134, MARGIN + 167];

    d.setFillColor(APP_COLOR);
    d.roundedRect(MARGIN, y, CONTENT_WIDTH, tableHeaderHeight, 2, 2, 'F');
    d.setTextColor(255, 255, 255);
    d.setFontSize(10);
    d.setFont('helvetica', 'bold');
    const headers = ["PRODUCTO", "BULTO", "CANT", "PRECIO U.", "TOTAL"];
    headers.forEach((h, i) => d.text(h, colPos[i] + (colWidths[i] / 2), y + 6, { align: 'center' }));

    y += tableHeaderHeight;

    return { y, colWidths, colPos };
  };

  const drawFooterArea = (d: jsPDF, order: any, totalBultos: number) => {
    d.setFontSize(15);
    d.setFont('helvetica', 'bold');
    const textY = FOOTER_Y + 8.5;
    const colWidths = [110, 12, 12, 33, 33]; 
    const colPos = [MARGIN, MARGIN + 110, MARGIN + 122, MARGIN + 134, MARGIN + 167];

    const valStr = String(totalBultos);
    const labelStr = "TOTAL BULTOS:";
    const spaces = "   "; 
    
    const bultoColCenter = colPos[1] + (colWidths[1] / 2);
    const valWidth = d.getTextWidth(valStr);
    const valX = bultoColCenter;
    const labelX = valX - (valWidth / 2) - d.getTextWidth(spaces);

    d.setFillColor(APP_COLOR);
    drawRoundedRect(d, MARGIN, FOOTER_Y, (colPos[2] - MARGIN + 5), FOOTER_HEIGHT, 2, 'F');
    d.setTextColor(255, 255, 255);
    d.text(labelStr, labelX, textY, { align: 'right' }); 
    d.text(valStr, valX, textY, { align: 'center' }); 

    const totalV = `$ ${formatN(order.total || 0)}`;
    const tCombined = `TOTAL: ${totalV}`;
    const tW = d.getTextWidth(tCombined) + 12;
    const tX = PAGE_WIDTH - MARGIN - tW;
    d.setFillColor(APP_COLOR);
    drawRoundedRect(d, tX, FOOTER_Y, tW, FOOTER_HEIGHT, 2, 'F');
    d.text(tCombined, tX + 6, textY);
  };

  orders.forEach((order, orderIndex) => {
    if (orderIndex > 0) doc.addPage();

    let { y: currentY, colWidths, colPos } = drawHeaderAndProvider(doc, order, MARGIN);
    const tableStartY = currentY;
    const availableTableHeight = TABLE_END_Y - tableStartY;
    const rowH = availableTableHeight / FIXED_ROWS; 
    
    let totalBultosCount = 0;
    let rawItems = order.items;
    if (typeof rawItems === 'string') { try { rawItems = JSON.parse(rawItems); } catch (e) { rawItems = []; } }
    const itemsList = Array.isArray(rawItems) ? [...rawItems] : [];
    
    // LISTA DE PRIORIDAD SEGÚN SOLICITUD EXACTA
    const PRIORITY = [
      'CAMISETAS',
      'CAMISETAS CIUDAD',
      'BOSAS DE TELA',
      'BANDAS ELASTICAS',
      'ARRANQUES CHICOS',
      'ARRANQUES GRUESOS',
      'ARRANQUES FINOS',
      'PAPELES',
      'LAMINAS',
      'FILM',
      'ETIQUETA BALANZA',
      'TICKET',
      'RESIDUOS',
      'CONSORCIO',
      'FREEZER Y HOENO',
      'ROLLOS OGAREÑOS',
      'EXPANDIDO',
      'ETIQUETA DE MOTEX',
      'CINTAS',
      'DESCARTABLE',
      'GUANTES',
      'POLIPROPILENO',
      'RESMAS'
    ];

    const normalize = (s: string) => String(s || '').toUpperCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    itemsList.sort((a, b) => {
      const nameA = normalize(a.descripcion);
      const nameB = normalize(b.descripcion);
      const catA = normalize(a.categoria);
      const catB = normalize(b.categoria);

      // 1. SALDO ANTERIOR SIEMPRE AL PRINCIPIO
      const isStartA = nameA.includes("SALDO ANTERIOR");
      const isStartB = nameB.includes("SALDO ANTERIOR");
      if (isStartA && !isStartB) return -1;
      if (!isStartA && isStartB) return 1;

      // 2. DEVOLUCION / ENTREGA SIEMPRE AL FINAL
      const isEndA = nameA.includes("DEVOLUCION") || nameA.includes("ENTREGA");
      const isEndB = nameB.includes("DEVOLUCION") || nameB.includes("ENTREGA");
      if (isEndA && !isEndB) return 1;
      if (!isEndA && isEndB) return -1;

      // 3. ORDEN POR CATEGORÍA (LISTA PRIORITY)
      const idxA = PRIORITY.findIndex(p => normalize(p) === catA);
      const idxB = PRIORITY.findIndex(p => normalize(p) === catB);

      if (idxA !== -1 && idxB !== -1) {
        if (idxA !== idxB) return idxA - idxB;
        // Si es la misma categoría, ordenar por descripción (A-Z)
        return nameA.localeCompare(nameB, 'es', { numeric: true });
      }

      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;

      // 4. RESTO POR ALFABÉTICO
      return nameA.localeCompare(nameB, 'es', { numeric: true });
    });

    let currentItemIdx = 0;

    while (currentItemIdx < itemsList.length || (orderIndex === 0 && currentItemIdx === 0)) {
      for (let i = 0; i < FIXED_ROWS; i++) {
        const rowY = tableStartY + (i * rowH);
        doc.setDrawColor(DARK_APP_COLOR);
        doc.setLineWidth(0.1);
        doc.line(MARGIN, rowY + rowH, PAGE_WIDTH - MARGIN, rowY + rowH);

        const item = itemsList[currentItemIdx];
        if (item) {
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(30, 41, 59);
          
          const desc = String(item.descripcion || '-').toUpperCase();
          const detailLines = doc.splitTextToSize(desc, colWidths[0] - 3);
          doc.text(detailLines[0], colPos[0] + 1.5, rowY + (rowH / 2) + 1.5);

          const bultos = Number(item.bultos || 0);
          totalBultosCount += bultos;
          const unitPrice = Number(item.costo_unitario || item.precioUnitario || 0);
          const qty = Number(item.cantidad || 0);
          const lineTotal = Number(item.total_costo || (qty * unitPrice));

          const centerOffset = rowY + (rowH / 2) + 1.5;
          doc.text(String(bultos), colPos[1] + (colWidths[1] / 2), centerOffset, { align: 'center' });
          doc.text(String(qty), colPos[2] + (colWidths[2] / 2), centerOffset, { align: 'center' });
          
          doc.text(formatN(unitPrice), colPos[3] + colWidths[3] - 1.5, centerOffset, { align: 'right' });
          doc.text(formatN(lineTotal), colPos[4] + colWidths[4] - 1.5, centerOffset, { align: 'right' });

          currentItemIdx++;
        }
      }

      doc.setDrawColor(APP_COLOR);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, tableStartY, MARGIN, TABLE_END_Y);
      doc.line(PAGE_WIDTH - MARGIN, tableStartY, PAGE_WIDTH - MARGIN, TABLE_END_Y);
      colPos.slice(1).forEach(x => doc.line(x, tableStartY, x, TABLE_END_Y));
      doc.line(MARGIN, TABLE_END_Y, PAGE_WIDTH - MARGIN, TABLE_END_Y);

      if (currentItemIdx < itemsList.length) {
        doc.addPage();
        drawHeaderAndProvider(doc, order, MARGIN);
      } else {
        break;
      }
    }
    drawFooterArea(doc, order, totalBultosCount);
  });

  if (options.printOnly) {
    doc.autoPrint();
    const pdfBlobUrl = doc.output('bloburl');
    window.open(pdfBlobUrl, '_blank')?.focus();
  } else {
    doc.save(`PEDIDO_${Date.now()}.pdf`);
  }
};