import { Root } from "hast"
import { QuartzComponentProps } from "../types"
import {
  Escriba,
  Lamina,
  Mural,
  cuadernos,
  enlace,
  enlazador,
  escribas,
  fechaLarga,
  ir,
  leerMural,
  murales,
  sinRepetir,
} from "./murales"
import { Cuaderno, TomoEnRepisa, haciaTomo, tomoDeMural } from "./Cuaderno"
import { clave, partir, pintar, puntos, sinLista } from "./partes"
import { Detalle, Tarjeta, TarjetaGrupo, TarjetaLamina, nombres, unir } from "./Tarjeta"
import { CORREO, INSTAGRAM } from "./Marco"
import { FORMATOS, Fichero, Pieza } from "./Fichero"
import { Icono, iconoPara } from "./Icono"
import { Corro } from "./Corro"
import { Sello } from "./Escriba"

const Cabeza = ({ titulo, children }: { titulo: string; children?: preact.ComponentChildren }) => (
  <header class="pagina-cabeza">
    <h1>{titulo}</h1>
    <div class="entrada">{children}</div>
  </header>
)
const titulo = (p: QuartzComponentProps) => String(p.fileData.frontmatter?.title ?? "")
const cuerpo = (p: QuartzComponentProps) =>
  pintar((p.tree as Root).children, p.fileData.filePath ?? "")

const unicos = (l: (string | undefined)[]) => [...new Set(l.filter((x): x is string => !!x))]

/** Lo que un mural ofrece a los filtros. La búsqueda también mira los títulos de sus láminas. */
const deMural = (m: Mural, es: Escriba[]) => ({
  en: {
    categoria: unicos([m.tipoEvento]),
    escriba: nombres(m, es),
    mural: [m.titulo],
    tema: m.eje ? [m.eje] : m.temas,
    apunte: m.apuntes,
  },
  anios: unicos([m.anio]),
  texto: [m.titulo, m.idea, m.evento, m.lugar, m.convocante, m.participantes, m.tipoEvento].concat(
    m.eje ?? [],
    m.temas,
    m.apuntes,
    nombres(m, es),
  ) as string[],
})

/**
 * Las piezas de Murales y las de cada escriba (`de`), siempre en el mismo orden: primero los cuadernos
 * que se hojean, luego las láminas sueltas y al final las series, que son demasiado cortas para un
 * cuaderno. Todas pasan por los mismos filtros.
 */
function piezasDe(p: QuartzComponentProps, es: Escriba[], de?: string): Pieza[] {
  const desde = p.fileData.slug!
  const nombre = (id: string) => es.find((e) => e.id === id)?.nombre
  const piezas = murales(p.allFiles).flatMap((m) => {
    // De una persona, solo lo suyo; las láminas que vienen de otro mural ya cuentan en el suyo.
    const ls = de
      ? m.laminas.filter((l) => l.escriba === de && m.slug.endsWith(`/${l.mural}`))
      : m.laminas
    if (!ls.length) return []
    const d = deMural(m, es)
    const pieza = (
      formato: (typeof FORMATOS)[number],
      nodo: Pieza["nodo"],
      suyas: Lamina[] = ls,
    ): Pieza => ({
      ...d,
      en: { ...d.en, formato: [formato] },
      texto: [...suyas.map((l) => l.titulo ?? ""), ...d.texto],
      nodo,
    })
    // Trabajos aparte (`sueltas: true` en la ficha), o la única lámina de alguien en un mural.
    if (m.sueltas || (de && ls.length === 1))
      return ls.map((l) =>
        pieza(
          "Láminas sueltas",
          <TarjetaLamina l={l} m={m} desde={desde} autor={de ? undefined : nombre(l.escriba)} />,
          [l],
        ),
      )
    if (ls.length === 1)
      return pieza("Láminas sueltas", <Tarjeta m={m} es={es} desde={desde} tipo />)
    if (m.forma === "cuaderno") {
      const firma = unir(nombres(m, es).map((n) => n.split(" ")[0]))
      return pieza(
        "Cuadernos",
        <TomoEnRepisa t={tomoDeMural(m, firma, de)} desde={desde} href={haciaTomo(desde, m, de)} />,
      )
    }
    return pieza(
      "Series",
      de ? (
        <TarjetaGrupo m={m} ls={ls} desde={desde} href={haciaTomo(desde, m, de)} />
      ) : (
        <Tarjeta m={m} es={es} desde={desde} tipo />
      ),
    )
  })
  return FORMATOS.flatMap((f) => piezas.filter((x) => x.en.formato?.[0] === f))
}

