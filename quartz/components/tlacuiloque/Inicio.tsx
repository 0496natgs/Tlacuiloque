import { Root } from "hast"
import { QuartzComponentProps } from "../types"
import { Escriba, Mural, enlace, escribas, ir, murales, sinRepetir } from "./murales"
import { Parte, partir, pintar, puntos, sinLista, esEtiqueta } from "./partes"
import { EscribaMinimo } from "./EscribaMinimo"
import { Icono, iconoPara } from "./Icono"
import { Corro, Signo } from "./Corro"
import { Parada, Riel } from "./Riel"
import { TomoEnRepisa, tomoDeMural } from "./Cuaderno"
import { Detalle, nombres, unir } from "./Tarjeta"
import { Flecha } from "./Marco"
import { FullSlug } from "../../util/path"

/** El escriba al centro y, alrededor, lo que escucha y registra: doce signos que se mueven solos. */
const CORRO: Signo[] = [
  ["conferencia", "terracota"],
  ["escuchar", "ocre"],
  ["virtual", "tinta"],
  ["reunion", "jade"],
  ["memoria", "jade"],
  ["taller", "ocre"],
  ["claridad", "tinta"],
  ["accion", "terracota"],
  ["presencial", "ocre"],
  ["pensar", "terracota"],
  ["registrar", "jade"],
  ["proceso", "tinta"],
]

export function Inicio(props: QuartzComponentProps) {
  const { fileData, allFiles, tree } = props
  const slug = fileData.slug!
  const fp = fileData.filePath!
  const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
  const todos = murales(allFiles)
  const es = escribas(allFiles)
  const pedidos = (Array.isArray(fm.destacados) ? fm.destacados : []).map((d) => enlace(String(d)))
  const destacados = pedidos
    .map((id) => todos.find((m) => m.slug.endsWith(`/${id}`)))
    .filter((m): m is Mural => !!m)
  const { antes, partes } = partir((tree as Root).children, "h2")
  const p = (n: Parameters<typeof pintar>[0]) => pintar(n, fp)

  // Cada sección de content/index.md tiene su propio diseño; una sección nueva se ve como texto.
  const disenos: Record<string, (x: Parte) => preact.JSX.Element> = {
    "escuchamos-pensamos-registramos": (x) => <Pasos x={x} p={p} />,
    murales: (x) => <Destacados x={x} p={p} ms={destacados} es={es} total={todos} slug={slug} />,
    "la-historia-de-los-tlacuilos": (x) => <Historia x={x} p={p} />,
    "documentacion-viva": (x) => <Documentacion x={x} p={p} />,
    "la-firma-de-cada-escriba": (x) => <Firmas x={x} p={p} es={es} slug={slug} />,
    escribenos: (x) => <Invitacion x={x} p={p} slug={slug} />,
  }

  return (
    <>
      <section class="portada">
        <div class="portada-texto">
          <h1>{String(fm.titular ?? fm.title)}</h1>
          <div class="entrada">{p(antes)}</div>
          <p class="acciones">
            <a class="boton" href={ir(slug, "murales/index")}>
              Ver los murales
            </a>
            <a class="boton boton-linea" href={`${ir(slug, "contacto/index")}?para=evento`}>
              Documenta tu evento
            </a>
          </p>
        </div>
        <Corro signos={CORRO}>
          <div class="corro-escriba">
            <EscribaMinimo />
          </div>
        </Corro>
      </section>
      {partes.map(
        (x) =>
          disenos[x.id]?.(x) ?? (
            <section class="seccion prosa" id={x.id}>
              <h2>{x.titulo}</h2>
              {p(x.nodos)}
            </section>
          ),
      )}
      <Riel paradas={partes.map((x) => [x.id, x.titulo, SIGNOS[x.id] ?? "pensar"])} />
    </>
  )
}

/** Qué signo lleva cada sección en el menú lateral. */
const SIGNOS: Record<string, Parada[2]> = {
  "escuchamos-pensamos-registramos": "escuchar",
  murales: "memoria",
  "la-historia-de-los-tlacuilos": "registrar",
  "documentacion-viva": "conferencia",
  "la-firma-de-cada-escriba": "taller",
  escribenos: "carta",
}

type Pintar = (n: Parameters<typeof pintar>[0]) => preact.ComponentChild

/** El hilo que va de la oreja al pensamiento, del pensamiento al pincel, y sigue como línea escrita. */
const HILO = [
  "M196 74C250 74 262 196 318 196C366 196 352 132 404 132",
  "M622 132C700 132 742 40 696 40C650 40 668 176 744 206C784 222 800 206 836 206",
  "M1044 252H1400",
]

