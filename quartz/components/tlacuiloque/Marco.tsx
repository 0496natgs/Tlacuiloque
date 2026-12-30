import { QuartzComponentProps } from "../types"
import { enlazador } from "./murales"
import { Icono } from "./Icono"
import { Sello } from "./Escriba"

export const CORREO = "coordinacion@tlacuiloque.com"
export const INSTAGRAM = "https://www.instagram.com/tlacuiloque/"
const MENU: [string, string][] = [
  ["Murales", "murales/index"],
  ["Escribas", "escribas/index"],
  ["Talleres", "talleres/index"],
]

export const correo = (asunto: string) => `mailto:${CORREO}?subject=${encodeURIComponent(asunto)}`

export const Encabezado = (props: QuartzComponentProps) => {
  const a = enlazador(props)
  const slug = props.fileData.slug!
  return (
    <header class="cabecera">
      <a class="saltar" href="#contenido">
        Ir al contenido
      </a>
      <a class="marca" href={a("index")} aria-label="Tlacuiloque, inicio">
        <Sello chico id="calado-marca" />
        <span>Tlacuiloque</span>
      </a>
      <nav aria-label="Principal">
        {MENU.map(([t, s]) => (
          <a href={a(s)} aria-current={slug.split("/")[0] === s.split("/")[0] ? "page" : undefined}>
            {t}
          </a>
        ))}
        <a class="boton boton-chico" href={a("contacto/index")}>
          Escríbenos
        </a>
      </nav>
    </header>
  )
}

export const Pie = (props: QuartzComponentProps) => {
  const a = enlazador(props)
  return (
    <footer class="pie">
      <div class="pie-marca">
        <Sello id="calado-pie" />
        <p>
          Tlacuiloque
          <span>Escribas visuales</span>
        </p>
      </div>
      <ul>
        {[...MENU, ["Contacto", "contacto/index"] as [string, string]].map(([t, s]) => (
          <li>
            <a href={a(s)}>{t}</a>
          </li>
        ))}
      </ul>
      <ul>
        <li>
          <a href={`mailto:${CORREO}`}>{CORREO}</a>
        </li>
        <li>
          <a href={INSTAGRAM} rel="noopener">
            Instagram
          </a>
        </li>
      </ul>
      <p class="pie-nota">
        © Tlacuiloque y sus escribas. Todos los derechos reservados. ¿Quieres usar una de nuestras
        láminas? Escríbenos antes de compartirla.
      </p>
    </footer>
  )
}

export const Flecha = () => <Icono n="flecha" clase="flecha" />
