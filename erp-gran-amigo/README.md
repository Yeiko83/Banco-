# ERP Fundación Gran Amigo · Fase 1

Sistema Integral de Gestión (mini-SAP) para la **Fundación Gran Amigo**. Este es el prototipo interactivo con estética SAP Fiori y datos de prueba en memoria.

| Módulo | Estado en Fase 1 |
|---|---|
| Dashboard Ejecutivo (BI) | ✅ KPIs y alertas calculados en vivo |
| Beneficiarios y Programas (CRM Social) | ✅ Crear, filtrar, ficha, historial, registrar atención, entregar ayuda |
| Donantes y Recaudo (SD) | ✅ Crear donantes, registrar donaciones en dinero o especie, campañas, certificado imprimible |
| Inventario y Logística (MM) | ✅ Existencias, kardex, entradas/salidas, compras, alertas de mínimo y vencimiento |
| Finanzas por Proyectos (FI/CO) | 👁 Vista previa (presupuesto vs. ejecución, egresos) |
| Talento Humano (HCM) | 👁 Vista previa (personal, turnos, horas) |

## Ejecutar en local

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/ para Hostinger
```

## Estructura

```
erp-gran-amigo/
├── src/App.jsx              ← prototipo completo (un solo archivo React)
├── database/schema.sql      ← esquema PostgreSQL/Supabase (probado en PG 16)
├── docs/ARQUITECTURA.md     ← stack, módulos, ER, roles, hoja de ruta
├── docs/DESPLIEGUE_HOSTINGER.md
└── public/.htaccess         ← HTTPS + SPA para Hostinger
```