const Pasos = ({ x, p }: { x: Parte; p: Pintar }) => (
  <section class="seccion pasos" id={x.id} data-ver>
    <header>
      <h2>{x.titulo}</h2>
      {p(sinLista(x.nodos))}
    </header>
    <div class="pasos-hilo">
      <svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        {HILO.map((d) => (
          <path pathLength={1} vector-effect="non-scaling-stroke" d={d} />
        ))}
      </svg>
      <ol>
        {puntos(x.nodos).map((q) => (
          <li>
            <Icono n={iconoPara(q.titulo)} />
            <h3>{q.titulo}</h3>
            <p>{p(q.nodos)}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
)

/** La repisa: unos cuantos cuadernos del archivo, que se entreabren al pasar el cursor. */
const Destacados = (o: {
  x: Parte
  p: Pintar
  ms: Mural[]
  es: Escriba[]
  total: Mural[]
  slug: FullSlug
}) => {
  const laminas = sinRepetir(o.total.flatMap((m) => m.laminas)).length
  return (
    <section class="muestra" id={o.x.id}>
      <div>
        <div class="muestra-texto">
          <h2>{o.x.titulo}</h2>
          {o.p(o.x.nodos)}
          <a class="boton boton-papel" href={ir(o.slug, "murales/index")}>
            Ver las {laminas} láminas
          </a>
        </div>
        <ul>
          {o.ms.slice(0, 5).map((m) => (
            <li>
              <TomoEnRepisa
                t={tomoDeMural(m, unir(nombres(m, o.es).map((n) => n.split(" ")[0])))}
                desde={o.slug}
                href={ir(o.slug, m.slug)}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const Historia = ({ x, p }: { x: Parte; p: Pintar }) => {
  const cita = x.nodos.find((n) => esEtiqueta(n, "blockquote"))
  const parrafos = x.nodos.filter((n) => esEtiqueta(n, "p"))
  return (
    <section class="historia" id={x.id} data-ver>
      <h2>{x.titulo}</h2>
      {/* Un códice: hojas plegadas en biombo que se abren al llegar. */}
      <div class="codice">
        {cita && <div class="hoja hoja-cita">{p([cita])}</div>}
        {parrafos.map((n) => (
          <div class="hoja">{p([n])}</div>
        ))}
      </div>
    </section>
  )
}

const Documentacion = ({ x, p }: { x: Parte; p: Pintar }) => {
  const { antes, partes } = partir(x.nodos, "h3")
  const [que, para, como] = partes
  return (
    <section class="seccion documentacion" id={x.id}>
      <header>
        <h2>{x.titulo}</h2>
        {p(antes)}
      </header>
      {que && (
        <>
          <h3 class="subtitulo">{que.titulo}</h3>
          <ul class="losetas">
            {puntos(que.nodos).map((q) => (
              <li>
                <Icono n={iconoPara(q.titulo)} />
                <div>
                  <h4>{q.titulo}</h4>
                  <p>{p(q.nodos)}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {para && (
        <>
          <h3 class="subtitulo">{para.titulo}</h3>
          <dl class="renglones">
            {puntos(para.nodos).map((q) => (
              <div>
                <dt>
                  <Icono n={iconoPara(q.titulo)} />
                  {q.titulo}
                </dt>
                <dd>{p(q.nodos)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {como && (
        <>
          <h3 class="subtitulo">{como.titulo}</h3>
          <ul class="modos">
            {puntos(como.nodos).map((q) => (
              <li>
                <Icono n={iconoPara(q.titulo)} />
                <h4>{q.titulo}</h4>
                <p>{p(q.nodos)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

const Firmas = (o: {
  x: Parte
  p: Pintar
  es: Escriba[]
  slug: QuartzComponentProps["fileData"]["slug"]
}) => (
  <section class="firmas" id={o.x.id}>
    <header>
      <h2>{o.x.titulo}</h2>
      {o.p(o.x.nodos)}
    </header>
    <ul>
      {o.es.map((e) => (
        <li>
          <a href={ir(o.slug!, e.slug)}>
            {e.recorte && <Detalle r={e.recorte} desde={o.slug!} ancho={1200} />}
            <strong>{e.nombre}</strong>
            <span>{e.firma}</span>
          </a>
        </li>
      ))}
    </ul>
  </section>
)

export const Invitacion = ({ x, p, slug }: { x: Parte; p: Pintar; slug: FullSlug }) => (
  <section class="invitacion" id={x.id}>
    <h2 class="oculto">{x.titulo}</h2>
    {puntos(x.nodos).map((q, i) => (
      <a href={`${ir(slug, "contacto/index")}?para=${i === 0 ? "evento" : "taller"}`}>
        <Icono n={i === 0 ? "registrar" : "taller"} />
        <strong>{q.titulo}</strong>
        <span>{p(q.nodos)}</span>
        <Flecha />
      </a>
    ))}
  </section>
)
