-- =====================================================================
--  ERP Fundación Gran Amigo · Esquema relacional (PostgreSQL / Supabase)
--  Fase 1: diseño. En la Fase 2 se activan RLS por rol y la API.
-- =====================================================================
create extension if not exists "pgcrypto";

-- ---------- Tipos de dominio ----------
create type rol_usuario      as enum ('administrador','contador','trabajador_social','voluntario');
create type estado_benef     as enum ('activo','en_espera','egresado','retirado');
create type nivel_vulnerab   as enum ('alta','media','baja');
create type tipo_persona     as enum ('natural','juridica');
create type frecuencia_don   as enum ('recurrente','esporadico');
create type tipo_donacion    as enum ('dinero','especie');
create type tipo_movimiento  as enum ('entrada','salida');
create type motivo_mov       as enum ('donacion','compra','entrega_beneficiario','entrega_comunitaria',
                                      'traslado','ajuste_positivo','ajuste_negativo','baja_vencimiento');
create type tipo_vinculacion as enum ('empleado','voluntario','contratista');

-- =====================================================================
--  0. SEGURIDAD Y AUDITORÍA (transversal)
-- =====================================================================
create table perfiles (                     -- 1:1 con auth.users de Supabase
  id            uuid primary key references auth.users(id) on delete cascade,
  nombre        text not null,
  rol           rol_usuario not null default 'voluntario',
  activo        boolean not null default true,
  creado_en     timestamptz not null default now()
);

create table auditoria (
  id            bigserial primary key,
  tabla         text not null,
  registro_id   text not null,
  accion        text not null check (accion in ('INSERT','UPDATE','DELETE')),
  datos_antes   jsonb,
  datos_despues jsonb,
  usuario_id    uuid references perfiles(id),
  fecha         timestamptz not null default now()
);

-- =====================================================================
--  3. FI/CO – Estructura financiera (se crea primero: otros módulos la referencian)
-- =====================================================================
create table programas (
  id            uuid primary key default gen_random_uuid(),
  codigo        text unique not null,                 -- PRG-01
  nombre        text not null,
  descripcion   text,
  activo        boolean not null default true
);

create table centros_costo (
  id            uuid primary key default gen_random_uuid(),
  codigo        text unique not null,                 -- CC-110
  nombre        text not null
);

create table proyectos (
  id            uuid primary key default gen_random_uuid(),
  codigo        text unique not null,                 -- PRY-01
  programa_id   uuid references programas(id),
  centro_costo_id uuid not null references centros_costo(id),
  nombre        text not null,
  responsable_id uuid,                                -- FK a personal (abajo)
  fecha_inicio  date,
  fecha_fin     date,
  activo        boolean not null default true
);

create table cuentas_bancarias (
  id            uuid primary key default gen_random_uuid(),
  banco         text not null,
  numero        text not null,
  tipo          text not null check (tipo in ('ahorros','corriente','caja')),
  saldo_inicial numeric(16,2) not null default 0
);

create table presupuestos (
  id            uuid primary key default gen_random_uuid(),
  proyecto_id   uuid not null references proyectos(id),
  vigencia      int  not null,                        -- año fiscal
  rubro         text not null,                        -- alimentación, nómina, etc.
  valor         numeric(16,2) not null check (valor >= 0),
  unique (proyecto_id, vigencia, rubro)
);

create table terceros (                               -- proveedores y otros terceros contables
  id            uuid primary key default gen_random_uuid(),
  tipo_persona  tipo_persona not null,
  documento     text unique not null,
  nombre        text not null,
  email         text,
  telefono      text
);

-- Libro único de transacciones: todo ingreso o egreso pasa por aquí
create table transacciones (
  id            uuid primary key default gen_random_uuid(),
  numero        text unique not null,                 -- ING-2026-0001 / EGR-2026-0001
  fecha         date not null,
  naturaleza    text not null check (naturaleza in ('ingreso','egreso')),
  proyecto_id   uuid not null references proyectos(id),
  cuenta_id     uuid references cuentas_bancarias(id),
  tercero_id    uuid references terceros(id),
  concepto      text not null,
  rubro         text,
  valor         numeric(16,2) not null check (valor > 0),
  soporte_url   text,                                 -- factura/recibo en Storage
  conciliada    boolean not null default false,       -- conciliación bancaria básica
  origen_tabla  text,                                 -- 'donaciones' | 'movimientos_inventario' | null
  origen_id     uuid,
  creado_por    uuid references perfiles(id),
  creado_en     timestamptz not null default now()
);

