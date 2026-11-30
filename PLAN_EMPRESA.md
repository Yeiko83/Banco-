# Plan de empresa: "Clipo" — vídeo corto automatizado para pymes hispanohablantes

> Preparado el 30/11/2026. Las cifras de mercado y de ingresos son **estimaciones de planificación**, no datos verificados: valídalas antes de invertir dinero.

## 1. Resumen en 30 segundos

- **Qué:** un servicio (primero) y una herramienta SaaS (después) que genera y publica cada día vídeos cortos (Shorts, Reels, TikTok) para negocios pequeños en español, usando el pipeline que ya tienes en `youtube-auto/` (guion con Claude → voz → imágenes → montaje → subida).
- **Por qué este nicho:** el vídeo corto es el canal de captación con más crecimiento, las pymes saben que "tienen que estar" pero no tienen tiempo ni equipo, y casi todas las herramientas de IA para vídeo están pensadas en inglés.
- **Ventaja inicial:** ya tienes el 70 % del producto técnico funcionando y probado con tu propio canal (`historial.json`).
- **Meta de valoración (>1 M€):** las empresas SaaS pequeñas se suelen vender por 3–6 veces sus ingresos anuales recurrentes (ARR). Con unos **250.000 € de ARR** (≈ 420 clientes pagando 49 €/mes) una valoración de 1 M€ o más es razonable.

## 2. Por qué este nicho y no otro

| Criterio | Vídeo corto para pymes (ES) | Otros que descarté |
|---|---|---|
| Demanda creciente | Alta: todas las plataformas empujan el formato corto | Cripto/trading: volátil y muy regulado |
| Competencia en español | Media-baja | Cursos online: saturado |
| Lo que ya tienes | Pipeline funcionando | Dropshipping: requiere capital en stock y anuncios |
| Ingresos recurrentes | Sí (suscripción mensual) | Afiliación: ingresos irregulares |
| Coste por cliente | Muy bajo (herramientas gratuitas o baratas) | — |

**Clientes ideales (por orden de facilidad de venta):** clínicas dentales y estéticas, inmobiliarias, restaurantes, gimnasios, academias y abogados/gestorías locales. Todos tienen margen alto por cliente y necesitan visibilidad local.

## 3. Producto por fases

**Fase A — Servicio "hecho por ti" (meses 1–3)**
- El cliente rellena un formulario (sector, ciudad, tono, ofertas).
- Tú (con Claude) generas 20–30 vídeos al mes, el cliente los aprueba en una carpeta compartida y se publican.
- Precio: **149–299 €/mes**. Pocos clientes, mucho aprendizaje.

**Fase B — Semi-automático (meses 4–8)**
- Panel web simple: el cliente ve el calendario, aprueba o rechaza cada vídeo con un clic.
- Plantillas por sector (las 6 de arriba).
- Precio: **79–149 €/mes**.

**Fase C — SaaS autoservicio (meses 9–18)**
- Registro, pago con tarjeta, conexión directa de sus cuentas de YouTube/Instagram/TikTok.
- Planes: **29 € (Básico), 49 € (Pro), 99 € (Agencia, varias marcas)**.

## 4. Cambios técnicos necesarios sobre `youtube-auto/`

1. **Multi-cliente:** que `pipeline.py` reciba una carpeta de cliente (`clientes/<id>/`) con su propio `.env`, voz, logo y token.
2. **Formato vertical 1080×1920** y duración 30–60 s en `ensamblar_video.py`.
3. **Subtítulos quemados** (FFmpeg + transcripción) — en vídeo corto casi todo se ve sin sonido.
4. **Logo y llamada a la acción final** con los datos del negocio.
5. **Publicación en Instagram y TikTok** (APIs oficiales; requieren revisión de app).
6. **Licencias:** revisa los términos de uso comercial de Edge-TTS y Pollinations. Para clientes de pago probablemente tendrás que pasar a servicios con licencia comercial clara (p. ej. ElevenLabs para voz, un generador de imágenes de pago). Súmalo al coste.
7. **Aprobación humana antes de publicar** en nombre de un cliente: evita publicar errores o afirmaciones falsas sobre su negocio.

## 5. Plan de ventas (primeros 90 días)

| Semana | Acción | Objetivo |
|---|---|---|
| 1 | Crea 3 vídeos de demostración por sector (inventando un negocio ficticio claramente marcado como ejemplo) | Portafolio |
| 1–2 | Página de aterrizaje simple (puedes reutilizar `index.html`) con ejemplos y formulario | Captar contactos |
| 2–6 | Lista de 300 negocios locales y contacto directo: "te hago 3 vídeos gratis de tu negocio" | 10 pruebas gratuitas |
| 4–8 | Convertir pruebas en clientes de pago | **5 clientes = ~1.000 €/mes** |
| 8–12 | Casos de éxito, referidos (1 mes gratis por cliente recomendado) | **15 clientes** |

Puedes usar el skill `lead-finder` para generar la lista de prospectos a partir de la web de un negocio de ejemplo.

## 6. Proyección financiera (escenario base, estimado)

| Mes | Clientes | Precio medio | MRR | ARR | Valoración orientativa (4×ARR) |
|---|---|---|---|---|---|
| 3 | 15 | 180 € | 2.700 € | 32 k€ | — |
| 6 | 50 | 110 € | 5.500 € | 66 k€ | ~260 k€ |
| 12 | 200 | 65 € | 13.000 € | 156 k€ | ~620 k€ |
| 18 | 420 | 50 € | 21.000 € | 252 k€ | **~1 M€** |

Costes mensuales estimados: 20–35 % de los ingresos (IA, voz, servidores, herramientas, gestoría). Riesgos principales: abandono de clientes (*churn*) y cambios en las APIs de las redes sociales. Mantener el *churn* por debajo del 5 % mensual es la clave de todo el plan.

## 7. Estructura legal y cómo llega el dinero a tu cuenta

Las ganancias **no se "transfieren" desde la empresa a tu cuenta personal de forma automática** ni las puede mover una IA: deben pasar por la estructura legal correcta para que sean tuyas sin problemas fiscales.

1. **Al empezar (Fase A):** date de alta como **autónomo** (en España: Hacienda modelo 036/037 + Seguridad Social; revisa la tarifa plana de nuevos autónomos). Factura a tus clientes con IVA.
2. **Cobros:** usa Stripe o similar. Stripe envía automáticamente los cobros a la cuenta bancaria que tú configures en su panel; ahí es donde introduces **tú** tu IBAN (o, mejor, el de una cuenta separada solo para el negocio).
3. **Al superar ~40–60 k€ de beneficio anual:** valora con un asesor pasar a **Sociedad Limitada (SL)**. Entonces el dinero llega a ti como nómina de administrador o dividendos.
4. **Contrata una gestoría** desde el primer mes (40–80 €/mes): IVA trimestral, IRPF y obligaciones de protección de datos (RGPD), porque manejarás cuentas y datos de clientes.

Si vives fuera de España, los pasos equivalentes cambian: dímelo y lo adapto a tu país.

## 8. Lo que puedes hacer mañana por la mañana

1. Leer este plan y decidir si el nicho te convence (o pedirme otro).
2. Elegir **un** sector para empezar (recomiendo clínicas estéticas o inmobiliarias).
3. Pedirme: *"Adapta youtube-auto a formato vertical con subtítulos y crea 3 vídeos de demostración para una inmobiliaria ficticia"*.
4. Pedirme la página de aterrizaje y la lista de 300 prospectos de tu ciudad.
5. Pedir cita con una gestoría para el alta de autónomo.
