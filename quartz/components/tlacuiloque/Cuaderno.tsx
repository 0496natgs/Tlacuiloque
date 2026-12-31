import { FullSlug } from "../../util/path"
import { Escriba, Lamina, Mural, clavePagina, ir, sinRepetir, src, srcset } from "./murales"
import { clave } from "./partes"
import { paraVisor, unir } from "./Tarjeta"
import { Icono } from "./Icono"

/** Tinta o papel: lo que se lea mejor sobre el color de la tapa. */
const letraPara = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (luz + 0.05) >= 4.5 ? "var(--papel)" : "var(--tinta)"
}
const colores = (hex = "#2f5d7c") => `--fondo-t:${hex};--letra-t:${letraPara(hex)}`

/** La etiqueta del gran tema. */
export const Eje = ({ de }: { de?: string }) =>
  de ? <span class={`eje eje-${clave(de).split("-")[0]}`}>{de}</span> : null

const ultimo = (slug: string) => slug.split("/").pop()!

export interface Tomo {
  id: string
  titulo: string
  anio?: string
  /** a quién se le atribuye en la tapa */
  firma: string
  laminas: Lamina[]
  /** la que va en la tapa */
  foto: Lamina
  color?: string
  funde: boolean
  foco?: string
  eje?: string
  forma: Mural["forma"]
}

/** ¿Páginas verticales? Entonces el cuaderno se abre de dos en dos. */
const razon = (ls: Lamina[]) => {
  const r = ls.map((l) => l.w / l.h).sort((a, b) => a - b)
  return r[Math.floor(r.length / 2)] ?? 1
}

export const Tapa = ({ t, desde, ancha }: { t: Tomo; desde: FullSlug; ancha?: boolean }) => (
  <span
    class={`tapa ${ancha ? "tapa-ancha" : ""} ${t.funde ? "tapa-funde" : ""} ${t.forma === "galeria" ? "tapa-suelta" : ""}`}
    style={colores(t.color)}
  >
    <span class="tapa-texto">
      <strong>{t.titulo}</strong>
      <small>{[t.firma, t.anio].filter(Boolean).join(" · ")}</small>
    </span>
    <span class="tapa-foto">
      <img
        src={src(desde, t.foto, t.foto.anchos[Math.min(1, t.foto.anchos.length - 1)])}
        style={t.foco && `object-position:${t.foco}`}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </span>
  </span>
)

/**
 * Un cuaderno que se hojea. Aquí van las páginas como una lista de láminas (así se ve sin JavaScript,
 * y es también el índice); scripts/cuaderno.ts las encuaderna y mueve las hojas.
 */
