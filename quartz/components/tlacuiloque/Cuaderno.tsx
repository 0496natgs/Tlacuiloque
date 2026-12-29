import { FullSlug } from "../../util/path"
import { Escriba, Lamina, Mural, clavePagina, ir, src, srcset } from "./murales"
import { paraVisor } from "./Tarjeta"
import { Icono } from "./Icono"

const COLORES = ["terracota", "jade", "ocre"] as const
/** Cada cuaderno tiene siempre el mismo color de tapa. */
export const colorDe = (id: string) =>
  COLORES[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORES.length]

const ultimo = (slug: string) => slug.split("/").pop()!

export interface Tomo {
  id: string
  titulo: string
  anio?: string
  /** a quién se le atribuye en la tapa */
  firma: string
  laminas: Lamina[]
  /** la que va pegada en la tapa */
  foto: Lamina
}

/** ¿Páginas verticales? Entonces el cuaderno se abre de dos en dos. */
const razon = (ls: Lamina[]) => {
  const r = ls.map((l) => l.w / l.h).sort((a, b) => a - b)
  return r[Math.floor(r.length / 2)] ?? 1
}

export const Tapa = ({ t, desde }: { t: Tomo; desde: FullSlug }) => (
  <span class={`tapa tapa-${colorDe(t.id)} ${razon(t.laminas) > 1.05 ? "tapa-ancha" : ""}`}>
    <span class="tapa-texto">
      <strong>{t.titulo}</strong>
      <small>{[t.firma, t.anio].filter(Boolean).join(" · ")}</small>
    </span>
    <span class="tapa-foto">
      <img src={src(desde, t.foto, t.foto.anchos[0])} alt="" loading="lazy" decoding="async" />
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
  const cuantas = `${t.laminas.length} ${t.laminas.length === 1 ? "página" : "páginas"}`
  return (
    <section
      class="cuaderno"
      id={id}
      style={`--r:${razon(t.laminas).toFixed(4)}`}
      aria-label={`Cuaderno: ${t.titulo}`}
    >
      <template data-cara="tapa">
        <Tapa t={t} desde={slug} />
      </template>
      <template data-cara="guarda">
        <div class={`guarda tapa-${colorDe(t.id)}`}>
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
        <span class={`tapa contra tapa-${colorDe(t.id)}`} />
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

export const tomoDeMural = (m: Mural, firma: string, solo?: string): Tomo => {
  const laminas = solo ? m.laminas.filter((l) => l.escriba === solo) : m.laminas
  return {
    id: ultimo(m.slug),
    titulo: m.titulo,
    anio: m.anio,
    firma,
    laminas,
    foto:
      laminas.find((l) => l.id === m.fotoTapa) ||
      laminas.find((l) => l.id === m.portada?.id) ||
      laminas[0],
  }
}

/** Los cuadernos en su repisa: al pasar el cursor, la tapa se entreabre. */
export const TomoEnRepisa = ({ t, href, desde }: { t: Tomo; href: string; desde: FullSlug }) => {
  const dentro = t.laminas.find((l) => l !== t.foto) ?? t.foto
  return (
    <a class={`tomo ${razon(t.laminas) > 1.05 ? "tomo-ancho" : ""}`} href={href}>
      <span class="tomo-cuerpo">
        <img
          class="tomo-hoja"
          src={src(desde, dentro, dentro.anchos[0])}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <Tapa t={t} desde={desde} />
      </span>
      <small>
        {t.laminas.length} {t.laminas.length === 1 ? "página" : "páginas"}
      </small>
    </a>
  )
}

export const haciaTomo = (desde: FullSlug, m: Mural, solo?: string) =>
  ir(desde, m.slug) + (solo && m.escribas.length > 1 ? `?capitulo=${solo}` : "")
