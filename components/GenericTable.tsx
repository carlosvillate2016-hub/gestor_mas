import React, { useState, useMemo, memo, useCallback } from 'react';
import { 
  Plus, Trash2, Edit, List, Calendar, FilterX, 
  ChevronRight, ChevronLeft, Search, X, CheckSquare, Square
} from 'lucide-react';

interface GenericTableProps {
  title: string;
  columns: string[];
  data: any[];
  onAdd?: () => void;
  onEdit?: (item: any) => void;
  onDelete?: (item: any) => void;
  enableDateFilter?: boolean;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
  showSearch?: boolean;
  extraHeaderContent?: React.ReactNode;
  enableSelection?: boolean;
  selectedIds?: any[];
  onSelectionChange?: (ids: any[]) => void;
}

const ROWS_PER_PAGE = 10;

const GenericTable: React.FC<GenericTableProps> = ({
  title, columns, data, onAdd, onEdit, onDelete,
  enableDateFilter = true, selectedDate, onDateChange, 
  showSearch = true, extraHeaderContent,
  enableSelection = false, selectedIds = [], onSelectionChange
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  
  const getRowId = useCallback((row: any, index: number) => {
    return row.id || row.presupuesto_id || row.numero || `row-${index}`;
  }, []);

  const findValueByColumnName = useCallback((row: any, colName: string) => {
    if (!row) return '-';
    const normalize = (s: string) => s.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s_]/g, '');
    const normalizedCol = normalize(colName);
    
    if (normalizedCol === 'proveedor') return row.proveedor || row.razon_social || '-';
    if (normalizedCol === 'nombre') return row.razon_social || row.nombre || row.empresa || '-';
    if (normalizedCol === 'nombrecomercial') return row.nombre_comercial || row.razon_social || '-';
    if (normalizedCol === 'fechadecreacion') return row.created_at || row.fecha_creacion || '-';
    if (normalizedCol === 'fechademodificacion') return row.updated_at || row.created_at || '-';
    if (normalizedCol === 'formadepago') return row.condicion_pago || row.condicion || '-';
    if (normalizedCol === 'detalle') return row.descripcion || '-';
    if (normalizedCol === 'costo') return row.costo || 0;
    if (normalizedCol === 'venta') return row.precio_venta || 0;
    if (normalizedCol === 'zona') return row.zona || '-';
    if (normalizedCol === 'comision') return row.comision || '-';
    if (normalizedCol === 'telefono') return row.telefono || '-';
    if (normalizedCol === 'localidad') return row.localidad || '-';
    if (normalizedCol === 'direccion') return row.direccion || '-';
    if (normalizedCol === 'total') return row.total || 0;
    if (normalizedCol === 'fecha') return row.fecha || row.created_at || '-';
    if (normalizedCol === 'estado') return row.estado || '-';
    if (normalizedCol === 'numero' || normalizedCol === 'nro') return row.numero || row.id || '-';
    if (normalizedCol === 'cliente') return row.cliente || row.nombre_comercial || '-';

    const key = Object.keys(row).find(k => normalize(k) === normalizedCol);
    return (key !== undefined && row[key] !== null) ? row[key] : '-';
  }, []);

  const filteredData = useMemo(() => {
    let result = Array.isArray(data) ? [...data] : [];
    if (showSearch && searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(row => 
        Object.values(row).some(val => String(val).toLowerCase().includes(term))
      );
    }
    return result;
  }, [data, searchTerm, showSearch]);

  const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredData.slice(start, start + ROWS_PER_PAGE);
  }, [filteredData, currentPage]);

  const toggleSelectAll = () => {
    if (!onSelectionChange) return;
    if (selectedIds.length === paginatedData.length && paginatedData.length > 0) {
      onSelectionChange([]);
    } else {
      onSelectionChange(paginatedData.map((row, idx) => getRowId(row, idx)));
    }
  };

  const toggleSelectRow = (id: any) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter(sid => sid !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const formatCellValue = useCallback((val: any, colName: string): any => {
    const lowerCol = colName.toLowerCase();
    
    if ((lowerCol.includes('fecha') || lowerCol.includes('modificacion') || lowerCol.includes('creacion')) && val && val !== '-') {
      const parts = String(val).split('T')[0].split('-');
      return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : val;
    }

    if (lowerCol.includes('total') || lowerCol.includes('precio') || lowerCol.includes('costo') || lowerCol === 'venta') {
      return `$ ${Number(val).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
    }

    if (lowerCol === 'estado') {
      const colors: any = { 
        'Pagado': 'bg-emerald-100 text-emerald-700',
        'A Pagar': 'bg-amber-100 text-amber-700',
        'Pendiente': 'bg-slate-100 text-slate-600',
        'Anulado': 'bg-rose-100 text-rose-600'
      };
      return <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${colors[val] || 'bg-gray-100 text-gray-500'}`}>{val}</span>;
    }

    return <span className="font-bold text-slate-700 uppercase">{String(val)}</span>;
  }, []);

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6 animate-m3-sheet max-w-[1200px] mx-auto w-full px-2">
      
      <div className="bg-[#417646] p-4 lg:px-10 lg:py-6 rounded-[3rem] shadow-2xl flex flex-col md:flex-row items-center justify-between text-white border border-white/10 gap-4">
        <div className="flex items-center gap-6 w-full md:w-auto">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center border border-white/10 shrink-0">
            <List size={24} />
          </div>
          <div>
            <h2 className="text-sm lg:text-base font-black uppercase tracking-[0.1em] text-emerald-300">{title}</h2>
            <p className="text-[8px] font-black text-emerald-300/80 uppercase tracking-[0.2em] mt-0.5">{filteredData.length} REGISTROS</p>
          </div>
        </div>

        <div className="flex flex-1 items-center gap-4 w-full md:w-auto justify-end">
          {showSearch && (
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300" size={18} />
              <input 
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Búsqueda inteligente..."
                className="w-full pl-11 pr-4 py-3 bg-black/10 border border-white/5 rounded-2xl font-black text-[10px] outline-none text-white placeholder:text-emerald-300/50 uppercase"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-300 hover:text-white">
                  <X size={16} />
                </button>
              )}
            </div>
          )}

          {extraHeaderContent}
          
          {enableDateFilter && (
            <div className="flex items-center gap-3 bg-black/10 px-5 py-3 rounded-2xl border border-white/5">
               <Calendar size={16} className="text-emerald-300" />
               <input 
                  type="date" 
                  value={selectedDate || today}
                  onChange={(e) => onDateChange?.(e.target.value)}
                  className="bg-transparent border-none text-[10px] font-black outline-none text-white uppercase cursor-pointer"
               />
            </div>
          )}
          
          {onAdd && (
            <button onClick={onAdd} className="w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center border border-white/20 transition-all active:scale-90 shadow-lg shrink-0">
                <Plus size={24} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-[3rem] shadow-xl border border-black/5 overflow-hidden">
        <div className="hidden lg:block overflow-x-auto scrollbar-hide">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50">
                <th className="w-12 px-6 py-6 text-center">
                   {enableSelection ? (
                     <button onClick={toggleSelectAll} className="text-slate-300 hover:text-emerald-500 transition-colors">
                        {selectedIds.length === paginatedData.length && paginatedData.length > 0 ? <CheckSquare size={20} className="text-emerald-500" /> : <Square size={20} />}
                     </button>
                   ) : (
                     <div className="w-4 h-4 border-2 border-slate-200 rounded mx-auto" />
                   )}
                </th>
                {columns.map((col, idx) => (
                  <th key={idx} className="px-6 py-6 text-[10px] font-black text-slate-300 uppercase tracking-widest">{col}</th>
                ))}
                <th className="px-6 py-6 text-[10px] font-black text-slate-300 uppercase tracking-widest text-right">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedData.map((row, rowIdx) => {
                const rowId = getRowId(row, rowIdx);
                const isSelected = selectedIds.includes(rowId);
                return (
                  <tr key={rowId} className={`hover:bg-slate-50/50 transition-colors group ${isSelected ? 'bg-emerald-50/30' : ''}`}>
                    <td className="px-6 py-5 text-center">
                      {enableSelection ? (
                        <button onClick={() => toggleSelectRow(rowId)} className="text-slate-300 hover:text-emerald-500 transition-colors">
                           {isSelected ? <CheckSquare size={20} className="text-emerald-500" /> : <Square size={20} />}
                        </button>
                      ) : (
                        <div className="w-4 h-4 border-2 border-slate-200 rounded mx-auto group-hover:border-emerald-500 transition-colors" />
                      )}
                    </td>
                    {columns.map((col, colIdx) => (
                      <td key={colIdx} className="px-6 py-5 text-[11px]">
                         {formatCellValue(findValueByColumnName(row, col), col)}
                      </td>
                    ))}
                    <td className="px-6 py-5 text-right">
                      <div className="flex justify-end gap-2">
                        {onEdit && <button onClick={() => onEdit(row)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg shadow-sm border border-blue-100 active:scale-90 transition-transform"><Edit size={16}/></button>}
                        {onDelete && <button onClick={() => onDelete(row)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg shadow-sm border border-rose-100 active:scale-90 transition-transform"><Trash2 size={16}/></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:hidden px-4 py-4 space-y-3">
          {paginatedData.map((row, rowIdx) => {
            const rowId = getRowId(row, rowIdx);
            const isSelected = selectedIds.includes(rowId);
            return (
              <div key={rowId} className={`bg-gray-50 rounded-2xl p-4 border transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50/20' : 'border-gray-200'}`}>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3 flex-1">
                    {enableSelection && (
                      <button onClick={() => toggleSelectRow(rowId)} className="text-slate-300">
                        {isSelected ? <CheckSquare size={20} className="text-emerald-500" /> : <Square size={20} />}
                      </button>
                    )}
                    <div>
                      <h3 className="font-semibold text-sm text-gray-900">
                        {formatCellValue(findValueByColumnName(row, columns[0]), columns[0])}
                      </h3>
                      {columns[1] && (
                        <p className="text-xs text-gray-500 mt-1">
                          {formatCellValue(findValueByColumnName(row, columns[1]), columns[1])}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {onEdit && <button onClick={() => onEdit(row)} className="p-2 text-blue-500 hover:bg-white rounded-lg shadow-sm border border-blue-100"><Edit size={16}/></button>}
                    {onDelete && <button onClick={() => onDelete(row)} className="p-2 text-rose-500 hover:bg-white rounded-lg shadow-sm border border-rose-100"><Trash2 size={16}/></button>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {columns.slice(2).map((col, colIdx) => (
                    <div key={colIdx} className="flex justify-between">
                      <span className="text-gray-400 font-medium">{col}:</span>
                      <span className="text-gray-700 font-medium">
                        {formatCellValue(findValueByColumnName(row, col), col)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {filteredData.length === 0 && (
          <div className="py-24 text-center flex flex-col items-center opacity-20">
            <List size={64} className="mb-4" />
            <p className="text-xs font-black uppercase tracking-[0.3em]">No hay datos registrados</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-6 py-4">
          <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="p-4 bg-white rounded-[1.5rem] shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronLeft size={20}/></button>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Página {currentPage} de {totalPages}</span>
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} className="p-4 bg-white rounded-[1.5rem] shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronRight size={20}/></button>
        </div>
      )}
    </div>
  );
};

export default memo(GenericTable);