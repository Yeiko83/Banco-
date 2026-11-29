/**
 * ERP Fundación Gran Amigo – FASE 1 (Prototipo interactivo, datos en memoria)
 * ---------------------------------------------------------------------------
 * Interfaz estilo SAP Fiori: Shell Bar + navegación lateral por módulos.
 * Módulos operativos: Dashboard (BI), Beneficiarios (CRM Social),
 * Donantes y Recaudo (SD), Inventario (MM).
 * Módulos en vista previa: Finanzas (FI/CO) y Talento Humano (HCM).
 *
 * Integraciones entre módulos (como en un ERP real):
 *  - Donación en especie  -> genera ENTRADA de inventario automáticamente.
 *  - Donación en dinero   -> se registra como INGRESO del proyecto (FI/CO).
 *  - Entrega a beneficiario -> SALIDA de inventario + atención en su historial.
 *  - Compra de inventario -> EGRESO imputado al centro de costo del proyecto.
 */
import React, { useMemo, useState, useEffect } from 'react'
import {
  LayoutDashboard, Users, HeartHandshake, Package, Landmark, UserCog, Bell, Search,
  Plus, X, AlertTriangle, TrendingUp, Wallet, FileText, Printer, ArrowDownCircle,
  ArrowUpCircle, Menu, ChevronRight, Gift, CheckCircle2, Clock, HandHeart,
  CalendarClock, Building2, User, ClipboardList, Eye, Boxes, Target, Info,
} from 'lucide-react'

/* ============================== Utilidades ============================== */
const hoyISO = () => new Date().toISOString().slice(0, 10)
const fechaRel = (dias) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}
const fmtCOP = (n) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0)
const fmtNum = (n) => new Intl.NumberFormat('es-CO').format(n || 0)
const fmtFecha = (iso) =>
  iso ? new Date(iso + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const diasHasta = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(hoyISO() + 'T00:00:00')) / 86400000)
const edad = (iso) => {
  const n = new Date(iso + 'T00:00:00'), h = new Date()
  let e = h.getFullYear() - n.getFullYear()
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) e--
  return e
}
const sigId = (prefijo, lista, ancho = 4) => {
  const max = lista.reduce((m, x) => Math.max(m, parseInt(String(x.id).split('-').pop(), 10) || 0), 0)
  return `${prefijo}-${String(max + 1).padStart(ancho, '0')}`
}
const cx = (...c) => c.filter(Boolean).join(' ')

/* ============================ Datos de prueba ============================ */
const FUNDACION = {
  nombre: 'Fundación Gran Amigo',
  nit: '900.000.000-0', // NIT de ejemplo – reemplazar por el real
  ciudad: 'Bogotá D.C.',
  web: 'www.fundaciongranamigo.org',
  representante: 'Representante Legal',
  revisorFiscal: 'Revisor(a) Fiscal',
}

const PROGRAMAS = [
  { id: 'PRG-01', nombre: 'Nutrición Infantil "Pancita Feliz"', color: 'bg-marca-500' },
  { id: 'PRG-02', nombre: 'Salud Comunitaria', color: 'bg-emerald-500' },
  { id: 'PRG-03', nombre: 'Educación y Refuerzo Escolar', color: 'bg-violet-500' },
  { id: 'PRG-04', nombre: 'Adulto Mayor "Años Dorados"', color: 'bg-calido-500' },
]

const PROYECTOS_INI = [
  { id: 'PRY-01', programaId: 'PRG-01', nombre: 'Comedor Comunitario Ciudad Bolívar', centroCosto: 'CC-110', presupuesto: 180000000, responsable: 'Laura Méndez' },
  { id: 'PRY-02', programaId: 'PRG-02', nombre: 'Brigadas de Salud 2026', centroCosto: 'CC-120', presupuesto: 120000000, responsable: 'Dr. Andrés Rojas' },
  { id: 'PRY-03', programaId: 'PRG-03', nombre: 'Aulas de Refuerzo Usme', centroCosto: 'CC-130', presupuesto: 95000000, responsable: 'Carolina Pérez' },
  { id: 'PRY-04', programaId: 'PRG-04', nombre: 'Hogar de Día Años Dorados', centroCosto: 'CC-140', presupuesto: 80000000, responsable: 'Jorge Castaño' },
  { id: 'PRY-90', programaId: null, nombre: 'Administración y Gestión', centroCosto: 'CC-900', presupuesto: 60000000, responsable: 'Dirección Ejecutiva' },
]

const SALDO_INICIAL = 250000000 // saldo en bancos al inicio de la vigencia

const EGRESOS_INI = [
  { id: 'EGR-0001', fecha: fechaRel(-160), proyectoId: 'PRY-01', concepto: 'Compra de mercados mensuales', proveedor: 'Distribuidora La Cosecha S.A.S.', monto: 68000000 },
  { id: 'EGR-0002', fecha: fechaRel(-95), proyectoId: 'PRY-01', concepto: 'Nómina cocineras y logística', proveedor: 'Nómina interna', monto: 52000000 },
  { id: 'EGR-0003', fecha: fechaRel(-120), proyectoId: 'PRY-02', concepto: 'Medicamentos y equipos', proveedor: 'Droguería Salud Total', monto: 41000000 },
  { id: 'EGR-0004', fecha: fechaRel(-40), proyectoId: 'PRY-02', concepto: 'Honorarios personal médico', proveedor: 'Honorarios', monto: 29000000 },
  { id: 'EGR-0005', fecha: fechaRel(-70), proyectoId: 'PRY-03', concepto: 'Útiles y material didáctico', proveedor: 'Papelería Panamericana', monto: 22000000 },
  { id: 'EGR-0006', fecha: fechaRel(-30), proyectoId: 'PRY-03', concepto: 'Tutores de refuerzo escolar', proveedor: 'Honorarios', monto: 18000000 },
  { id: 'EGR-0007', fecha: fechaRel(-150), proyectoId: 'PRY-04', concepto: 'Adecuación sede Hogar de Día', proveedor: 'Construcciones Andinas', monto: 46000000 },
  { id: 'EGR-0008', fecha: fechaRel(-20), proyectoId: 'PRY-04', concepto: 'Alimentación y transporte', proveedor: 'Varios', monto: 29000000 },
  { id: 'EGR-0009', fecha: fechaRel(-60), proyectoId: 'PRY-90', concepto: 'Arriendo, servicios y software', proveedor: 'Varios', monto: 35000000 },
]

const ARTICULOS_INI = [
  { id: 'ART-0001', nombre: 'Arroz blanco', categoria: 'Alimentos', unidad: 'kg', stock: 420, stockMinimo: 150, valorUnitario: 4200, bodega: 'Bodega Central', vence: fechaRel(240) },
  { id: 'ART-0002', nombre: 'Leche en polvo', categoria: 'Alimentos', unidad: 'kg', stock: 38, stockMinimo: 60, valorUnitario: 28500, bodega: 'Bodega Central', vence: fechaRel(45) },
  { id: 'ART-0003', nombre: 'Aceite vegetal', categoria: 'Alimentos', unidad: 'L', stock: 160, stockMinimo: 80, valorUnitario: 9800, bodega: 'Bodega Central', vence: fechaRel(300) },
  { id: 'ART-0004', nombre: 'Fríjol cargamanto', categoria: 'Alimentos', unidad: 'kg', stock: 95, stockMinimo: 100, valorUnitario: 8900, bodega: 'Bodega Central', vence: fechaRel(180) },
  { id: 'ART-0005', nombre: 'Acetaminofén 500 mg', categoria: 'Medicamentos', unidad: 'caja', stock: 120, stockMinimo: 40, valorUnitario: 6500, bodega: 'Farmacia', vence: fechaRel(25) },
  { id: 'ART-0006', nombre: 'Suero de rehidratación oral', categoria: 'Medicamentos', unidad: 'sobre', stock: 18, stockMinimo: 50, valorUnitario: 2300, bodega: 'Farmacia', vence: fechaRel(400) },
  { id: 'ART-0007', nombre: 'Kit de aseo personal', categoria: 'Insumos', unidad: 'und', stock: 210, stockMinimo: 80, valorUnitario: 18000, bodega: 'Bodega Central', vence: null },
  { id: 'ART-0008', nombre: 'Pañales para adulto', categoria: 'Insumos', unidad: 'paquete', stock: 64, stockMinimo: 30, valorUnitario: 42000, bodega: 'Sede Años Dorados', vence: null },
  { id: 'ART-0009', nombre: 'Cuadernos 100 hojas', categoria: 'Útiles escolares', unidad: 'und', stock: 540, stockMinimo: 200, valorUnitario: 3500, bodega: 'Bodega Central', vence: null },
  { id: 'ART-0010', nombre: 'Ropa infantil (prendas)', categoria: 'Ropa', unidad: 'prenda', stock: 310, stockMinimo: 100, valorUnitario: 15000, bodega: 'Ropero Solidario', vence: null },
]

const DONANTES_INI = [
  { id: 'DNT-0001', nombre: 'Supermercados El Ahorro S.A.S.', tipoPersona: 'Jurídica', documento: 'NIT 860.512.334-1', frecuencia: 'Recurrente', email: 'rse@elahorro.com.co', telefono: '601 744 2200', ciudad: 'Bogotá' },
  { id: 'DNT-0002', nombre: 'María Fernanda Ospina', tipoPersona: 'Natural', documento: 'CC 52.874.120', frecuencia: 'Recurrente', email: 'mfospina@correo.com', telefono: '310 555 0192', ciudad: 'Bogotá' },
  { id: 'DNT-0003', nombre: 'Laboratorios Vida Sana Ltda.', tipoPersona: 'Jurídica', documento: 'NIT 830.221.987-4', frecuencia: 'Esporádico', email: 'donaciones@vidasana.co', telefono: '604 322 1100', ciudad: 'Medellín' },
  { id: 'DNT-0004', nombre: 'Fundación Bolívar Social', tipoPersona: 'Jurídica', documento: 'NIT 900.118.763-2', frecuencia: 'Recurrente', email: 'alianzas@bolivarsocial.org', telefono: '601 600 9000', ciudad: 'Bogotá' },
  { id: 'DNT-0005', nombre: 'Carlos Andrés Gómez', tipoPersona: 'Natural', documento: 'CC 79.455.870', frecuencia: 'Esporádico', email: 'cagomez@correo.com', telefono: '315 222 8841', ciudad: 'Cali' },
  { id: 'DNT-0006', nombre: 'Editorial Letras Unidas', tipoPersona: 'Jurídica', documento: 'NIT 811.045.672-8', frecuencia: 'Esporádico', email: 'contacto@letrasunidas.co', telefono: '601 412 7788', ciudad: 'Bogotá' },
  { id: 'DNT-0007', nombre: 'Ana Lucía Restrepo', tipoPersona: 'Natural', documento: 'CC 43.998.217', frecuencia: 'Recurrente', email: 'alrestrepo@correo.com', telefono: '300 418 6630', ciudad: 'Medellín' },
]

const CAMPANAS = [
  { id: 'CMP-01', nombre: 'Navidad Solidaria 2026', meta: 120000000 },
  { id: 'CMP-02', nombre: 'Nutrir es Amar', meta: 90000000 },
  { id: 'CMP-03', nombre: 'Regreso a Clases', meta: 40000000 },
  { id: 'CMP-00', nombre: 'Sin campaña (aporte general)', meta: 0 },
]

