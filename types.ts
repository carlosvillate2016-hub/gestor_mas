export enum ViewState {
  PANEL = 'PANEL',
  ESTADISTICAS = 'ESTADISTICAS',
  AGENTE = 'AGENTE',
  AGENTE_MANTENIMIENTO = 'AGENTE_MANTENIMIENTO',
  LIQUIDACION = 'LIQUIDACION',
  TRANSPORTISTA = 'TRANSPORTISTA',
  CLIENTES = 'CLIENTES',
  CLIENTES_MANTENIMIENTO = 'CLIENTES_MANTENIMIENTO',
  CLIENTES_SEGUIMIENTO = 'CLIENTES_SEGUIMIENTO',
  PROVEEDORES = 'PROVEEDORES',
  ARTICULOS = 'ARTICULOS',
  PEDIDOS = 'PEDIDOS',
  VENTAS = 'VENTAS',
  USUARIOS = 'USUARIOS',
  SQL = 'SQL',
  EMPRESA = 'EMPRESA',
  CAJA = 'CAJA'
}

export type ElementType = 'text' | 'image' | 'rectangle' | 'line';

export interface DesignElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  fontSize?: number;
  fontStyle?: 'normal' | 'bold' | 'italic';
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  align?: 'left' | 'center' | 'right';
  opacity?: number;
}