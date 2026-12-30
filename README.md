# Tlacuiloque

Sitio de [Tlacuiloque](https://tlacuiloque.com), colectivo de escribas visuales. Se escribe en
Obsidian, se construye con [Quartz](https://quartz.jzhao.xyz) y GitHub Actions lo publica solo.

## Agregar un mural

1. Copia los originales en `private/originales/<nombre>/` y corre `npm run imagenes`.
2. En Obsidian, crea una nota en `content/murales/` con la plantilla `templates/Mural.md`.
3. Llena la ficha. Solo se publica lo que diga `permiso: Público`.
4. Publica con `npx quartz sync`. El sitio se actualiza en unos minutos.

`npx quartz sync` revisa las fichas (`npm run revisar`), guarda tus cambios, los junta con lo que se
haya editado en github.com y publica. Si algo no puede ser público, o si la misma parte de una página
se editó en los dos lugares, se detiene sin subir nada y dice qué hacer. Solo publica la rama `main`:
los borradores en otras ramas se quedan en tu computadora.

## Ver el sitio en tu computadora

```
npm ci
npm run construir
node scripts/vista-previa.mjs
```

Después abre <http://localhost:8090/>.

## Contacto por WhatsApp

El formulario de contacto abre WhatsApp si `content/contacto/index.md` tiene el número en `whatsapp`,
con clave de país (`whatsapp: "52…"`). Si está vacío, solo ofrece correo. El número queda a la vista
de cualquiera, en el sitio y en este repositorio.

## Seguridad

Las páginas solo cargan archivos de este sitio: nada de Google ni de otros servicios. Lo pone
`scripts/seguridad.mjs` al construir. Si una nota incluye una imagen o un video de otra dirección, la
publicación se detiene y dice en qué página está: guarda la imagen en `content/imagenes/`.

## Dominio

`baseUrl`, en `quartz.config.yaml`, es la dirección oficial: `tlacuiloque.com`. Con cualquier otra,
el sitio se vuelve una vista previa y pide a los buscadores que no lo muestren.

## Qué hay en cada carpeta

- `content/`: los textos, las fichas y las imágenes.
- `private/`: borradores, originales y pendientes. Git la ignora: nunca se sube.
- `quartz/components/tlacuiloque/`: el diseño del sitio.
- `scripts/`: imágenes, logo, revisión y vista previa.

## Derechos

Los murales, las ilustraciones, los textos, el logotipo y el diseño del sitio son de Tlacuiloque y de
sus escribas: **todos los derechos reservados**. Para usarlos, escribe a coordinacion@tlacuiloque.com.

Quartz, el programa que construye el sitio, es de sus autores y tiene licencia MIT. El detalle está
en [`LICENSE.md`](LICENSE.md).