-- =====================================================================
--  1. CRM SOCIAL – Beneficiarios
-- =====================================================================
create table beneficiarios (
  id              uuid primary key default gen_random_uuid(),
  codigo          text unique not null,               -- BEN-0001
  tipo_documento  text not null check (tipo_documento in ('CC','TI','RC','CE','PPT','PA')),
  documento       text not null,
  nombres         text not null,
  apellidos       text not null,
  fecha_nacimiento date not null,
  genero          char(1) check (genero in ('F','M','O')),
  telefono        text,
  direccion       text,
  barrio          text,
  localidad       text,
  municipio       text default 'Bogotá D.C.',
  estado          estado_benef not null default 'activo',
  vulnerabilidad  nivel_vulnerab not null default 'media',
  autoriza_datos  boolean not null default false,     -- Ley 1581 de 2012
  fecha_ingreso   date not null default current_date,
  creado_por      uuid references perfiles(id),
  unique (tipo_documento, documento)
);

create table inscripciones (                         -- N:M beneficiario ↔ programa/proyecto
  id              uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  proyecto_id     uuid not null references proyectos(id),
  fecha_inicio    date not null default current_date,
  fecha_fin       date,
  estado          estado_benef not null default 'activo'
);

create table atenciones (                            -- historial de atención
  id              uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  proyecto_id     uuid references proyectos(id),
  fecha           date not null default current_date,
  tipo            text not null,                      -- ingreso, seguimiento, visita, remisión, entrega
  descripcion     text not null,
  responsable_id  uuid references perfiles(id)
);

create table indicadores_impacto (                   -- seguimiento de impacto (peso, notas, etc.)
  id              uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  indicador       text not null,                      -- 'peso_kg', 'promedio_notas'
  valor           numeric(10,2) not null,
  fecha           date not null default current_date
);

-- =====================================================================
--  2. SD – Donantes y recaudo
-- =====================================================================
create table donantes (
  id              uuid primary key default gen_random_uuid(),
  codigo          text unique not null,               -- DNT-0001
  tipo_persona    tipo_persona not null,
  documento       text unique not null,               -- NIT / CC
  nombre          text not null,
  frecuencia      frecuencia_don not null default 'esporadico',
  email           text,
  telefono        text,
  ciudad          text,
  autoriza_datos  boolean not null default false
);

create table campanas (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null,
  meta            numeric(16,2) not null default 0,
  fecha_inicio    date,
  fecha_fin       date
);

create table donaciones (
  id              uuid primary key default gen_random_uuid(),
  numero          text unique not null,               -- DON-2026-0001
  fecha           date not null,
  donante_id      uuid not null references donantes(id),
  tipo            tipo_donacion not null,
  valor           numeric(16,2) not null check (valor > 0), -- dinero o valor estimado en especie
  medio_pago      text,                               -- solo dinero
  proyecto_id     uuid not null references proyectos(id),
  campana_id      uuid references campanas(id),
  cuenta_id       uuid references cuentas_bancarias(id),
  observaciones   text,
  creado_por      uuid references perfiles(id)
);

create table donacion_items (                        -- detalle de donaciones en especie
  id              uuid primary key default gen_random_uuid(),
  donacion_id     uuid not null references donaciones(id) on delete cascade,
  articulo_id     uuid not null,                      -- FK a articulos (abajo)
  cantidad        numeric(12,2) not null check (cantidad > 0),
  valor_unitario  numeric(14,2) not null check (valor_unitario >= 0)
);

create table certificados_donacion (
  id              uuid primary key default gen_random_uuid(),
  numero          text unique not null,               -- CD-2026-0001
  donacion_id     uuid not null unique references donaciones(id),
  fecha_emision   date not null default current_date,
  pdf_url         text,
  emitido_por     uuid references perfiles(id)
);

-- =====================================================================
--  4. MM – Inventario y logística
-- =====================================================================
create table bodegas (
  id              uuid primary key default gen_random_uuid(),
  nombre          text unique not null,
  direccion       text
);

create table articulos (
  id              uuid primary key default gen_random_uuid(),
  codigo          text unique not null,               -- ART-0001
  nombre          text not null,
  categoria       text not null,                      -- Alimentos, Medicamentos, Insumos, Ropa…
  unidad          text not null,
  stock_minimo    numeric(12,2) not null default 0,
  valor_referencia numeric(14,2) not null default 0,
  controla_lote   boolean not null default false
);
alter table donacion_items add foreign key (articulo_id) references articulos(id);

