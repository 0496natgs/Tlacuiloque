import { Parada, Riel } from "./Riel"
import { Root } from "hast"
import { QuartzComponentProps } from "../types"
import {
  Escriba,
  Lamina,
  escribas,
  fechaLarga,
  ir,
  leerMural,
  mediana,
  murales,
  relacionados,
  src,
  srcset,
} from "./murales"
import { FullSlug } from "../../util/path"
import { Grupo } from "./Fichero"
import { clave, pintar } from "./partes"
import { Detalle, Tarjeta, paraVisor } from "./Tarjeta"
import { Icono } from "./Icono"

/** Valores que llevan al archivo ya filtrado. */
const Enlaces = ({ de, grupo, valores }: { de: FullSlug; grupo: Grupo; valores: string[] }) => (
  <>
    {valores.map((v, i) => (
      <>
        {i > 0 && ", "}
        <a href={`${ir(de, "murales/index")}?${grupo}=${clave(v)}`}>{v}</a>
      </>
    ))}
  </>
)

export function MuralPage(props: QuartzComponentProps) {
  const { fileData, allFiles, tree } = props
  const slug = fileData.slug!
  const m = leerMural(fileData)
  const todos = murales(allFiles)
  const es = escribas(allFiles)
  const autores = m.escribas
    .map((id) => es.find((e) => e.id === id))
    .filter((e): e is Escriba => !!e)
  const pie = (l: Lamina) => l.titulo ?? m.titulo
  const altDe = (l: Lamina) =>
    l === m.portada ? m.alt : `Lámina «${pie(l)}», de ${es.find((e) => e.id === l.escriba)?.nombre}`
  const grupos = autores
    .map((e) => ({ e, ls: m.laminas.filter((l) => l.escriba === e.id) }))
    .filter((g) => g.ls.length > 0)
  const portada = m.portada

  const ficha: [string, preact.ComponentChild][] = [
    ["Fecha", fechaLarga(m)],
    ["Evento", m.evento],
    ["Lugar", m.lugar],
    ["Convoca", m.convocante === m.lugar ? undefined : m.convocante],
    ["Participa", m.participantes],
    [
      m.escribas.length > 1 ? "Escribas" : "Escriba",
      autores.map((e, i) => (
        <>
          {i > 0 && ", "}
          <a href={ir(slug, e.slug)}>{e.nombre}</a>
        </>
      )),
    ],
    ["Registro", m.registro],
    ["Tipo de evento", m.tipoEvento],
    ["Temas", m.temas.length > 0 && <Enlaces de={slug} grupo="tema" valores={m.temas} />],
    ["Apuntes", m.apuntes.length > 0 && <Enlaces de={slug} grupo="apunte" valores={m.apuntes} />],
    ["Formato", m.formato],
    ["Clave", m.clave],
  ]

  const paradas: Parada[] = [
    ...(portada ? ([["lamina", "La lámina", "claridad"]] as Parada[]) : []),
    ["ficha", "La historia y la ficha", "memoria"],
    ...(m.lectura.length > 0 ? ([["de-cerca", "Para leerla de cerca", "lupa"]] as Parada[]) : []),
    ...(m.laminas.length > 1
      ? grupos.map(({ e }): Parada => [`de-${e.id}`, `Láminas de ${e.nombre}`, "taller"])
      : []),
    ["otros-murales", "Otros murales", "accion"],
  ]

  return (
    <article class="mural">
      <header class="mural-cabeza">
        <nav class="migas" aria-label="Ruta">
          <a href={ir(slug, "murales/index")}>Archivo de murales</a>
        </nav>
        <h1>{m.titulo}</h1>
        <p class="entrada">{m.idea}</p>
      </header>

      {portada && (
        <figure class="mural-obra" id="lamina">
          <button type="button" {...paraVisor(portada, slug, pie(portada))}>
            <img
              src={src(slug, portada, mediana(portada))}
              srcset={srcset(slug, portada)}
              sizes="(max-width: 1240px) 94vw, 1160px"
              width={portada.w}
              height={portada.h}
              alt={m.alt}
              fetchpriority="high"
            />
            <span class="acercar">
              <Icono n="lupa" />
              Acercar
            </span>
          </button>
        </figure>
      )}

      <div class="mural-cuerpo" id="ficha">
        <div class="prosa">{pintar((tree as Root).children, fileData.filePath!)}</div>
        <dl class="ficha">
          {ficha
            .filter(([, v]) => v && (!Array.isArray(v) || v.length > 0))
            .map(([k, v]) => (
              <div>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
      </div>

      {m.lectura.length > 0 && (
        <section class="lectura" id="de-cerca">
          <h2>Para leerla de cerca</h2>
          <ol>
            {m.lectura.map((r) => (
              <li>
                <button
                  type="button"
                  {...paraVisor(r.lamina, slug, r.titulo ?? pie(r.lamina), r)}
                  aria-label={`Acercar: ${r.titulo}`}
                >
                  <Detalle r={r} desde={slug} ancho={2400} />
                </button>
                <div>
                  <h3>{r.titulo}</h3>
                  <p>{r.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {m.laminas.length > 1 &&
        grupos.map(({ e, ls }) => (
          <section class="serie" id={`de-${e.id}`}>
            <header>
              <h2>
                <a href={ir(slug, e.slug)}>{e.nombre}</a>
              </h2>
              <p>
                {ls.length} {ls.length === 1 ? "lámina" : "láminas"}
              </p>
            </header>
            <ul>
              {ls.map((l) => (
                <li>
                  <button type="button" {...paraVisor(l, slug, `${pie(l)} · ${e.nombre}`)}>
                    <img
                      src={src(slug, l, l.anchos[0])}
                      srcset={srcset(slug, l, 1200)}
                      sizes="(max-width: 700px) 92vw, 380px"
                      width={l.w}
                      height={l.h}
                      alt={altDe(l)}
                      loading="lazy"
                      decoding="async"
                    />
                    <span>{pie(l)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

      <section class="siguientes" id="otros-murales">
        <h2>Otros murales</h2>
        <div>
          {relacionados(m, todos).map((o) => (
            <Tarjeta m={o} es={es} desde={slug} />
          ))}
        </div>
      </section>
      <Riel paradas={paradas} />
    </article>
  )
}
