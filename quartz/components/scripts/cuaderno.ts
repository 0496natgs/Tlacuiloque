/**
 * El cuaderno que se hojea (ver Cuaderno.tsx).
 *
 * Con páginas verticales y espacio de sobra se abre de dos en dos; en el teléfono, o si las láminas son
 * apaisadas, va de una en una. Se pasa la hoja arrastrándola, tocando un lado, con los botones, con el
 * teclado (← → Inicio Fin) o con la barra. La hoja que gira está hecha de tiras, para que se curve
 * como papel; las tapas son rígidas. Con «reducir movimiento» las páginas cambian sin girar.
 */
type Cara = { nodo: () => HTMLElement; hoja?: HTMLElement; dura?: boolean }

const TIRAS = 10
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Una galería solo filtra por escriba; cada lámina se abre en el visor. */
function galeria(raiz: HTMLElement) {
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>("[data-capitulo]")]
  const hojas = [...raiz.querySelectorAll<HTMLElement>(".hojas > li")]
  const ver = (c: string) => {
    hojas.forEach((h) => (h.hidden = !!c && h.dataset.escriba !== c))
    botones.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.capitulo === c)))
    const u = new URL(location.href)
    if (c) u.searchParams.set("capitulo", c)
    else u.searchParams.delete("capitulo")
    history.replaceState(history.state, "", u)
  }
  botones.forEach((b) => b.addEventListener("click", () => ver(b.dataset.capitulo!)))
  const pedido = new URLSearchParams(location.search).get("capitulo")
  if (botones.some((b) => b.dataset.capitulo === pedido)) ver(pedido!)
  document.querySelectorAll<HTMLElement>("[data-abre]").forEach((b) =>
    b.addEventListener("click", () =>
      hojas
        .find((h) => h.dataset.pagina === b.dataset.abre)
        ?.querySelector<HTMLElement>("[data-visor]")
        ?.click(),
    ),
  )
}

