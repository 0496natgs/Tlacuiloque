import {
  CALADO,
  CALADO_CHICO,
  GLIFOS,
  GLIFOS_CHICO,
  GROSOR_PINCEL,
  MANGO,
  OREJA,
  PLUMA,
  RELLENOS,
  SOLIDOS,
  TRAZOS,
  VISTA,
} from "./trazos"

/**
 * El sello: la misma figura en un solo color, con las líneas caladas (transparentes, así funciona
 * sobre cualquier fondo). `chico` es la versión para el encabezado: menos detalles y calados más
 * abiertos, para que se lea a 50 px.
 */
export const Sello = ({ chico = false, id }: { chico?: boolean; id: string }) => {
  return (
    <svg class="sello" viewBox={VISTA} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="675" height="755">
        <rect width="675" height="755" fill="#fff" />
        <g
          fill="none"
          stroke="#000"
          stroke-width={chico ? CALADO_CHICO : CALADO}
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          {SOLIDOS.filter((s) => s.g !== "pincel").map((s) => (
            <path d={s.d} />
          ))}
          {TRAZOS.filter((t) => t.g !== "pincel" && !(chico && t.fino)).map((t) => (
            <path d={t.d} />
          ))}
          {chico ? <path d={GLIFOS_CHICO} /> : GLIFOS.map((g) => <path d={g.d} />)}
          <circle fill="#fff" cx={OREJA.cx} cy={OREJA.cy} r={OREJA.r} />
        </g>
      </mask>
      <g mask={`url(#${id})`}>
        {[...RELLENOS, ...SOLIDOS.filter((s) => s.g !== "pincel"), PLUMA].map((r) => (
          <path d={r.d} />
        ))}
        <circle cx={OREJA.cx} cy={OREJA.cy} r={OREJA.r} />
      </g>
      {SOLIDOS.filter((s) => s.g === "pincel").map((s) => (
        <path d={s.d} />
      ))}
      <path class="sello-mango" stroke-width={chico ? 13 : GROSOR_PINCEL} d={MANGO} />
    </svg>
  )
}
