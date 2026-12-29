/** Ventana para ver una lámina de cerca. La mueve scripts/tlacuiloque.inline.ts. */
export const Visor = () => (
  <dialog class="visor" id="visor" aria-label="Visor de láminas">
    <div class="visor-lienzo" tabIndex={-1}>
      <img alt="" draggable={false} />
    </div>
    <p class="visor-titulo" aria-live="polite" />
    <div class="visor-controles">
      <button type="button" data-v="antes" aria-label="Lámina anterior">
        ←
      </button>
      <button type="button" data-v="despues" aria-label="Lámina siguiente">
        →
      </button>
      <button type="button" data-v="menos" aria-label="Alejar">
        −
      </button>
      <button type="button" data-v="mas" aria-label="Acercar">
        +
      </button>
      <button type="button" data-v="todo">
        Ver completa
      </button>
      <button type="button" data-v="cerrar">
        Cerrar
      </button>
    </div>
  </dialog>
)
