# BuscaDominio por PedritoTech

Herramienta web gratuita que comprueba si un dominio está disponible y se puede
registrar, sugiere ideas de dominios según tu nicho y explica cómo
posicionarlo correctamente.

- **Buscador de dominio:** escribe un dominio (con o sin TLD) y revisa su
  disponibilidad y la de sus variantes (.com, .net, .org, .io, .co, .app,
  .dev, .online, .shop, .cu).
- **Ideas por nicho:** escribe tu palabra clave (café, hosting, ropa…) y
  genera hasta 24 ideas de dominios con su disponibilidad y puntuación.
- **Posicionamiento:** guía corta y práctica + puntuación 0–100 por dominio
  (longitud, TLD, palabra clave, guiones y números).

## Cómo comprueba la disponibilidad

Sin claves de API de pago. Usa el RDAP público
(`https://rdap.org/domain/<dominio>`): un 404 significa que el dominio no
está registrado (disponible); un 200 significa registrado, y se muestran el
registrador y la fecha de expiración cuando el RDAP las trae. Si el RDAP no
responde, se confirma con DNS-over-HTTPS de Cloudflare. Cuando el DNS no
deja claro si el dominio existe, se hace una prueba web (GET a https:// y
luego a http://): cualquier respuesta confirma que está registrado. El .cu
no publica RDAP: se comprueba por DNS y por web, y su resultado es solo
orientativo.

## Desarrollo local

```bash
npm install
npm run dev
```

## Despliegue en Vercel

El proyecto se llama `buscadominio`, así que Vercel le asigna el subdominio
`buscadominio.vercel.app`. Sin variables de entorno obligatorias.

```bash
npm run build
```

O conecta el repositorio en https://vercel.com/new y despliega desde `main`.

## Créditos

© 2026 PedritoTech — Pedro Martínez Figueredo. BuscaDominio es una
herramienta gratuita de PedritoTech.

- Web: https://pedritotech.cu
- Correo: soporte@pedritotech.cu
- WhatsApp: +53 53274074
- Telegram: @PedritoTech
- Camagüey, Cuba
