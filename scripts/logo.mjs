// Genera los SVG y PNG del logo a partir de quartz/components/tlacuiloque/trazos.ts.   npm run logo
import fs from "node:fs"
import esbuild from "esbuild"
import sharp from "sharp"

const { outputFiles } = await esbuild.build({
  entryPoints: ["quartz/components/tlacuiloque/trazos.ts"],
  bundle: true,
  write: false,
  format: "esm",
})
const E = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")
)
const { COLOR, RELLENOS, SOLIDOS, PLUMA, TRAZOS, GLIFOS, GLIFOS_CHICO, OREJA, VISTA, MANGO } = E

const linea = (color, ancho) =>
  `fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"`
const camino = (d) => `<path d="${d}"/>`
const redondo = `<circle cx="${OREJA.cx}" cy="${OREJA.cy}" r="${OREJA.r}"/>`
const cuerpo = SOLIDOS.filter((s) => s.g !== "pincel")
const cerdas = SOLIDOS.filter((s) => s.g === "pincel").map((s) => camino(s.d))
const varas = TRAZOS.filter((t) => t.g === "pincel").map((t) => camino(t.d))

/** Con contorno. relleno: función tono → color; glifo: función tono → color. */
const dibujo = (relleno, tinta, glifo) =>
  [
    ...RELLENOS.map((r) => `<path fill="${relleno(r.c)}" d="${r.d}"/>`),
    `<g fill="${tinta}">${cuerpo.map((s) => camino(s.d)).join("")}</g>`,
    `<path fill="${relleno(PLUMA.c)}" d="${PLUMA.d}"/>`,
    `<g ${linea(tinta, E.GROSOR)}>${cuerpo.map((s) => camino(s.d)).join("")}</g>`,
    `<g fill="${relleno("ocre")}">${redondo}</g>`,
    `<g ${linea(tinta, E.GROSOR)}>${TRAZOS.filter((t) => t.g !== "pincel")
      .map((t) => camino(t.d))
      .join("")}${redondo}</g>`,
    ...GLIFOS.map((g) => `<g ${linea(glifo(g.c), E.GROSOR_GLIFO)}>${camino(g.d)}</g>`),
    `<g ${linea(tinta, E.GROSOR_PINCEL)}>${varas.join("")}</g><g fill="${tinta}">${cerdas.join("")}</g>`,
  ].join("")

/** Un solo color con las líneas caladas: sirve sobre cualquier fondo. */
const sello = (figura, chico = false) => {
  const cortes = [...cuerpo, ...TRAZOS.filter((t) => t.g !== "pincel" && !(chico && t.fino))]
  return [
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="675" height="755"><rect width="675" height="755" fill="#fff"/>`,
    `<g ${linea("#000", chico ? E.CALADO_CHICO : E.CALADO)}>${cortes.map((t) => camino(t.d)).join("")}<g fill="#fff">${redondo}</g>${chico ? camino(GLIFOS_CHICO) : GLIFOS.map((g) => camino(g.d)).join("")}</g></mask>`,
    `<g fill="${figura}"><g mask="url(#m)">${[...RELLENOS, ...cuerpo, PLUMA].map((r) => camino(r.d)).join("")}${redondo}</g>${cerdas.join("")}</g>`,
    `<g ${linea(figura, chico ? 13 : E.GROSOR_PINCEL)}>${camino(MANGO)}</g>`,
  ].join("")
}
const svg = (vista, dentro) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}"><title>Tlacuiloque</title>${dentro}</svg>\n`

const destino = "quartz/static/logo"
fs.mkdirSync(destino, { recursive: true })
const guardar = (n, s) => fs.writeFileSync(`${destino}/${n}.svg`, s)
guardar(
  "escriba-color",
  svg(
    VISTA,
    dibujo(
      (c) => COLOR[c],
      COLOR.tinta,
      (c) => COLOR[c],
    ),
  ),
)
guardar(
  "escriba-linea",
  svg(
    VISTA,
    dibujo(
      () => "#fff",
      COLOR.tinta,
      () => COLOR.tinta,
    ),
  ),
)
for (const [n, c] of Object.entries({
  terracota: COLOR.terracota,
  tinta: COLOR.tinta,
  papel: COLOR.papel,
})) {
  guardar(`sello-${n}`, svg(VISTA, sello(c)))
  guardar(`sello-chico-${n}`, svg(VISTA, sello(c, true)))
}

// Favicon: la cabeza del escriba con los colores de la imagen para compartir. En una pestaña mide
// 16 o 32 px y el cuerpo entero no se lee.
const deCabeza = (t) => (t.g === "cabeza" || t.g === "tocado") && !t.fino
const cabeza = [
  ...RELLENOS.map((r) => `<path fill="${COLOR[r.c]}" d="${r.d}"/>`),
  `<g fill="${COLOR.tinta}">${SOLIDOS.filter(deCabeza)
    .map((s) => camino(s.d))
    .join("")}</g>`,
  `<path fill="${COLOR[PLUMA.c]}" d="${PLUMA.d}"/>`,
  `<g ${linea(COLOR.tinta, 7.5)}>${[...SOLIDOS, ...TRAZOS]
    .filter(deCabeza)
    .map((t) => camino(t.d))
    .join("")}</g>`,
  `<g fill="${COLOR.ocre}" stroke="${COLOR.tinta}" stroke-width="7.5">${redondo}</g>`,
].join("")
const favicon = svg(
  "0 0 320 320",
  `<clipPath id="c"><rect width="320" height="320" rx="54"/></clipPath><g clip-path="url(#c)"><rect width="320" height="320" fill="${COLOR.papel}"/><g transform="translate(-422.7 -8) scale(1.18)">${cabeza}</g></g>`,
)
guardar("favicon", favicon)
await sharp(Buffer.from(favicon), { density: 300 })
  .resize(512, 512)
  .png()
  .toFile("quartz/static/icon.png")
for (const n of ["escriba-color", "sello-terracota"])
  await sharp(Buffer.from(fs.readFileSync(`${destino}/${n}.svg`)), { density: 200 })
    .resize({ width: 1200 })
    .png()
    .toFile(`${destino}/${n}.png`)

// Imagen para compartir de las páginas que no son murales.
fs.mkdirSync("quartz/static/og", { recursive: true })
await sharp({ create: { width: 1200, height: 630, channels: 3, background: COLOR.papel } })
  .composite([
    {
      input: await sharp(Buffer.from(fs.readFileSync(`${destino}/escriba-color.svg`)), {
        density: 200,
      })
        .resize({ height: 560 })
        .png()
        .toBuffer(),
      left: 350,
      top: 60,
    },
    {
      input: Buffer.from(
        `<svg width="1200" height="16"><rect width="1200" height="16" fill="${COLOR.tinta}"/></svg>`,
      ),
      left: 0,
      top: 614,
    },
  ])
  .jpeg({ quality: 88 })
  .toFile("quartz/static/og/tlacuiloque.jpg")
console.log("Logo listo en", destino)
