import { ComponentChildren } from "preact"
import { Icono, NombreIcono } from "./Icono"

export type Signo = [NombreIcono, "terracota" | "ocre" | "jade" | "tinta"]

/** Losetas de color con signos que se mueven solos, y su botón de pausa. */
export const Corro = ({
  signos,
  clase = "",
  children,
}: {
  signos: Signo[]
  clase?: string
  children?: ComponentChildren
}) => (
  <div class={`corro-marco ${clase}`}>
    <div class="corro vivo" id="corro">
      {children}
      {signos.map(([n, c], i) => (
        <span class={`loseta-${c}`} style={`--i:${i}`} aria-hidden="true">
          <Icono n={n} />
        </span>
      ))}
    </div>
    <button type="button" class="pausar" aria-controls="corro" aria-pressed="false">
      <Icono n="pausa" />
      <Icono n="seguir" />
      <span class="oculto">Pausar la animación</span>
    </button>
  </div>
)
