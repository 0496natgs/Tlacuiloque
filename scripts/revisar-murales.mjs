/**
 * Cuida lo que se publica: el repositorio es público, así que en content/ solo pueden vivir fichas
 * con `permiso: Público`, completas y sin notas internas. Se corre con `npm run revisar` y también
 * antes de cada publicación (.github/workflows/deploy.yml): si algo falla, el sitio no se actualiza.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parse } from "yaml"

const raiz = process.argv[2] ?? fileURLToPath(new URL("../content", import.meta.url))
const errores = []
const avisos = []
const vacio = (v) => v == null || v === "" || (Array.isArray(v) && !v.filter(Boolean).length)

const notas = readdirSync(raiz, { recursive: true }).filter((f) => f.endsWith(".md"))
for (const nota of notas) {
  const texto = readFileSync(join(raiz, nota), "utf8")
  const mal = (m) => errores.push(`${nota}: ${m}`)
  let ficha
  try {
    ficha = parse(texto.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "") ?? {}
  } catch (e) {
    mal(`las propiedades no se pueden leer (${e.message.split("\n")[0]})`)
    continue
  }
  if ("pendiente" in ficha) mal("lleva «pendiente»; esas notas van en private/Pendientes.md")
  if (/%%[\s\S]*?%%|<!--/.test(texto)) mal("lleva comentarios ocultos, que en GitHub sí se leen")

  if (/^cuadernos[/\\]/.test(nota) && !/index\.md$/.test(nota) && ficha.permiso !== "Público")
    mal(`permiso es «${ficha.permiso ?? "vacío"}»; falta el sí de quien lo dibujó`)
  if (!/^murales[/\\]/.test(nota) || /index\.md$/.test(nota)) continue
  if (ficha.permiso !== "Público")
    mal(`permiso es «${ficha.permiso ?? "vacío"}»; mientras no sea «Público» va en private/`)
  for (const campo of ["clave", "title", "description", "fecha", "escribas", "imagen", "laminas"])
    if (vacio(ficha[campo])) mal(`falta «${campo}»`)
  if (vacio(ficha.alt)) mal("falta «alt», la descripción para quien no ve la imagen")
  for (const campo of ["lugar", "registro", "tipo_evento"])
    if (vacio(ficha[campo])) avisos.push(`${nota}: «${campo}» está vacío`)

  const imagenes = join(raiz, "imagenes", nota.replace(/\.md$/, ""))
  for (const l of ficha.laminas ?? []) {
    const id = String(l).split("|")[0].trim()
    if (!existsSync(`${imagenes}/${id}-480.webp`)) mal(`no encuentro la imagen de la lámina ${id}`)
  }
}

for (const a of avisos) console.log(`  aviso  ${a}`)
for (const e of errores) console.error(`  ERROR  ${e}`)
console.log(`${notas.length} notas revisadas: ${errores.length} errores, ${avisos.length} avisos`)
process.exit(errores.length ? 1 : 0)