export function Cuaderno({
  t,
  slug,
  es,
  colofon,
  altDe,
  id = "cuaderno",
}: {
  t: Tomo
  slug: FullSlug
  es: Escriba[]
  /** lo que se lee al abrir la tapa */
  colofon: [string, string | undefined][]
  altDe?: (l: Lamina) => string | undefined
  id?: string
}) {
  const autores = [...new Set(t.laminas.map((l) => l.escriba))].map(
    (e) => [e, es.find((x) => x.id === e)] as const,
  )
  const nombre = (e: string) => es.find((x) => x.id === e)?.nombre ?? e
  const galeria = t.forma === "galeria"
  const cuantas = `${t.laminas.length} ${t.laminas.length === 1 ? "página" : "páginas"}`
  return (
    <section
      class={`cuaderno ${galeria ? "galeria" : ""}`}
      id={id}
      style={`--r:${razon(t.laminas).toFixed(4)}`}
      aria-label={`${galeria ? "Láminas" : "Cuaderno"}: ${t.titulo}`}
    >
      <template data-cara="tapa">
        <Tapa t={t} desde={slug} ancha={razon(t.laminas) > 1.05} />
      </template>
      <template data-cara="portadilla">
        <span class="papel portadilla">
          <strong>{t.titulo}</strong>
          <small>{unir(autores.map(([e]) => nombre(e)))}</small>
        </span>
      </template>
      <template data-cara="guarda">
        <div class="guarda" style={colores(t.color)}>
          <dl>
            {[...colofon, ["Páginas", String(t.laminas.length)] as [string, string]].map(
              ([k, v]) =>
                v && (
                  <div>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ),
            )}
          </dl>
        </div>
      </template>
      <template data-cara="contra">
        <span class="tapa contra" style={colores(t.color)} />
      </template>

      {autores.length > 1 && (
        <div class="capitulos" role="group" aria-label="Ver las páginas de">
          <button type="button" data-capitulo="" aria-pressed="true">
            Todas <i>{t.laminas.length}</i>
          </button>
          {autores.map(([e]) => (
            <button type="button" data-capitulo={e} aria-pressed="false">
              {nombre(e)} <i>{t.laminas.filter((l) => l.escriba === e).length}</i>
            </button>
          ))}
        </div>
      )}

      <div class="mesa">
        <button type="button" class="pasa pasa-antes" aria-label="Página anterior">
          <Icono n="flecha" />
        </button>
        <div
          class="libro"
          tabIndex={0}
          role="group"
          aria-roledescription="cuaderno"
          aria-label={`${t.titulo}, ${cuantas}. Pasa las hojas con las flechas del teclado.`}
        />
        <button type="button" class="pasa pasa-despues" aria-label="Página siguiente">
          <Icono n="flecha" />
        </button>
      </div>

      <div class="cuaderno-barra">
        <p class="cuaderno-pie" aria-live="polite" />
        <label class="cuaderno-paso">
          <span class="oculto">Ir a la página</span>
          <input type="range" min="0" max="1" value="0" step="1" />
        </label>
        <div class="cuaderno-botones">
          <button type="button" data-c="indice" aria-pressed="false">
            <Icono n="indice" />
            Índice
          </button>
          <button type="button" data-c="acercar">
            <Icono n="lupa" />
            Acercar
          </button>
          <button type="button" data-c="pantalla">
            <Icono n="pantalla" />
            Pantalla completa
          </button>
        </div>
      </div>

      <ol class="hojas">
        {t.laminas.map((l, i) => (
          <li data-escriba={l.escriba} data-pagina={clavePagina(l)}>
            <button
              type="button"
              {...paraVisor(l, slug, `${l.titulo ?? `Página ${i + 1}`} · ${nombre(l.escriba)}`)}
              data-pie={l.titulo ?? ""}
              data-autor={nombre(l.escriba)}
            >
              <img
                src={src(slug, l, l.anchos[0])}
                srcset={srcset(slug, l, 1600)}
                sizes="(max-width: 700px) 46vw, 260px"
                width={l.w}
                height={l.h}
                alt={
                  altDe?.(l) ??
                  `${l.titulo ? `«${l.titulo}»` : `Página ${i + 1}`}, apuntes de ${nombre(l.escriba)}`
                }
                loading="lazy"
                decoding="async"
              />
              <span>{l.titulo ?? `Página ${i + 1}`}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

export const tomoDeMural = (m: Mural, firma: string, solo?: string): Tomo => ({
  id: ultimo(m.slug),
  titulo: m.titulo,
  anio: m.sinAnio ? undefined : m.anio,
  firma,
  laminas: solo ? m.laminas.filter((l) => l.escriba === solo) : m.laminas,
  foto: m.laminas.find((l) => l.id === m.fotoTapa) || m.portada || m.laminas[0],
  color: m.tapa,
  funde: m.tapaFunde,
  foco: m.tapaFoco,
  eje: m.eje,
  forma: m.forma,
})

/**
 * En la repisa. Un cuaderno tiene canto y su tapa se entreabre al pasar el cursor; un grupo corto es
 * una lámina suelta: así se sabe de antemano qué se va a abrir. En la vista de lista de un fichero la
 * tapa es muy chica para leerse, y el título va a un lado.
 */
export const TomoEnRepisa = ({ t, href, desde }: { t: Tomo; href: string; desde: FullSlug }) => {
  const dentro = t.laminas.find((l) => l !== t.foto) ?? t.foto
  return (
    <a class={`tomo ${t.forma === "galeria" ? "tomo-suelto" : ""}`} href={href}>
      <span class="tomo-cuerpo">
        {t.forma === "cuaderno" && (
          <img
            class="tomo-hoja"
            src={src(desde, dentro, dentro.anchos[0])}
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        <Tapa t={t} desde={desde} />
      </span>
      <span class="tomo-pie">
        <strong>{t.titulo}</strong>
        <Eje de={t.eje} />
        <small>
          <span>{[t.anio, t.firma].filter(Boolean).join(" · ")} · </span>
          {t.laminas.length} {t.laminas.length === 1 ? "lámina" : "láminas"}
        </small>
      </span>
    </a>
  )
}

export const haciaTomo = (desde: FullSlug, m: Mural, solo?: string) =>
  ir(desde, m.slug) + (solo && m.escribas.length > 1 ? `?capitulo=${solo}` : "")

/** Unas cuantas láminas colgadas en el encabezado del proyecto. Cada una abre su página. */
export const Tendedero = ({ m, slug }: { m: Mural; slug: FullSlug }) => {
  const primera = m.portada ?? m.laminas[0]
  // Primero la de la tapa, luego una de cada escriba, y se completa con las que siguen.
  const deCada = m.escribas.map((e) => m.laminas.find((l) => l.escriba === e && l !== primera))
  const cuelgan = sinRepetir(
    [primera, ...deCada, ...m.laminas].filter((l): l is Lamina => !!l),
  ).slice(0, 4)
  if (cuelgan.length < 3) return null
  return (
    <div class="tendedero">
      <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 20C250 88 420 92 560 66S860 24 1000 44" vector-effect="non-scaling-stroke" />
      </svg>
      {cuelgan.map((l, i) => (
        <button type="button" data-abre={clavePagina(l)} style={`--i:${i}`}>
          <img
            src={src(slug, l, l.anchos[0])}
            alt={`Ver «${l.titulo ?? m.titulo}»`}
            decoding="async"
          />
        </button>
      ))}
    </div>
  )
}
