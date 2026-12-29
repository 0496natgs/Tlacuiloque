// Después de construir, le dice al navegador qué puede cargar cada página: solo archivos de este
// sitio. Los guiones escritos dentro de la página se permiten uno por uno, por su huella; cualquier
// otro, propio o ajeno, no corre.
//   npx quartz build && node scripts/seguridad.mjs   (o npm run construir)
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const raiz = path.resolve(process.argv[2] ?? "public")
const MARCA = '<meta http-equiv="Content-Security-Policy"'

const huella = (texto) =>
  `'sha256-${crypto.createHash("sha256").update(texto, "utf8").digest("base64")}'`

function politica(html) {
  const guiones = new Set()
  for (const [, atributos, cuerpo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\ssrc\s*=/i.test(atributos) && cuerpo) guiones.add(huella(cuerpo))
  }
  return [
    "default-src 'self'",
    ["script-src 'self'", ...guiones].join(" "),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' mailto:",
  ].join("; ")
}

let paginas = 0
for (const nombre of fs.readdirSync(raiz, { recursive: true })) {
  if (!nombre.endsWith(".html")) continue
  const archivo = path.join(raiz, nombre)
  const html = fs.readFileSync(archivo, "utf8")
  if (html.includes(MARCA)) continue
  if (!/<head[^>]*>/i.test(html)) throw new Error(`${nombre} no tiene <head>`)
  const ajeno = html.match(
    /<(?:script|link|img|iframe)\b[^>]*\s(?:src|href)="(https?:)?\/\/(?!tlacuiloque\.com)[^"]*"/i,
  )
  if (ajeno) throw new Error(`${nombre} carga algo de otro sitio: ${ajeno[0]}`)
  const meta = `${MARCA} content="${politica(html)}"/>`
  fs.writeFileSync(
    archivo,
    html.replace(/<head[^>]*>/i, (cabeza) => cabeza + meta),
  )
  paginas++
}
if (!paginas) throw new Error(`No hay páginas nuevas en ${raiz}: construye el sitio primero`)
console.log(`${paginas} páginas protegidas`)
