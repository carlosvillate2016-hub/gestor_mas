"use client";

import React, { useState, useMemo, memo, useCallback, useEffect } from 'react';
import { 
  Plus, Trash2, Edit, List, Calendar, FilterX, 
  ChevronRight, ChevronLeft, Search, X, CheckSquare, Square, MinusSquare,
  MoreVertical, Tag, CheckCircle2, ArrowRightCircle
} from 'lucide-react';

interface GenericTableProps {
  title: string;
  columns: string[];
  data: any[];
  onAdd?: () => void;
  addButtonLabel?: string;
  onEdit?: (item: any) => void;
  onDelete?: (item: any) => void;
  enableDateFilter?: boolean;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
  showSearch?: boolean;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  extraHeaderContent?: React.ReactNode;
  beforeDateContent?: React.ReactNode;
  beforeAddContent?: React.ReactNode;
  afterAddContent?: React.ReactNode;
  enableSelection?: boolean;
  selectedIds?: any[];
  onSelectionChange?: (ids: any[]) => void;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  renderCell?: (item: any, colName: string) => React.ReactNode;
}

const ROWS_PER_PAGE = 10;

const GenericTable: React.FC<GenericTableProps> = ({
  title, columns, data, onAdd, addButtonLabel, onEdit, onDelete,
  enableDateFilter = true, selectedDate, onDateChange, 
  showSearch = true, searchTerm: externalSearchTerm, onSearchChange,
  extraHeaderContent, beforeDateContent, beforeAddContent, afterAddContent,
  enableSelection = false, selectedIds = [], onSelectionChange,
  currentPage: externalPage, onPageChange,
  renderCell
}) => {
  const [internalPage, setInternalPage] = useState(1);
  const [internalSearchTerm, setInternalSearchTerm] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const currentPage = externalPage !== undefined ? externalPage : internalPage;
  
  const handlePageChange = (newPage: number) => {
    if (onPageChange) onPageChange(newPage);
    else setInternalPage(newPage);
  };

  const searchTerm = externalSearchTerm !== undefined ? externalSearchTerm : internalSearchTerm;
  const handleSearchChange = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearchTerm(val);
    handlePageChange(1);
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const getRowId = useCallback((row: any, index: number) => {
    return row.id || row.presupuesto_id || row.numero || `row-${index}`;
  }, []);

  const findValueByColumnName = useCallback((row: any, colName: string) => {
    if (!row) return '-';
    const normalize = (s: string) => String(s || '').toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
    const normalizedCol = normalize(colName);
    
    const manualMap: any = {
      'proveedor': row.proveedor || row.razon_social,
      'nombre': row.proveedor || row.nombre || row.razon_social || row.empresa,
      'nombrecomercial': row.nombre_comercial || row.razon_social || row.cliente,
      'fechadecreacion': row.created_at || row.fecha_creacion,
      'fechamodificacion': row.fecha_modificacion || row.updated_at || '-',
      'fechademodificacion': row.fecha_modificacion || row.updated_at || row.created_at || row.fecha,
      'formadepago': row.condicion_pago || row.condicion,
      'detalle': row.descripcion || row.detalle,
      'costo': row.costo,
      'venta': row.precio_venta,
      'total': row.total,
      'importetotal': row.total,
      'fecha': row.fecha_modificacion || row.updated_at || row.fecha || row.created_at,
      'estado': row.estado,
      'numero': row.numero || row.presupuesto_id,
      'cliente': row.cliente || row.nombre_comercial || row.razon_social,
      'telefono': row.proveedor_telefono || row.cliente_tel || row.telefono,
      'localidad': row.proveedor_localidad || row.cliente_localidad || row.localidad,
      'direccion': row.proveedor_direccion || row.direccion || row.direccion_entrega,
      'zona': row.zona,
      'comision': row.comision,
      'patente': row.patente,
      'empresa': row.empresa || row.razon_social,
      'email': row.email,
      'rol': row.rol,
      'porcentaje': row.porcentaje,
      'categoria': row.categoria,
      'productos': row.items
    };

    if (manualMap[normalizedCol] !== undefined && manualMap[normalizedCol] !== null) return manualMap[normalizedCol];
    const keys = Object.keys(row);
    for (const key of keys) { if (normalize(key) === normalizedCol) return row[key]; }
    return '-';
  }, []);

  const filteredData = useMemo(() => {
    let result = Array.isArray(data) ? [...data] : [];
    if (searchTerm) {
      const term = searchTerm.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      result = result.filter(row => {
        const searchFields = [
          row.descripcion, row.categoria, row.razon_social, row.nombre_comercial, 
          row.nombre, row.cliente, row.direccion, row.proveedor_direccion, 
          row.localidad, row.empresa, row.proveedor, row.codigo_barras
        ];
        return searchFields.some(field => {
          if (!field) return false;
          const val = String(field).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return val.includes(term);
        });
      });
    }
    return result.sort((a, b) => {
      const valA = String(findValueByColumnName(a, columns[0])).toUpperCase();
      const valB = String(findValueByColumnName(b, columns[0])).toUpperCase();
      return valA.localeCompare(valB, 'es', { sensitivity: 'base' });
    });
  }, [data, searchTerm, columns, findValueByColumnName]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredData.slice(start, start + ROWS_PER_PAGE);
  }, [filteredData, currentPage]);

  const formatCellValue = useCallback((val: any, colName: string): any => {
    const lowerCol = colName.toLowerCase();
    if ((lowerCol.includes('fecha') || lowerCol.includes('modificacion') || lowerCol.includes('creacion')) && val && val !== '-') {
      try {
        const datePart = String(val).includes(' ') ? String(val).split(' ')[0] : (String(val).includes('T') ? String(val).split('T')[0] : String(val));
        const parts = datePart.split('-');
        if (parts.length === 3) return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
      } catch (e) { return val; }
    }
    if (lowerCol.includes('total') || lowerCol.includes('precio') || lowerCol.includes('costo') || lowerCol === 'venta') {
      const numVal = Number(val) || 0;
      return `$ ${numVal.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (lowerCol === 'porcentaje' || lowerCol === 'comision') {
      const numVal = Number(val) || 0;
      return `${numVal.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
    }
    if (lowerCol === 'estado') {
      const colors: any = { 
        'Pagado': 'bg-emerald-600 text-white',
        'A Pagar': 'bg-orange-500 text-white',
        'Pago Parcial': 'bg-blue-100 text-blue-700',
        'Pendiente': 'bg-blue-600 text-white',
        'Anulado': 'bg-rose-100 text-rose-600',
        'Cobrado': 'bg-emerald-600 text-white',
        'Firmado': 'bg-purple-600 text-white',
        'Saldo Pasado': 'bg-rose-600 text-white'
      };
      
      const displayText = val === 'Saldo Pasado' ? 'PASADO A' : val;
      const isPendiente = val === 'Pendiente';
      const isAPagar = val === 'A Pagar';
      
      return (
        <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest ${colors[val] || 'bg-gray-100 text-gray-500'} flex items-center justify-center gap-1.5 min-w-[100px] ${(!isPendiente && !isAPagar) ? 'uppercase' : ''}`}>
          {isPendiente ? 'Pendiente' : (isAPagar ? 'A Pagar' : String(displayText).toUpperCase())}
        </span>
      );
    }
    return String(val);
  }, []);

  const toggleSelectRow = (id: any) => {
    if (!onSelectionChange) return;
    if (selectedIds?.includes(id)) onSelectionChange(selectedIds.filter(sid => sid !== id));
    else onSelectionChange([...(selectedIds || []), id]);
  };

  const allPageIds = useMemo(() => paginatedData.map((row, idx) => getRowId(row, idx)), [paginatedData, getRowId]);
  const allPageSelected = allPageIds.length > 0 && allPageIds.every(id => selectedIds?.includes(id));
  const somePageSelected = !allPageSelected && allPageIds.some(id => selectedIds?.includes(id));

  const toggleSelectAll = () => {
    if (!onSelectionChange) return;
    if (allPageSelected) {
      onSelectionChange((selectedIds || []).filter(id => !allPageIds.includes(id)));
    } else {
      const newIds = new Set([...(selectedIds || []), ...allPageIds]);
      onSelectionChange(Array.from(newIds));
    }
  };

  return (
    <div className="space-y-6 animate-m3-sheet max-w-[1200px] mx-auto w-full px-2 pb-20">
      <div className="bg-[#417646] p-4 lg:p-8 rounded-[2.5rem] shadow-2xl flex flex-col gap-4 border border-white/10 text-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 shrink-0">
              <List size={20} />
            </div>
            <h2 className="text-base lg:text-lg font-black uppercase tracking-tight truncate">{title}</h2>
          </div>

          {showSearch && (
            <div className="relative w-full md:flex-1 md:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300" size={18} />
              <input 
                type="text" 
                value={searchTerm} 
                onChange={(e) => handleSearchChange(e.target.value)} 
                placeholder="BUSCAR POR NOMBRE O DETALLE..." 
                className="w-full pl-11 pr-4 py-3 bg-black/10 border border-white/5 rounded-2xl font-black text-xs outline-none text-white placeholder:text-emerald-300/40 uppercase shadow-inner" 
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 w-full md:w-auto shrink-0">
            {beforeDateContent}
            {enableDateFilter && onDateChange && (
              <div className="relative flex-1 min-w-[140px] md:flex-none md:w-44">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-300" size={16} />
                <input
                  type="date"
                  value={selectedDate || ""}
                  onChange={(e) => onDateChange(e.target.value)}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    const input = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    try { input.showPicker?.(); } catch {}
                  }}
                  className="w-full pl-9 pr-3 py-2.5 bg-black/20 border border-white/10 rounded-xl font-black text-[11px] outline-none text-white uppercase cursor-pointer"
                />
              </div>
            )}
            {beforeAddContent}
            {onAdd && (
              <button onClick={onAdd} className="h-11 px-4 bg-white text-[#417646] rounded-xl flex items-center justify-center gap-2 shadow-xl active:scale-90 transition-all font-black text-[11px] uppercase tracking-widest shrink-0">
                <Plus size={18} strokeWidth={3} />
                {addButtonLabel && <span className="hidden sm:inline">{addButtonLabel}</span>}
              </button>
            )}
            {afterAddContent}
          </div>
        </div>
      </div>

      {isMobile ? (
        <div className="space-y-4 px-1">
          {enableSelection && paginatedData.length > 0 && (
            <button onClick={toggleSelectAll} className={`w-full py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${allPageSelected ? 'bg-emerald-600 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>
              {allPageSelected ? <CheckSquare size={18}/> : somePageSelected ? <MinusSquare size={18}/> : <Square size={18}/>}
              {allPageSelected ? 'Desmarcar Todos' : 'Marcar Todos'}
            </button>
          )}
          {paginatedData.map((row, idx) => {
            const rowId = getRowId(row, idx);
            const isSelected = selectedIds?.includes(rowId);
            const status = String(row.estado || '');
            const isBlocked = status === 'Cobrado' || status === 'Pagado' || status === 'Saldo Pasado';

            return (
              <div key={rowId} className={`bg-white p-6 rounded-[2.5rem] shadow-xl border-2 transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50/20' : 'border-black/5'}`}>
                <div className="flex justify-between items-start mb-5 pb-4 border-b border-slate-50">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {enableSelection && <button onClick={() => toggleSelectRow(rowId)} className="text-emerald-600 shrink-0">{isSelected ? <CheckSquare size={26}/> : <Square size={26} className="text-slate-200"/>}</button>}
                    <h3 className="font-black text-slate-800 uppercase text-base leading-tight">
                      {findValueByColumnName(row, columns[0])}
                    </h3>
                  </div>
                  <div className="flex gap-2 shrink-0 ml-2">
                    {status === 'Saldo Pasado' ? (
                       <div className="px-4 py-2 bg-rose-600 text-white rounded-2xl border border-rose-700 flex items-center gap-2">
                          <ArrowRightCircle size={14} />
                          <span className="text-[10px] font-black uppercase tracking-widest">Siguiente Boleta</span>
                       </div>
                    ) : isBlocked ? (
                      <div className="px-4 py-2 bg-emerald-600 text-white rounded-2xl border border-emerald-700 flex items-center gap-2">
                         <CheckCircle2 size={14} />
                         <span className="text-[10px] font-black uppercase tracking-widest">Finalizado</span>
                      </div>
                    ) : (
                      <>
                        {onEdit && <button onClick={() => onEdit(row)} className="p-3.5 bg-blue-50 text-blue-600 rounded-2xl shadow-sm"><Edit size={20}/></button>}
                        {onDelete && <button onClick={() => onDelete(row)} className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl shadow-sm"><Trash2 size={20}/></button>}
                      </>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {columns.slice(1).map((col, cIdx) => {
                    const customCell = renderCell ? renderCell(row, col) : undefined;
                    return (
                      <div key={cIdx} className="bg-slate-50/80 px-4 py-3 rounded-2xl border border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest shrink-0 mr-4">{col}</span>
                        <span className="text-[12px] font-black text-slate-700 uppercase text-right">
                          {customCell !== undefined ? customCell : formatCellValue(findValueByColumnName(row, col), col)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] shadow-xl border border-black/5 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="w-12 px-6 py-6 text-center">{enableSelection ? <button onClick={toggleSelectAll} className="text-emerald-600 mx-auto flex items-center justify-center">{allPageSelected ? <CheckSquare size={20}/> : somePageSelected ? <MinusSquare size={20}/> : <Square size={20} className="text-slate-200"/>}</button> : null}</th>
                {columns.map((col, idx) => <th key={idx} className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">{col}</th>)}
                <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-right">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedData.map((row, rowIdx) => {
                const rowId = getRowId(row, rowIdx);
                const isSelected = selectedIds?.includes(rowId);
                const status = String(row.estado || '');
                const isBlocked = status === 'Cobrado' || status === 'Pagado' || status === 'Saldo Pasado';

                return (
                  <tr key={rowId} className={`hover:bg-slate-50/50 transition-colors ${isSelected ? 'bg-emerald-50/30' : ''}`}>
                    <td className="px-6 py-5 text-center">
                      {enableSelection && <button onClick={() => toggleSelectRow(rowId)} className="text-emerald-600">{isSelected ? <CheckSquare size={20}/> : <Square size={20} className="text-slate-200"/>}</button>}
                    </td>
                    {columns.map((col, colIdx) => {
                      const customCell = renderCell ? renderCell(row, col) : undefined;
                      return (
                        <td key={colIdx} className="px-6 py-5 text-[12px] font-bold text-slate-600 uppercase">
                          {customCell !== undefined ? customCell : formatCellValue(findValueByColumnName(row, col), col)}
                        </td>
                      );
                    })}
                    <td className="px-6 py-5 text-right">
                      {status === 'Saldo Pasado' ? (
                        <div className="flex justify-end">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-700 shadow-sm">
                            <ArrowRightCircle size={12} /> SIGUIENTE BOLETA
                          </span>
                        </div>
                      ) : isBlocked ? (
                        <div className="flex justify-end">
                          <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
                            <CheckCircle2 size={12} /> FINALIZADO
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          {onEdit && <button onClick={() => onEdit(row)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all"><Edit size={16}/></button>}
                          {onDelete && <button onClick={() => onDelete(row)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16}/></button>}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      
      {filteredData.length > ROWS_PER_PAGE && (() => {
        const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
        const isFirst = currentPage <= 1;
        const isLast = currentPage >= totalPages;
        return (
          <div className="flex justify-center items-center gap-6 py-4">
            {!isFirst ? (
              <button onClick={() => handlePageChange(currentPage - 1)} className="p-4 bg-white rounded-2xl shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronLeft size={20}/></button>
            ) : <div className="w-[52px]" aria-hidden="true" />}
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Página {currentPage} de {totalPages}</span>
            {!isLast ? (
              <button onClick={() => handlePageChange(currentPage + 1)} className="p-4 bg-white rounded-2xl shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronRight size={20}/></button>
            ) : <div className="w-[52px]" aria-hidden="true" />}
          </div>
        );
      })()}
    </div>
  );
};

export default memo(GenericTable);
