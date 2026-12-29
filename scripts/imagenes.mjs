// Convierte los originales de private/originales/<mural>/ en WebP listos para la web.
//
//   npm run imagenes              → solo lo nuevo o lo que cambió
//   npm run imagenes -- gbas      → solo ese mural
//   npm run imagenes -- --todo    → vuelve a hacer todo
//
// Cada original se llama <escriba>-<número>.<ext>, por ejemplo magy-01.jpg. De cada uno salen tres
// tamaños en content/imagenes/murales/<mural>/ y sus medidas quedan en
// quartz/components/tlacuiloque/imagenes.json, de donde las lee el sitio.
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"

const ORIGEN = "private/originales"
const DESTINO = "content/imagenes/murales"
const INDICE = "quartz/components/tlacuiloque/imagenes.json"
const CHICA = 480
const MEDIANA = 1200
const GRANDE = 2400
const CUADERNO = 1500
// Murales de una sola lámina con letra muy pequeña: se guardan más grandes para poder acercarse.
const GRANDE_ESPECIAL = { "mujeres-charrua": 3600, "celulas-salud": 3000 }

const args = process.argv.slice(2)
const todo = args.includes("--todo")
const solo = args.filter((a) => !a.startsWith("--"))

const indice = fs.existsSync(INDICE) ? JSON.parse(fs.readFileSync(INDICE, "utf8")) : {}
const murales = fs
  .readdirSync(ORIGEN, { withFileTypes: true })
  .filter((d) => d.isDirectory() && (solo.length === 0 || solo.includes(d.name)))
  .map((d) => d.name)
  // Solo lo que ya tiene su ficha: así nada de private/ llega a content/ por accidente.
  .filter((d) => ["murales", "cuadernos"].some((c) => fs.existsSync(`content/${c}/${d}.md`)))

let hechas = 0
for (const mural of murales) {
  const destino = path.join(DESTINO, mural)
  fs.mkdirSync(destino, { recursive: true })
  const grande = GRANDE_ESPECIAL[mural] ?? GRANDE
  const esCuaderno = fs.existsSync(`content/cuadernos/${mural}.md`)
  const entradas = {}
  const archivos = fs
    .readdirSync(path.join(ORIGEN, mural))
    .filter((f) => /\.(png|jpe?g|tiff?|webp)$/i.test(f))
    .sort()
  for (const archivo of archivos) {
    const nombre = path.parse(archivo).name.toLowerCase()
    if (!/^[a-z]+-\d{2}$/.test(nombre)) {
      console.warn(`  ! ${mural}/${archivo}: el nombre debe ser <escriba>-<00>, se omite`)
      continue
    }
    const origen = path.join(ORIGEN, mural, archivo)
    // rotate() respeta la orientación de la foto; flatten() pone fondo blanco a los PNG transparentes.
    const base = () =>
      sharp(origen, { limitInputPixels: false }).rotate().flatten({ background: "#fff" })
    const { width, height, orientation } = await sharp(origen).metadata()
    const [w, h] = (orientation ?? 1) >= 5 ? [height, width] : [width, height]
    // Un cuaderno trae muchas páginas: con dos tamaños basta para hojear y para leer de cerca.
    const tamanos = esCuaderno
      ? [CHICA, Math.min(CUADERNO, w)]
      : [CHICA, MEDIANA, Math.min(grande, w)]
    const anchos = [...new Set(tamanos)].filter((a) => a <= w)
    const fecha = fs.statSync(origen).mtimeMs
    for (const ancho of anchos) {
      const salida = path.join(destino, `${nombre}-${ancho}.webp`)
      if (!todo && fs.existsSync(salida) && fs.statSync(salida).mtimeMs > fecha) continue
      await base()
        .resize({ width: ancho })
        .webp({ quality: esCuaderno ? 74 : ancho > MEDIANA ? 78 : 80, effort: 5 })
        .toFile(salida)
      hechas++
    }
    entradas[nombre] = { w, h, anchos }
  }
  indice[mural] = entradas
  console.log(`${mural}: ${Object.keys(entradas).length} láminas`)
}
for (const k of Object.keys(indice)) if (!fs.existsSync(path.join(DESTINO, k))) delete indice[k]
const orden = Object.fromEntries(Object.entries(indice).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(INDICE, JSON.stringify(orden, null, 2) + "\n")
console.log(`${hechas} archivos nuevos · índice en ${INDICE}`)

// Imagen para compartir en redes (1200 × 630): la lámina principal de cada mural sobre amate.
fs.mkdirSync("quartz/static/og", { recursive: true })
for (const f of fs.existsSync("content/murales") ? fs.readdirSync("content/murales") : []) {
  const m = fs
    .readFileSync(path.join("content/murales", f), "utf8")
    .match(/murales\/([^/]+)\/([a-z]+-\d{2})-/)
  if (!m || !indice[m[1]]?.[m[2]]) continue
  const grande = indice[m[1]][m[2]].anchos[1]
  await sharp(path.join(DESTINO, m[1], `${m[2]}-${grande}.webp`))
    .resize(1200, 630, { fit: "cover", position: "top" })
    .jpeg({ quality: 82 })
    .toFile(`quartz/static/og/${m[1]}.jpg`)
}
