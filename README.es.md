# Linkhome

[English](README.md) · **Español**

Una página de inicio para tus enlaces. Agrúpalos en **espacios** (Trabajo,
Personal, Estudio…), **carpetas** y **etiquetas**, fija los que más usas y
encuentra cualquiera con una búsqueda rápida.

Es un sitio estático: haz un fork de este repositorio, activa GitHub Pages y
tendrás tu propia copia. No hay cuentas, ni servidor, ni rastreo. Tus enlaces
se guardan en tu navegador.

La interfaz y las guías están, por ahora, en inglés.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshot-dark.webp" />
  <img
    src="docs/images/screenshot-light.webp"
    alt="Linkhome con un buscador, enlaces fijados, pestañas de tres espacios y cuatro carpetas de enlaces"
    width="1280"
  />
</picture>

## Funciones

- **Espacios, carpetas y enlaces.** Cambia de espacio con las pestañas o con las
  teclas `1`–`9`.
- **Enlaces fijados** en una cuadrícula en la parte superior.
- **Busca** tus enlaces por título, dirección o etiqueta. Si nada coincide,
  busca en la web con el buscador que elijas.
- **Enlaces por dispositivo.** Muestra un enlace en todas partes, solo en este
  dispositivo o solo en los dispositivos con ciertas etiquetas (por ejemplo
  `work`).
- **Arrastra y suelta** enlaces, carpetas, enlaces fijados y espacios, con el
  ratón o con el teclado.
- **Agregado rápido.** Pega una dirección en cualquier parte de la página para
  guardarla.
- **Hazla tuya:** tema claro, oscuro o del sistema, color de acento, fondos con
  degradado, de color sólido o personalizado, o tu propia imagen. También puedes
  elegir densidad compacta o cómoda, la forma de los iconos y el número de
  columnas.
- **Importa los marcadores de tu navegador** desde Chrome, Edge, Firefox, Safari
  y otros.
- **Copias de seguridad:** descarga todo en un archivo JSON e impórtalo aquí o en
  otro navegador.
- **Pensada para el teclado.** Pulsa `?` para ver todos los atajos.

## Privacidad

- Tus enlaces se quedan en tu navegador (`localStorage`). La página nunca los
  envía a ningún sitio.
- Las únicas peticiones que la página hace a otros sitios son para los iconos de
  cada web (favicons) y, si eliges una, tu imagen de fondo. En Customize →
  _Site icons_ puedes cargar los iconos desde cada sitio (opción por defecto),
  desde un servicio de iconos o no cargarlos. Un enlace también puede tener su
  propia imagen: las imágenes subidas se guardan en tu navegador y en las
  copias de seguridad, y las direcciones de imagen se cargan desde donde
  apunten.
- Los ajustes del dispositivo nunca salen de este navegador y no se incluyen en
  las copias de seguridad. Son el tema, el nombre del dispositivo y sus
  etiquetas.

## Inicio rápido

1. Haz un **fork** de este repositorio en GitHub.
2. En tu fork, abre **Settings → Pages** y en **Source** elige **GitHub
   Actions**.
3. Abre la pestaña **Actions** y ejecuta el workflow **CI and deploy** (o sube
   cualquier commit a `main`).
4. Tu página estará en `https://<tu-usuario>.github.io/<repositorio>/`.
5. Configúrala como página de inicio o de nueva pestaña:
   [guía paso a paso para cada navegador](docs/02-new-tab.md).

La guía completa, incluido cómo ejecutarla en tu computadora, está en
[Getting started](docs/01-getting-started.md).

## Guarda una copia de seguridad

Todo se guarda en el navegador que estás usando. Si borras los datos de ese
navegador, pierdes tus enlaces. Usa **Customize → Your data → Download backup**
de vez en cuando.
[Más sobre almacenamiento y copias](docs/03-storage-and-backups.md).

## Documentación

| Guía                                                  | Qué cubre                                                                          |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Getting started](docs/01-getting-started.md)         | Fork, GitHub Pages, ejecución local y cómo personalizar tu fork                    |
| [Home page and new tab](docs/02-new-tab.md)           | Pasos para Chrome, Edge, Firefox, Safari, Brave, Vivaldi y Opera                   |
| [Storage and backups](docs/03-storage-and-backups.md) | Dónde viven los datos, copias, importación de marcadores y cambio a otro navegador |
| [Contributing](CONTRIBUTING.md)                       | Entorno de desarrollo, convenciones y pull requests                                |
| [Roadmap](ROADMAP.md)                                 | Qué falta y dónde se necesita ayuda                                                |

## Cómo ayudar

Linkhome es un proyecto joven y hay mucho por construir. El
[roadmap](ROADMAP.md) explica cada punto:

- **Buscamos diseñadores.** El proyecto no tiene logo ni identidad visual, y
  ninguna persona del diseño ha revisado sus pantallas. Si trabajas en identidad
  o UX/UI, esta es la ayuda más valiosa ahora mismo. Mira
  [qué se necesita](ROADMAP.md#1-looking-for-a-designer-visual-identity-and-uxui).
- **Sincronización entre dispositivos y navegadores.** El modelo de datos y la
  fusión de copias están listos. Faltan la pantalla de ajustes de almacenamiento
  y los primeros adaptadores (GitHub Gist, Supabase, WebDAV…).
- **No perder datos:** deshacer, una papelera y recordatorios de copia de
  seguridad.
- **Una extensión de navegador** para la página de nueva pestaña.
- **Traducciones, guías de navegadores, pruebas y accesibilidad.**

Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request. Los
issues, el código y la documentación se escriben en inglés. Quienes participan
siguen el [Código de conducta](CODE_OF_CONDUCT.md).

## Hecho con

[Preact](https://preactjs.com), [Vite](https://vite.dev),
[Tailwind CSS](https://tailwindcss.com) y [dnd kit](https://dndkit.com).

## Licencia

Copyright © 2026 Linkhome contributors.

Linkhome es software libre: puedes redistribuirlo y modificarlo bajo los
términos de la [GNU General Public License](LICENSE), versión 3 o (a tu
elección) cualquier versión posterior. Quien comparta una versión modificada debe
compartir su código fuente bajo la misma licencia.
