// Sirve public/ como lo hará GitHub Pages: bajo la ruta de baseUrl y sin «.html» en las direcciones.
//   npm run construir && node scripts/vista-previa.mjs   → http://localhost:8090/
import fs from "node:fs"
import http from "node:http"
import path from "node:path"

const base = fs.readFileSync("quartz.config.yaml", "utf8").match(/^\s*baseUrl:\s*(\S+)/m)[1]
const ruta = "/" + base.split("/").slice(1).join("/")
const inicio = ruta === "/" ? "/" : ruta + "/"
const raiz = path.resolve("public")
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
}
const puerto = Number(process.env.PORT ?? 8090)
http
  .createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname)
    if (ruta !== "/" && !p.startsWith(ruta + "/")) {
      res.writeHead(302, { location: inicio }).end()
      return
    }
    p = path.join(raiz, p.slice(ruta === "/" ? 0 : ruta.length))
    if (!p.startsWith(raiz)) return void res.writeHead(403).end()
    const esDir = fs.existsSync(p) && fs.statSync(p).isDirectory()
    if (esDir && !req.url.split("?")[0].endsWith("/")) {
      // Como GitHub Pages: si hay un archivo con ese nombre gana; si no, redirige a la carpeta.
      if (!fs.existsSync(p + ".html")) {
        res.writeHead(301, { location: req.url.replace(/(\?|$)/, "/$1") }).end()
        return
      }
    }
    const archivo = [esDir ? path.join(p, "index.html") : p, p + ".html"].find(
      (f) => fs.existsSync(f) && fs.statSync(f).isFile(),
    )
    const f = archivo ?? path.join(raiz, "404.html")
    res.writeHead(archivo ? 200 : 404, {
      "content-type": TIPOS[path.extname(f)] ?? "application/octet-stream",
      "cache-control": "no-store",
    })
    // Mientras el sitio se construye los archivos van y vienen: que eso no apague la vista previa.
    fs.createReadStream(f)
      .on("error", () => res.destroy())
      .pipe(res)
  })
  // Solo en esta computadora: nadie más en la misma red puede verla.
  .listen(puerto, "127.0.0.1", () => console.log(`http://localhost:${puerto}${inicio}`))
