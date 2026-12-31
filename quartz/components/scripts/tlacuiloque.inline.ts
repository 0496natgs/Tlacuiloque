import { cuaderno } from "./cuaderno"

/**
 * Los filtros de un fichero (ver Fichero.tsx). Se combinan entre sí, quedan escritos en la dirección
 * (?escriba=magy-cervantes&anio=2025) para poder compartirla, y al cambiar las piezas que se quedan
 * se deslizan a su nuevo lugar mientras las otras se encogen y salen.
 */
function fichero(f: HTMLElement) {
  const lista = f.querySelector(".piezas") as HTMLElement
  const barra = f.querySelector(".filtros") as HTMLElement
  const piezas = [...f.querySelectorAll<HTMLElement>("[data-pieza]")]
  const cabezas = [...f.querySelectorAll<HTMLElement>("[data-cabeza]")]
  const pildoras = [...f.querySelectorAll<HTMLButtonElement>("[data-grupo]")]
  const modos = [...f.querySelectorAll<HTMLButtonElement>(".filtros-modos button")]
  const vistas = [...f.querySelectorAll<HTMLButtonElement>(".filtros-vistas button")]
  const busca = f.querySelector(".filtros-buscar input") as HTMLInputElement
  const quitar = f.querySelector(".filtros-quitar") as HTMLButtonElement
  const cuenta = f.querySelector(".filtros-cuenta b") as HTMLElement
  const vacio = f.querySelector(".fichero-vacio") as HTMLElement
  const grupos = [...new Set(pildoras.map((b) => b.dataset.grupo!))]
  const estado: Record<string, string> = {}
  const quieto = matchMedia("(prefers-reduced-motion: reduce)")

  const limpio = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
  const tiene = (p: HTMLElement, g: string, v?: string) =>
    !v || `|${p.dataset[g]}|`.includes(`|${v}|`)
  /** ¿La pieza pasa los filtros? `con` cambia uno de ellos, para contar qué pasaría. */
  const pasa = (p: HTMLElement, con: Record<string, string> = {}) =>
    grupos.every((g) => tiene(p, g, con[g] ?? estado[g])) &&
    limpio(busca.value)
      .split(/\s+/)
      .every((x) => p.dataset.texto!.includes(x))

  function aplicar() {
    const visibles = piezas.filter((p) => pasa(p))
    piezas.forEach((p) => (p.hidden = !visibles.includes(p)))
    cabezas.forEach((c) => {
      const n = visibles.filter((p) => tiene(p, c.dataset.separa!, c.dataset.cabeza)).length
      c.hidden = n === 0
      c.querySelector("span")!.textContent = String(n)
    })
    pildoras.forEach((b) => {
      const { grupo: g = "", valor: v = "" } = b.dataset
      const n = piezas.filter((p) => pasa(p, { [g]: v })).length
      b.setAttribute("aria-pressed", String((estado[g] ?? "") === v))
      b.classList.toggle("vacia", n === 0)
      b.querySelector("i")!.textContent = String(n)
    })
    modos.forEach((b) => {
      const g = b.dataset.modo!
      const elegido = b.querySelector("b")!
      const pildora = pildoras.find((x) => x.dataset.grupo === g && x.dataset.valor === estado[g])
      b.setAttribute("aria-pressed", String(barra.dataset.modo === g))
      elegido.hidden = !estado[g]
      elegido.textContent = pildora?.firstChild?.textContent ?? ""
    })
    f.querySelectorAll<HTMLElement>("[data-de]").forEach(
      (n) => (n.hidden = n.dataset.de !== barra.dataset.modo),
    )
    vistas.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.vista === f.dataset.vista)),
    )
    cuenta.textContent = String(visibles.length)
    vacio.hidden = visibles.length > 0
    quitar.hidden = !busca.value && !Object.values(estado).some(Boolean)
  }

  /** Aplica un cambio y anima la diferencia: lo que se queda se desliza, lo que sale se encoge. */
  function cambiar(cambio: () => void) {
    const antes = new Map(
      piezas.filter((p) => !p.hidden).map((p) => [p, p.getBoundingClientRect()] as const),
    )
    lista.querySelectorAll(".sale").forEach((n) => n.remove())
    cambio()
    aplicar()
    escribir()
    if (quieto.matches || !lista.animate) return
    const base = lista.getBoundingClientRect()
    const curva = "cubic-bezier(0.22, 0.8, 0.24, 1)"
    const enPantalla = (r: DOMRect) => r.bottom > -200 && r.top < innerHeight + 200
    piezas.forEach((p) => {
      const a = antes.get(p)
      if (p.hidden) {
        if (!a || !enPantalla(a)) return
        const copia = p.cloneNode(true) as HTMLElement
        copia.hidden = false
        copia.inert = true
        copia.className = "sale"
        copia.removeAttribute("data-pieza")
        copia.style.cssText += `;left:${a.left - base.left}px;top:${a.top - base.top}px;width:${a.width}px;height:${a.height}px`
        lista.append(copia)
        copia.animate([{}, { opacity: 0, transform: "scale(0.6)" }], {
          duration: 320,
          easing: "ease-in",
          fill: "forwards",
        }).onfinish = () => copia.remove()
        return
      }
      const b = p.getBoundingClientRect()
      if (!enPantalla(b) && !(a && enPantalla(a))) return
      p.animate(
        a
          ? [
              {
                transformOrigin: "0 0",
                transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`,
              },
              { transformOrigin: "0 0", transform: "none" },
            ]
          : [{ opacity: 0, transform: "scale(0.6)" }, {}],
        { duration: a ? 520 : 420, easing: curva },
      )
    })
  }

  // La dirección guarda lo elegido: se puede compartir y sobrevive al botón de regresar.
  // Si hay dos ficheros en la página, cada uno firma lo suyo con su prefijo.
  const pre = f.dataset.prefijo ?? ""
  function escribir() {
    const u = new URL(location.href)
    const poner = (k: string, v?: string) =>
      v ? u.searchParams.set(pre + k, v) : u.searchParams.delete(pre + k)
    grupos.forEach((g) => poner(g, estado[g]))
    poner("q", busca.value.trim())
    poner("vista", f.dataset.vista === "lista" ? "lista" : "")
    history.replaceState(history.state, "", u)
  }

  modos.forEach((b) =>
    b.addEventListener("click", () => {
      barra.dataset.modo = b.dataset.modo
      aplicar()
    }),
  )
  pildoras.forEach((b) =>
    b.addEventListener("click", () =>
      cambiar(() => {
        const { grupo: g = "", valor: v = "" } = b.dataset
        estado[g] = estado[g] === v ? "" : v
      }),
    ),
  )
  vistas.forEach((b) =>
    b.addEventListener("click", () => cambiar(() => (f.dataset.vista = b.dataset.vista))),
  )
  busca.addEventListener("input", () => cambiar(() => {}))
  quitar.addEventListener("click", () => {
    cambiar(() => {
      grupos.forEach((g) => (estado[g] = ""))
      busca.value = ""
    })
    busca.focus()
  })

  const u = new URLSearchParams(location.search)
  grupos.forEach((g) => {
    const v = u.get(pre + g) ?? ""
    if (!pildoras.some((b) => b.dataset.grupo === g && b.dataset.valor === v && v)) return
    estado[g] = v
    if (g !== "anio") barra.dataset.modo = g
  })
  busca.value = u.get(pre + "q") ?? ""
  if (u.get(pre + "vista") === "lista") f.dataset.vista = "lista"
  aplicar()
}

// Las pruebas importan este archivo desde Node, donde no hay página: por eso todo va en una función.
function iniciar() {
  // ── Dibujos que se trazan al llegar ──────────────────────────────────────────────────────────
  document.documentElement.classList.add("js")
  const porVer = document.querySelectorAll("[data-ver]")
  const vista = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add("visto")
        vista.unobserve(e.target)
      }),
    { threshold: 0.25 },
  )
  porVer.forEach((n) => vista.observe(n))

  // ── Iconos que se mueven: se pausan con el botón y cuando no se ven ──────────────────────────
  const aLaVista = new IntersectionObserver((es) =>
    es.forEach((e) => e.target.classList.toggle("fuera", !e.isIntersecting)),
  )
  document.querySelectorAll(".vivo").forEach((n) => aLaVista.observe(n))
  document.querySelectorAll<HTMLButtonElement>(".pausar").forEach((b) =>
    b.addEventListener("click", () => {
      const quieto = document.documentElement.classList.toggle("quieto")
      b.setAttribute("aria-pressed", String(quieto))
    }),
  )

  // ── Al bajar: línea del menú, menú lateral y «volver arriba» ─────────────────────────────────
  const raiz = document.documentElement
  const paradas = [...document.querySelectorAll<HTMLAnchorElement>(".riel a")].map((a) => ({
    a,
    seccion: document.getElementById(a.hash.slice(1))!,
  }))
  const alBajar = () => {
    raiz.classList.toggle("bajado", scrollY > 8)
    raiz.classList.toggle("lejos", scrollY > innerHeight * 0.6)
    const actual = paradas
      .filter((p) => p.seccion.getBoundingClientRect().top <= innerHeight * 0.4)
      .pop()
    paradas.forEach((p) => {
      if (p === actual) p.a.setAttribute("aria-current", "true")
      else p.a.removeAttribute("aria-current")
    })
  }
  let pedido = 0
  addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(pedido)
      pedido = requestAnimationFrame(alBajar)
    },
    { passive: true },
  )
  alBajar()
  document.querySelector(".subir")?.addEventListener("click", (e) => {
    e.preventDefault() // sin dejar «#top» en la dirección, que en el archivo lleva los filtros
    scrollTo({ top: 0 })
    document.querySelector<HTMLElement>(".marca")?.focus({ preventScroll: true })
  })

  // ── Ficheros: filtros, búsqueda, años y vistas ───────────────────────────────────────────────
  document.querySelectorAll<HTMLElement>(".fichero").forEach(fichero)

  // ── Cuadernos que se hojean ──────────────────────────────────────────────────────────────────
  document.querySelectorAll<HTMLElement>(".cuaderno").forEach(cuaderno)

  // ── Tarjetas que se inclinan hacia el cursor ─────────────────────────────────────────────────
  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    document.querySelectorAll<HTMLElement>(".piezas .tarjeta-imagen").forEach((n) => {
      n.addEventListener("pointermove", (e) => {
        const r = n.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        n.style.setProperty("--rx", `${(-y * 9).toFixed(2)}deg`)
        n.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`)
      })
      n.addEventListener("pointerleave", () => {
        n.style.removeProperty("--rx")
        n.style.removeProperty("--ry")
      })
    })
  }

  // ── Contacto: arma el mensaje y lo abre en WhatsApp o en el correo de cada quien ─────────────
  const cotiza = document.querySelector<HTMLFormElement>(".cotiza")
  if (cotiza) {
    const para = new URLSearchParams(location.search).get("para") ?? ""
    const opcion = [...cotiza.querySelectorAll<HTMLInputElement>("[data-para]")].find(
      (n) => n.dataset.para === para,
    )
    if (opcion) opcion.checked = true

    // La fecha: desde hoy, y con aviso si falta poco.
    const fecha = cotiza.querySelector<HTMLInputElement>('input[type="date"]')!
    const aviso = cotiza.querySelector<HTMLElement>(".aviso")!
    const deSiempre = aviso.textContent
    const hoy = new Date()
    const iso = (f: Date) =>
      [f.getFullYear(), f.getMonth() + 1, f.getDate()]
        .map((n) => String(n).padStart(2, "0"))
        .join("-")
    const dia = (v: string) => new Date(`${v}T12:00:00`)
    fecha.min = iso(hoy)
    const avisar = () => {
      const faltan = fecha.value
        ? Math.round((+dia(fecha.value) - +dia(iso(hoy))) / 864e5)
        : Infinity
      const pronto = faltan >= 0 && faltan < 15
      aviso.classList.toggle("pronto", pronto)
      aviso.textContent = pronto
        ? `${faltan === 0 ? "Es hoy" : faltan === 1 ? "Falta 1 día" : `Faltan ${faltan} días`}. Lo ideal son 15, pero escríbenos y vemos si es posible.`
        : deSiempre
    }
    fecha.addEventListener("input", avisar)
    avisar()

    cotiza.addEventListener("submit", (e) => {
      e.preventDefault()
      const d = [...new FormData(cotiza).entries()].map(([k, v]) => {
        const valor = String(v).trim()
        return [
          k,
          k === "Fecha" && valor
            ? dia(valor).toLocaleDateString("es-MX", { dateStyle: "full" })
            : valor,
        ]
      })
      const campo = (k: string) => d.find(([n]) => n === k)?.[1] ?? ""
      const asunto = [campo("Para"), campo("Organización") || campo("Nombre")].join(" · ")
      const lineas = d.filter(([k, v]) => v && k !== "Mensaje").map(([k, v]) => `${k}: ${v}`)
      const cuerpo = `${campo("Mensaje")}\n\n${lineas.join("\n")}`
      const numero = (e.submitter as HTMLElement | null)?.dataset.whatsapp
      if (numero) {
        open(`https://wa.me/${numero}?text=${encodeURIComponent(cuerpo)}`, "_blank", "noopener")
        return
      }
      location.href = `${cotiza.action.split("?")[0]}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`
    })
  }

  // ── Visor: arrastrar, rueda, pellizco, doble clic y teclado ──────────────────────────────────
  const visor = document.getElementById("visor") as HTMLDialogElement | null
  if (visor) {
    const lienzo = visor.querySelector(".visor-lienzo") as HTMLElement
    const img = lienzo.querySelector("img")!
    const titulo = visor.querySelector(".visor-titulo")!
    const boton = (n: string) => visor.querySelector(`[data-v="${n}"]`) as HTMLButtonElement
    const todas = [...document.querySelectorAll<HTMLElement>("[data-visor]")]
    // Para pasar de una lámina a otra: cada lámina una vez, sin contar los recortes de «leerla de cerca».
    // Si la portada también está en una serie, cuenta la de la serie: así el orden es el de la página.
    const series = todas.filter((b) => !b.dataset.zona && b.closest(".hojas, .piezas"))
    // En un fichero solo cuentan las láminas que pasaron los filtros.
    const enPila = () =>
      series.length
        ? series.filter((b) => !b.closest("[hidden]"))
        : todas.filter((b) => !b.dataset.zona).slice(0, 1)
    let pila = enPila()

    let w = 1
    let h = 1
    let s = 1
    let x = 0
    let y = 0
    let i = 0

    const ajuste = () => Math.min(lienzo.clientWidth / w, lienzo.clientHeight / h) * 0.97
    const pintar = (suave = false) => {
      const min = ajuste()
      s = Math.min(Math.max(s, min), Math.max(min * 12, 1.5))
      // Si la imagen cabe, va centrada; si no, no se puede sacar de la pantalla.
      const lim = (v: number, tam: number, caja: number) =>
        tam <= caja ? (caja - tam) / 2 : Math.min(0, Math.max(caja - tam, v))
      x = lim(x, w * s, lienzo.clientWidth)
      y = lim(y, h * s, lienzo.clientHeight)
      img.style.transition = suave ? "" : "none"
      img.style.transform = `translate(${x}px,${y}px) scale(${s})`
      boton("menos").disabled = s <= min * 1.001
    }
    const acercar = (
      f: number,
      cx = lienzo.clientWidth / 2,
      cy = lienzo.clientHeight / 2,
      suave = true,
    ) => {
      const antes = s
      const min = ajuste()
      s = Math.min(Math.max(s * f, min), Math.max(min * 12, 1.5))
      x = cx - ((cx - x) * s) / antes
      y = cy - ((cy - y) * s) / antes
      pintar(suave)
    }
    const completa = (suave = true) => {
      s = 0
      pintar(suave)
    }
    const zona = (z: string) => {
      const [zx, zy, zw, zh] = z.split(",").map((n) => Number(n) / 100)
      s = Math.min(lienzo.clientWidth / (zw * w), lienzo.clientHeight / (zh * h)) * 0.92
      x = lienzo.clientWidth / 2 - (zx + zw / 2) * w * s
      y = lienzo.clientHeight / 2 - (zy + zh / 2) * h * s
      pintar(true)
    }

    const mostrar = (b: HTMLElement) => {
      const d = b.dataset
      w = Number(d.w)
      h = Number(d.h)
      i = pila.findIndex((p) => p.dataset.id === d.id)
      img.style.width = `${w}px`
      img.style.height = `${h}px`
      img.alt = b.querySelector("img")?.alt || d.titulo || ""
      img.src = d.previa!
      const buena = new Image()
      buena.onload = () => {
        if (img.src === new URL(d.previa!, location.href).href) img.src = buena.src
      }
      buena.src = d.visor!
      titulo.textContent = d.titulo ?? ""
      visor.dispatchEvent(new CustomEvent("lamina", { detail: d.id }))
      boton("antes").hidden = boton("despues").hidden = pila.length < 2
      completa(false)
      if (d.zona) requestAnimationFrame(() => requestAnimationFrame(() => zona(d.zona!)))
    }
    const pasar = (n: number) => {
      if (pila.length > 1) mostrar(pila[(i + n + pila.length) % pila.length])
    }

    todas.forEach((b) =>
      b.addEventListener("click", () => {
        pila = enPila()
        visor.showModal()
        document.documentElement.classList.add("con-visor")
        mostrar(b)
        lienzo.focus({ preventScroll: true })
      }),
    )
    visor.addEventListener("close", () => document.documentElement.classList.remove("con-visor"))

    const acciones: Record<string, () => void> = {
      antes: () => pasar(-1),
      despues: () => pasar(1),
      menos: () => acercar(1 / 1.6),
      mas: () => acercar(1.6),
      todo: () => completa(),
      cerrar: () => visor.close(),
    }
    Object.entries(acciones).forEach(([n, f]) => boton(n).addEventListener("click", f))

    // En todo el documento: al hacer clic en la imagen el foco puede salir del visor.
    document.addEventListener("keydown", (e) => {
      if (!visor.open) return
      const cabe = s <= ajuste() * 1.001
      const paso = 120
      const teclas: Record<string, () => void> = {
        "+": acciones.mas,
        "=": acciones.mas,
        "-": acciones.menos,
        "0": acciones.todo,
        // Con la lámina completa a la vista, las flechas cambian de lámina; de cerca, la mueven.
        ArrowLeft: () => (cabe ? pasar(-1) : ((x += paso), pintar(true))),
        ArrowRight: () => (cabe ? pasar(1) : ((x -= paso), pintar(true))),
        ArrowUp: () => ((y += paso), pintar(true)),
        ArrowDown: () => ((y -= paso), pintar(true)),
      }
      if (e.metaKey || e.ctrlKey || !teclas[e.key]) return
      e.preventDefault()
      teclas[e.key]()
    })

    const punto = (e: { clientX: number; clientY: number }) => {
      const r = lienzo.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    lienzo.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault()
        const p = punto(e)
        acercar(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), p.x, p.y, false)
      },
      { passive: false },
    )
    lienzo.addEventListener("dblclick", (e) => {
      const p = punto(e)
      if (s > ajuste() * 1.05) completa()
      else acercar(3, p.x, p.y)
    })

    const dedos = new Map<number, { x: number; y: number }>()
    lienzo.addEventListener("pointerdown", (e) => {
      lienzo.setPointerCapture(e.pointerId)
      dedos.set(e.pointerId, punto(e))
      lienzo.classList.add("arrastrando")
    })
    lienzo.addEventListener("pointermove", (e) => {
      const antes = dedos.get(e.pointerId)
      if (!antes) return
      const ahora = punto(e)
      const otro = [...dedos.entries()].find(([id]) => id !== e.pointerId)?.[1]
      if (otro) {
        const d0 = Math.hypot(antes.x - otro.x, antes.y - otro.y)
        const d1 = Math.hypot(ahora.x - otro.x, ahora.y - otro.y)
        x += (ahora.x - antes.x) / 2
        y += (ahora.y - antes.y) / 2
        acercar(d1 / (d0 || 1), (ahora.x + otro.x) / 2, (ahora.y + otro.y) / 2, false)
      } else {
        x += ahora.x - antes.x
        y += ahora.y - antes.y
        pintar()
      }
      dedos.set(e.pointerId, ahora)
    })
    const soltar = (e: PointerEvent) => {
      dedos.delete(e.pointerId)
      if (dedos.size === 0) lienzo.classList.remove("arrastrando")
    }
    lienzo.addEventListener("pointerup", soltar)
    lienzo.addEventListener("pointercancel", soltar)
    window.addEventListener("resize", () => visor.open && pintar())
  }
}

if (typeof document !== "undefined") iniciar()

export {}
