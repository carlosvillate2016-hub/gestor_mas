import React, { useState, useMemo, memo, useCallback, useEffect } from 'react';
import { 
  Plus, Trash2, Edit, List, Calendar, FilterX, 
  ChevronRight, ChevronLeft, Search, X, CheckSquare, Square,
  MoreVertical, Tag, CheckCircle2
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
  extraHeaderContent?: React.ReactNode;
  beforeDateContent?: React.ReactNode;
  afterAddContent?: React.ReactNode;
  enableSelection?: boolean;
  selectedIds?: any[];
  onSelectionChange?: (ids: any[]) => void;
}

const ROWS_PER_PAGE = 10;

const GenericTable: React.FC<GenericTableProps> = ({
  title, columns, data, onAdd, addButtonLabel, onEdit, onDelete,
  enableDateFilter = true, selectedDate, onDateChange, 
  showSearch = true, extraHeaderContent,
  beforeDateContent, afterAddContent,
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
      'direccion': row.proveedor_direccion || row.direccion || row.direccion_entrega,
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
    
    if (showSearch && searchTerm) {
      const term = searchTerm.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      result = result.filter(row => {
        const searchFields = [
          row.descripcion, row.razon_social, row.nombre_comercial,
          row.nombre, row.cliente, row.direccion, row.proveedor_direccion,
          row.localidad, row.empresa
        ];
        return searchFields.some(field => 
          field && String(field).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(term)
        ) || Object.values(row).some(val => 
          val && String(val).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(term)
        );
      });
    }

    return result.sort((a, b) => {
      const valA = String(findValueByColumnName(a, columns[0])).toUpperCase();
      const valB = String(findValueByColumnName(b, columns[0])).toUpperCase();
      return valA.localeCompare(valB, 'es', { sensitivity: 'base' });
    });
  }, [data, searchTerm, showSearch, columns, findValueByColumnName]);

  const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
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
    
    // REGLA ESTRICTA: Miles y 2 decimales para precios, costos y totales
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
        'A Pagar': 'bg-amber-100 text-amber-700',
        'Pago Parcial': 'bg-blue-100 text-blue-700',
        'Pendiente': 'bg-slate-100 text-slate-600',
        'Anulado': 'bg-rose-100 text-rose-600',
        'Cobrado': 'bg-blue-100 text-blue-700',
        'Firmado': 'bg-purple-100 text-purple-700',
        'Saldo Pasado': 'bg-indigo-100 text-indigo-700'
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
      <div className="bg-[#417646] p-4 lg:p-8 rounded-[2.5rem] shadow-2xl flex flex-col gap-4 border border-white/10 text-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 shrink-0">
              <List size={20} />
            </div>
            <h2 className="text-sm lg:text-base font-black uppercase tracking-tight truncate">{title}</h2>
          </div>
          
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 w-full md:w-auto">
            {beforeDateContent}
            
            {enableDateFilter && onDateChange && (
              <div className="relative flex-1 min-w-[130px] md:flex-none md:w-40">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-300" size={16} />
                <input 
                  type="date" 
                  value={selectedDate || ""} 
                  onChange={(e) => onDateChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-black/20 border border-white/10 rounded-xl font-black text-[10px] outline-none text-white uppercase"
                />
              </div>
            )}
            
            {onAdd && (
              <button 
                onClick={onAdd} 
                className="h-11 px-4 bg-white text-[#417646] rounded-xl flex items-center justify-center gap-2 shadow-xl active:scale-90 transition-all font-black text-[10px] uppercase tracking-widest shrink-0"
              >
                <Plus size={18} strokeWidth={3} />
                {addButtonLabel && <span className="hidden sm:inline">{addButtonLabel}</span>}
              </button>
            )}

            {afterAddContent}
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 border-t border-white/10 pt-4">
          {showSearch && (
            <div className="relative w-full md:flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300" size={18} />
              <input 
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="BUSCAR POR NOMBRE O DIRECCIÓN..."
                className="w-full pl-11 pr-4 py-2.5 bg-black/10 border border-white/5 rounded-xl font-black text-xs outline-none text-white placeholder:text-emerald-300/40 uppercase"
              />
            </div>
          )}
          {extraHeaderContent && (
            <div className="w-full md:w-auto shrink-0">
               {extraHeaderContent}
            </div>
          )}
        </div>
      </div>

      {isMobile ? (
        <div className="space-y-4">
          {paginatedData.map((row, idx) => {
            const rowId = getRowId(row, idx);
            const isSelected = selectedIds?.includes(rowId);
            const status = String(row.estado || '').toUpperCase();
            const isFinalized = status === 'PAGADO' || status === 'COBRADO';
            const isForwarded = status === 'SALDO PASADO';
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
                    {isForwarded ? (
                      <div className="px-4 py-2 bg-indigo-600 text-white rounded-2xl flex items-center gap-2 shadow-lg animate-m3-fade-in">
                        <span className="text-[9px] font-black uppercase tracking-widest">A BTA SIGUIENTE</span>
                      </div>
                    ) : isFinalized ? (
                      <div className="px-4 py-2 bg-emerald-600 text-white rounded-2xl flex items-center gap-2 shadow-lg animate-m3-fade-in">
                        <CheckCircle2 size={14} />
                        <span className="text-[9px] font-black uppercase tracking-widest">FINALIZADO</span>
                      </div>
                    ) : (
                      <>
                        {onEdit && <button onClick={() => onEdit(row)} className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Edit size={18}/></button>}
                        {onDelete && <button onClick={() => onDelete(row)} className="p-3 bg-rose-50 text-rose-600 rounded-xl"><Trash2 size={18}/></button>}
                      </>
                    )}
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
                <th className="px-6 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedData.map((row, rowIdx) => {
                const rowId = getRowId(row, rowIdx);
                const isSelected = selectedIds?.includes(rowId);
                const status = String(row.estado || '').toUpperCase();
                const isFinalized = status === 'PAGADO' || status === 'COBRADO';
                const isForwarded = status === 'SALDO PASADO';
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
                        {isForwarded ? (
                          <div className="px-6 py-2 bg-indigo-600 text-white rounded-[2rem] flex items-center gap-2 shadow-lg animate-m3-fade-in border border-indigo-500">
                            <span className="text-[10px] font-black uppercase tracking-widest">A BTA SIGUIENTE</span>
                          </div>
                        ) : isFinalized ? (
                          <div className="px-6 py-2 bg-emerald-600 text-white rounded-[2rem] flex items-center gap-2 shadow-lg animate-m3-fade-in border border-emerald-500">
                            <CheckCircle2 size={16} />
                            <span className="text-[10px] font-black uppercase tracking-widest">FINALIZADO</span>
                          </div>
                        ) : (
                          <>
                            {onEdit && <button onClick={() => onEdit(row)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all"><Edit size={16}/></button>}
                            {onDelete && <button onClick={() => onDelete(row)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16}/></button>}
                          </>
                        )}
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