create table lotes (                                 -- vencimientos (alimentos/medicamentos)
  id              uuid primary key default gen_random_uuid(),
  articulo_id     uuid not null references articulos(id),
  bodega_id       uuid not null references bodegas(id),
  lote            text,
  fecha_vencimiento date
);

-- Kardex: el stock SIEMPRE se calcula desde aquí (nunca se edita a mano)
create table movimientos_inventario (
  id              uuid primary key default gen_random_uuid(),
  numero          text unique not null,               -- MOV-0001
  fecha           date not null default current_date,
  tipo            tipo_movimiento not null,
  motivo          motivo_mov not null,
  articulo_id     uuid not null references articulos(id),
  bodega_id       uuid not null references bodegas(id),
  lote_id         uuid references lotes(id),
  cantidad        numeric(12,2) not null check (cantidad > 0),
  valor_unitario  numeric(14,2) not null default 0,
  proyecto_id     uuid references proyectos(id),      -- imputación a centro de costo
  beneficiario_id uuid references beneficiarios(id),  -- si es entrega individual
  donacion_id     uuid references donaciones(id),     -- si proviene de una donación
  referencia      text,
  creado_por      uuid references perfiles(id)
);

create view v_existencias as
select a.id as articulo_id, a.codigo, a.nombre, a.categoria, a.unidad, m.bodega_id,
       sum(case when m.tipo = 'entrada' then m.cantidad else -m.cantidad end) as stock,
       a.stock_minimo,
       sum(case when m.tipo = 'entrada' then m.cantidad else -m.cantidad end) < a.stock_minimo as bajo_minimo
from articulos a
left join movimientos_inventario m on m.articulo_id = a.id
group by a.id, m.bodega_id;

-- =====================================================================
--  5. HCM – Talento humano y voluntariado
-- =====================================================================
create table personal (
  id              uuid primary key default gen_random_uuid(),
  perfil_id       uuid references perfiles(id),       -- si tiene acceso al sistema
  tipo            tipo_vinculacion not null,
  documento       text unique not null,
  nombre          text not null,
  cargo           text,
  email           text,
  telefono        text,
  fecha_ingreso   date,
  activo          boolean not null default true
);
alter table proyectos add foreign key (responsable_id) references personal(id);

create table turnos (
  id              uuid primary key default gen_random_uuid(),
  personal_id     uuid not null references personal(id),
  proyecto_id     uuid not null references proyectos(id),
  fecha           date not null,
  hora_inicio     time not null,
  hora_fin        time not null,
  tarea           text,
  check (hora_fin > hora_inicio)
);

create table registro_horas (
  id              uuid primary key default gen_random_uuid(),
  personal_id     uuid not null references personal(id),
  proyecto_id     uuid not null references proyectos(id),
  fecha           date not null,
  horas           numeric(5,2) not null check (horas > 0 and horas <= 24),
  actividad       text,
  aprobado_por    uuid references perfiles(id)
);

-- =====================================================================
--  6. BI – Vistas para el Dashboard
-- =====================================================================
create view v_ejecucion_proyectos as
select p.id, p.codigo, p.nombre, cc.codigo as centro_costo,
       coalesce((select sum(valor) from presupuestos pr where pr.proyecto_id = p.id
                 and pr.vigencia = extract(year from current_date)), 0) as presupuesto,
       coalesce((select sum(valor) from transacciones t where t.proyecto_id = p.id and t.naturaleza = 'ingreso'), 0) as ingresos,
       coalesce((select sum(valor) from transacciones t where t.proyecto_id = p.id and t.naturaleza = 'egreso'), 0) as ejecutado
from proyectos p join centros_costo cc on cc.id = p.centro_costo_id;

create view v_fondos_disponibles as
select coalesce((select sum(saldo_inicial) from cuentas_bancarias), 0)
     + coalesce(sum(case when naturaleza = 'ingreso' then valor else -valor end), 0) as fondos
from transacciones;

-- Índices de consulta frecuente
create index on atenciones (beneficiario_id, fecha desc);
create index on donaciones (donante_id, fecha desc);
create index on movimientos_inventario (articulo_id, fecha);
create index on transacciones (proyecto_id, fecha);
create index on registro_horas (proyecto_id, fecha);

-- Fase 2: triggers de integración (donación en dinero → transacción de ingreso;
-- donación en especie → movimiento de entrada; compra → transacción de egreso),
-- trigger de auditoría genérico y políticas RLS por rol.
