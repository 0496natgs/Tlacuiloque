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
import { Cuaderno, Eje, Tendedero, tomoDeMural } from "./Cuaderno"
import { Detalle, Tarjeta, paraVisor, unir } from "./Tarjeta"
import { Icono } from "./Icono"

/** Valores que llevan al archivo ya filtrado. */
const Enlaces = ({
  de,
  grupo,
  valores,
}: {
  de: FullSlug
  grupo: Grupo | "q"
  valores: string[]
}) => (
  <>
    {valores.map((v, i) => (
      <>
        {i > 0 && ", "}
        <a
          href={`${ir(de, "murales/index")}?${grupo}=${grupo === "q" ? encodeURIComponent(v) : clave(v)}`}
        >
          {v}
        </a>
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
    ["Tema", m.eje && <Enlaces de={slug} grupo="tema" valores={[m.eje]} />],
    ["Palabras", m.temas.length > 0 && <Enlaces de={slug} grupo="q" valores={m.temas} />],
    ["Apuntes", m.apuntes.length > 0 && <Enlaces de={slug} grupo="apunte" valores={m.apuntes} />],
    ["Formato", m.formato],
    ["Clave", m.clave],
  ]

  const paradas: Parada[] = [
    m.laminas.length > 1
      ? ["cuaderno", m.forma === "cuaderno" ? "El cuaderno" : "Las láminas", "claridad"]
      : ["lamina", "La lámina", "claridad"],
    ["ficha", "La historia y la ficha", "memoria"],
    ...(m.lectura.length > 0 ? ([["de-cerca", "Para leerla de cerca", "lupa"]] as Parada[]) : []),
    ["otros-murales", "Otros murales", "accion"],
  ]

  return (
    <article class="mural">
      <header class="mural-cabeza">
        <div>
          <nav class="migas" aria-label="Ruta">
            <a href={ir(slug, "murales/index")}>Archivo de murales</a>
          </nav>
          <Eje de={m.eje} />
          <h1>{m.titulo}</h1>
          <p class="entrada">{m.idea}</p>
        </div>
        <Tendedero m={m} slug={slug} />
      </header>

      {m.laminas.length > 1 ? (
        <Cuaderno
          t={tomoDeMural(m, unir(autores.map((e) => e.nombre.split(" ")[0])))}
          slug={slug}
          es={es}
          altDe={(l) => (l === m.portada ? m.alt : undefined)}
          colofon={[
            ["Evento", m.evento],
            ["Fecha", fechaLarga(m)],
            ["Lugar", m.lugar],
            ["Dibujaron", unir(autores.map((e) => e.nombre))],
          ]}
        />
      ) : (
        portada && (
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
        )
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
