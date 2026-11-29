# Publicar el ERP en `erp.fundaciongranamigo.org` (Hostinger)

El prototipo se publica como archivos estáticos en un **subdominio**, así el sitio principal `www.fundaciongranamigo.org` no se modifica.

## 1. Crear el subdominio (una sola vez)

1. Entre a **hPanel** → *Sitios web* → `fundaciongranamigo.org` → **Dominios → Subdominios**.
2. Cree el subdominio `erp`. Hostinger crea una carpeta, normalmente `public_html/erp` o `domains/fundaciongranamigo.org/public_html/erp`. Anote la ruta exacta.
3. En **Seguridad → SSL**, verifique que el certificado cubra `erp.fundaciongranamigo.org`. Puede tardar unos minutos en emitirse.

> Si el DNS del dominio no está en Hostinger, cree en su proveedor de DNS un registro **A** `erp` que apunte a la IP del hosting (visible en hPanel).

## 2. Generar el build

```bash
cd erp-gran-amigo
npm install
npm run build        # genera la carpeta dist/ (incluye .htaccess)
```

## 3. Subir los archivos

### Opción A: manual (Administrador de archivos)
1. hPanel → **Administrador de archivos** → abra la carpeta del subdominio.
2. Suba **el contenido** de `dist/` (`index.html`, `.htaccess` y la carpeta `assets/`), no la carpeta `dist` misma.
3. Abra https://erp.fundaciongranamigo.org.

### Opción B: automática con GitHub Actions (FTP)
El flujo `.github/workflows/erp-deploy-hostinger.yml` compila y sube por FTP cuando lo ejecuta a mano (*Actions → Desplegar ERP en Hostinger → Run workflow*).

En GitHub → *Settings → Secrets and variables → Actions*, cree:

| Secreto | Valor (en hPanel → Archivos → Cuentas FTP) |
|---|---|
| `HOSTINGER_FTP_SERVER` | p. ej. `ftp.fundaciongranamigo.org` o la IP |
| `HOSTINGER_FTP_USERNAME` | usuario FTP |
| `HOSTINGER_FTP_PASSWORD` | contraseña FTP |
| `HOSTINGER_FTP_DIR` | carpeta del subdominio, terminada en `/` (p. ej. `domains/fundaciongranamigo.org/public_html/erp/`) |

Recomendación: cree en hPanel una **cuenta FTP limitada a la carpeta del subdominio**. Así el despliegue nunca puede tocar el sitio principal.

## 4. Seguridad mientras sea prototipo

- La Fase 1 **no guarda datos** (todo está en memoria y se pierde al recargar) y usa datos ficticios.
- El `index.html` incluye `noindex` para que Google no lo indexe.
- Para restringir el acceso antes de la Fase 2, en hPanel → **Seguridad → Directorios protegidos con contraseña**, proteja la carpeta `erp`.
- No suba datos reales de beneficiarios hasta tener la Fase 2 (autenticación + RLS).