const DONACIONES_INI = [
  { id: 'DON-0001', fecha: fechaRel(-168), donanteId: 'DNT-0004', tipo: 'Dinero', monto: 45000000, medioPago: 'Transferencia', proyectoId: 'PRY-01', campanaId: 'CMP-02', certificado: true },
  { id: 'DON-0002', fecha: fechaRel(-140), donanteId: 'DNT-0002', tipo: 'Dinero', monto: 1500000, medioPago: 'PSE', proyectoId: 'PRY-03', campanaId: 'CMP-00', certificado: true },
  { id: 'DON-0003', fecha: fechaRel(-131), donanteId: 'DNT-0001', tipo: 'Especie', monto: 3150000, articuloId: 'ART-0001', cantidad: 750, proyectoId: 'PRY-01', campanaId: 'CMP-02', certificado: true },
  { id: 'DON-0004', fecha: fechaRel(-110), donanteId: 'DNT-0003', tipo: 'Especie', monto: 1300000, articuloId: 'ART-0005', cantidad: 200, proyectoId: 'PRY-02', campanaId: 'CMP-00', certificado: true },
  { id: 'DON-0005', fecha: fechaRel(-98), donanteId: 'DNT-0004', tipo: 'Dinero', monto: 38000000, medioPago: 'Transferencia', proyectoId: 'PRY-02', campanaId: 'CMP-00', certificado: true },
  { id: 'DON-0006', fecha: fechaRel(-80), donanteId: 'DNT-0006', tipo: 'Especie', monto: 2450000, articuloId: 'ART-0009', cantidad: 700, proyectoId: 'PRY-03', campanaId: 'CMP-03', certificado: false },
  { id: 'DON-0007', fecha: fechaRel(-66), donanteId: 'DNT-0007', tipo: 'Dinero', monto: 2000000, medioPago: 'Tarjeta crédito', proyectoId: 'PRY-04', campanaId: 'CMP-00', certificado: true },
  { id: 'DON-0008', fecha: fechaRel(-52), donanteId: 'DNT-0005', tipo: 'Dinero', monto: 5000000, medioPago: 'PSE', proyectoId: 'PRY-03', campanaId: 'CMP-03', certificado: false },
  { id: 'DON-0009', fecha: fechaRel(-35), donanteId: 'DNT-0001', tipo: 'Dinero', monto: 30000000, medioPago: 'Transferencia', proyectoId: 'PRY-01', campanaId: 'CMP-02', certificado: true },
  { id: 'DON-0010', fecha: fechaRel(-21), donanteId: 'DNT-0002', tipo: 'Dinero', monto: 1500000, medioPago: 'PSE', proyectoId: 'PRY-90', campanaId: 'CMP-00', certificado: false },
  { id: 'DON-0011', fecha: fechaRel(-12), donanteId: 'DNT-0004', tipo: 'Dinero', monto: 40000000, medioPago: 'Transferencia', proyectoId: 'PRY-04', campanaId: 'CMP-01', certificado: false },
  { id: 'DON-0012', fecha: fechaRel(-6), donanteId: 'DNT-0007', tipo: 'Especie', monto: 2250000, articuloId: 'ART-0010', cantidad: 150, proyectoId: 'PRY-01', campanaId: 'CMP-01', certificado: false },
  { id: 'DON-0013', fecha: fechaRel(-3), donanteId: 'DNT-0005', tipo: 'Dinero', monto: 8000000, medioPago: 'Efectivo', proyectoId: 'PRY-02', campanaId: 'CMP-01', certificado: false },
]

const BENEFICIARIOS_INI = [
  { id: 'BEN-0001', nombres: 'Valentina', apellidos: 'Torres Gil', tipoDoc: 'RC', documento: '1.023.456.789', nacimiento: '2019-03-14', genero: 'F', telefono: '311 402 1188', barrio: 'Lucero Alto', localidad: 'Ciudad Bolívar', programaId: 'PRG-01', estado: 'Activo', vulnerabilidad: 'Alta', ingreso: fechaRel(-300),
    historial: [ { fecha: fechaRel(-300), tipo: 'Ingreso', descripcion: 'Valoración nutricional inicial: desnutrición leve.', responsable: 'Laura Méndez' }, { fecha: fechaRel(-30), tipo: 'Seguimiento', descripcion: 'Control de peso y talla: mejora del 8%.', responsable: 'Laura Méndez' } ] },
  { id: 'BEN-0002', nombres: 'Samuel', apellidos: 'Rincón Patiño', tipoDoc: 'TI', documento: '1.031.778.002', nacimiento: '2013-08-02', genero: 'M', telefono: '320 118 4471', barrio: 'Juan Rey', localidad: 'San Cristóbal', programaId: 'PRG-03', estado: 'Activo', vulnerabilidad: 'Media', ingreso: fechaRel(-210),
    historial: [ { fecha: fechaRel(-210), tipo: 'Ingreso', descripcion: 'Inscripción a refuerzo de matemáticas.', responsable: 'Carolina Pérez' } ] },
  { id: 'BEN-0003', nombres: 'Rosa Elena', apellidos: 'Martínez de Pardo', tipoDoc: 'CC', documento: '20.334.871', nacimiento: '1948-11-21', genero: 'F', telefono: '601 765 3321', barrio: 'Santa Librada', localidad: 'Usme', programaId: 'PRG-04', estado: 'Activo', vulnerabilidad: 'Alta', ingreso: fechaRel(-400),
    historial: [ { fecha: fechaRel(-400), tipo: 'Ingreso', descripcion: 'Vinculación al Hogar de Día.', responsable: 'Jorge Castaño' }, { fecha: fechaRel(-15), tipo: 'Entrega de ayuda', descripcion: 'Entrega: 2 paquete de Pañales para adulto.', responsable: 'Jorge Castaño' } ] },
  { id: 'BEN-0004', nombres: 'Juan David', apellidos: 'Castro Mora', tipoDoc: 'CC', documento: '1.012.665.430', nacimiento: '1990-01-09', genero: 'M', telefono: '301 778 2209', barrio: 'Paraíso', localidad: 'Ciudad Bolívar', programaId: 'PRG-02', estado: 'Activo', vulnerabilidad: 'Media', ingreso: fechaRel(-90),
    historial: [ { fecha: fechaRel(-90), tipo: 'Atención', descripcion: 'Consulta medicina general en brigada.', responsable: 'Dr. Andrés Rojas' } ] },
  { id: 'BEN-0005', nombres: 'Isabella', apellidos: 'Gutiérrez León', tipoDoc: 'RC', documento: '1.025.118.732', nacimiento: '2020-06-30', genero: 'F', telefono: '312 909 4410', barrio: 'Arborizadora Alta', localidad: 'Ciudad Bolívar', programaId: 'PRG-01', estado: 'Activo', vulnerabilidad: 'Alta', ingreso: fechaRel(-150), historial: [] },
  { id: 'BEN-0006', nombres: 'Luis Alberto', apellidos: 'Pineda Ruiz', tipoDoc: 'CC', documento: '17.221.904', nacimiento: '1951-04-17', genero: 'M', telefono: '601 762 0098', barrio: 'La Aurora', localidad: 'Usme', programaId: 'PRG-04', estado: 'Activo', vulnerabilidad: 'Media', ingreso: fechaRel(-260), historial: [] },
  { id: 'BEN-0007', nombres: 'Mariana', apellidos: 'Quintero Silva', tipoDoc: 'TI', documento: '1.030.442.871', nacimiento: '2012-10-05', genero: 'F', telefono: '317 450 1123', barrio: 'Danubio', localidad: 'Usme', programaId: 'PRG-03', estado: 'Activo', vulnerabilidad: 'Baja', ingreso: fechaRel(-60), historial: [] },
  { id: 'BEN-0008', nombres: 'Kevin Andrés', apellidos: 'Salazar Ortiz', tipoDoc: 'RC', documento: '1.026.890.114', nacimiento: '2018-12-12', genero: 'M', telefono: '314 663 7720', barrio: 'Potosí', localidad: 'Ciudad Bolívar', programaId: 'PRG-01', estado: 'Egresado', vulnerabilidad: 'Media', ingreso: fechaRel(-500), historial: [] },
  { id: 'BEN-0009', nombres: 'Gloria Inés', apellidos: 'Herrera Vargas', tipoDoc: 'CC', documento: '39.882.115', nacimiento: '1975-07-28', genero: 'F', telefono: '318 220 5567', barrio: 'Bosa Centro', localidad: 'Bosa', programaId: 'PRG-02', estado: 'Activo', vulnerabilidad: 'Alta', ingreso: fechaRel(-45), historial: [] },
  { id: 'BEN-0010', nombres: 'Tomás', apellidos: 'Barrera Núñez', tipoDoc: 'TI', documento: '1.032.554.009', nacimiento: '2014-02-19', genero: 'M', telefono: '305 881 3390', barrio: 'Lucero Bajo', localidad: 'Ciudad Bolívar', programaId: 'PRG-03', estado: 'En espera', vulnerabilidad: 'Media', ingreso: fechaRel(-5), historial: [] },
]

const MOVIMIENTOS_INI = [
  { id: 'MOV-0001', fecha: fechaRel(-131), tipo: 'Entrada', motivo: 'Donación', articuloId: 'ART-0001', cantidad: 750, referencia: 'DON-0003', proyectoId: 'PRY-01' },
  { id: 'MOV-0002', fecha: fechaRel(-110), tipo: 'Entrada', motivo: 'Donación', articuloId: 'ART-0005', cantidad: 200, referencia: 'DON-0004', proyectoId: 'PRY-02' },
  { id: 'MOV-0003', fecha: fechaRel(-80), tipo: 'Entrada', motivo: 'Donación', articuloId: 'ART-0009', cantidad: 700, referencia: 'DON-0006', proyectoId: 'PRY-03' },
  { id: 'MOV-0004', fecha: fechaRel(-40), tipo: 'Salida', motivo: 'Entrega a beneficiario', articuloId: 'ART-0001', cantidad: 330, referencia: 'Jornada comedor', proyectoId: 'PRY-01' },
  { id: 'MOV-0005', fecha: fechaRel(-15), tipo: 'Salida', motivo: 'Entrega a beneficiario', articuloId: 'ART-0008', cantidad: 2, referencia: 'BEN-0003', beneficiarioId: 'BEN-0003', proyectoId: 'PRY-04' },
  { id: 'MOV-0006', fecha: fechaRel(-6), tipo: 'Entrada', motivo: 'Donación', articuloId: 'ART-0010', cantidad: 150, referencia: 'DON-0012', proyectoId: 'PRY-01' },
]

const PERSONAL = [
  { id: 'EMP-001', nombre: 'Laura Méndez', tipo: 'Empleado', cargo: 'Nutricionista', proyectoId: 'PRY-01', horasMes: 160, turno: 'L–V 7:00–15:00' },
  { id: 'EMP-002', nombre: 'Andrés Rojas', tipo: 'Empleado', cargo: 'Médico coordinador', proyectoId: 'PRY-02', horasMes: 120, turno: 'L–S 8:00–14:00' },
  { id: 'EMP-003', nombre: 'Carolina Pérez', tipo: 'Empleado', cargo: 'Coordinadora pedagógica', proyectoId: 'PRY-03', horasMes: 160, turno: 'L–V 13:00–21:00' },
  { id: 'VOL-001', nombre: 'Daniel Herrera', tipo: 'Voluntario', cargo: 'Apoyo logístico bodega', proyectoId: 'PRY-01', horasMes: 24, turno: 'Sábados 8:00–14:00' },
  { id: 'VOL-002', nombre: 'Paula Jiménez', tipo: 'Voluntario', cargo: 'Tutora de lectura', proyectoId: 'PRY-03', horasMes: 16, turno: 'Mar y Jue 15:00–17:00' },
  { id: 'VOL-003', nombre: 'Sergio Lozano', tipo: 'Voluntario', cargo: 'Acompañante adulto mayor', proyectoId: 'PRY-04', horasMes: 20, turno: 'Miércoles 9:00–14:00' },
  { id: 'VOL-004', nombre: 'Natalia Ruiz', tipo: 'Voluntario', cargo: 'Enfermería en brigadas', proyectoId: 'PRY-02', horasMes: 12, turno: 'Domingos 7:00–13:00' },
]

/* ============================ Componentes UI ============================ */
function Tarjeta({ titulo, accion, children, className = '' }) {
  return (
    <section className={cx('bg-white rounded-xl shadow-tarjeta', className)}>
      {titulo && (
        <header className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
          <h3 className="font-semibold text-slate-700">{titulo}</h3>
          {accion}
        </header>
      )}
      <div className="px-5 pb-5 pt-2">{children}</div>
    </section>
  )
}

const TONOS = {
  azul: 'bg-marca-50 text-marca-700 ring-marca-200',
  verde: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rojo: 'bg-red-50 text-red-700 ring-red-200',
  ambar: 'bg-amber-50 text-amber-800 ring-amber-200',
  gris: 'bg-slate-100 text-slate-600 ring-slate-200',
  violeta: 'bg-violet-50 text-violet-700 ring-violet-200',
}
function Etiqueta({ tono = 'gris', children }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', TONOS[tono])}>{children}</span>
}