export function Archivo(p: QuartzComponentProps) {
  return (
    <>
      <Cabeza titulo={titulo(p)}>{cuerpo(p)}</Cabeza>
      <Fichero
        piezas={piezasDe(p, escribas(p.allFiles))}
        grupos={["categoria", "escriba", "tema", "apunte", "formato"]}
        unidad={["pieza", "piezas"]}
        clase="piezas-murales"
        separa="formato"
        buscar="Busca un mural, un tema…"
      />
    </>
  )
}

export function Escribas(p: QuartzComponentProps) {
  const slug = p.fileData.slug!
  const ms = murales(p.allFiles)
  const { antes, partes } = partir((p.tree as Root).children, "h2")
  const fp = p.fileData.filePath!
  const piezas: Pieza[] = escribas(p.allFiles).map((e) => {
    const suyos = ms.filter((m) => m.escribas.includes(e.id))
    const n = sinRepetir(suyos.flatMap((m) => m.laminas)).filter((l) => l.escriba === e.id).length
    return {
      en: {
        apunte: e.apuntes,
        categoria: unicos(suyos.map((m) => m.tipoEvento)),
        mural: suyos.map((m) => m.titulo),
        tema: unicos(suyos.map((m) => m.eje)),
      },
      anios: unicos(suyos.map((m) => m.anio)),
      texto: [e.nombre, e.firma, e.especialidad ?? "", e.especialidadTexto ?? "", ...e.apuntes],
      nodo: (
        <a class="tarjeta tarjeta-escriba" href={ir(slug, e.slug)}>
          <span class="tarjeta-imagen">
            {e.recorte && <Detalle r={e.recorte} desde={slug} ancho={1200} />}
          </span>
          <span class="tarjeta-texto">
            <strong>{e.nombre}</strong>
            {e.especialidad && <em>{e.especialidad}</em>}
            <span class="tarjeta-firma">{e.firma}</span>
            <small>
              {n} {n === 1 ? "lámina" : "láminas"}
            </small>
          </span>
        </a>
      ),
    }
  })
  return (
    <>
      <Cabeza titulo={titulo(p)}>{pintar(antes, fp)}</Cabeza>
      <Fichero
        piezas={piezas}
        grupos={["apunte", "categoria", "tema", "mural"]}
        unidad={["escriba", "escribas"]}
        clase="piezas-escribas"
        buscar="Busca un nombre, un estilo…"
      />
      {partes.map((x) => (
        <section class="seccion apuntes" id={x.id}>
          <header>
            <h2>{x.titulo}</h2>
            {pintar(sinLista(x.nodos), fp)}
          </header>
          <ul class="losetas">
            {puntos(x.nodos).map((q) => (
              <li>
                <Icono n={iconoPara(q.titulo)} />
                <div>
                  <h3>{q.titulo}</h3>
                  <p>{pintar(q.nodos, fp)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

export function EscribaPage(p: QuartzComponentProps) {
  const slug = p.fileData.slug!
  const es = escribas(p.allFiles)
  const e = es.find((x) => x.slug === slug)
  const id = enlace(slug)
  // El portafolio: cuadernos individuales, aparte del trabajo del colectivo.
  const tomos: Pieza[] = cuadernos(p.allFiles)
    .filter((c) => c.escribas.includes(id))
    .map((c) => {
      const d = deMural(c, es)
      return {
        ...d,
        en: { tema: d.en.tema, categoria: d.en.categoria },
        nodo: (
          <TomoEnRepisa
            t={tomoDeMural(c, e?.nombre ?? "")}
            desde={slug}
            href={haciaTomo(slug, c)}
          />
        ),
      }
    })
  const parrafos = cuerpo(p)
  return (
    <>
      <header class="escriba-cabeza">
        <div>
          <nav class="migas" aria-label="Ruta">
            <a href={ir(slug, "escribas/index")}>Escribas</a>
          </nav>
          <h1>{titulo(p)}</h1>
          <div class="entrada">
            <p>{e?.firma}</p>
            {parrafos}
          </div>
          {e?.especialidad && (
            <div class="especialidad">
              <h2>{e.especialidad}</h2>
              <p>{e.especialidadTexto}</p>
            </div>
          )}
          {e?.sitio && (
            <p>
              <a class="enlace" href={e.sitio}>
                {e.sitio.replace(/^https?:\/\//, "")}
              </a>
            </p>
          )}
        </div>
        {e?.recorte && <Detalle r={e.recorte} desde={slug} ancho={2400} />}
      </header>
      {tomos.length > 0 && (
        <section class="repisa" id="cuadernos">
          <h2>Portafolio</h2>
          <p>Apuntes individuales de {e?.nombre}, aparte del trabajo del colectivo.</p>
          {tomos.length > 8 ? (
            <Fichero
              piezas={tomos}
              grupos={["tema", "categoria"]}
              unidad={["cuaderno", "cuadernos"]}
              clase="piezas-tomos"
              separa="anio"
              buscar="Busca un cuaderno…"
              prefijo="c-"
            />
          ) : (
            <ul class="tomos">
              {tomos.map((t) => (
                <li>{t.nodo}</li>
              ))}
            </ul>
          )}
        </section>
      )}
      <h2 class="titulo-fichero" id="laminas">
        Cuadernos y láminas
      </h2>
      <Fichero
        piezas={piezasDe(p, es, id)}
        grupos={["categoria", "tema", "apunte", "formato"]}
        unidad={["pieza", "piezas"]}
        clase="piezas-murales"
        separa="formato"
        buscar="Busca un mural, un tema…"
      />
    </>
  )
}

/** Un cuaderno individual: apuntes de una persona, aparte de los murales del colectivo. */
export function CuadernoPage(p: QuartzComponentProps) {
  const slug = p.fileData.slug!
  const c = leerMural(p.fileData)
  const es = escribas(p.allFiles)
  const e = es.find((x) => x.id === c.escribas[0])
  const otros = cuadernos(p.allFiles).filter(
    (o) => o.slug !== slug && o.escribas[0] === c.escribas[0],
  )
  const i = otros.findIndex((o) => (o.fecha?.getTime() ?? 0) <= (c.fecha?.getTime() ?? 0))
  const desde = Math.max(0, Math.min(otros.length - 4, (i < 0 ? otros.length : i) - 2))
  return (
    <article class="mural">
      <header class="mural-cabeza">
        <nav class="migas" aria-label="Ruta">
          <a href={ir(slug, "escribas/index")}>Escribas</a>
          {e && <a href={ir(slug, e.slug)}>{e.nombre}</a>}
        </nav>
        <h1>{c.titulo}</h1>
        <p class="entrada">
          {[fechaLarga(c), c.lugar].filter(Boolean).join(" · ")}. Apuntes individuales de{" "}
          {e?.nombre}.
        </p>
      </header>
      <Cuaderno
        t={tomoDeMural(c, e?.nombre ?? "")}
        slug={slug}
        es={es}
        colofon={[
          ["Evento", c.evento ?? c.titulo],
          ["Fecha", fechaLarga(c)],
          ["Lugar", c.lugar],
          ["Dibujó", e?.nombre],
        ]}
      />
      {cuerpo(p)}
      {otros.length > 0 && (
        <section class="repisa" id="mas-cuadernos">
          <h2>Más cuadernos de {e?.nombre}</h2>
          <ul class="tomos">
            {otros.slice(desde, desde + 4).map((o) => (
              <li>
                <TomoEnRepisa
                  t={tomoDeMural(o, e?.nombre ?? "")}
                  desde={slug}
                  href={ir(slug, o.slug)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

export function Talleres(p: QuartzComponentProps) {
  const slug = p.fileData.slug!
  const fp = p.fileData.filePath!
  const { antes, partes } = partir((p.tree as Root).children, "h2")
  const es = escribas(p.allFiles)
  const deTaller = murales(p.allFiles).filter((m) => m.tipoEvento === "Taller")
  return (
    <>
      <div class="con-corro">
        <Cabeza titulo={titulo(p)}>
          {pintar(antes, fp)}
          <p class="acciones">
            <a class="boton" href={`${ir(slug, "contacto/index")}?para=taller`}>
              Pide un taller
            </a>
          </p>
        </Cabeza>
        <Corro
          signos={[
            ["escuchar", "jade"],
            ["taller", "ocre"],
            ["reunion", "terracota"],
            ["pensar", "tinta"],
          ]}
        />
      </div>
      {partes.map((x, i) => (
        <section class="seccion taller-parte" id={x.id}>
          <h2>{x.titulo}</h2>
          <ul class={i === 0 ? "losetas" : "modos"}>
            {puntos(x.nodos).map((q) => (
              <li>
                <Icono n={iconoPara(q.titulo)} />
                <div>
                  <h3>{q.titulo}</h3>
                  <p>{pintar(q.nodos, fp)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {deTaller.length > 0 && (
        <section class="siguientes">
          <h2>{deTaller.length === 1 ? "Un taller registrado" : "Talleres registrados"}</h2>
          <div>
            {deTaller.map((m) => (
              <Tarjeta m={m} es={es} desde={slug} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

/**
 * Escribe el mensaje por ti: al enviar se abre WhatsApp, o tu programa de correo, con todo llenado.
 * El número va en `whatsapp`, en content/contacto/index.md, con clave de país; sin él, solo hay correo.
 */
export function Contacto(p: QuartzComponentProps) {
  const fp = p.fileData.filePath!
  const { antes, partes } = partir((p.tree as Root).children, "h2")
  const opciones = puntos(partes[0]?.nodos ?? [])
  const whatsapp = String(p.fileData.frontmatter?.whatsapp ?? "").replace(/\D/g, "")
  return (
    <div class="contacto">
      <Cabeza titulo={titulo(p)}>
        {pintar(antes, fp)}
        <ul class="contacto-directo">
          {whatsapp && (
            <li>
              <Icono n="escuchar" />
              <a class="enlace" href={`https://wa.me/${whatsapp}`}>
                WhatsApp
              </a>
            </li>
          )}
          <li>
            <Icono n="carta" />
            <a class="enlace" href={`mailto:${CORREO}`}>
              {CORREO}
            </a>
          </li>
          <li>
            <Icono n="claridad" />
            <a class="enlace" href={INSTAGRAM}>
              Instagram
            </a>
          </li>
        </ul>
      </Cabeza>
      <form class="cotiza" action={`mailto:${CORREO}`} method="post" enctype="text/plain">
        <h2>{partes[0]?.titulo}</h2>
        <fieldset>
          <legend>¿Qué necesitas?</legend>
          <div class="opciones">
            {opciones.map((q, i) => (
              <label>
                <input
                  type="radio"
                  name="Para"
                  value={q.titulo}
                  data-para={clave(q.titulo).split("-").pop()}
                  checked={i === 0}
                />
                <span>
                  <Icono n={["registrar", "taller", "carta"][i % 3] as "carta"} />
                  <strong>{q.titulo}</strong>
                  <span>{pintar(q.nodos, fp)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div class="campos">
          <label>
            Tu nombre
            <input name="Nombre" autocomplete="name" required />
          </label>
          <label>
            Organización <i>(opcional)</i>
            <input name="Organización" autocomplete="organization" />
          </label>
          <label>
            Fecha <i>(opcional)</i>
            <input type="date" name="Fecha" aria-describedby="aviso-fecha" />
            <small class="aviso" id="aviso-fecha" role="status">
              Lo ideal es avisarnos con 15 días de anticipación. Si dura varios días, pon el
              primero.
            </small>
          </label>
          <label>
            Lugar, o si es virtual <i>(opcional)</i>
            <input name="Lugar" />
          </label>
          <label class="ancho">
            Cuéntanos
            <textarea name="Mensaje" rows={5} required />
          </label>
        </div>
        <div class="envios">
          {whatsapp && (
            <button type="submit" class="boton" data-whatsapp={whatsapp}>
              Enviar por WhatsApp
            </button>
          )}
          <button type="submit" class={whatsapp ? "boton boton-linea" : "boton"}>
            {whatsapp ? "Prefiero correo" : "Escribir el correo"}
          </button>
        </div>
        <p class="cotiza-nota">
          Se abre {whatsapp ? "WhatsApp o tu correo" : "tu correo"} con el mensaje listo para que lo
          revises y lo envíes. Este sitio no guarda tus datos.
        </p>
      </form>
    </div>
  )
}

export const Prosa = (p: QuartzComponentProps) => (
  <>
    <Cabeza titulo={titulo(p)} />
    <div class="seccion prosa">{cuerpo(p)}</div>
  </>
)

export const NoEsta = (p: QuartzComponentProps) => {
  const a = enlazador(p)
  return (
    <header class="pagina-cabeza no-esta">
      <Sello id="calado-404" />
      <h1>Esta hoja no está en el códice</h1>
      <div class="entrada">
        <p>La dirección cambió o nunca existió.</p>
        <p class="acciones">
          <a class="boton" href={a("murales/index")}>
            Ir al archivo de murales
          </a>
          <a class="boton boton-linea" href={a("index")}>
            Volver al inicio
          </a>
        </p>
      </div>
    </header>
  )
}
