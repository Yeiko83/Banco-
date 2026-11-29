# Arquitectura · ERP Fundación Gran Amigo

## 1. Stack tecnológico recomendado

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend | **React 18 + Vite + Tailwind CSS + Lucide Icons** | SPA rápida y ligera. El build son archivos estáticos que el hosting compartido de Hostinger sirve sin Node.js. |
| Backend / BD | **Supabase (PostgreSQL 16)** | Base de datos relacional gestionada, autenticación, **Row Level Security** para los roles, Storage para soportes y PDF, y API REST/Realtime generada automáticamente. Plan gratuito suficiente para arrancar. |
| Lógica de negocio | Funciones y triggers PL/pgSQL + Supabase Edge Functions | Las integraciones entre módulos (donación → inventario → contabilidad) viven en la BD: son transaccionales y no dependen del navegador. |
| Hosting | **Hostinger** → subdominio `erp.fundaciongranamigo.org` | Sirve el frontend estático con SSL gratuito. El sitio público `www` no se toca. |
| Reportes | PDF desde el navegador (Fase 1) y Edge Function con plantilla (Fase 2) | Certificados de donación e informes para donantes. |

> **¿Por qué no Node.js en Hostinger?** El hosting compartido no mantiene procesos Node en ejecución de forma fiable. Con Supabase no hace falta un servidor propio: el navegador habla directamente con la API y la seguridad se impone en PostgreSQL (RLS). Si más adelante necesitan un backend propio, puede ir en un VPS de Hostinger sin cambiar el frontend.

```
 Usuario (navegador)
      │  HTTPS
      ▼
 erp.fundaciongranamigo.org  ← Hostinger (archivos estáticos: index.html + assets)
      │  supabase-js (JWT del usuario)
      ▼
 Supabase ── Auth (roles) ── PostgreSQL + RLS ── Storage (PDF, soportes) ── Edge Functions
```

## 2. Módulos e integraciones (estilo SAP)

| # | Módulo | Equivalente SAP | Tablas principales |
|---|---|---|---|
| 1 | Beneficiarios y Programas | CRM | `beneficiarios`, `inscripciones`, `atenciones`, `indicadores_impacto` |
| 2 | Donantes y Recaudo | SD | `donantes`, `campanas`, `donaciones`, `donacion_items`, `certificados_donacion` |
| 3 | Finanzas por Proyectos | FI/CO | `programas`, `proyectos`, `centros_costo`, `presupuestos`, `transacciones`, `cuentas_bancarias`, `terceros` |
| 4 | Inventario y Logística | MM | `bodegas`, `articulos`, `lotes`, `movimientos_inventario`, vista `v_existencias` |
| 5 | Talento Humano | HCM | `personal`, `turnos`, `registro_horas` |
| 6 | Dashboard | BI | vistas `v_ejecucion_proyectos`, `v_fondos_disponibles`, `v_existencias` |
| — | Transversal | Basis | `perfiles` (roles), `auditoria` |

**Flujos integrados**, ya simulados en el prototipo:

1. **Donación en dinero** → `donaciones` → transacción de **ingreso** imputada al proyecto/centro de costo.
2. **Donación en especie** → `donaciones` + `donacion_items` → **entrada** automática en `movimientos_inventario`.
3. **Entrega a beneficiario** → **salida** de inventario + registro en `atenciones` (historial).
4. **Compra de insumos** → **entrada** de inventario + transacción de **egreso** en el centro de costo.
5. **Certificado de donación** → `certificados_donacion` (numeración consecutiva, PDF en Storage).

El stock **nunca se edita a mano**: se calcula desde el kardex (`movimientos_inventario`), igual que en SAP MM.

## 3. Modelo de datos (resumen entidad-relación)

```mermaid
erDiagram
  PROGRAMAS ||--o{ PROYECTOS : agrupa
  CENTROS_COSTO ||--o{ PROYECTOS : imputa
  PROYECTOS ||--o{ PRESUPUESTOS : tiene
  PROYECTOS ||--o{ TRANSACCIONES : registra
  BENEFICIARIOS ||--o{ INSCRIPCIONES : participa
  PROYECTOS ||--o{ INSCRIPCIONES : recibe
  BENEFICIARIOS ||--o{ ATENCIONES : historial
  BENEFICIARIOS ||--o{ INDICADORES_IMPACTO : mide
  DONANTES ||--o{ DONACIONES : realiza
  CAMPANAS ||--o{ DONACIONES : agrupa
  PROYECTOS ||--o{ DONACIONES : destino
  DONACIONES ||--o{ DONACION_ITEMS : detalla
  DONACIONES ||--o| CERTIFICADOS_DONACION : genera
  ARTICULOS ||--o{ DONACION_ITEMS : es
  ARTICULOS ||--o{ MOVIMIENTOS_INVENTARIO : kardex
  BODEGAS ||--o{ MOVIMIENTOS_INVENTARIO : ubica
  BENEFICIARIOS ||--o{ MOVIMIENTOS_INVENTARIO : recibe
  PERSONAL ||--o{ TURNOS : asignado
  PERSONAL ||--o{ REGISTRO_HORAS : reporta
  PROYECTOS ||--o{ REGISTRO_HORAS : dedica
  PERFILES ||--o| PERSONAL : accede
```

El script completo y probado en PostgreSQL 16 está en [`../database/schema.sql`](../database/schema.sql).

## 4. Roles y permisos (Fase 2 – RLS)

| Módulo | Administrador | Contador | Trabajador Social | Voluntario |
|---|---|---|---|---|
| Dashboard | Total | Total | Solo social | — |
| Beneficiarios | CRUD | Lectura | CRUD | Lectura limitada (sin datos sensibles) |
| Donantes y donaciones | CRUD | CRUD + certificados | Lectura | — |
| Finanzas | CRUD | CRUD + conciliación | — | — |
| Inventario | CRUD | Lectura + valorización | Salidas (entregas) | Entradas y salidas de bodega |
| Talento Humano | CRUD | Lectura (nómina) | Lectura | Sus propios turnos y horas |

## 5. Hoja de ruta

- **Fase 1 (actual):** arquitectura, esquema de BD y prototipo interactivo con datos en memoria.
- **Fase 2:** Supabase en producción, login con roles y RLS, triggers de integración, auditoría, CRUD completo de Finanzas y Talento Humano, certificados PDF numerados.
- **Fase 3:** informes para donantes y entes de control (RTE/DIAN, informe de gestión), importación de datos existentes desde Excel, copias de seguridad y monitoreo.

## 6. Cumplimiento a validar con la Fundación

- **Ley 1581 de 2012 (Habeas Data):** autorización del titular (campo `autoriza_datos`) y política de tratamiento publicada.
- **Régimen Tributario Especial:** texto y firmas del certificado de donación (arts. 125-2 y 257 del Estatuto Tributario). La plantilla del prototipo debe revisarla el Revisor Fiscal.
- Menores de edad: acceso restringido por rol a sus datos.
