import { Eje } from "./Cuaderno"
import { FullSlug } from "../../util/path"
import { Escriba, Lamina, Mural, Recorte, grande, ir, mediana, src, srcset } from "./murales"

export const nombres = (m: Mural, es: Escriba[]) =>
  m.escribas.map((id) => es.find((e) => e.id === id)?.nombre ?? id)
export const unir = (l: string[]) =>
  l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}`

/** Una pieza del archivo. `medida` le dice al navegador qué tan ancha se verá, para bajar lo justo. */
export function Tarjeta({
  m,
  es,
  desde,
  clase = "",
  medida = "(max-width: 700px) 92vw, 33vw",
  pronto = false,
  tipo = false,
  breve = false,
}: {
  m: Mural
  es: Escriba[]
  desde: FullSlug
  clase?: string
  medida?: string
  pronto?: boolean
  /** muestra el tema sobre la imagen */
  tipo?: boolean
  /** solo título y año */
  breve?: boolean
}) {
  const l = m.portada
  return (
    <a class={`tarjeta ${clase}`} href={ir(desde, m.slug)}>
      {l && (
        <span class="tarjeta-imagen">
          <img
            src={src(desde, l, mediana(l))}
            srcset={srcset(desde, l, 1200)}
            sizes={medida}
            width={l.w}
            height={l.h}
            alt=""
            loading={pronto ? "eager" : "lazy"}
            decoding="async"
          />
          {tipo && <Eje de={m.eje} />}
        </span>
      )}
      <span class="tarjeta-texto">
        <strong>{m.titulo}</strong>
        <small>
          {[m.sinAnio ? "" : m.anio, !breve && unir(nombres(m, es))].filter(Boolean).join(" · ")}
          {!breve && m.laminas.length > 1 && ` · ${m.laminas.length} láminas`}
        </small>
      </span>
    </a>
  )
}

/** Lo que una persona dibujó en un mural, junto: abre el mural en su primera lámina. */
export function TarjetaGrupo({
  m,
  ls,
  href,
  desde,
}: {
  m: Mural
  /** solo las láminas de esa persona */
  ls: Lamina[]
  href: string
  desde: FullSlug
}) {
  const l = ls.find((x) => x === m.portada) ?? ls[0]
  return (
    <a class="tarjeta tarjeta-grupo" href={href}>
      <span class="tarjeta-imagen">
        <img
          src={src(desde, l, mediana(l))}
          srcset={srcset(desde, l, 1200)}
          sizes="(max-width: 700px) 92vw, 33vw"
          width={l.w}
          height={l.h}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <Eje de={m.eje} />
      </span>
      <span class="tarjeta-texto">
        <strong>{m.titulo}</strong>
        <small>
          {[m.sinAnio ? "" : m.anio, `${ls.length} láminas`].filter(Boolean).join(" · ")}
        </small>
      </span>
    </a>
  )
}

/** Una lámina suelta: la imagen abre el visor, el mural lleva a su ficha. */
export function TarjetaLamina({
  l,
  m,
  desde,
  autor,
}: {
  l: Lamina
  m: Mural
  desde: FullSlug
  /** quién la hizo, si no se sabe por la página */
  autor?: string
}) {
  const nombre = l.titulo ?? m.titulo
  return (
    <div class="tarjeta tarjeta-lamina">
      <button type="button" {...paraVisor(l, desde, `${nombre} · ${m.titulo}`)}>
        <span class="tarjeta-imagen">
          <img
            src={src(desde, l, l.anchos[0])}
            srcset={srcset(desde, l, 1200)}
            sizes="(max-width: 700px) 92vw, 30vw"
            width={l.w}
            height={l.h}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <Eje de={m.eje} />
        </span>
        <strong>{nombre}</strong>
      </button>
      <small>
        <a href={ir(desde, m.slug)}>{m.titulo}</a>
        {[m.anio, autor].filter(Boolean).map((x) => ` · ${x}`)}
      </small>
    </div>
  )
}

/** Un pedazo de una lámina, recortado con CSS a partir de la imagen completa. */
export function Detalle({
  r,
  desde,
  ancho,
  alt = "",
}: {
  r: Recorte
  desde: FullSlug
  /** ancho mínimo de la imagen completa que hay que cargar para que el recorte se vea nítido */
  ancho: number
  alt?: string
}) {
  const l = r.lamina
  const a = l.anchos.find((x) => x >= ancho) ?? grande(l)
  return (
    <span
      class="detalle"
      style={`--r:${((r.w * l.w) / (r.h * l.h)).toFixed(4)};aspect-ratio:var(--r)`}
    >
      <img
        src={src(desde, l, a)}
        alt={alt}
        loading="lazy"
        decoding="async"
        width={l.w}
        height={l.h}
        style={`width:${10000 / r.w}%;left:${(-100 * r.x) / r.w}%;top:${(-100 * r.y) / r.h}%`}
      />
    </span>
  )
}

/** Atributos que abren una lámina en el visor, opcionalmente ya acercada a un recorte. */
export const paraVisor = (l: Lamina, desde: FullSlug, titulo: string, r?: Recorte) => ({
  "data-visor": src(desde, l, grande(l)),
  "data-previa": src(desde, l, mediana(l)),
  "data-w": l.w,
  "data-h": l.h,
  "data-titulo": titulo,
  "data-id": `${l.mural}/${l.id}`,
  "data-zona": r && [r.x, r.y, r.w, r.h].join(","),
})
