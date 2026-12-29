/**
 * El escriba de Tlacuiloque, dibujado como trazos (no como imagen).
 *
 * Coordenadas del logotipo original (675 × 755). `RELLENOS` son las zonas de color y `TRAZOS` las
 * líneas, en el orden en que se dibujan: así la portada puede trazarlo como lo haría una mano.
 * Los SVG sueltos (logo, sello, favicon) salen de aquí con `npm run logo`.
 */
export const VISTA = "22 8 624 715.5"
/** Línea fina y pareja, como la línea-marco de los códices. */
export const GROSOR = 4.6
/** Líneas caladas del sello: finas en grande; un poco más abiertas en chico, para que no se cierren. */
export const CALADO = 5.6
export const CALADO_CHICO = 9
export const GROSOR_PINCEL = 7

export const COLOR = {
  tinta: "#1a1712",
  terracota: "#bf5349",
  ocre: "#d9a441",
  jade: "#49a69c",
  papel: "#ffffff",
  amate: "#ede4d0",
} as const

type Tono = keyof typeof COLOR
export interface Relleno {
  c: Tono
  d: string
}
export interface Trazo {
  /** parte del cuerpo; la portada las dibuja por grupos */
  g: "cuerpo" | "piernas" | "tabla" | "brazo" | "mano" | "cabeza" | "tocado" | "pincel"
  d: string
  /** detalle que se omite cuando el logo va muy chico */
  fino?: boolean
}

export const OREJA = { cx: 492.2, cy: 213, r: 31 }

export const RELLENOS: Relleno[] = [
  // torso y mangas
  {
    c: "terracota",
    d: "M511 279C478 288 455 318 443 345C431 372 424 405 417.5 443L326 455V510L409 513V549H624.5L606 415C600 375 590 318 562 279Z",
  },
  {
    c: "terracota",
    d: "M316 347L392 383L462.5 313C455 323 448 334 443 345L432 443L374 449L295 382Z",
  },
  // piernas
  { c: "ocre", d: "M250 534L139 681.2H227L293.4 631.4L473 710V570L326.5 532.5V560Z" },
  { c: "ocre", d: "M227 681.2C236 706 258 717.5 286 717.5H491L293.4 631.4Z" },
  { c: "ocre", d: "M138.7 681.2L96 709C91 713 93 717.5 98 717.5H214L225.5 681.2Z" },
  { c: "jade", d: "M466.3 565V706.8L491 717.5H515C580 717.5 630.5 680 630.5 606Z" },
  { c: "jade", d: "M408 547.6H625L630 607.3L408 552.6Z" },
  // tabla
  { c: "ocre", d: "M56.6 476.6L34.4 504L74.6 516.8L85.6 486Z" },
  { c: "jade", d: "M114.5 381L270 433L326 455V565L56.6 476.6Z" },
  // puño y manos
  { c: "jade", d: "M326 454V511H353.5V451Z" },
  {
    c: "ocre",
    d: "M267 435C288 437 308 443 326 455V509.3C309 510 300 508 290 506C284 506 278 512 268 515.4C251 504 235.5 485 234.9 471.5C235.5 461 259.4 452.7 274 451.7Z",
  },
  {
    c: "ocre",
    d: "M314 346C303 336 292 317 266 317C240 317 227.7 332 227.7 348C227.7 366 248 381 278 381C286 381 290 380 296 382Z",
  },
  // cara
  {
    c: "ocre",
    d: "M396 150L371.5 226C370 230 372 232.2 376 232.2H390Q396 232.2 396.5 238C398 262 402 278 424 278H452Q457 278 458.5 283L465 303L511 279L494 240L470 150Z",
  },
  // tocado
  { c: "ocre", d: "M464 21.7H533V52.1H495.2V99H464Z" },
  { c: "ocre", d: "M505 99L552.7 51.5H616V84H573L555 99Z" },
  { c: "terracota", d: "M377.3 99.2H575.2V171.9H616V203.7H537.3V148.5H377.3Z" },
  { c: "terracota", d: "M575.2 117.2H616V147.9H575.2Z" },
]

/** Zonas negras: pelo, pluma y cerdas del pincel. */
export const SOLIDOS: Trazo[] = [
  { g: "cabeza", d: "M464.5 152H537.3V203.7H558L588.5 282.5H512.5L500 246L475 184Z" },
  { g: "tocado", d: "M392.3 21.7H438.5V54H414.5V99H392.3Z" },
  {
    g: "pincel",
    d: "M214.5 384.5C221.5 384.5 225 390 224 395.5C222 403.5 213 408 204 410.5L197 412C201.5 407 201.5 402 203.5 396C205.5 389.5 209 384.5 214.5 384.5Z",
  },
]
/** La pluma roja va encima de la pluma negra. */
export const PLUMA: Relleno = { c: "terracota", d: "M414.5 51.2H464V77.8H442.5V99H414.5Z" }

