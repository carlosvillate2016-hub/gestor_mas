import React, { useState, useMemo, memo, useCallback, useEffect } from 'react';
import { 
  Plus, Trash2, Edit, List, Calendar, FilterX, 
  ChevronRight, ChevronLeft, Search, X, CheckSquare, Square,
  MoreVertical, Tag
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
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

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
      'fechademodificacion': row.updated_at || row.created_at,
      'formadepago': row.condicion_pago || row.condicion,
      'detalle': row.descripcion || row.detalle,
      'costo': row.costo,
      'venta': row.precio_venta,
      'total': row.total,
      'importetotal': row.total,
      'fecha': row.fecha || row.created_at || row.updated_at,
      'estado': row.estado,
      'numero': row.numero || row.presupuesto_id,
      'cliente': row.cliente || row.nombre_comercial || row.razon_social,
      'telefono': row.cliente_tel || row.telefono,
      'localidad': row.cliente_localidad || row.localidad,
      'direccion': row.proveedor_direccion || row.direccion,
      'zona': row.zona,
      'comision': row.comision,
      'patente': row.patente,
      'empresa': row.empresa || row.razon_social,
      'email': row.email,
      'rol': row.rol,
      'porcentaje': row.porcentaje
    };

    if (manualMap[normalizedCol] !== undefined && manualMap[normalizedCol] !== null) return manualMap[normalizedCol];
    const keys = Object.keys(row);
    for (const key of keys) { if (normalize(key) === normalizedCol) return row[key]; }
    return '-';
  }, []);

  const filteredData = useMemo(() => {
    let result = Array.isArray(data) ? [...data] : [];
    if (showSearch && searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(row => Object.values(row).some(val => String(val).toLowerCase().includes(term)));
    }
    return result;
  }, [data, searchTerm, showSearch]);

  const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredData.slice(start, start + ROWS_PER_PAGE);
  }, [filteredData, currentPage]);

  const formatCellValue = useCallback((val: any, colName: string): any => {
    const lowerCol = colName.toLowerCase();
    
    // LIMPIEZA AGRESIVA DE FECHA: Solo DD/MM/YYYY
    if ((lowerCol.includes('fecha') || lowerCol.includes('modificacion') || lowerCol.includes('creacion')) && val && val !== '-') {
      try {
        // Si viene con hora o formatos extraños, extraemos solo la parte de la fecha YYYY-MM-DD
        const datePart = String(val).includes(' ') ? String(val).split(' ')[0] : (String(val).includes('T') ? String(val).split('T')[0] : String(val));
        const parts = datePart.split('-');
        if (parts.length === 3) {
          return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
        }
        // Si ya viene en formato DD/MM/YYYY pero con basura
        if (String(val).includes('/')) {
          const slashParts = String(val).split('/');
          if (slashParts.length >= 3) {
            const day = slashParts[0].slice(-2);
            const month = slashParts[1].padStart(2, '0');
            const year = slashParts[2].slice(0, 4);
            return `${day}/${month}/${year}`;
          }
        }
      } catch (e) { return val; }
    }
    
    if (lowerCol.includes('total') || lowerCol.includes('precio') || lowerCol.includes('costo') || lowerCol === 'venta') {
      return `$ ${Number(val).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
    }

    if (lowerCol === 'porcentaje') {
      return `${val}%`;
    }

    if (lowerCol === 'estado') {
      const colors: any = { 
        'Pagado': 'bg-emerald-100 text-emerald-700',
        'A Pagar': 'bg-amber-100 text-amber-700',
        'Pendiente': 'bg-slate-100 text-slate-600',
        'Anulado': 'bg-rose-100 text-rose-600',
        'Cobrado': 'bg-blue-100 text-blue-700',
        'Firmado': 'bg-purple-100 text-purple-700'
      };
      return <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${colors[val] || 'bg-gray-100 text-gray-500'}`}>{val}</span>;
    }
    return String(val);
  }, []);

  const toggleSelectRow = (id: any) => {
    if (!onSelectionChange) return;
    if (selectedIds?.includes(id)) onSelectionChange(selectedIds.filter(sid => sid !== id));
    else onSelectionChange([...(selectedIds || []), id]);
  };

  return (
    <div className="space-y-6 animate-m3-sheet max-w-[1200px] mx-auto w-full px-2 pb-20">
      
      {/* HEADER ANDROID 15 STYLE */}
      <div className="bg-white p-6 lg:px-10 lg:py-8 rounded-[2.5rem] shadow-xl flex flex-col gap-6 border border-black/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center shrink-0">
              <List size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight text-slate-800">{title}</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{filteredData.length} Registros</p>
            </div>
          </div>
          {onAdd && (
            <button onClick={onAdd} className="w-14 h-14 bg-emerald-600 text-white rounded-[1.5rem] flex items-center justify-center shadow-lg shadow-emerald-200 active:scale-90 transition-all">
                <Plus size={28} strokeWidth={3} />
            </button>
          )}
        </div>

        {/* FILTROS ORDENADOS PARA MÓVIL */}
        <div className="flex flex-col gap-4">
          {enableDateFilter && onDateChange && (
            <div className="space-y-2">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Filtrar por Fecha</label>
              <div className="relative">
                <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-600" size={20} />
                <input 
                  type="date" 
                  value={selectedDate || ""} 
                  onChange={(e) => onDateChange(e.target.value)}
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none text-slate-700 uppercase transition-all"
                />
              </div>
            </div>
          )}

          {showSearch && (
            <div className="space-y-2">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Buscador General</label>
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ESCRIBA PARA BUSCAR..."
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none text-slate-700 placeholder:text-slate-300 uppercase transition-all"
                />
              </div>
            </div>
          )}
        </div>
        
        {extraHeaderContent && (
          <div className="pt-4 border-t border-slate-50">
            {extraHeaderContent}
          </div>
        )}
      </div>

      {/* LIST CONTENT */}
      {isMobile ? (
        <div className="space-y-4">
          {paginatedData.map((row, idx) => {
            const rowId = getRowId(row, idx);
            const isSelected = selectedIds?.includes(rowId);
            return (
              <div key={rowId} className={`bg-white p-6 rounded-[2rem] shadow-md border-2 transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50/30' : 'border-transparent'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    {enableSelection && (
                      <button onClick={() => toggleSelectRow(rowId)} className="text-emerald-600">
                        {isSelected ? <CheckSquare size={22}/> : <Square size={22} className="text-slate-200"/>}
                      </button>
                    )}
                    <h3 className="font-black text-slate-800 uppercase text-sm leading-tight">
                      {findValueByColumnName(row, columns[0])}
                    </h3>
                  </div>
                  <div className="flex gap-2">
                    {onEdit && <button onClick={() => onEdit(row)} className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Edit size={18}/></button>}
                    {onDelete && <button onClick={() => onDelete(row)} className="p-3 bg-rose-50 text-rose-600 rounded-xl"><Trash2 size={18}/></button>}
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {columns.slice(1).map((col, cIdx) => (
                    <div key={cIdx} className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center gap-2">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{col}:</span>
                      <span className="text-[10px] font-bold text-slate-700">
                        {formatCellValue(findValueByColumnName(row, col), col)}
                      </span>
                    </div>
                  ))}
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
                <th className="w-12 px-6 py-6 text-center">
                   {enableSelection ? <div className="w-4 h-4 border-2 border-slate-200 rounded mx-auto" /> : null}
                </th>
                {columns.map((col, idx) => (
                  <th key={idx} className="px-6 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{col}</th>
                ))}
                <th className="px-6 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedData.map((row, rowIdx) => {
                const rowId = getRowId(row, rowIdx);
                const isSelected = selectedIds?.includes(rowId);
                return (
                  <tr key={rowId} className={`hover:bg-slate-50/50 transition-colors ${isSelected ? 'bg-emerald-50/30' : ''}`}>
                    <td className="px-6 py-5 text-center">
                      {enableSelection && (
                        <button onClick={() => toggleSelectRow(rowId)} className="text-emerald-600">
                           {isSelected ? <CheckSquare size={20}/> : <Square size={20} className="text-slate-200"/>}
                        </button>
                      )}
                    </td>
                    {columns.map((col, colIdx) => (
                      <td key={colIdx} className="px-6 py-5 text-[11px] font-bold text-slate-600 uppercase">
                         {formatCellValue(findValueByColumnName(row, col), col)}
                      </td>
                    ))}
                    <td className="px-6 py-5 text-right">
                      <div className="flex justify-end gap-2">
                        {onEdit && <button onClick={() => onEdit(row)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all"><Edit size={16}/></button>}
                        {onDelete && <button onClick={() => onDelete(row)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16}/></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-6 py-4">
          <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="p-4 bg-white rounded-2xl shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronLeft size={20}/></button>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Página {currentPage} de {totalPages}</span>
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} className="p-4 bg-white rounded-2xl shadow-md text-emerald-700 active:scale-90 transition-all"><ChevronRight size={20}/></button>
        </div>
      )}
    </div>
  );
};

export default memo(GenericTable);