export function cuaderno(raiz: HTMLElement) {
  if (raiz.classList.contains("galeria")) return galeria(raiz)
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector(s) as T
  const mesa = $(".mesa")
  const libro = $(".libro")
  const barra = $<HTMLInputElement>(".cuaderno-paso input")
  const pie = $(".cuaderno-pie")
  const antes = $<HTMLButtonElement>(".pasa-antes")
  const despues = $<HTMLButtonElement>(".pasa-despues")
  const capitulos = [...raiz.querySelectorAll<HTMLButtonElement>("[data-capitulo]")]
  const boton = (n: string) => $<HTMLButtonElement>(`[data-c="${n}"]`)
  const todas = [...raiz.querySelectorAll<HTMLElement>(".hojas > li")]
  const quieto = matchMedia("(prefers-reduced-motion: reduce)")
  const visor = document.getElementById("visor") as HTMLDialogElement | null

  const deMolde = (n: string) => () => {
    const m = $(`template[data-cara="${n}"]`) as unknown as HTMLTemplateElement
    const cara = m.content.firstElementChild!.cloneNode(true) as HTMLElement
    // La tapa es lo primero que se ve: su dibujo no espera.
    cara.querySelectorAll("img").forEach((i) => (i.loading = "eager"))
    return cara
  }
  let capitulo = ""
  let hojas: HTMLElement[] = []
  let caras: Cara[] = []
  let doble = false
  let r = 1
  /** lugar: en doble, la abertura (0 = cerrado); en sencillo, la cara que se ve */
  let s = 0
  let ancho = 0

  const tope = () => (doble ? caras.length / 2 : caras.length - 1)
  const visibles = (n = s) => (doble ? [caras[2 * n - 1], caras[2 * n]] : [caras[n]])
  const lugarDe = (h: HTMLElement) => {
    const i = caras.findIndex((c) => c.hoja === h)
    return doble ? Math.ceil(i / 2) : i
  }
  const razonDe = (h: HTMLElement) => {
    const d = h.querySelector<HTMLElement>("[data-w]")!.dataset
    return Number(d.w) / Number(d.h)
  }
  const numero = (h?: HTMLElement) => (h ? hojas.indexOf(h) + 1 : 0)

  // ── Armar: qué páginas entran, y si se abre de una o de dos ──────────────────────────────────
  /** `mitad`: una lámina apaisada en un cuaderno vertical ocupa las dos páginas, mitad y mitad. */
  const pagina = (h: HTMLElement, mitad?: 0 | 1): Cara => ({
    hoja: h,
    nodo: () => {
      const img = h.querySelector("img")!
      const n = document.createElement("span")
      n.className = mitad === undefined ? "papel" : `papel mitad mitad-${mitad}`
      const copia = new Image()
      copia.srcset = img.srcset
      copia.sizes = `${Math.round((ancho || 600) * (mitad === undefined ? 1 : 2))}px`
      copia.src = img.src
      copia.alt = ""
      copia.draggable = false
      n.append(copia)
      return n
    },
  })
  function armar(quedarse?: HTMLElement) {
    hojas = todas.filter((h) => !capitulo || h.dataset.escriba === capitulo)
    todas.forEach((h) => (h.hidden = !hojas.includes(h)))
    const medio = (rs: number[]) => rs.sort((a, b) => a - b)[Math.floor(rs.length / 2)]
    const verticales = hojas.map(razonDe).filter((x) => x < 1.05)
    doble = verticales.length >= hojas.length / 5 && raiz.clientWidth >= 820
    r = medio(doble ? verticales : hojas.map(razonDe))
    const tapa: Cara = { nodo: deMolde("tapa"), dura: true }
    const contra: Cara = { nodo: deMolde("contra"), dura: true }
    const guarda: Cara = { nodo: deMolde("guarda"), dura: true }
    const blanca: Cara = {
      nodo: () => Object.assign(document.createElement("span"), { className: "papel" }),
    }
    if (doble) {
      caras = [tapa, guarda]
      hojas.forEach((h, i) => {
        if (razonDe(h) < 1.05) return void caras.push(pagina(h))
        // Las dos mitades van juntas: si toca página derecha, antes va una portadilla o una en blanco.
        if (caras.length % 2 === 0) caras.push(i ? blanca : { nodo: deMolde("portadilla") })
        caras.push(pagina(h, 0), pagina(h, 1))
      })
      // La cuenta debe ser par, para que la contratapa cierre del lado izquierdo.
      if (caras.length % 2 === 0) caras.push(blanca)
      caras.push(contra)
    } else caras = [tapa, ...hojas.map((h) => pagina(h)), contra]
    raiz.dataset.modo = doble ? "doble" : "sencillo"
    raiz.style.setProperty("--r", r.toFixed(4))
    s = quedarse && hojas.includes(quedarse) ? lugarDe(quedarse) : 0
    medir()
  }

  // El ancho de página es múltiplo de las tiras: si no, se verían rayitas entre una y otra.
  function medir() {
    const alto = parseFloat(getComputedStyle(libro).maxHeight) || 600
    const flechas = innerWidth > 700 ? 2 * (antes.offsetWidth + 16) : 0
    const cabe = (mesa.clientWidth - flechas) / (doble ? 2 : 1)
    ancho = Math.floor(Math.min(cabe, alto * r) / TIRAS) * TIRAS
    libro.style.setProperty("--pw", `${ancho}px`)
    libro.style.setProperty("--ph", `${Math.round(ancho / r)}px`)
    pintar()
  }

  // ── Pintar lo que está quieto ────────────────────────────────────────────────────────────────
  const lado = (c: Cara | undefined, clase: string) => {
    const n = document.createElement("span")
    n.className = `lado ${clase}`
    if (c) n.append(c.nodo())
    else n.classList.add("vacio")
    return n
  }
  const abertura = (n: number) => (doble ? (n === 0 ? -0.25 : n === tope() ? 0.25 : 0) : 0)
  function pintar() {
    libro.replaceChildren(
      ...(doble
        ? [lado(caras[2 * s - 1], "izq"), lado(caras[2 * s], "der")]
        : [lado(caras[s], "der")]),
    )
    libro.style.setProperty("--corre", `${abertura(s) * 100}%`)
    contar()
    // Las vecinas se piden de una vez, para que la hoja no gire en blanco.
    ;[s - 1, s + 1].forEach((n) =>
      visibles(n).forEach(
        (c) => c?.hoja && void (c.nodo().firstChild as HTMLImageElement).decode?.().catch(() => {}),
      ),
    )
  }
  function contar() {
    const vs = [...new Set(visibles().map((c) => c?.hoja))].filter((h): h is HTMLElement => !!h)
    const n = vs.map(numero)
    const cuenta =
      s === 0
        ? "Portada"
        : n.length === 0
          ? s === tope()
            ? "Fin del cuaderno"
            : "Portadilla"
          : `${n.length > 1 ? "Páginas" : "Página"} ${n.join("–")} de ${hojas.length}`
    const d = vs.map((h) => h.querySelector<HTMLElement>("[data-visor]")!.dataset)
    const titulos = [...new Set(d.map((x) => x.pie).filter(Boolean))].join(" · ")
    const autor = [...new Set(d.map((x) => x.autor))].join(" y ")
    const fuerte = document.createElement("strong")
    fuerte.textContent = cuenta
    pie.replaceChildren(fuerte)
    if (titulos) pie.append(titulos)
    if (vs.length && capitulos.length && !capitulo) pie.append(titulos ? ` · ${autor}` : autor)
    barra.max = String(tope())
    barra.value = String(s)
    barra.style.setProperty("--va", `${(100 * s) / (tope() || 1)}%`)
    barra.setAttribute("aria-valuetext", cuenta)
    antes.disabled = s === 0
    despues.disabled = s === tope()
    boton("acercar").disabled = vs.length === 0
    const u = new URL(location.href)
    if (n[0]) u.searchParams.set("pagina", String(n[0]))
    else u.searchParams.delete("pagina")
    if (capitulo) u.searchParams.set("capitulo", capitulo)
    else u.searchParams.delete("capitulo")
    history.replaceState(history.state, "", u)
  }

  // ── La hoja que gira ─────────────────────────────────────────────────────────────────────────
  type Vuelta = { a: number; adelante: boolean; poner: (t: number) => void; t: number }
  let vuelta: Vuelta | undefined
  let cuadro = 0

  function levantar(a: number): Vuelta {
    const adelante = a > s
    const [menor, mayor] = adelante ? [s, a] : [a, s]
    const frente = doble ? caras[2 * menor] : caras[menor]
    const reves = doble ? caras[2 * mayor - 1] : undefined
    // Debajo de la hoja ya está lo que se verá al terminar.
    if (doble) {
      libro.replaceChildren(lado(caras[2 * menor - 1], "izq"), lado(caras[2 * mayor], "der"))
    } else libro.replaceChildren(lado(caras[mayor], "der"))
    const dura = !!frente?.dura || !!reves?.dura
    const n = dura ? 1 : TIRAS
    const hoja = document.createElement("span")
    hoja.className = "hoja-gira"
    const tiras: { t: HTMLElement; f: HTMLElement; v: HTMLElement }[] = []
    let padre = hoja
    for (let i = 0; i < n; i++) {
      const t = document.createElement("span")
      t.className = "tira"
      t.style.width = `${ancho / n}px`
      t.style.left = i ? `${ancho / n}px` : "0"
      const trozo = (c: Cara | undefined, clase: string, corre: number) => {
        const x = document.createElement("span")
        x.className = `trozo ${clase}`
        const dentro = document.createElement("span")
        dentro.style.left = `${-corre * (ancho / n) + (clase === "reves" ? 1 : 0)}px`
        dentro.append(
          c ? c.nodo() : Object.assign(document.createElement("span"), { className: "papel" }),
        )
        x.append(dentro)
        return x
      }
      const f = trozo(frente, "frente", i)
      const v = trozo(reves, "reves", n - 1 - i)
      t.append(f, v)
      padre.append(t)
      tiras.push({ t, f, v })
      padre = t
    }
    libro.append(hoja)
    const poner = (t: number) => {
      // Al principio el borde va por delante; al caer, se queda atrás. Así se mueve el papel.
      const curva = dura ? 0 : Math.sin(2 * Math.PI * t) * 46
      const base = -180 * t + curva / 2
      let suma = base
      tiras.forEach(({ t: el, f, v }, i) => {
        const giro = i ? -curva / (n - 1) : base
        if (i) suma += giro
        el.style.transform = `rotateY(${giro}deg)`
        const luz = Math.abs(Math.sin((suma * Math.PI) / 180))
        f.style.setProperty("--sombra", (luz * 0.32).toFixed(3))
        v.style.setProperty("--sombra", (luz * 0.22).toFixed(3))
      })
      libro.style.setProperty("--penumbra", (Math.sin(Math.PI * t) * 0.2).toFixed(3))
      libro.style.setProperty(
        "--corre",
        `${(abertura(menor) + (abertura(mayor) - abertura(menor)) * t) * 100}%`,
      )
      // De una en una, la hoja que se va no tiene dónde caer: se desvanece al pasar del lomo.
      if (!doble) hoja.style.opacity = String(t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) * 4))
      actual.t = t
    }
    const actual: Vuelta = { a, adelante, poner, t: adelante ? 0 : 1 }
    poner(actual.t)
    return actual
  }
  const asentar = (lugar: number) => {
    cancelAnimationFrame(cuadro)
    vuelta = undefined
    s = lugar
    libro.classList.remove("girando")
    pintar()
  }
  /** Termina la vuelta (o la regresa) desde donde va. */
  function soltar(v: Vuelta, completar: boolean, ms = 760) {
    const fin = completar === v.adelante ? 1 : 0
    const ini = v.t
    const dura = Math.max(160, ms * Math.abs(fin - ini))
    const t0 = performance.now()
    const paso = (ahora: number) => {
      const p = Math.min(1, (ahora - t0) / dura)
      v.poner(ini + (fin - ini) * (ini > 0.02 && ini < 0.98 ? 1 - (1 - p) ** 3 : suave(p)))
      if (p < 1) cuadro = requestAnimationFrame(paso)
      else asentar(completar ? v.a : s)
    }
    cuadro = requestAnimationFrame(paso)
  }
  function ir(a: number) {
    const destino = Math.max(0, Math.min(tope(), a))
    // Si alguien va rápido, la hoja anterior cae de golpe y empieza la siguiente.
    const prisa = !!vuelta
    if (vuelta) asentar(vuelta.a)
    if (destino === s) return
    if (quieto.matches || raiz.dataset.indice === "si") return asentar(destino)
    vuelta = levantar(destino)
    libro.classList.add("girando")
    soltar(vuelta, true, prisa ? 380 : 760)
  }

  /** Un paso más allá de donde ya va: con clics rápidos ninguno se pierde. */
  const avanzar = (n: number) => ir((vuelta?.a ?? s) + n)

  // ── Arrastrar o tocar ────────────────────────────────────────────────────────────────────────
  let toque: { x: number; y: number; t: number; id: number; v?: Vuelta } | undefined
  libro.addEventListener("pointerdown", (e) => {
    if (e.button || (e.target as HTMLElement).closest("a")) return
    if (vuelta) asentar(vuelta.a)
    toque = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }
  })
  libro.addEventListener("pointermove", (e) => {
    if (!toque || toque.id !== e.pointerId) return
    const dx = e.clientX - toque.x
    if (!toque.v) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - toque.y) || quieto.matches) return
      const a = s + (dx < 0 ? 1 : -1)
      if (a < 0 || a > tope()) return
      libro.setPointerCapture(e.pointerId)
      toque.v = vuelta = levantar(a)
      libro.classList.add("girando")
    }
    const v = toque.v
    const avance = Math.max(0, Math.min(1, (v.adelante ? -dx : dx) / (ancho * (doble ? 1.7 : 1.1))))
    v.poner(v.adelante ? avance : 1 - avance)
  })
  const levantarDedo = (e: PointerEvent) => {
    if (!toque || toque.id !== e.pointerId) return
    const { v, x, y, t } = toque
    const dx = e.clientX - x
    toque = undefined
    if (v) {
      const avance = v.adelante ? v.t : 1 - v.t
      const rapido = Math.abs(dx) / (performance.now() - t) > 0.45
      return soltar(v, e.type !== "pointercancel" && (avance > 0.3 || (rapido && avance > 0.04)))
    }
    if (e.type === "pointercancel") return
    if (Math.abs(dx) > 8) {
      if (quieto.matches && Math.abs(dx) > 40) ir(s + (dx < 0 ? 1 : -1))
      return
    }
    if (Math.abs(e.clientY - y) > 8) return
    const c = libro.getBoundingClientRect()
    const lugar = (e.clientX - c.left) / c.width
    ir(s + (s === 0 || (s < tope() && lugar > (doble ? 0.5 : 0.35)) ? 1 : -1))
  }
  libro.addEventListener("pointerup", levantarDedo)
  libro.addEventListener("pointercancel", levantarDedo)

  // ── Botones, barra y teclado ─────────────────────────────────────────────────────────────────
  antes.addEventListener("click", () => avanzar(-1))
  despues.addEventListener("click", () => avanzar(1))
  barra.addEventListener("input", () => ir(Number(barra.value)))
  let aLaVista = false
  new IntersectionObserver((es) => (aLaVista = es[0].isIntersecting), { threshold: 0.4 }).observe(
    mesa,
  )
  document.addEventListener("keydown", (e) => {
    const foco = document.activeElement
    if (!aLaVista || visor?.open || e.metaKey || e.ctrlKey || e.altKey || foco === barra) return
    if (foco && foco !== document.body && !raiz.contains(foco)) return
    const teclas: Record<string, () => void> = {
      ArrowLeft: () => avanzar(-1),
      ArrowRight: () => avanzar(1),
      ...(foco === libro && { Home: () => ir(0), End: () => ir(tope()) }),
    }
    if (!teclas[e.key]) return
    e.preventDefault()
    teclas[e.key]()
  })
  const primera = () => visibles().find((c) => c?.hoja)?.hoja
  capitulos.forEach((b) =>
    b.addEventListener("click", () => {
      capitulo = b.dataset.capitulo!
      capitulos.forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      vuelta = undefined
      cancelAnimationFrame(cuadro)
      // Al elegir a alguien se abre en su primera página, no en la portada. «Todas» no mueve de lugar.
      const aqui = primera()
      armar(aqui)
      if (capitulo) asentar(lugarDe(hojas[0]))
    }),
  )

  // ── Índice, acercar y pantalla completa ──────────────────────────────────────────────────────
  const indice = (abierto: boolean) => {
    if (abierto) raiz.dataset.indice = "si"
    else delete raiz.dataset.indice
    boton("indice").setAttribute("aria-pressed", String(abierto))
    todas.forEach((h) => h.classList.toggle("aqui", abierto && h === primera()))
  }
  boton("indice").addEventListener("click", () => indice(raiz.dataset.indice !== "si"))
  let paraElVisor = false
  // En el índice, una página lleva a su lugar en el cuaderno; el visor se abre con «Acercar».
  $(".hojas").addEventListener(
    "click",
    (e) => {
      const h = (e.target as HTMLElement).closest<HTMLElement>("li")
      if (paraElVisor || !h) return
      e.stopImmediatePropagation()
      e.preventDefault()
      asentar(lugarDe(h))
      indice(false)
      libro.focus({ preventScroll: true })
      mesa.scrollIntoView({ block: "nearest" })
    },
    true,
  )
  boton("acercar").addEventListener("click", () => {
    const b = primera()?.querySelector<HTMLElement>("[data-visor]")
    if (!b) return
    paraElVisor = true
    b.click()
    paraElVisor = false
  })
  // Si en el visor se pasó a otra lámina, el cuaderno queda abierto en ella.
  let vista = ""
  visor?.addEventListener("lamina", (e) => (vista = (e as CustomEvent<string>).detail))
  visor?.addEventListener("close", () => {
    const h = hojas.find((x) => x.querySelector<HTMLElement>("[data-id]")?.dataset.id === vista)
    if (h && lugarDe(h) !== s) asentar(lugarDe(h))
  })
  // Las láminas del tendedero, en el encabezado, abren el cuaderno en su página.
  document.querySelectorAll<HTMLElement>("[data-abre]").forEach((b) =>
    b.addEventListener("click", () => {
      const h = todas.find((x) => x.dataset.pagina === b.dataset.abre)
      if (!h) return
      if (h.hidden) capitulos.find((x) => !x.dataset.capitulo)?.click()
      indice(false)
      raiz.scrollIntoView()
      ir(lugarDe(h))
    }),
  )
  const completa = boton("pantalla")
  completa.hidden = !document.fullscreenEnabled
  completa.addEventListener("click", () =>
    document.fullscreenElement ? document.exitFullscreen() : raiz.requestFullscreen(),
  )
  document.addEventListener("fullscreenchange", () => {
    completa.lastChild!.textContent =
      document.fullscreenElement === raiz ? "Salir de pantalla completa" : "Pantalla completa"
  })

  // ── Empezar ──────────────────────────────────────────────────────────────────────────────────
  const u = new URLSearchParams(location.search)
  capitulo = capitulos.some((b) => b.dataset.capitulo === u.get("capitulo"))
    ? u.get("capitulo")!
    : ""
  capitulos.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.capitulo === capitulo)))
  raiz.classList.add("encuadernado")
  armar()
  const pedida = hojas[Number(u.get("pagina")) - 1] ?? (capitulo ? hojas[0] : undefined)
  if (pedida) asentar(lugarDe(pedida))
  let previo = raiz.clientWidth
  new ResizeObserver(() => {
    if (raiz.clientWidth === previo && !document.fullscreenElement) return
    previo = raiz.clientWidth
    if (vuelta) asentar(vuelta.a)
    const h = primera()
    const cerrado = s === 0
    armar(h)
    if (!h && !cerrado) asentar(tope())
  }).observe(raiz)
  addEventListener("resize", () => !vuelta && medir())

  // La primera vez que se ve, la tapa se asoma: así se entiende que se abre.
  const asomo = new IntersectionObserver(
    (es) => {
      if (!es[0].isIntersecting) return
      asomo.disconnect()
      if (quieto.matches || s !== 0 || vuelta) return
      const v = (vuelta = levantar(1))
      libro.classList.add("girando")
      const t0 = performance.now()
      const paso = (ahora: number) => {
        if (vuelta !== v || toque) return
        const p = Math.min(1, (ahora - t0) / 1100)
        v.poner(Math.sin(Math.PI * suave(p)) * 0.13)
        if (p < 1) cuadro = requestAnimationFrame(paso)
        else asentar(0)
      }
      cuadro = requestAnimationFrame(paso)
    },
    { threshold: 0.6 },
  )
  asomo.observe(mesa)
}
