import { ComponentChild } from "preact"
import { clave } from "./partes"
import { Icono } from "./Icono"

/**
 * Un fichero: piezas con filtros, búsqueda, años y dos vistas (cuadrícula o lista).
 * Lo usan el archivo de murales, el índice de escribas y la página de cada escriba.
 * Aquí se dibuja; los filtros los mueve scripts/tlacuiloque.inline.ts.
 */
export const GRUPOS = {
  categoria: "Categorías",
  escriba: "Escribas",
  mural: "Murales",
  autoria: "Autoría",
  tema: "Temas",
  apunte: "Apuntes",
} as const
export type Grupo = keyof typeof GRUPOS

export interface Pieza {
  /** lo que la pieza tiene en cada grupo, tal como se lee */
  en: Partial<Record<Grupo, string[]>>
  anios: string[]
  /** todo lo que la búsqueda debe encontrar */
  texto: string[]
  nodo: ComponentChild
  /** ancho entre alto, para las cuadrículas que respetan la forma de cada lámina */
  razon?: number
}

const contar = (valores: string[]) => {
  const m = new Map<string, number>()
  for (const v of valores) m.set(v, (m.get(v) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
}
const sinAcentos = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

export function Fichero({
  piezas,
  grupos,
  unidad,
  clase,
  porAnio = true,
  buscar,
  prefijo = "",
}: {
  piezas: Pieza[]
  grupos: Grupo[]
  /** singular y plural de lo que se cuenta: ["mural", "murales"] */
  unidad: [string, string]
  clase: string
  /** en la vista de lista, separa las piezas por año */
  porAnio?: boolean
  buscar: string
  /** distingue a un fichero de otro en la misma página */
  prefijo?: string
}) {
  const conValores = grupos
    .map((g) => ({ g, valores: contar(piezas.flatMap((p) => p.en[g] ?? [])) }))
    .filter((x) => x.valores.length > 0)
  const anios = contar(piezas.flatMap((p) => p.anios)).sort((a, b) => b[0].localeCompare(a[0]))
  let ultimo = ""

  return (
    <section
      class="fichero"
      data-vista="cuadricula"
      data-prefijo={prefijo}
      aria-label={`Buscar ${unidad[1]}`}
    >
      <noscript>
        <style>{".filtros{display:none}"}</style>
      </noscript>
      <div class="filtros" data-modo={conValores[0]?.g}>
        <div class="filtros-fila">
          <span class="filtros-rotulo" id={`${prefijo}filtrar-por`}>
            Filtrar por
          </span>
          <div class="filtros-modos" role="group" aria-labelledby={`${prefijo}filtrar-por`}>
            {conValores.map(({ g }, i) => (
              <button type="button" data-modo={g} aria-pressed={i === 0 ? "true" : "false"}>
                {GRUPOS[g]}
                <b hidden />
              </button>
            ))}
          </div>
          <label class="filtros-buscar">
            <Icono n="lupa" />
            <span class="oculto">Buscar</span>
            <input type="search" placeholder={buscar} autocomplete="off" />
          </label>
          <p class="filtros-cuenta" role="status">
            Mostrando <b>{piezas.length}</b> de {piezas.length}{" "}
            {unidad[piezas.length === 1 ? 0 : 1]}
          </p>
        </div>
        <div class="filtros-valores">
          {conValores.map(({ g, valores }, i) => (
            <div
              class="pildoras"
              data-de={g}
              role="group"
              aria-label={GRUPOS[g]}
              hidden={i > 0 || undefined}
            >
              {valores.map(([v, n]) => (
                <button
                  type="button"
                  class="pildora"
                  data-grupo={g}
                  data-valor={clave(v)}
                  aria-pressed="false"
                >
                  {v}
                  <i>{n}</i>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div class="filtros-fila">
          <span class="filtros-rotulo" id={`${prefijo}por-anio`}>
            Año
          </span>
          <div class="pildoras" role="group" aria-labelledby={`${prefijo}por-anio`}>
            <button
              type="button"
              class="pildora"
              data-grupo="anio"
              data-valor=""
              aria-pressed="true"
            >
              Todos
              <i>{piezas.length}</i>
            </button>
            {anios.map(([a, n]) => (
              <button
                type="button"
                class="pildora"
                data-grupo="anio"
                data-valor={a}
                aria-pressed="false"
              >
                {a}
                <i>{n}</i>
              </button>
            ))}
          </div>
          <button type="button" class="filtros-quitar" hidden>
            Quitar filtros
          </button>
          <div class="filtros-vistas" role="group" aria-label="Vista">
            <button type="button" data-vista="cuadricula" aria-pressed="true">
              Cuadrícula
            </button>
            <button type="button" data-vista="lista" aria-pressed="false">
              Lista
            </button>
          </div>
        </div>
      </div>

      <ul class={`piezas ${clase}`}>
        {piezas.map((p, i) => {
          const anio = p.anios[0] ?? ""
          const cabeza = porAnio && anio !== ultimo
          ultimo = anio
          const datos = Object.fromEntries(
            grupos.map((g) => [`data-${g}`, (p.en[g] ?? []).map(clave).join("|")]),
          )
          return (
            <>
              {cabeza && (
                <li class="piezas-anio" data-cabeza={anio}>
                  <h2>{anio || "Sin fecha"}</h2>
                  <span>{piezas.filter((x) => (x.anios[0] ?? "") === anio).length}</span>
                </li>
              )}
              <li
                data-pieza
                data-anio={p.anios.join("|")}
                data-texto={sinAcentos(p.texto.join(" "))}
                style={`--i:${i}${p.razon ? `;--r:${p.razon.toFixed(3)}` : ""}`}
                {...datos}
              >
                {p.nodo}
              </li>
            </>
          )
        })}
      </ul>
      <p class="fichero-vacio" hidden>
        Nada coincide con esa búsqueda. Prueba con otra palabra o quita un filtro.
      </p>
    </section>
  )
}
