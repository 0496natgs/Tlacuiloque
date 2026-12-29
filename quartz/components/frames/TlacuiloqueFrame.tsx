import { PageFrame, PageFrameProps } from "./types"
import { FullSlug } from "../../util/path"
import { Encabezado, Pie } from "../tlacuiloque/Marco"
import { Subir } from "../tlacuiloque/Riel"
import { Inicio } from "../tlacuiloque/Inicio"
import { MuralPage } from "../tlacuiloque/MuralPage"
import {
  Archivo,
  Contacto,
  CuadernoPage,
  EscribaPage,
  Escribas,
  NoEsta,
  Prosa,
  Talleres,
} from "../tlacuiloque/Paginas"
import { Visor } from "../tlacuiloque/Visor"
import * as guion from "../scripts/tlacuiloque.inline"

function vista(slug: string) {
  if (slug === "404") return NoEsta
  if (slug === "index") return Inicio
  if (slug === "murales/index") return Archivo
  if (slug === "escribas/index") return Escribas
  if (slug === "contacto/index") return Contacto
  if (slug === "talleres/index") return Talleres
  if (slug.startsWith("murales/")) return MuralPage
  if (slug.startsWith("escribas/")) return EscribaPage
  if (/^cuadernos\/(?!index$)/.test(slug)) return CuadernoPage
  return Prosa
}

/** El marco de todas las páginas: encabezado, contenido según la dirección, pie y visor. */
export const TlacuiloqueFrame: PageFrame = {
  name: "tlacuiloque",
  render({ componentData }: PageFrameProps) {
    const slug = (componentData.fileData.slug ?? "index") as FullSlug
    const Vista = vista(slug)
    return (
      <>
        <Encabezado {...componentData} />
        <main id="contenido">
          <Vista {...componentData} />
        </main>
        <Pie {...componentData} />
        <Subir />
        {/^(murales|escribas|cuadernos)\/(?!index$)/.test(slug) && <Visor />}
        <script
          type="module"
          dangerouslySetInnerHTML={{ __html: (guion as { default?: string }).default ?? "" }}
        />
      </>
    )
  },
}
