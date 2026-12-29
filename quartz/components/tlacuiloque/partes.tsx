import { Element, ElementContent, Root, RootContent } from "hast"
import { ComponentChild } from "preact"
import { FilePath } from "../../util/path"
import { htmlToJsx } from "../../util/jsx"

/**
 * Las páginas se escriben en Obsidian como texto normal. Aquí se parte ese texto por sus títulos
 * (## y ###) para que el diseño acomode cada parte, sin que nadie tenga que tocar código.
 */
type Nodo = RootContent | ElementContent
export interface Parte {
  titulo: string
  id: string
  nodos: Nodo[]
}

export const esEtiqueta = (n: Nodo, ...t: string[]): n is Element =>
  n.type === "element" && t.includes(n.tagName)
export const textoDe = (n: Nodo | Root): string =>
  n.type === "text"
    ? n.value
    : "children" in n
      ? n.children.map((c) => textoDe(c as Nodo)).join("")
      : ""

/** Normaliza un título para compararlo: sin acentos, signos ni mayúsculas. */
export const clave = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

function tituloLimpio(n: Element): string {
  // Quartz agrega un ancla (#) dentro de cada título; no es parte del texto.
  return n.children
    .filter((c) => !(esEtiqueta(c, "a") && String(c.properties?.role) === "anchor"))
    .map(textoDe)
    .join("")
    .trim()
}

export function partir(nodos: Nodo[], nivel: "h2" | "h3"): { antes: Nodo[]; partes: Parte[] } {
  const antes: Nodo[] = []
  const partes: Parte[] = []
  for (const n of nodos) {
    if (esEtiqueta(n, nivel)) {
      const titulo = tituloLimpio(n)
      partes.push({ titulo, id: clave(titulo), nodos: [] })
    } else (partes.at(-1)?.nodos ?? antes).push(n)
  }
  return { antes, partes }
}

export const pintar = (nodos: Nodo[], fp: string): ComponentChild =>
  htmlToJsx(
    fp as FilePath,
    { type: "root", children: nodos as RootContent[] } as Root,
  ) as ComponentChild

export interface Punto {
  titulo: string
  nodos: Nodo[]
}
/** "- **Título.** texto" → { titulo, nodos } */
export function puntos(nodos: Nodo[]): Punto[] {
  const ul = nodos.find((n) => esEtiqueta(n, "ul", "ol")) as Element | undefined
  return (ul?.children ?? [])
    .filter((n) => esEtiqueta(n, "li"))
    .map((li) => {
      let hijos = (li as Element).children
      if (hijos.length === 1 && esEtiqueta(hijos[0], "p")) hijos = hijos[0].children
      const i = hijos.findIndex((n) => esEtiqueta(n, "strong"))
      if (i < 0) return { titulo: "", nodos: hijos }
      return {
        titulo: textoDe(hijos[i]).trim().replace(/\.$/, ""),
        nodos: hijos.filter((_, j) => j !== i),
      }
    })
}
export const sinLista = (nodos: Nodo[]) => nodos.filter((n) => !esEtiqueta(n, "ul", "ol"))
