import { FullSlug, joinSegments, pathToRoot, resolveRelative } from "../../util/path"
import { QuartzPluginData } from "../../plugins/vfile"
import { QuartzComponentProps } from "../types"
import indice from "./imagenes.json"

/** Una lámina: un archivo de imagen dentro de la carpeta de un mural. */
export interface Lamina {
  mural: string
  id: string // "magy-01"
  escriba: string // "magy"
  titulo?: string
  w: number
  h: number
  anchos: number[]
}
/** Un recorte de una lámina, en porcentajes del ancho y del alto. */
export interface Recorte {
  lamina: Lamina
  x: number
  y: number
  w: number
  h: number
  titulo?: string
  texto?: string
}
export interface Mural {
  slug: FullSlug
  clave: string
  titulo: string
  idea: string
  fecha?: Date
  fechaTexto?: string
  anio?: string
  evento?: string
  lugar?: string
  convocante?: string
  participantes?: string
  escribas: string[]
  registro?: string
  tipoEvento?: string
  temas: string[]
  apuntes: string[]
  formato?: string
  portada?: Lamina
  alt: string
  laminas: Lamina[]
  lectura: Recorte[]
  /** solo en cuadernos: qué página va en la tapa, si no es la primera */
  fotoTapa?: string
  /** el gran tema: uno por mural; va como etiqueta de color */
  eje?: string
  /** color de la tapa, tomado del dibujo o de un logo que aparece en él */
  tapa?: string
  /** el dibujo se imprime sobre el color, en vez de ir encima */
  tapaFunde: boolean
  /** qué parte del dibujo se ve en la tapa: "50% 30%" */
  tapaFoco?: string
  forma: "cuaderno" | "galeria"
  /** son trabajos aparte, reunidos por tema: en Murales y en la página de quien los hizo va cada uno solo */
  sueltas: boolean
  /** reúne láminas de varias fechas: no lleva año en la tapa */
  sinAnio: boolean
  /** solo en cuadernos: dónde se publicó antes */
  origen?: string
}
export interface Escriba {
  slug: FullSlug
  id: string
  nombre: string
  firma: string
  sitio?: string
  /** tipos de apuntes que hace; el primero es su especialidad */
  apuntes: string[]
  especialidad?: string
  especialidadTexto?: string
  orden: number
  recorte?: Recorte
}

type Indice = Record<string, Record<string, { w: number; h: number; anchos: number[] }>>
const INDICE = indice as Indice

const texto = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : String(v))
const lista = (v: unknown): string[] =>
  (Array.isArray(v) ? v : v ? [v] : []).filter((x) => x !== null && x !== "").map(String)
/** "[[magy]]", "[[escribas/magy|Magy]]" o "magy" → "magy" */
export const enlace = (v: string) =>
  v
    .replace(/^\[\[|\]\]$/g, "")
    .split("|")[0]
    .split("/")
    .pop()!
    .trim()
    .toLowerCase()

function lamina(mural: string, id: string, titulo?: string): Lamina | undefined {
  const m = INDICE[mural]?.[id]
  return m && { mural, id, escriba: id.replace(/-\d+$/, ""), titulo, ...m }
}