export const TRAZOS: Trazo[] = [
  // cabeza
  {
    g: "cabeza",
    d: "M396 150L371.5 226C370 230 372 232.2 376 232.2H390Q396 232.2 396.5 238C398 262 402 278 424 278H452Q457 278 458.5 283L466.5 307.5",
  },
  // tocado
  { g: "tocado", d: "M377.3 99.2H575.2V171.9H616V203.7H537.3V126.7H377.3Z" },
  { g: "tocado", d: "M377.3 126.7V148.5H537.3" },
  { g: "tocado", d: "M575.2 117.2H616V147.9H575.2" },
  { g: "tocado", d: "M414.5 99V51.2H464V77.8H442.5V99" },
  { g: "tocado", d: "M464 99V21.7H533V52.1H495.2V99" },
  { g: "tocado", d: "M505 99L552.7 51.5H616V84H573L555 99" },
  // cuerpo
  { g: "cuerpo", d: "M512 282C478 290 455 318 443 345C431 372 424 405 417.5 443" },
  {
    g: "cuerpo",
    d: "M563 283C590 318 600 375 606 415L624 542C627 565 630.5 590 630.5 606C630.5 680 580 717.5 515 717.5H286C258 717.5 238 706 229 684",
  },
  { g: "cuerpo", d: "M408 514V547.6H625" },
  // brazo del pincel
  {
    g: "brazo",
    d: "M462.5 313L392 383L316 347C303 336 292 317 266 317C240 317 227.7 332 227.7 348C227.7 366 248 381 278 381C286 381 290 380 295 382L374 447",
  },
  // brazo de la tabla
  { g: "brazo", d: "M326 455L438.8 443.9L481 333C490 308 515 299 541 306.5" },
  { g: "brazo", d: "M326 509.5L460 513.5C480 513.5 488 505 496 490L548 393.5" },
  // piernas
  { g: "piernas", d: "M324 532L629.5 607.3" },
  { g: "piernas", d: "M466.3 567V706.8" },
  { g: "piernas", d: "M243.5 537.8L138.7 681.2" },
  {
    g: "piernas",
    d: "M491 717.5L293.4 631.4L227 681.2H138.7L96 709C91 713 93 717.5 98 717.5H214L225.5 681.2",
  },
  // tabla
  { g: "tabla", d: "M270 433L114.5 381L34.4 504L74.6 516.8L87 489" },
  { g: "tabla", d: "M56.6 476.6L326.6 565L322.5 514" },
  // mano que sostiene
  { g: "mano", d: "M267 434C288 436 308 443 326 455V509.5" },
  { g: "mano", d: "M353.5 452V509.5", fino: true },
  {
    g: "mano",
    d: "M267 435L274 451.7C259.4 452.7 235.5 461 234.9 471.5C235.5 485 251 504 268 515.4C278 512 284 506 290 506C300 508 309 510 322 509.3",
  },
  { g: "mano", d: "M243 477.3L272.4 464", fino: true },
  { g: "mano", d: "M249.2 492L278.2 477.3", fino: true },
  { g: "mano", d: "M261 504.5L283.3 491", fino: true },
  // mano que pinta y pincel
  { g: "mano", d: "M316 347L295 382", fino: true },
  {
    g: "mano",
    d: "M274 326C256 335 247 341 247.5 348C248 357 258 362 275.5 351C282 361 288 363 296 362.7",
  },
  { g: "pincel", d: "M314 269L277.5 317" },
  { g: "pincel", d: "M247 357.5L222 389" },
]

/** El mango del pincel, suelto: en el sello va en el color de la figura. */
export const MANGO = "M314 269L279.5 314M244 361.5L224 387"

/** Lo que el pincel va escribiendo en la tabla. */
export const GLIFOS: Relleno[] = [
  {
    c: "tinta",
    d: "M121.3 427.8L128 409.5Q129.5 406 133.5 407L139 408.9Q142.5 410.3 141.4 414L135.3 433",
  },
  {
    c: "tinta",
    d: "M157 424.5L159.5 418Q161 415 164.5 416L178 420.5Q182.5 422 181 426.5L178.5 433M165 424.5L173 427M150.5 432.5L176 441Q175 447.5 171 446.5L151 440Q146.5 438 150.5 432.5ZM163.5 437L161.5 443",
  },
  {
    c: "tinta",
    d: "M198.5 430L222 437.5L215 462M195 441L215.5 448M195 441L190.5 454.5L201 457.5L205.5 444.5M209 455L215 462",
  },
  { c: "ocre", d: "M111.2 441.5L101 466.5" },
  {
    c: "tinta",
    d: "M124.7 446.7L141 452M118.5 458L137.5 464.5L134.5 471L116 464.5ZM114.5 472L131.5 478",
  },
  {
    c: "tinta",
    d: "M146 482L155 459.5Q156.5 456.5 160 457.5L165.5 459.5Q169 461 168 464.5L160.5 487",
  },
  {
    c: "ocre",
    d: "M184.5 470.5L205.5 478M184.5 470.5L181.5 480.5L200.5 487L197.5 498L176 491L179.5 481.5",
  },
  { c: "ocre", d: "M219.5 482L211 505.5" },
]
export const GROSOR_GLIFO = 5.4
/** En chico, los glifos se resumen en tres marcas. */
export const GLIFOS_CHICO = "M127 414L112 452M164 426L149 464M201 438L186 476"
