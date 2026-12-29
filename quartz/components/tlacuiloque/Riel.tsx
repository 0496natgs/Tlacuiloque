import { Icono, NombreIcono } from "./Icono"

export type Parada = [id: string, titulo: string, icono: NombreIcono]

/**
 * El menú lateral de las páginas largas: un signo por sección, con su nombre al pasar el cursor o al
 * llegar con el teclado. Aparece al dejar atrás el inicio de la página, solo en pantallas anchas; el
 * guion marca en qué sección vas (aria-current).
 */
export const Riel = ({ paradas }: { paradas: Parada[] }) => (
  <nav class="riel" aria-label="En esta página">
    <ul>
      {paradas.map(([id, titulo, icono]) => (
        <li>
          <a href={`#${id}`}>
            <Icono n={icono} />
            <span>{titulo}</span>
          </a>
        </li>
      ))}
    </ul>
  </nav>
)

/** «Volver arriba»: es un enlace, así que también funciona sin JavaScript. */
export const Subir = () => (
  <a class="subir" href="#top">
    <Icono n="flecha" />
    <span class="oculto">Volver arriba</span>
  </a>
)