function Boton({ variante = 'primario', icono: Icono, children, className = '', ...props }) {
  const estilos = {
    primario: 'bg-marca-500 text-white hover:bg-marca-600 shadow-sm',
    secundario: 'bg-white text-marca-600 ring-1 ring-inset ring-marca-200 hover:bg-marca-50',
    calido: 'bg-calido-500 text-white hover:bg-calido-600 shadow-sm',
    fantasma: 'text-slate-600 hover:bg-slate-100',
  }
  return (
    <button type="button" className={cx('inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed', estilos[variante], className)} {...props}>
      {Icono && <Icono size={16} />}
      {children}
    </button>
  )
}

function Modal({ abierto, titulo, onCerrar, children, ancho = 'max-w-2xl' }) {
  useEffect(() => {
    if (!abierto) return
    const fn = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/40 p-3 sm:p-6 overflow-y-auto" onMouseDown={onCerrar}>
      <div className={cx('w-full bg-white rounded-xl shadow-2xl my-4', ancho)} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="font-semibold text-slate-800">{titulo}</h2>
          <button onClick={onCerrar} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Cerrar"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

function Campo({ etiqueta, requerido, error, children, className = '' }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{etiqueta}{requerido && <span className="text-red-500"> *</span>}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}
const claseInput = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-marca-500 focus:ring-2 focus:ring-marca-100'

function Barra({ valor, max, color = 'bg-marca-500' }) {
  const pct = max > 0 ? Math.min(100, (valor / max) * 100) : 0
  return (
    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
      <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

function KPI({ titulo, valor, detalle, icono: Icono, tono = 'azul' }) {
  const fondo = { azul: 'bg-marca-50 text-marca-600', verde: 'bg-emerald-50 text-emerald-600', calido: 'bg-calido-50 text-calido-600', rojo: 'bg-red-50 text-red-600' }[tono]
  return (
    <div className="bg-white rounded-xl shadow-tarjeta p-4 flex items-start gap-3">
      <div className={cx('rounded-lg p-2.5', fondo)}><Icono size={22} /></div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{titulo}</p>
        <p className="mt-0.5 text-2xl font-bold text-slate-800 truncate">{valor}</p>
        {detalle && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
      </div>
    </div>
  )
}

function Tabla({ columnas, filas, vacio = 'Sin registros', onFila }) {
  return (
    <div className="overflow-x-auto -mx-5">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-y border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wide text-slate-500">
            {columnas.map((c) => <th key={c.clave} className={cx('px-5 py-2.5 font-semibold whitespace-nowrap', c.derecha && 'text-right')}>{c.titulo}</th>)}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 && <tr><td colSpan={columnas.length} className="px-5 py-10 text-center text-slate-400">{vacio}</td></tr>}
          {filas.map((f, i) => (
            <tr key={f.id || i} onClick={onFila ? () => onFila(f) : undefined} className={cx('border-b border-slate-100 last:border-0', onFila && 'cursor-pointer hover:bg-marca-50/50')}>
              {columnas.map((c) => <td key={c.clave} className={cx('px-5 py-3 align-middle', c.derecha && 'text-right tabular-nums', c.nowrap !== false && 'whitespace-nowrap')}>{c.render ? c.render(f) : f[c.clave]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Buscador({ valor, onCambio, placeholder }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input value={valor} onChange={(e) => onCambio(e.target.value)} placeholder={placeholder} className={cx(claseInput, 'pl-9')} />
    </div>
  )
}

function Pestanas({ opciones, activa, onCambio }) {
  return (
    <div className="flex gap-1 border-b border-slate-200 mb-4 overflow-x-auto">
      {opciones.map((o) => (
        <button key={o.id} onClick={() => onCambio(o.id)} className={cx('px-4 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition', activa === o.id ? 'border-marca-500 text-marca-600' : 'border-transparent text-slate-500 hover:text-slate-700')}>
          {o.titulo}{o.conteo != null && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">{o.conteo}</span>}
        </button>
      ))}
    </div>
  )
}

function EncabezadoPagina({ titulo, subtitulo, acciones }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}

/* =============================== Módulos =============================== */
const MODULOS = [
  { id: 'dashboard', titulo: 'Dashboard Ejecutivo', corto: 'BI', icono: LayoutDashboard },
  { id: 'beneficiarios', titulo: 'Beneficiarios y Programas', corto: 'CRM Social', icono: Users },
  { id: 'donaciones', titulo: 'Donantes y Recaudo', corto: 'SD', icono: HeartHandshake },
  { id: 'inventario', titulo: 'Inventario y Logística', corto: 'MM', icono: Package },
  { id: 'finanzas', titulo: 'Finanzas por Proyectos', corto: 'FI/CO', icono: Landmark },
  { id: 'talento', titulo: 'Talento Humano y Voluntariado', corto: 'HCM', icono: UserCog },
]

/* ------------------------------- Dashboard ------------------------------- */
function Dashboard({ datos, kpis, alertas, irA }) {
  const { donaciones, beneficiarios, proyectos } = datos

  // Recaudo de los últimos 6 meses (dinero + especie valorizada)
  const meses = useMemo(() => {
    const res = []
    const h = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(h.getFullYear(), h.getMonth() - i, 1)
      const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const delMes = donaciones.filter((x) => x.fecha.startsWith(clave))
      res.push({
        clave,
        etiqueta: d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', ''),
        dinero: delMes.filter((x) => x.tipo === 'Dinero').reduce((s, x) => s + x.monto, 0),
        especie: delMes.filter((x) => x.tipo === 'Especie').reduce((s, x) => s + x.monto, 0),
      })
    }
    return res
  }, [donaciones])
  const maxMes = Math.max(1, ...meses.map((m) => m.dinero + m.especie))

  const porPrograma = PROGRAMAS.map((p) => ({ ...p, total: beneficiarios.filter((b) => b.programaId === p.id && b.estado === 'Activo').length }))
  const maxProg = Math.max(1, ...porPrograma.map((p) => p.total))

  return (
    <div>
      <EncabezadoPagina titulo="Dashboard Ejecutivo" subtitulo={`Indicadores en tiempo real · Corte ${fmtFecha(hoyISO())}`} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <KPI titulo="Fondos disponibles" valor={fmtCOP(kpis.fondos)} detalle="Saldo bancos tras ingresos y egresos" icono={Wallet} />
        <KPI titulo="Beneficiarios activos" valor={fmtNum(kpis.activos)} detalle={`${kpis.atencionesMes} atenciones en los últimos 30 días`} icono={Users} tono="verde" />
        <KPI titulo="Recaudo últimos 30 días" valor={fmtCOP(kpis.recaudo30)} detalle={`${kpis.donantesActivos} donantes registrados`} icono={HandHeart} tono="calido" />
        <KPI titulo="Ejecución presupuestal" valor={`${kpis.ejecucion.toFixed(1)} %`} detalle={`${fmtCOP(kpis.egresos)} de ${fmtCOP(kpis.presupuesto)}`} icono={Target} tono={kpis.ejecucion > 85 ? 'rojo' : 'azul'} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Tarjeta titulo="Recaudo mensual (últimos 6 meses)" className="xl:col-span-2"
          accion={<div className="flex gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-marca-500" />Dinero</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-calido-500" />Especie</span></div>}>
          <div className="flex h-56 items-end gap-3 sm:gap-6 pt-6">
            {meses.map((m) => {
              const total = m.dinero + m.especie
              return (
                <div key={m.clave} className="group flex min-w-0 flex-1 flex-col items-center gap-2 h-full justify-end">
                  <span className="max-w-full truncate text-[11px] font-medium text-slate-500 opacity-0 group-hover:opacity-100 transition tabular-nums">{fmtCOP(total)}</span>
                  <div className="flex w-full max-w-[56px] flex-col-reverse rounded-t-md overflow-hidden bg-slate-100" style={{ height: `${Math.max(2, (total / maxMes) * 100)}%` }} title={`Dinero ${fmtCOP(m.dinero)} · Especie ${fmtCOP(m.especie)}`}>
                    <div className="bg-marca-500" style={{ height: total ? `${(m.dinero / total) * 100}%` : 0 }} />
                    <div className="bg-calido-500" style={{ height: total ? `${(m.especie / total) * 100}%` : 0 }} />
                  </div>
                  <span className="text-xs capitalize text-slate-500">{m.etiqueta}</span>
                </div>
              )
            })}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Alertas críticas" accion={<Etiqueta tono={alertas.length ? 'rojo' : 'verde'}>{alertas.length}</Etiqueta>}>
          {alertas.length === 0 && <p className="text-sm text-slate-500 flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-500" />Sin alertas pendientes.</p>}
          <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {alertas.map((a, i) => (
              <li key={i}>
                <button onClick={() => irA(a.modulo)} className="w-full text-left flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-slate-50 transition">
                  <AlertTriangle size={16} className={cx('mt-0.5 shrink-0', a.nivel === 'alta' ? 'text-red-500' : 'text-amber-500')} />
                  <span className="text-sm"><span className="font-medium text-slate-700">{a.titulo}</span><span className="block text-xs text-slate-500">{a.detalle}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </Tarjeta>

        <Tarjeta titulo="Ejecución presupuestal por proyecto" className="xl:col-span-2" accion={<Boton variante="fantasma" onClick={() => irA('finanzas')}>Ver finanzas <ChevronRight size={14} /></Boton>}>
          <div className="space-y-4">
            {proyectos.map((p) => {
              const pct = p.presupuesto ? (p.ejecutado / p.presupuesto) * 100 : 0
              return (
                <div key={p.id}>
                  <div className="flex justify-between gap-2 text-sm mb-1.5">
                    <span className="font-medium text-slate-700 truncate">{p.nombre} <span className="text-xs font-normal text-slate-400">{p.centroCosto}</span></span>
                    <span className={cx('tabular-nums font-semibold', pct > 90 ? 'text-red-600' : 'text-slate-600')}>{pct.toFixed(0)} %</span>
                  </div>
                  <Barra valor={p.ejecutado} max={p.presupuesto} color={pct > 90 ? 'bg-red-500' : pct > 75 ? 'bg-amber-500' : 'bg-marca-500'} />
                </div>
              )
            })}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Beneficiarios activos por programa">
          <div className="space-y-3.5">
            {porPrograma.map((p) => (
              <div key={p.id}>
                <div className="flex justify-between text-sm mb-1"><span className="text-slate-600 truncate pr-2">{p.nombre}</span><span className="font-semibold tabular-nums">{p.total}</span></div>
                <Barra valor={p.total} max={maxProg} color={p.color} />
              </div>
            ))}
          </div>
        </Tarjeta>
      </div>
    </div>
  )
}

/* ----------------------------- Beneficiarios ----------------------------- */
const BEN_VACIO = { nombres: '', apellidos: '', tipoDoc: 'CC', documento: '', nacimiento: '', genero: 'F', telefono: '', barrio: '', localidad: '', programaId: 'PRG-01', estado: 'Activo', vulnerabilidad: 'Media' }

function Beneficiarios({ datos, acciones }) {
  const { beneficiarios, articulos } = datos
  const [q, setQ] = useState('')
  const [programa, setPrograma] = useState('todos')
  const [estado, setEstado] = useState('todos')
  const [nuevo, setNuevo] = useState(false)
  const [fichaId, setFichaId] = useState(null)

  const filtrados = beneficiarios.filter((b) => {
    const t = `${b.nombres} ${b.apellidos} ${b.documento} ${b.id} ${b.barrio}`.toLowerCase()
    return t.includes(q.toLowerCase()) && (programa === 'todos' || b.programaId === programa) && (estado === 'todos' || b.estado === estado)
  })
  const ficha = beneficiarios.find((b) => b.id === fichaId)
  const progNombre = (id) => PROGRAMAS.find((p) => p.id === id)?.nombre || '—'

  return (
    <div>
      <EncabezadoPagina titulo="Beneficiarios y Programas" subtitulo="Registro, historial de atención y seguimiento de impacto (CRM Social)"
        acciones={<Boton icono={Plus} onClick={() => setNuevo(true)}>Nuevo beneficiario</Boton>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {PROGRAMAS.map((p) => (
          <button key={p.id} onClick={() => setPrograma(programa === p.id ? 'todos' : p.id)}
            className={cx('bg-white rounded-xl shadow-tarjeta p-3.5 text-left transition ring-2', programa === p.id ? 'ring-marca-500' : 'ring-transparent hover:ring-marca-100')}>
            <span className={cx('block h-1.5 w-8 rounded-full mb-2', p.color)} />
            <span className="block text-xs text-slate-500 leading-tight">{p.nombre}</span>
            <span className="block text-xl font-bold mt-1">{beneficiarios.filter((b) => b.programaId === p.id).length}</span>
          </button>
        ))}
      </div>

      <Tarjeta>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <Buscador valor={q} onCambio={setQ} placeholder="Buscar por nombre, documento o barrio…" />
          <select value={programa} onChange={(e) => setPrograma(e.target.value)} className={cx(claseInput, 'sm:w-64')}>
            <option value="todos">Todos los programas</option>
            {PROGRAMAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <select value={estado} onChange={(e) => setEstado(e.target.value)} className={cx(claseInput, 'sm:w-44')}>
            <option value="todos">Todos los estados</option>
            <option>Activo</option><option>En espera</option><option>Egresado</option>
          </select>
        </div>
        <Tabla onFila={(b) => setFichaId(b.id)} vacio="No hay beneficiarios con esos filtros"
          filas={filtrados}
          columnas={[
            { clave: 'id', titulo: 'Código', render: (b) => <span className="font-mono text-xs text-slate-500">{b.id}</span> },
            { clave: 'nombre', titulo: 'Beneficiario', render: (b) => <div><p className="font-medium text-slate-800">{b.nombres} {b.apellidos}</p><p className="text-xs text-slate-500">{b.tipoDoc} {b.documento} · {edad(b.nacimiento)} años</p></div> },
            { clave: 'programa', titulo: 'Programa', render: (b) => <span className="text-slate-600">{progNombre(b.programaId)}</span> },
            { clave: 'ubicacion', titulo: 'Ubicación', render: (b) => <span className="text-slate-600">{[b.barrio, b.localidad].filter(Boolean).join(", ")}</span> },
            { clave: 'vulnerabilidad', titulo: 'Vulnerabilidad', render: (b) => <Etiqueta tono={{ Alta: 'rojo', Media: 'ambar', Baja: 'verde' }[b.vulnerabilidad]}>{b.vulnerabilidad}</Etiqueta> },
            { clave: 'estado', titulo: 'Estado', render: (b) => <Etiqueta tono={{ Activo: 'verde', 'En espera': 'azul', Egresado: 'gris' }[b.estado]}>{b.estado}</Etiqueta> },
            { clave: 'ver', titulo: '', render: () => <ChevronRight size={16} className="text-slate-300" /> },
          ]} />
        <p className="mt-3 text-xs text-slate-400">{filtrados.length} de {beneficiarios.length} beneficiarios · clic en una fila para abrir la ficha</p>
      </Tarjeta>

      <FormBeneficiario abierto={nuevo} onCerrar={() => setNuevo(false)} onGuardar={(b) => { acciones.crearBeneficiario(b); setNuevo(false) }} documentos={beneficiarios.map((b) => b.documento)} />
      {ficha && <FichaBeneficiario b={ficha} articulos={articulos} acciones={acciones} onCerrar={() => setFichaId(null)} />}
    </div>
  )
}

function FormBeneficiario({ abierto, onCerrar, onGuardar, documentos }) {
  const [f, setF] = useState(BEN_VACIO)
  const [err, setErr] = useState({})
  useEffect(() => { if (abierto) { setF(BEN_VACIO); setErr({}) } }, [abierto])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const guardar = () => {
    const e = {}
    if (!f.nombres.trim()) e.nombres = 'Obligatorio'
    if (!f.apellidos.trim()) e.apellidos = 'Obligatorio'
    if (!f.documento.trim()) e.documento = 'Obligatorio'
    else if (documentos.includes(f.documento.trim())) e.documento = 'Ya existe un beneficiario con este documento'
    if (!f.nacimiento) e.nacimiento = 'Obligatorio'
    else if (f.nacimiento > hoyISO()) e.nacimiento = 'La fecha no puede ser futura'
    if (!f.localidad.trim()) e.localidad = 'Obligatorio'
    setErr(e)
    if (Object.keys(e).length === 0) onGuardar({ ...f, documento: f.documento.trim() })
  }
  return (
    <Modal abierto={abierto} titulo="Registrar beneficiario" onCerrar={onCerrar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo etiqueta="Nombres" requerido error={err.nombres}><input className={claseInput} value={f.nombres} onChange={set('nombres')} /></Campo>
        <Campo etiqueta="Apellidos" requerido error={err.apellidos}><input className={claseInput} value={f.apellidos} onChange={set('apellidos')} /></Campo>
        <div className="grid grid-cols-3 gap-2">
          <Campo etiqueta="Tipo doc."><select className={claseInput} value={f.tipoDoc} onChange={set('tipoDoc')}><option>CC</option><option>TI</option><option>RC</option><option>CE</option><option>PPT</option></select></Campo>
          <Campo etiqueta="Número" requerido error={err.documento} className="col-span-2"><input className={claseInput} value={f.documento} onChange={set('documento')} /></Campo>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Campo etiqueta="Fecha de nacimiento" requerido error={err.nacimiento}><input type="date" className={claseInput} value={f.nacimiento} onChange={set('nacimiento')} /></Campo>
          <Campo etiqueta="Género"><select className={claseInput} value={f.genero} onChange={set('genero')}><option value="F">Femenino</option><option value="M">Masculino</option><option value="O">Otro / No informa</option></select></Campo>
        </div>
        <Campo etiqueta="Teléfono"><input className={claseInput} value={f.telefono} onChange={set('telefono')} /></Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo etiqueta="Barrio"><input className={claseInput} value={f.barrio} onChange={set('barrio')} /></Campo>
          <Campo etiqueta="Localidad / Municipio" requerido error={err.localidad}><input className={claseInput} value={f.localidad} onChange={set('localidad')} /></Campo>
        </div>
        <Campo etiqueta="Programa asignado" className="sm:col-span-2"><select className={claseInput} value={f.programaId} onChange={set('programaId')}>{PROGRAMAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Nivel de vulnerabilidad"><select className={claseInput} value={f.vulnerabilidad} onChange={set('vulnerabilidad')}><option>Alta</option><option>Media</option><option>Baja</option></select></Campo>
        <Campo etiqueta="Estado"><select className={claseInput} value={f.estado} onChange={set('estado')}><option>Activo</option><option>En espera</option></select></Campo>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500"><Info size={14} />Tratamiento de datos conforme a la Ley 1581 de 2012 (Habeas Data). Se requiere autorización firmada del titular o su representante.</p>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton icono={CheckCircle2} onClick={guardar}>Guardar beneficiario</Boton></div>
    </Modal>
  )
}

function FichaBeneficiario({ b, articulos, acciones, onCerrar }) {
  const [modo, setModo] = useState(null) // 'atencion' | 'entrega'
  const [at, setAt] = useState({ tipo: 'Seguimiento', descripcion: '', responsable: '' })
  const [en, setEn] = useState({ articuloId: articulos[0]?.id || '', cantidad: 1 })
  const [error, setError] = useState('')
  const art = articulos.find((a) => a.id === en.articuloId)
  const prog = PROGRAMAS.find((p) => p.id === b.programaId)

  const guardarAtencion = () => {
    if (!at.descripcion.trim()) return setError('Describa la atención realizada')
    acciones.registrarAtencion(b.id, { ...at, responsable: at.responsable || 'Trabajador(a) social' })
    setAt({ tipo: 'Seguimiento', descripcion: '', responsable: '' }); setModo(null); setError('')
  }
  const guardarEntrega = () => {
    const cant = Number(en.cantidad)
    if (!cant || cant <= 0) return setError('Cantidad inválida')
    if (!art || cant > art.stock) return setError(`Stock insuficiente: disponible ${art?.stock ?? 0} ${art?.unidad ?? ''}`)
    acciones.entregarAyuda(b, art, cant)
    setModo(null); setError('')
  }

  return (
    <Modal abierto titulo={`Ficha del beneficiario · ${b.id}`} onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center mb-5">
        <div className="h-14 w-14 shrink-0 rounded-full bg-marca-100 text-marca-700 flex items-center justify-center text-lg font-bold">{b.nombres[0]}{b.apellidos[0]}</div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{b.nombres} {b.apellidos}</h3>
          <p className="text-sm text-slate-500">{b.tipoDoc} {b.documento} · {edad(b.nacimiento)} años · {[b.barrio, b.localidad].filter(Boolean).join(", ")} · {b.telefono || 'Sin teléfono'}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5"><Etiqueta tono="azul">{prog?.nombre}</Etiqueta><Etiqueta tono={b.estado === 'Activo' ? 'verde' : 'gris'}>{b.estado}</Etiqueta><Etiqueta tono={{ Alta: 'rojo', Media: 'ambar', Baja: 'verde' }[b.vulnerabilidad]}>Vulnerabilidad {b.vulnerabilidad}</Etiqueta></div>
        </div>
        <div className="flex gap-2">
          <Boton variante="secundario" icono={ClipboardList} onClick={() => { setModo('atencion'); setError('') }}>Atención</Boton>
          <Boton variante="calido" icono={Gift} onClick={() => { setModo('entrega'); setError('') }}>Entregar ayuda</Boton>
        </div>
      </div>

      {modo === 'atencion' && (
        <div className="mb-5 rounded-xl border border-marca-100 bg-marca-50/50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Campo etiqueta="Tipo"><select className={claseInput} value={at.tipo} onChange={(e) => setAt({ ...at, tipo: e.target.value })}><option>Seguimiento</option><option>Atención</option><option>Visita domiciliaria</option><option>Remisión</option></select></Campo>
          <Campo etiqueta="Responsable"><input className={claseInput} value={at.responsable} placeholder="Nombre del profesional" onChange={(e) => setAt({ ...at, responsable: e.target.value })} /></Campo>
          <Campo etiqueta="Descripción" requerido className="sm:col-span-3"><textarea rows={2} className={claseInput} value={at.descripcion} onChange={(e) => setAt({ ...at, descripcion: e.target.value })} /></Campo>
          <div className="sm:col-span-3 flex justify-end gap-2"><Boton variante="fantasma" onClick={() => setModo(null)}>Cancelar</Boton><Boton onClick={guardarAtencion}>Registrar atención</Boton></div>
        </div>
      )}
      {modo === 'entrega' && (
        <div className="mb-5 rounded-xl border border-calido-100 bg-calido-50/60 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Campo etiqueta="Artículo de bodega" className="sm:col-span-2"><select className={claseInput} value={en.articuloId} onChange={(e) => setEn({ ...en, articuloId: e.target.value })}>{articulos.map((a) => <option key={a.id} value={a.id} disabled={a.stock <= 0}>{a.nombre} — disp. {fmtNum(a.stock)} {a.unidad}</option>)}</select></Campo>
          <Campo etiqueta={`Cantidad (${art?.unidad || ''})`}><input type="number" min="1" className={claseInput} value={en.cantidad} onChange={(e) => setEn({ ...en, cantidad: e.target.value })} /></Campo>
          <p className="sm:col-span-2 text-xs text-slate-500">Genera una <b>salida de inventario</b> y la registra en el historial del beneficiario.</p>
          <div className="flex justify-end gap-2"><Boton variante="fantasma" onClick={() => setModo(null)}>Cancelar</Boton><Boton variante="calido" onClick={guardarEntrega}>Confirmar</Boton></div>
        </div>
      )}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <h4 className="mb-3 text-sm font-semibold text-slate-700 flex items-center gap-2"><Clock size={16} />Historial de atención</h4>
      {b.historial.length === 0 ? <p className="text-sm text-slate-400">Aún no hay atenciones registradas.</p> : (
        <ol className="relative border-l-2 border-slate-100 ml-2 space-y-4">
          {[...b.historial].sort((x, y) => y.fecha.localeCompare(x.fecha)).map((h, i) => (
            <li key={i} className="ml-5">
              <span className={cx('absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full ring-4 ring-white', h.tipo === 'Entrega de ayuda' ? 'bg-calido-500' : h.tipo === 'Ingreso' ? 'bg-emerald-500' : 'bg-marca-500')} />
              <p className="text-xs text-slate-400">{fmtFecha(h.fecha)} · {h.responsable}</p>
              <p className="text-sm"><span className="font-medium">{h.tipo}:</span> {h.descripcion}</p>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}

/* -------------------------- Donantes y Recaudo -------------------------- */
function Donaciones({ datos, acciones }) {
  const { donantes, donaciones, articulos, proyectos } = datos
  const [tab, setTab] = useState('donaciones')
  const [q, setQ] = useState('')
  const [formDon, setFormDon] = useState(false)
  const [formDnt, setFormDnt] = useState(false)
  const [cert, setCert] = useState(null)
  const donante = (id) => donantes.find((d) => d.id === id)
  const nombreProy = (id) => proyectos.find((p) => p.id === id)?.nombre || '—'

  const filtradas = [...donaciones].sort((a, b) => b.fecha.localeCompare(a.fecha)).filter((d) =>
    `${d.id} ${donante(d.donanteId)?.nombre} ${d.tipo}`.toLowerCase().includes(q.toLowerCase()))
  const totalDon = (id) => donaciones.filter((d) => d.donanteId === id).reduce((s, d) => s + d.monto, 0)

  return (
    <div>
      <EncabezadoPagina titulo="Donantes y Recaudo" subtitulo="Donaciones en dinero y especie, campañas y certificados de donación (SD)"
        acciones={<><Boton variante="secundario" icono={User} onClick={() => setFormDnt(true)}>Nuevo donante</Boton><Boton variante="calido" icono={Plus} onClick={() => setFormDon(true)}>Registrar donación</Boton></>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {CAMPANAS.filter((c) => c.meta > 0).map((c) => {
          const rec = donaciones.filter((d) => d.campanaId === c.id).reduce((s, d) => s + d.monto, 0)
          return (
            <div key={c.id} className="bg-white rounded-xl shadow-tarjeta p-4">
              <div className="flex justify-between items-start gap-2"><p className="font-semibold text-sm">{c.nombre}</p><Etiqueta tono="ambar">{Math.round((rec / c.meta) * 100)} %</Etiqueta></div>
              <p className="mt-2 text-lg font-bold">{fmtCOP(rec)}</p>
              <p className="text-xs text-slate-500 mb-2">Meta {fmtCOP(c.meta)}</p>
              <Barra valor={rec} max={c.meta} color="bg-calido-500" />
            </div>
          )
        })}
      </div>

      <Tarjeta>
        <Pestanas activa={tab} onCambio={setTab} opciones={[{ id: 'donaciones', titulo: 'Donaciones', conteo: donaciones.length }, { id: 'donantes', titulo: 'Donantes', conteo: donantes.length }]} />
        {tab === 'donaciones' ? (
          <>
            <div className="mb-4"><Buscador valor={q} onCambio={setQ} placeholder="Buscar donación o donante…" /></div>
            <Tabla filas={filtradas} columnas={[
              { clave: 'id', titulo: 'N.º', render: (d) => <span className="font-mono text-xs text-slate-500">{d.id}</span> },
              { clave: 'fecha', titulo: 'Fecha', render: (d) => fmtFecha(d.fecha) },
              { clave: 'donante', titulo: 'Donante', render: (d) => <span className="font-medium">{donante(d.donanteId)?.nombre}</span> },
              { clave: 'tipo', titulo: 'Tipo', render: (d) => <Etiqueta tono={d.tipo === 'Dinero' ? 'azul' : 'ambar'}>{d.tipo}</Etiqueta> },
              { clave: 'detalle', titulo: 'Detalle', render: (d) => <span className="text-slate-600">{d.tipo === 'Dinero' ? d.medioPago : `${fmtNum(d.cantidad)} ${articulos.find((a) => a.id === d.articuloId)?.unidad} · ${articulos.find((a) => a.id === d.articuloId)?.nombre}`}</span> },
              { clave: 'proyecto', titulo: 'Destino', render: (d) => <span className="text-slate-600">{nombreProy(d.proyectoId)}</span> },
              { clave: 'monto', titulo: 'Valor', derecha: true, render: (d) => <span className="font-semibold">{fmtCOP(d.monto)}</span> },
              { clave: 'cert', titulo: 'Certificado', render: (d) => d.certificado
                  ? <button onClick={() => setCert(d)} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"><CheckCircle2 size={14} />Emitido</button>
                  : <Boton variante="secundario" className="!px-2.5 !py-1 text-xs" icono={FileText} onClick={() => { acciones.emitirCertificado(d.id); setCert({ ...d, certificado: true }) }}>Emitir</Boton> },
            ]} />
          </>
        ) : (
          <Tabla filas={donantes} columnas={[
            { clave: 'id', titulo: 'Código', render: (d) => <span className="font-mono text-xs text-slate-500">{d.id}</span> },
            { clave: 'nombre', titulo: 'Donante', render: (d) => <div className="flex items-center gap-2">{d.tipoPersona === 'Jurídica' ? <Building2 size={16} className="text-slate-400" /> : <User size={16} className="text-slate-400" />}<div><p className="font-medium">{d.nombre}</p><p className="text-xs text-slate-500">{d.documento}</p></div></div> },
            { clave: 'frecuencia', titulo: 'Frecuencia', render: (d) => <Etiqueta tono={d.frecuencia === 'Recurrente' ? 'verde' : 'gris'}>{d.frecuencia}</Etiqueta> },
            { clave: 'contacto', titulo: 'Contacto', render: (d) => <div className="text-xs text-slate-600"><p>{d.email}</p><p>{d.telefono}</p></div> },
            { clave: 'ciudad', titulo: 'Ciudad' },
            { clave: 'total', titulo: 'Total aportado', derecha: true, render: (d) => <span className="font-semibold">{fmtCOP(totalDon(d.id))}</span> },
          ]} />
        )}
      </Tarjeta>

      <FormDonacion abierto={formDon} onCerrar={() => setFormDon(false)} donantes={donantes} articulos={articulos} proyectos={proyectos}
        onGuardar={(d) => { acciones.registrarDonacion(d); setFormDon(false) }} />
      <FormDonante abierto={formDnt} onCerrar={() => setFormDnt(false)} onGuardar={(d) => { acciones.crearDonante(d); setFormDnt(false) }} />
      {cert && <Certificado donacion={cert} donante={donante(cert.donanteId)} articulo={articulos.find((a) => a.id === cert.articuloId)} onCerrar={() => setCert(null)} />}
    </div>
  )
}

function FormDonante({ abierto, onCerrar, onGuardar }) {
  const VACIO = { nombre: '', tipoPersona: 'Natural', documento: '', frecuencia: 'Esporádico', email: '', telefono: '', ciudad: '' }
  const [f, setF] = useState(VACIO)
  const [err, setErr] = useState({})
  useEffect(() => { if (abierto) { setF(VACIO); setErr({}) } }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const guardar = () => {
    const e = {}
    if (!f.nombre.trim()) e.nombre = 'Obligatorio'
    if (!f.documento.trim()) e.documento = 'Obligatorio'
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Correo inválido'
    setErr(e)
    if (!Object.keys(e).length) onGuardar(f)
  }
  return (
    <Modal abierto={abierto} titulo="Registrar donante" onCerrar={onCerrar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo etiqueta="Nombre o razón social" requerido error={err.nombre} className="sm:col-span-2"><input className={claseInput} value={f.nombre} onChange={set('nombre')} /></Campo>
        <Campo etiqueta="Tipo de persona"><select className={claseInput} value={f.tipoPersona} onChange={set('tipoPersona')}><option>Natural</option><option>Jurídica</option></select></Campo>
        <Campo etiqueta={f.tipoPersona === 'Jurídica' ? 'NIT' : 'Cédula'} requerido error={err.documento}><input className={claseInput} value={f.documento} placeholder={f.tipoPersona === 'Jurídica' ? 'NIT 900.123.456-7' : 'CC 1.020.304.050'} onChange={set('documento')} /></Campo>
        <Campo etiqueta="Frecuencia"><select className={claseInput} value={f.frecuencia} onChange={set('frecuencia')}><option>Esporádico</option><option>Recurrente</option></select></Campo>
        <Campo etiqueta="Ciudad"><input className={claseInput} value={f.ciudad} onChange={set('ciudad')} /></Campo>
        <Campo etiqueta="Correo electrónico" error={err.email}><input className={claseInput} value={f.email} onChange={set('email')} /></Campo>
        <Campo etiqueta="Teléfono"><input className={claseInput} value={f.telefono} onChange={set('telefono')} /></Campo>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton onClick={guardar}>Guardar donante</Boton></div>
    </Modal>
  )
}

function FormDonacion({ abierto, onCerrar, onGuardar, donantes, articulos, proyectos }) {
  const VACIO = { donanteId: donantes[0]?.id || '', tipo: 'Dinero', monto: '', medioPago: 'Transferencia', articuloId: articulos[0]?.id || '', cantidad: '', proyectoId: 'PRY-01', campanaId: 'CMP-01', fecha: hoyISO() }
  const [f, setF] = useState(VACIO)
  const [err, setErr] = useState({})
  useEffect(() => { if (abierto) { setF(VACIO); setErr({}) } }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const art = articulos.find((a) => a.id === f.articuloId)
  const valorEspecie = art ? Number(f.cantidad || 0) * art.valorUnitario : 0
  const guardar = () => {
    const e = {}
    if (!f.donanteId) e.donanteId = 'Seleccione un donante'
    if (f.tipo === 'Dinero' && !(Number(f.monto) > 0)) e.monto = 'Ingrese un monto mayor a cero'
    if (f.tipo === 'Especie' && !(Number(f.cantidad) > 0)) e.cantidad = 'Ingrese una cantidad válida'
    if (f.fecha > hoyISO()) e.fecha = 'La fecha no puede ser futura'
    setErr(e)
    if (Object.keys(e).length) return
    const base = { fecha: f.fecha, donanteId: f.donanteId, tipo: f.tipo, proyectoId: f.proyectoId, campanaId: f.campanaId, certificado: false }
    onGuardar(f.tipo === 'Dinero'
      ? { ...base, monto: Number(f.monto), medioPago: f.medioPago }
      : { ...base, monto: valorEspecie, articuloId: f.articuloId, cantidad: Number(f.cantidad) })
  }
  return (
    <Modal abierto={abierto} titulo="Registrar donación" onCerrar={onCerrar}>
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
        {['Dinero', 'Especie'].map((t) => (
          <button key={t} onClick={() => setF({ ...f, tipo: t })} className={cx('rounded-md py-2 text-sm font-medium transition', f.tipo === t ? 'bg-white shadow text-marca-600' : 'text-slate-500')}>
            {t === 'Dinero' ? '💵 Dinero' : '📦 En especie'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo etiqueta="Donante" requerido error={err.donanteId} className="sm:col-span-2"><select className={claseInput} value={f.donanteId} onChange={set('donanteId')}>{donantes.map((d) => <option key={d.id} value={d.id}>{d.nombre} ({d.documento})</option>)}</select></Campo>
        {f.tipo === 'Dinero' ? (
          <>
            <Campo etiqueta="Monto (COP)" requerido error={err.monto}><input type="number" min="0" step="1000" className={claseInput} value={f.monto} onChange={set('monto')} placeholder="500000" /></Campo>
            <Campo etiqueta="Medio de pago"><select className={claseInput} value={f.medioPago} onChange={set('medioPago')}><option>Transferencia</option><option>PSE</option><option>Tarjeta crédito</option><option>Efectivo</option><option>Consignación</option></select></Campo>
          </>
        ) : (
          <>
            <Campo etiqueta="Artículo recibido"><select className={claseInput} value={f.articuloId} onChange={set('articuloId')}>{articulos.map((a) => <option key={a.id} value={a.id}>{a.nombre} ({a.unidad})</option>)}</select></Campo>
            <Campo etiqueta={`Cantidad (${art?.unidad || ''})`} requerido error={err.cantidad}><input type="number" min="0" className={claseInput} value={f.cantidad} onChange={set('cantidad')} /></Campo>
            <p className="sm:col-span-2 -mt-1 rounded-lg bg-calido-50 px-3 py-2 text-xs text-calido-600">Valor estimado: <b>{fmtCOP(valorEspecie)}</b> ({fmtCOP(art?.valorUnitario)} / {art?.unidad}). Se creará automáticamente una <b>entrada de inventario</b>.</p>
          </>
        )}
        <Campo etiqueta="Proyecto destino (centro de costo)"><select className={claseInput} value={f.proyectoId} onChange={set('proyectoId')}>{proyectos.map((p) => <option key={p.id} value={p.id}>{p.centroCosto} · {p.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Campaña"><select className={claseInput} value={f.campanaId} onChange={set('campanaId')}>{CAMPANAS.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Fecha" error={err.fecha}><input type="date" className={claseInput} value={f.fecha} onChange={set('fecha')} /></Campo>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton variante="calido" onClick={guardar}>Registrar donación</Boton></div>
    </Modal>
  )
}

function Certificado({ donacion: d, donante, articulo, onCerrar }) {
  const anio = d.fecha.slice(0, 4)
  return (
    <Modal abierto titulo="Certificado de donación" onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="area-impresion bg-white border border-slate-200 rounded-lg p-6 sm:p-10 text-sm leading-relaxed">
        <div className="flex items-center justify-between border-b-2 border-marca-500 pb-4 mb-6">
          <div className="flex items-center gap-3"><div className="rounded-lg bg-marca-500 p-2 text-white"><HandHeart size={26} /></div><div><p className="text-lg font-bold text-marca-700">{FUNDACION.nombre}</p><p className="text-xs text-slate-500">NIT {FUNDACION.nit} · {FUNDACION.web}</p></div></div>
          <div className="text-right text-xs text-slate-500"><p className="font-semibold text-slate-700">Certificado N.º CD-{anio}-{d.id.split('-')[1]}</p><p>Expedido: {fmtFecha(hoyISO())}</p></div>
        </div>
        <p className="text-center font-bold tracking-wide mb-6">EL REPRESENTANTE LEGAL Y EL REVISOR FISCAL DE LA {FUNDACION.nombre.toUpperCase()}</p>
        <p className="text-center font-semibold mb-4">CERTIFICAN QUE:</p>
        <p className="mb-4 text-justify">
          <b>{donante?.nombre}</b>, identificado(a) con <b>{donante?.documento}</b>, realizó a esta entidad sin ánimo de lucro, perteneciente al Régimen Tributario Especial, una donación
          {d.tipo === 'Dinero'
            ? <> en <b>dinero</b> por valor de <b>{fmtCOP(d.monto)}</b>, recibida mediante <b>{d.medioPago}</b>, </>
            : <> en <b>especie</b> consistente en <b>{fmtNum(d.cantidad)} {articulo?.unidad} de {articulo?.nombre}</b>, con un valor estimado de <b>{fmtCOP(d.monto)}</b>, </>}
          el día <b>{fmtFecha(d.fecha)}</b>.
        </p>
        <p className="mb-4 text-justify">Los recursos fueron destinados al desarrollo de la actividad meritoria de la Fundación y se manejan en cuentas que permiten su identificación. La donación no tiene contraprestación alguna para el donante.</p>
        <p className="mb-10 text-justify text-xs text-slate-500">Se expide para los fines de los artículos 125-2 y 257 del Estatuto Tributario. <i>Plantilla de prototipo: el texto definitivo debe ser validado por el Revisor Fiscal / Contador de la Fundación.</i></p>
        <div className="grid grid-cols-2 gap-10 pt-6">
          <div className="border-t border-slate-400 pt-2 text-center text-xs"><p className="font-semibold">{FUNDACION.representante}</p><p className="text-slate-500">Representante Legal</p></div>
          <div className="border-t border-slate-400 pt-2 text-center text-xs"><p className="font-semibold">{FUNDACION.revisorFiscal}</p><p className="text-slate-500">Revisor Fiscal · T.P. ______</p></div>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cerrar</Boton><Boton icono={Printer} onClick={() => window.print()}>Imprimir / Guardar PDF</Boton></div>
    </Modal>
  )
}

/* ------------------------------ Inventario ------------------------------ */
function Inventario({ datos, acciones }) {
  const { articulos, movimientos, proyectos } = datos
  const [tab, setTab] = useState('stock')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todas')
  const [formMov, setFormMov] = useState(false)
  const [formArt, setFormArt] = useState(false)
  const categorias = [...new Set(articulos.map((a) => a.categoria))]
  const bajos = articulos.filter((a) => a.stock < a.stockMinimo)
  const porVencer = articulos.filter((a) => a.vence && diasHasta(a.vence) <= 60)
  const valorTotal = articulos.reduce((s, a) => s + a.stock * a.valorUnitario, 0)
  const filtrados = articulos.filter((a) => `${a.id} ${a.nombre} ${a.bodega}`.toLowerCase().includes(q.toLowerCase()) && (cat === 'todas' || a.categoria === cat))
  const nombreArt = (id) => articulos.find((a) => a.id === id)

  return (
    <div>
      <EncabezadoPagina titulo="Inventario y Logística de Ayudas" subtitulo="Control de bodegas, entradas por donación/compra y salidas por entrega (MM)"
        acciones={<><Boton variante="secundario" icono={Plus} onClick={() => setFormArt(true)}>Nuevo artículo</Boton><Boton icono={Boxes} onClick={() => setFormMov(true)}>Registrar movimiento</Boton></>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <KPI titulo="Valor del inventario" valor={fmtCOP(valorTotal)} detalle={`${articulos.length} referencias en ${new Set(articulos.map((a) => a.bodega)).size} bodegas`} icono={Package} />
        <KPI titulo="Bajo stock mínimo" valor={bajos.length} detalle={bajos.map((a) => a.nombre).join(', ') || 'Todo en orden'} icono={AlertTriangle} tono={bajos.length ? 'rojo' : 'verde'} />
        <KPI titulo="Por vencer (≤ 60 días)" valor={porVencer.length} detalle={porVencer.map((a) => a.nombre).join(', ') || 'Sin vencimientos próximos'} icono={CalendarClock} tono={porVencer.length ? 'calido' : 'verde'} />
      </div>

      <Tarjeta>
        <Pestanas activa={tab} onCambio={setTab} opciones={[{ id: 'stock', titulo: 'Existencias', conteo: articulos.length }, { id: 'movimientos', titulo: 'Movimientos (kardex)', conteo: movimientos.length }]} />
        {tab === 'stock' ? (
          <>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <Buscador valor={q} onCambio={setQ} placeholder="Buscar artículo o bodega…" />
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={cx(claseInput, 'sm:w-56')}><option value="todas">Todas las categorías</option>{categorias.map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            <Tabla filas={filtrados} columnas={[
              { clave: 'id', titulo: 'Código', render: (a) => <span className="font-mono text-xs text-slate-500">{a.id}</span> },
              { clave: 'nombre', titulo: 'Artículo', render: (a) => <div><p className="font-medium">{a.nombre}</p><p className="text-xs text-slate-500">{a.categoria} · {a.bodega}</p></div> },
              { clave: 'stock', titulo: 'Existencia', derecha: true, render: (a) => <span className={cx('font-semibold', a.stock < a.stockMinimo && 'text-red-600')}>{fmtNum(a.stock)} <span className="font-normal text-slate-400">{a.unidad}</span></span> },
              { clave: 'nivel', titulo: 'Nivel vs. mínimo', render: (a) => <div className="w-32"><Barra valor={a.stock} max={a.stockMinimo * 3} color={a.stock < a.stockMinimo ? 'bg-red-500' : a.stock < a.stockMinimo * 1.5 ? 'bg-amber-500' : 'bg-emerald-500'} /><p className="mt-1 text-[11px] text-slate-400">Mín. {fmtNum(a.stockMinimo)}</p></div> },
              { clave: 'vence', titulo: 'Vencimiento', render: (a) => !a.vence ? <span className="text-slate-400">N/A</span> : diasHasta(a.vence) <= 60 ? <Etiqueta tono={diasHasta(a.vence) <= 30 ? 'rojo' : 'ambar'}>{fmtFecha(a.vence)} ({diasHasta(a.vence)} d)</Etiqueta> : fmtFecha(a.vence) },
              { clave: 'valor', titulo: 'Valor total', derecha: true, render: (a) => fmtCOP(a.stock * a.valorUnitario) },
              { clave: 'estado', titulo: 'Estado', render: (a) => a.stock < a.stockMinimo ? <Etiqueta tono="rojo"><AlertTriangle size={12} />Reabastecer</Etiqueta> : <Etiqueta tono="verde">OK</Etiqueta> },
            ]} />
          </>
        ) : (
          <Tabla filas={[...movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))} columnas={[
            { clave: 'id', titulo: 'N.º', render: (m) => <span className="font-mono text-xs text-slate-500">{m.id}</span> },
            { clave: 'fecha', titulo: 'Fecha', render: (m) => fmtFecha(m.fecha) },
            { clave: 'tipo', titulo: 'Tipo', render: (m) => m.tipo === 'Entrada' ? <span className="inline-flex items-center gap-1 text-emerald-700 font-medium"><ArrowDownCircle size={15} />Entrada</span> : <span className="inline-flex items-center gap-1 text-calido-600 font-medium"><ArrowUpCircle size={15} />Salida</span> },
            { clave: 'motivo', titulo: 'Motivo' },
            { clave: 'articulo', titulo: 'Artículo', render: (m) => nombreArt(m.articuloId)?.nombre },
            { clave: 'cantidad', titulo: 'Cantidad', derecha: true, render: (m) => <span className="font-semibold">{m.tipo === 'Entrada' ? '+' : '−'}{fmtNum(m.cantidad)} <span className="font-normal text-slate-400">{nombreArt(m.articuloId)?.unidad}</span></span> },
            { clave: 'referencia', titulo: 'Referencia', render: (m) => <span className="text-xs text-slate-500">{m.referencia}</span> },
            { clave: 'proyecto', titulo: 'Centro de costo', render: (m) => <span className="text-xs text-slate-500">{proyectos.find((p) => p.id === m.proyectoId)?.centroCosto || '—'}</span> },
          ]} />
        )}
      </Tarjeta>

      <FormMovimiento abierto={formMov} onCerrar={() => setFormMov(false)} articulos={articulos} proyectos={proyectos} onGuardar={(m) => { acciones.registrarMovimiento(m); setFormMov(false) }} />
      <FormArticulo abierto={formArt} onCerrar={() => setFormArt(false)} onGuardar={(a) => { acciones.crearArticulo(a); setFormArt(false) }} />
    </div>
  )
}

function FormMovimiento({ abierto, onCerrar, onGuardar, articulos, proyectos }) {
  const VACIO = { tipo: 'Entrada', motivo: 'Compra', articuloId: articulos[0]?.id || '', cantidad: '', valorUnitario: '', referencia: '', proyectoId: 'PRY-01', fecha: hoyISO() }
  const [f, setF] = useState(VACIO)
  const [err, setErr] = useState({})
  useEffect(() => { if (abierto) { setF(VACIO); setErr({}) } }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const art = articulos.find((a) => a.id === f.articuloId)
  const motivos = f.tipo === 'Entrada' ? ['Compra', 'Ajuste positivo', 'Traslado entre bodegas'] : ['Entrega comunitaria', 'Vencimiento / Baja', 'Ajuste negativo', 'Traslado entre bodegas']
  const guardar = () => {
    const e = {}
    const cant = Number(f.cantidad)
    if (!(cant > 0)) e.cantidad = 'Cantidad inválida'
    else if (f.tipo === 'Salida' && cant > (art?.stock || 0)) e.cantidad = `Supera la existencia (${art?.stock} ${art?.unidad})`
    if (f.tipo === 'Entrada' && f.motivo === 'Compra' && !(Number(f.valorUnitario) > 0)) e.valorUnitario = 'Requerido para imputar el egreso'
    setErr(e)
    if (!Object.keys(e).length) onGuardar({ ...f, cantidad: cant, valorUnitario: Number(f.valorUnitario) || 0 })
  }
  return (
    <Modal abierto={abierto} titulo="Registrar movimiento de inventario" onCerrar={onCerrar}>
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
        {['Entrada', 'Salida'].map((t) => (
          <button key={t} onClick={() => setF({ ...f, tipo: t, motivo: t === 'Entrada' ? 'Compra' : 'Entrega comunitaria' })} className={cx('rounded-md py-2 text-sm font-medium transition flex items-center justify-center gap-1.5', f.tipo === t ? 'bg-white shadow text-marca-600' : 'text-slate-500')}>
            {t === 'Entrada' ? <ArrowDownCircle size={16} /> : <ArrowUpCircle size={16} />}{t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo etiqueta="Motivo"><select className={claseInput} value={f.motivo} onChange={set('motivo')}>{motivos.map((m) => <option key={m}>{m}</option>)}</select></Campo>
        <Campo etiqueta="Fecha"><input type="date" className={claseInput} value={f.fecha} max={hoyISO()} onChange={set('fecha')} /></Campo>
        <Campo etiqueta="Artículo" className="sm:col-span-2"><select className={claseInput} value={f.articuloId} onChange={set('articuloId')}>{articulos.map((a) => <option key={a.id} value={a.id}>{a.nombre} — existencia {fmtNum(a.stock)} {a.unidad}</option>)}</select></Campo>
        <Campo etiqueta={`Cantidad (${art?.unidad || ''})`} requerido error={err.cantidad}><input type="number" min="0" className={claseInput} value={f.cantidad} onChange={set('cantidad')} /></Campo>
        {f.tipo === 'Entrada' && f.motivo === 'Compra'
          ? <Campo etiqueta="Valor unitario de compra (COP)" requerido error={err.valorUnitario}><input type="number" min="0" className={claseInput} value={f.valorUnitario} placeholder={String(art?.valorUnitario || '')} onChange={set('valorUnitario')} /></Campo>
          : <Campo etiqueta="Referencia / Documento"><input className={claseInput} value={f.referencia} placeholder="Acta, factura, remisión…" onChange={set('referencia')} /></Campo>}
        <Campo etiqueta="Centro de costo / proyecto" className="sm:col-span-2"><select className={claseInput} value={f.proyectoId} onChange={set('proyectoId')}>{proyectos.map((p) => <option key={p.id} value={p.id}>{p.centroCosto} · {p.nombre}</option>)}</select></Campo>
        {f.tipo === 'Entrada' && f.motivo === 'Compra' && Number(f.cantidad) > 0 && Number(f.valorUnitario) > 0 && (
          <p className="sm:col-span-2 rounded-lg bg-marca-50 px-3 py-2 text-xs text-marca-700">Se imputará un <b>egreso de {fmtCOP(Number(f.cantidad) * Number(f.valorUnitario))}</b> al centro de costo seleccionado (integración MM → FI/CO).</p>
        )}
      </div>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton onClick={guardar}>Registrar</Boton></div>
    </Modal>
  )
}

function FormArticulo({ abierto, onCerrar, onGuardar }) {
  const VACIO = { nombre: '', categoria: 'Alimentos', unidad: 'und', stockMinimo: '', valorUnitario: '', bodega: 'Bodega Central', vence: '' }
  const [f, setF] = useState(VACIO)
  const [err, setErr] = useState({})
  useEffect(() => { if (abierto) { setF(VACIO); setErr({}) } }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const guardar = () => {
    const e = {}
    if (!f.nombre.trim()) e.nombre = 'Obligatorio'
    if (!(Number(f.stockMinimo) >= 0) || f.stockMinimo === '') e.stockMinimo = 'Obligatorio'
    if (!(Number(f.valorUnitario) > 0)) e.valorUnitario = 'Obligatorio'
    setErr(e)
    if (!Object.keys(e).length) onGuardar({ ...f, stock: 0, stockMinimo: Number(f.stockMinimo), valorUnitario: Number(f.valorUnitario), vence: f.vence || null })
  }
  return (
    <Modal abierto={abierto} titulo="Nuevo artículo de inventario" onCerrar={onCerrar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo etiqueta="Nombre del artículo" requerido error={err.nombre} className="sm:col-span-2"><input className={claseInput} value={f.nombre} onChange={set('nombre')} /></Campo>
        <Campo etiqueta="Categoría"><select className={claseInput} value={f.categoria} onChange={set('categoria')}><option>Alimentos</option><option>Medicamentos</option><option>Insumos</option><option>Ropa</option><option>Útiles escolares</option></select></Campo>
        <Campo etiqueta="Unidad de medida"><select className={claseInput} value={f.unidad} onChange={set('unidad')}><option>und</option><option>kg</option><option>L</option><option>caja</option><option>paquete</option><option>prenda</option><option>sobre</option></select></Campo>
        <Campo etiqueta="Stock mínimo" requerido error={err.stockMinimo}><input type="number" min="0" className={claseInput} value={f.stockMinimo} onChange={set('stockMinimo')} /></Campo>
        <Campo etiqueta="Valor unitario de referencia (COP)" requerido error={err.valorUnitario}><input type="number" min="0" className={claseInput} value={f.valorUnitario} onChange={set('valorUnitario')} /></Campo>
        <Campo etiqueta="Bodega"><select className={claseInput} value={f.bodega} onChange={set('bodega')}><option>Bodega Central</option><option>Farmacia</option><option>Ropero Solidario</option><option>Sede Años Dorados</option></select></Campo>
        <Campo etiqueta="Fecha de vencimiento (opcional)"><input type="date" className={claseInput} value={f.vence} onChange={set('vence')} /></Campo>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton><Boton onClick={guardar}>Crear artículo</Boton></div>
    </Modal>
  )
}

/* ------------------------ Finanzas (vista previa) ------------------------ */
function Finanzas({ datos, kpis }) {
  const { proyectos, egresos } = datos
  return (
    <div>
      <EncabezadoPagina titulo="Finanzas y Contabilidad por Proyectos" subtitulo="Presupuesto, ingresos vs. egresos y centros de costo (FI/CO) · Vista previa – se desarrolla a fondo en la Fase 2" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <KPI titulo="Ingresos en dinero" valor={fmtCOP(kpis.ingresos)} detalle={`Saldo inicial ${fmtCOP(SALDO_INICIAL)}`} icono={TrendingUp} tono="verde" />
        <KPI titulo="Egresos ejecutados" valor={fmtCOP(kpis.egresos)} detalle={`${egresos.length} comprobantes`} icono={ArrowUpCircle} tono="calido" />
        <KPI titulo="Fondos disponibles" valor={fmtCOP(kpis.fondos)} detalle="Saldo inicial + ingresos − egresos" icono={Wallet} />
      </div>
      <Tarjeta titulo="Presupuesto vs. ejecución por centro de costo" className="mb-5">
        <Tabla filas={proyectos} columnas={[
          { clave: 'centroCosto', titulo: 'C. costo', render: (p) => <span className="font-mono text-xs">{p.centroCosto}</span> },
          { clave: 'nombre', titulo: 'Proyecto', render: (p) => <div><p className="font-medium">{p.nombre}</p><p className="text-xs text-slate-500">Resp.: {p.responsable}</p></div> },
          { clave: 'presupuesto', titulo: 'Presupuesto', derecha: true, render: (p) => fmtCOP(p.presupuesto) },
          { clave: 'ingresos', titulo: 'Ingresos', derecha: true, render: (p) => <span className="text-emerald-700">{fmtCOP(p.ingresos)}</span> },
          { clave: 'ejecutado', titulo: 'Ejecutado', derecha: true, render: (p) => <span className="text-calido-600">{fmtCOP(p.ejecutado)}</span> },
          { clave: 'saldo', titulo: 'Saldo ppto.', derecha: true, render: (p) => <span className={cx('font-semibold', p.presupuesto - p.ejecutado < 0 && 'text-red-600')}>{fmtCOP(p.presupuesto - p.ejecutado)}</span> },
          { clave: 'pct', titulo: '% Ejec.', render: (p) => { const pct = (p.ejecutado / p.presupuesto) * 100; return <div className="w-28"><Barra valor={p.ejecutado} max={p.presupuesto} color={pct > 90 ? 'bg-red-500' : pct > 75 ? 'bg-amber-500' : 'bg-marca-500'} /><p className="text-[11px] text-slate-500 mt-1">{pct.toFixed(1)} %</p></div> } },
        ]} />
      </Tarjeta>
      <Tarjeta titulo="Últimos egresos">
        <Tabla filas={[...egresos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8)} columnas={[
          { clave: 'id', titulo: 'Comprobante', render: (e) => <span className="font-mono text-xs text-slate-500">{e.id}</span> },
          { clave: 'fecha', titulo: 'Fecha', render: (e) => fmtFecha(e.fecha) },
          { clave: 'concepto', titulo: 'Concepto' },
          { clave: 'proveedor', titulo: 'Tercero', render: (e) => <span className="text-slate-600">{e.proveedor}</span> },
          { clave: 'cc', titulo: 'C. costo', render: (e) => <span className="font-mono text-xs">{proyectos.find((p) => p.id === e.proyectoId)?.centroCosto}</span> },
          { clave: 'monto', titulo: 'Valor', derecha: true, render: (e) => <span className="font-semibold">{fmtCOP(e.monto)}</span> },
        ]} />
      </Tarjeta>
    </div>
  )
}

/* --------------------- Talento Humano (vista previa) --------------------- */
function Talento({ datos }) {
  const { proyectos } = datos
  const horasVol = PERSONAL.filter((p) => p.tipo === 'Voluntario').reduce((s, p) => s + p.horasMes, 0)
  return (
    <div>
      <EncabezadoPagina titulo="Talento Humano y Voluntariado" subtitulo="Empleados, voluntarios, turnos y horas por proyecto (HCM) · Vista previa – Fase 2" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <KPI titulo="Empleados" valor={PERSONAL.filter((p) => p.tipo === 'Empleado').length} icono={UserCog} />
        <KPI titulo="Voluntarios activos" valor={PERSONAL.filter((p) => p.tipo === 'Voluntario').length} icono={HandHeart} tono="calido" />
        <KPI titulo="Horas voluntariado / mes" valor={fmtNum(horasVol)} detalle="Valorizadas para informes a donantes" icono={Clock} tono="verde" />
      </div>
      <Tarjeta titulo="Personal y asignación a proyectos">
        <Tabla filas={PERSONAL} columnas={[
          { clave: 'nombre', titulo: 'Nombre', render: (p) => <div className="flex items-center gap-2"><div className="h-8 w-8 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold flex items-center justify-center">{p.nombre.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div><span className="font-medium">{p.nombre}</span></div> },
          { clave: 'tipo', titulo: 'Vinculación', render: (p) => <Etiqueta tono={p.tipo === 'Empleado' ? 'azul' : 'ambar'}>{p.tipo}</Etiqueta> },
          { clave: 'cargo', titulo: 'Rol / Tarea' },
          { clave: 'proyecto', titulo: 'Proyecto', render: (p) => <span className="text-slate-600">{proyectos.find((x) => x.id === p.proyectoId)?.nombre}</span> },
          { clave: 'turno', titulo: 'Turno', render: (p) => <span className="text-xs text-slate-500">{p.turno}</span> },
          { clave: 'horasMes', titulo: 'Horas / mes', derecha: true },
        ]} />
      </Tarjeta>
    </div>
  )
}

/* ================================ App raíz ================================ */
export default function App() {
  const [modulo, setModulo] = useState('dashboard')
  const [menuMovil, setMenuMovil] = useState(false)
  const [verAlertas, setVerAlertas] = useState(false)
  const [toast, setToast] = useState(null)
  const [rol, setRol] = useState('Administrador')

  const [beneficiarios, setBeneficiarios] = useState(BENEFICIARIOS_INI)
  const [donantes, setDonantes] = useState(DONANTES_INI)
  const [donaciones, setDonaciones] = useState(DONACIONES_INI)
  const [articulos, setArticulos] = useState(ARTICULOS_INI)
  const [movimientos, setMovimientos] = useState(MOVIMIENTOS_INI)
  const [egresos, setEgresos] = useState(EGRESOS_INI)

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toast])
  const avisar = (mensaje) => setToast({ mensaje, id: Date.now() })

  // Proyectos con ingresos/ejecución derivados (FI/CO)
  const proyectos = useMemo(() => PROYECTOS_INI.map((p) => ({
    ...p,
    ingresos: donaciones.filter((d) => d.proyectoId === p.id && d.tipo === 'Dinero').reduce((s, d) => s + d.monto, 0),
    ejecutado: egresos.filter((e) => e.proyectoId === p.id).reduce((s, e) => s + e.monto, 0),
  })), [donaciones, egresos])

  const kpis = useMemo(() => {
    const ingresos = donaciones.filter((d) => d.tipo === 'Dinero').reduce((s, d) => s + d.monto, 0)
    const totalEgresos = egresos.reduce((s, e) => s + e.monto, 0)
    const presupuesto = PROYECTOS_INI.reduce((s, p) => s + p.presupuesto, 0)
    const hace30 = fechaRel(-30)
    return {
      ingresos, egresos: totalEgresos, presupuesto,
      fondos: SALDO_INICIAL + ingresos - totalEgresos,
      ejecucion: (totalEgresos / presupuesto) * 100,
      activos: beneficiarios.filter((b) => b.estado === 'Activo').length,
      atencionesMes: beneficiarios.reduce((s, b) => s + b.historial.filter((h) => h.fecha >= hace30).length, 0),
      recaudo30: donaciones.filter((d) => d.fecha >= hace30).reduce((s, d) => s + d.monto, 0),
      donantesActivos: donantes.length,
    }
  }, [donaciones, egresos, beneficiarios, donantes])

  const alertas = useMemo(() => {
    const a = []
    articulos.filter((x) => x.stock < x.stockMinimo).forEach((x) => a.push({ nivel: 'alta', modulo: 'inventario', titulo: `Stock bajo: ${x.nombre}`, detalle: `${fmtNum(x.stock)} ${x.unidad} (mínimo ${fmtNum(x.stockMinimo)})` }))
    articulos.filter((x) => x.vence && diasHasta(x.vence) <= 60).forEach((x) => a.push({ nivel: diasHasta(x.vence) <= 30 ? 'alta' : 'media', modulo: 'inventario', titulo: `Próximo a vencer: ${x.nombre}`, detalle: `Vence el ${fmtFecha(x.vence)} (${diasHasta(x.vence)} días)` }))
    proyectos.filter((p) => p.ejecutado / p.presupuesto > 0.9).forEach((p) => a.push({ nivel: 'alta', modulo: 'finanzas', titulo: `Ejecución > 90 %: ${p.nombre}`, detalle: `${fmtCOP(p.ejecutado)} de ${fmtCOP(p.presupuesto)}` }))
    const pend = donaciones.filter((d) => !d.certificado).length
    if (pend) a.push({ nivel: 'media', modulo: 'donaciones', titulo: `${pend} certificados de donación pendientes`, detalle: 'Emítalos para los donantes' })
    const espera = beneficiarios.filter((b) => b.estado === 'En espera').length
    if (espera) a.push({ nivel: 'media', modulo: 'beneficiarios', titulo: `${espera} beneficiario(s) en lista de espera`, detalle: 'Pendientes de asignación de cupo' })
    return a
  }, [articulos, proyectos, donaciones, beneficiarios])

  /* ---------- Acciones de negocio (lógica de integración entre módulos) ---------- */
  const acciones = {
    crearBeneficiario: (b) => {
      const id = sigId('BEN', beneficiarios)
      setBeneficiarios((l) => [{ ...b, id, ingreso: hoyISO(), historial: [{ fecha: hoyISO(), tipo: 'Ingreso', descripcion: `Registro inicial en ${PROGRAMAS.find((p) => p.id === b.programaId)?.nombre}.`, responsable: rol }] }, ...l])
      avisar(`Beneficiario ${id} registrado correctamente`)
    },
    registrarAtencion: (id, at) => {
      setBeneficiarios((l) => l.map((b) => b.id === id ? { ...b, historial: [...b.historial, { ...at, fecha: hoyISO() }] } : b))
      avisar('Atención registrada en el historial')
    },
    entregarAyuda: (b, art, cant) => {
      const prog = PROYECTOS_INI.find((p) => p.programaId === b.programaId)
      setArticulos((l) => l.map((a) => a.id === art.id ? { ...a, stock: a.stock - cant } : a))
      setMovimientos((l) => [...l, { id: sigId('MOV', l), fecha: hoyISO(), tipo: 'Salida', motivo: 'Entrega a beneficiario', articuloId: art.id, cantidad: cant, referencia: b.id, beneficiarioId: b.id, proyectoId: prog?.id }])
      setBeneficiarios((l) => l.map((x) => x.id === b.id ? { ...x, historial: [...x.historial, { fecha: hoyISO(), tipo: 'Entrega de ayuda', descripcion: `Entrega: ${fmtNum(cant)} ${art.unidad} de ${art.nombre}.`, responsable: rol }] } : x))
      avisar(`Entrega registrada · salida de ${fmtNum(cant)} ${art.unidad} de ${art.nombre}`)
    },
    crearDonante: (d) => {
      const id = sigId('DNT', donantes)
      setDonantes((l) => [...l, { ...d, id }])
      avisar(`Donante ${id} creado`)
    },
    registrarDonacion: (d) => {
      const id = sigId('DON', donaciones)
      setDonaciones((l) => [...l, { ...d, id }])
      if (d.tipo === 'Especie') {
        setArticulos((l) => l.map((a) => a.id === d.articuloId ? { ...a, stock: a.stock + d.cantidad } : a))
        setMovimientos((l) => [...l, { id: sigId('MOV', l), fecha: d.fecha, tipo: 'Entrada', motivo: 'Donación', articuloId: d.articuloId, cantidad: d.cantidad, referencia: id, proyectoId: d.proyectoId }])
        avisar(`Donación ${id} registrada · entrada automática a inventario`)
      } else {
        avisar(`Donación ${id} por ${fmtCOP(d.monto)} registrada como ingreso del proyecto`)
      }
    },
    emitirCertificado: (id) => {
      setDonaciones((l) => l.map((d) => d.id === id ? { ...d, certificado: true } : d))
      avisar('Certificado emitido')
    },
    crearArticulo: (a) => {
      const id = sigId('ART', articulos)
      setArticulos((l) => [...l, { ...a, id }])
      avisar(`Artículo ${id} creado con existencia 0`)
    },
    registrarMovimiento: (m) => {
      const signo = m.tipo === 'Entrada' ? 1 : -1
      const art = articulos.find((a) => a.id === m.articuloId)
      setArticulos((l) => l.map((a) => a.id === m.articuloId ? { ...a, stock: a.stock + signo * m.cantidad } : a))
      setMovimientos((l) => {
        const id = sigId('MOV', l)
        return [...l, { id, fecha: m.fecha, tipo: m.tipo, motivo: m.motivo, articuloId: m.articuloId, cantidad: m.cantidad, referencia: m.referencia || (m.motivo === 'Compra' ? 'Factura de compra' : '—'), proyectoId: m.proyectoId }]
      })
      if (m.tipo === 'Entrada' && m.motivo === 'Compra') {
        setEgresos((l) => [...l, { id: sigId('EGR', l), fecha: m.fecha, proyectoId: m.proyectoId, concepto: `Compra de ${art?.nombre}`, proveedor: 'Proveedor (por definir)', monto: m.cantidad * m.valorUnitario }])
        avisar(`Compra registrada · egreso de ${fmtCOP(m.cantidad * m.valorUnitario)} imputado`)
      } else avisar(`${m.tipo} de inventario registrada`)
    },
  }

  const datos = { beneficiarios, donantes, donaciones, articulos, movimientos, egresos, proyectos }
  const irA = (id) => { setModulo(id); setMenuMovil(false); setVerAlertas(false); window.scrollTo({ top: 0 }) }

  const vista = {
    dashboard: <Dashboard datos={datos} kpis={kpis} alertas={alertas} irA={irA} />,
    beneficiarios: <Beneficiarios datos={datos} acciones={acciones} />,
    donaciones: <Donaciones datos={datos} acciones={acciones} />,
    inventario: <Inventario datos={datos} acciones={acciones} />,
    finanzas: <Finanzas datos={datos} kpis={kpis} />,
    talento: <Talento datos={datos} />,
  }[modulo]

  return (
    <div className="min-h-screen bg-lienzo">
      {/* Shell Bar estilo Fiori */}
      <header className="sticky top-0 z-40 h-14 bg-shell text-white flex items-center gap-3 px-3 sm:px-5 shadow">
        <button className="lg:hidden rounded-md p-1.5 hover:bg-white/10" onClick={() => setMenuMovil(!menuMovil)} aria-label="Menú"><Menu size={20} /></button>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="rounded-lg bg-marca-500 p-1.5"><HandHeart size={20} /></div>
          <div className="leading-tight min-w-0">
            <p className="font-semibold text-sm truncate">Fundación Gran Amigo</p>
            <p className="text-[11px] text-slate-300 hidden sm:block">Sistema Integral de Gestión · ERP</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <select value={rol} onChange={(e) => setRol(e.target.value)} className="hidden md:block rounded-md bg-white/10 px-2 py-1.5 text-xs text-white outline-none hover:bg-white/15" title="Rol simulado (la autenticación real llega en la Fase 2)">
            {['Administrador', 'Contador', 'Trabajador Social', 'Voluntario'].map((r) => <option key={r} className="text-slate-800">{r}</option>)}
          </select>
          <div className="relative">
            <button onClick={() => setVerAlertas(!verAlertas)} className="relative rounded-md p-2 hover:bg-white/10" aria-label="Alertas">
              <Bell size={19} />
              {alertas.length > 0 && <span className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full bg-calido-500 text-[10px] font-bold flex items-center justify-center px-1">{alertas.length}</span>}
            </button>
            {verAlertas && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] rounded-xl bg-white text-slate-700 shadow-2xl ring-1 ring-black/5 overflow-hidden">
                <p className="px-4 py-3 text-sm font-semibold border-b border-slate-100">Notificaciones ({alertas.length})</p>
                <ul className="max-h-80 overflow-y-auto">
                  {alertas.map((a, i) => (
                    <li key={i}><button onClick={() => irA(a.modulo)} className="w-full text-left flex gap-2.5 px-4 py-2.5 hover:bg-slate-50"><AlertTriangle size={15} className={cx('mt-0.5 shrink-0', a.nivel === 'alta' ? 'text-red-500' : 'text-amber-500')} /><span className="text-sm">{a.titulo}<span className="block text-xs text-slate-500">{a.detalle}</span></span></button></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 pl-1">
            <div className="h-8 w-8 rounded-full bg-calido-500 flex items-center justify-center text-xs font-bold">{rol.split(' ').map((x) => x[0]).join('')}</div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Navegación lateral */}
        {menuMovil && <div className="fixed inset-0 top-14 z-30 bg-slate-900/30 lg:hidden" onClick={() => setMenuMovil(false)} />}
        <aside className={cx('fixed lg:sticky top-14 z-30 h-[calc(100vh-3.5rem)] w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform', menuMovil ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Módulos</p>
            {MODULOS.map((m) => {
              const Icono = m.icono
              const activo = modulo === m.id
              const previa = m.id === 'finanzas' || m.id === 'talento'
              return (
                <button key={m.id} onClick={() => irA(m.id)} className={cx('w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition text-left', activo ? 'bg-marca-50 text-marca-700 font-semibold' : 'text-slate-600 hover:bg-slate-50')}>
                  <Icono size={18} className={activo ? 'text-marca-500' : 'text-slate-400'} />
                  <span className="flex-1 leading-tight">{m.titulo}{previa && <span className="block text-[10px] font-normal text-slate-400">Vista previa</span>}</span>
                  <span className={cx('text-[10px] font-semibold rounded px-1.5 py-0.5', activo ? 'bg-marca-100 text-marca-700' : 'bg-slate-100 text-slate-400')}>{m.corto}</span>
                </button>
              )
            })}
          </nav>
          <div className="m-3 rounded-xl bg-gradient-to-br from-marca-500 to-marca-700 p-4 text-white">
            <p className="text-xs opacity-80">Fondos disponibles</p>
            <p className="text-lg font-bold">{fmtCOP(kpis.fondos)}</p>
            <p className="mt-1 text-[11px] opacity-80">Fase 1 · datos en memoria</p>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8" onClick={() => verAlertas && setVerAlertas(false)}>
          {vista}
          <footer className="mt-10 pb-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} {FUNDACION.nombre} · {FUNDACION.web} · Prototipo Fase 1 — los cambios no se guardan al recargar</footer>
        </main>
      </div>

      {toast && (
        <div key={toast.id} className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-lg bg-shell px-4 py-3 text-sm text-white shadow-2xl max-w-[calc(100vw-32px)]">
          <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />{toast.mensaje}
        </div>
      )}
    </div>
  )
}