/** "magy-01 @ 3,2,24,45 | Título | Texto"  (o "mural/magy-01 @ …") */
function recorte(linea: string, mural?: string): Recorte | undefined {
  const [donde, titulo, ...resto] = linea.split("|").map((s) => s.trim())
  const m = donde.match(/^(?:([^/]+)\/)?([a-z]+-\d{2})\s*@\s*([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/)
  const l = m && lamina(m[1] ?? mural ?? "", m[2])
  if (!m || !l) return undefined
  const [x, y, w, h] = m.slice(3).map(Number)
  return { lamina: l, x, y, w, h, titulo, texto: resto.join("|") || undefined }
}

const MESES =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre"
export function fechaLarga(m: Mural): string {
  if (m.fechaTexto) return m.fechaTexto
  if (!m.fecha) return ""
  return `${m.fecha.getUTCDate()} de ${MESES.split(" ")[m.fecha.getUTCMonth()]} de ${m.fecha.getUTCFullYear()}`
}

/** A partir de cuántas láminas vale la pena pasar hojas. */
const HOJEABLE = 8

export function leerMural(f: QuartzPluginData): Mural {
  const fm = (f.frontmatter ?? {}) as Record<string, unknown>
  const carpeta = f.slug!.split("/").pop()!
  const ruta = String(fm.imagen ?? "").match(/murales\/([^/]+)\/([a-z]+-\d{2})-/)
  const fecha = fm.fecha ? new Date(String(fm.fecha)) : undefined
  // Un cuaderno puede no listar sus páginas: entonces van todas las de su carpeta, en orden.
  const anotadas = lista(fm.laminas)
  const laminas = (anotadas.length ? anotadas : Object.keys(INDICE[carpeta] ?? {}))
    .map((l) => {
      // "magy-01", o "8m-2024/magy-01" si la lámina vive en otro mural.
      const [ruta, ...t] = l.split("|").map((s) => s.trim())
      const [id, de = carpeta] = ruta.split("/").reverse()
      return lamina(de, id, t.join("|") || undefined)
    })
    .filter((l): l is Lamina => !!l)
  const titulo = texto(fm.title) ?? carpeta
  return {
    slug: f.slug!,
    clave: texto(fm.clave) ?? "",
    titulo,
    idea: texto(fm.description) ?? "",
    fecha,
    fechaTexto: texto(fm.fecha_texto),
    anio: fecha && String(fecha.getUTCFullYear()),
    evento: texto(fm.evento),
    lugar: texto(fm.lugar),
    convocante: texto(fm.convocante),
    participantes: texto(fm.participantes),
    escribas: lista(fm.escribas).map(enlace),
    registro: texto(fm.registro),
    tipoEvento: texto(fm.tipo_evento),
    temas: lista(fm.temas),
    apuntes: lista(fm.apuntes),
    formato: texto(fm.formato),
    portada: (ruta && laminas.find((l) => l.mural === ruta[1] && l.id === ruta[2])) || laminas[0],
    alt: texto(fm.alt) ?? titulo,
    laminas,
    lectura: lista(fm.lectura)
      .map((l) => recorte(l, carpeta))
      .filter((r): r is Recorte => !!r),
    fotoTapa: texto(fm.foto_tapa),
    eje: texto(fm.eje),
    tapa: texto(fm.tapa),
    tapaFunde: fm.tapa_funde === true,
    tapaFoco: texto(fm.tapa_foco),
    sueltas: fm.sueltas === true,
    sinAnio: /varias/i.test(texto(fm.fecha_texto) ?? ""),
    // No todo es un cuaderno: se hojea lo que tiene muchas páginas; lo demás es una galería.
    forma:
      fm.forma === "cuaderno" || fm.forma === "galeria"
        ? fm.forma
        : laminas.length >= HOJEABLE && !f.slug!.startsWith("cuadernos/")
          ? "cuaderno"
          : "galeria",
    origen: texto(fm.origen),
  }
}
export const clavePagina = (l: Lamina) => `${l.mural}/${l.id}`
/** Una lámina puede estar en dos murales (el suyo y uno por tema): aquí cuenta una sola vez. */
export const sinRepetir = (ls: Lamina[]) => [
  ...new Map(ls.map((l) => [clavePagina(l), l])).values(),
]

const enCarpeta = (f: QuartzPluginData, carpeta: string) =>
  !!f.slug?.startsWith(`${carpeta}/`) && !f.slug.endsWith("/index")

/** Todos los murales públicos, del más reciente al más antiguo. */
export const murales = (todos: QuartzPluginData[]): Mural[] =>
  todos
    .filter((f) => enCarpeta(f, "murales") && f.frontmatter?.permiso === "Público")
    .map(leerMural)
    .sort((a, b) => (b.fecha?.getTime() ?? 0) - (a.fecha?.getTime() ?? 0))

/** Cuadernos individuales: apuntes de una sola persona, aparte del trabajo del colectivo. */
export const cuadernos = (todos: QuartzPluginData[]): Mural[] =>
  todos
    .filter((f) => enCarpeta(f, "cuadernos"))
    .map(leerMural)
    .filter((c) => c.laminas.length > 0)
    .sort((a, b) => (b.fecha?.getTime() ?? 0) - (a.fecha?.getTime() ?? 0))

export const escribas = (todos: QuartzPluginData[]): Escriba[] =>
  todos
    .filter((f) => enCarpeta(f, "escribas"))
    .map((f) => {
      const fm = (f.frontmatter ?? {}) as Record<string, unknown>
      return {
        slug: f.slug!,
        id: f.slug!.split("/").pop()!,
        nombre: texto(fm.title) ?? "",
        firma: texto(fm.description) ?? "",
        sitio: texto(fm.sitio),
        apuntes: lista(fm.apuntes),
        especialidad: texto(fm.especialidad),
        especialidadTexto: texto(fm.especialidad_texto),
        orden: Number(fm.orden ?? 99),
        recorte: fm.detalle ? recorte(String(fm.detalle)) : undefined,
      }
    })
    .sort((a, b) => a.orden - b.orden)

/** Los que comparten tema o escriba; si no alcanzan, los siguientes en el archivo. */
export function relacionados(m: Mural, todos: Mural[], cuantos = 3): Mural[] {
  const puntos = (o: Mural) =>
    o.temas.filter((t) => m.temas.includes(t)).length * 2 +
    o.escribas.filter((e) => m.escribas.includes(e)).length
  return todos
    .filter((o) => o.slug !== m.slug)
    .sort((a, b) => puntos(b) - puntos(a))
    .slice(0, cuantos)
}

// ── Rutas ────────────────────────────────────────────────────────────────────────────────────
// Siempre relativas: el sitio de prueba vive en /tlacuiloque/ y el oficial en la raíz.

export const ir = (desde: FullSlug, hacia: string) => resolveRelative(desde, hacia as FullSlug)
/**
 * Como `ir`, para el menú y el pie. La página 404 se muestra en cualquier dirección que no exista, así
 * que sus enlaces no pueden ser relativos: parten de la raíz del sitio.
 */
export const enlazador = ({ cfg, ctx, fileData }: QuartzComponentProps) => {
  const raiz = ctx.argv.serve
    ? "/"
    : new URL(`https://${cfg.baseUrl}`).pathname.replace(/\/?$/, "/")
  return (hacia: string) =>
    fileData.slug === "404" ? raiz + hacia.replace(/(^|\/)index$/, "$1") : ir(fileData.slug!, hacia)
}
export const src = (desde: FullSlug, l: Lamina, ancho: number) =>
  joinSegments(pathToRoot(desde), `imagenes/murales/${l.mural}/${l.id}-${ancho}.webp`)
export const srcset = (desde: FullSlug, l: Lamina, tope = Infinity) =>
  l.anchos
    .filter((a) => a <= tope)
    .map((a) => `${src(desde, l, a)} ${a}w`)
    .join(", ")
export const grande = (l: Lamina) => l.anchos[l.anchos.length - 1]
export const mediana = (l: Lamina) => l.anchos[Math.min(1, l.anchos.length - 1)]
