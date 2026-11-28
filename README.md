# Mosaic-Backend 🧩

Dashboard flotante y selector visual de bóvedas para Obsidian. Interfaz en español, archivos locales y sin servicio adicional.

## Abrir y navegar

- Pulsa el icono de Mosaic en la cinta lateral o ejecuta «Mosaic-Backend: Abrir panel flotante» desde la paleta de comandos.
- El panel ocupa casi toda la ventana, sin crear notas, Canvas ni pestañas nuevas. Puedes cerrarlo con Escape, la cruz o «Volver a las notas».
- Se abre al iniciar por defecto. Puedes desactivar «Abrir al iniciar» en sus ajustes.
- Busca una bóveda por nombre y pulsa su tarjeta para abrirla. «Cambiar de bóveda» abre el panel y enfoca el buscador.
- La tarjeta de la bóveda actual vuelve al editor. «Gestionar o añadir bóvedas…» abre el gestor nativo de Obsidian.
- Al abrir una nota desde el panel, Mosaic se cierra y la nota aparece en el editor.

## Dashboard 📊

- **Notas recientes:** entre 3 y 50 notas modificadas.
- **Carpetas:** árbol desplegable con recuento de notas y filtro por nombre o ruta.
- **Red neuronal:** grafo de notas enlazadas; arrastre, zoom, clic para abrir y doble clic para recentrar.
- **Apariencia:** color de acento, fondo sólido o imagen, desenfoque y oscurecimiento.
- **Secciones:** configura cuáles mostrar y qué carpetas ocultar.

## Cambio de bóvedas y compatibilidad

El selector de escritorio consulta las bóvedas registradas mediante los canales internos de Electron `vault`, `vault-list` y `vault-open`. No lee las notas de otras bóvedas, no modifica `obsidian.json` y no fusiona bóvedas.

Por defecto, después de guardar los ajustes y recibir la aceptación de apertura del destino, solicita cerrar la ventana anterior. Es una apertura seguida de cierre, no un reemplazo real dentro de la misma ventana. Si falla el guardado o la solicitud de apertura, no cierra la ventana actual. La aceptación de la solicitud no garantiza que todos los plugins del destino hayan terminado de cargar.

Desactiva «Cerrar la ventana anterior al cambiar de bóveda» para conservar ambas ventanas. El botón nativo de Obsidian permanece disponible. No se fuerzan posiciones de ventanas ni se eluden los diálogos de cierre de Obsidian.

**Importante:** estos canales no forman parte de la API pública de plugins y podrían cambiar. Se comprobó su firma en Obsidian 1.15.1; la versión mínima de esta edición es 1.5.0 para `Modal.setTitle`, sin que eso implique haber probado cada versión. Si falla el acceso al registro, el panel ofrece el gestor nativo. En móvil no se utilizan APIs de Electron: se muestra la bóveda actual y el acceso al gestor nativo; no se ha validado la experiencia en un dispositivo móvil.

Para que Mosaic aparezca al entrar en otra bóveda debe estar instalado y habilitado allí, con «Abrir al iniciar» activo. Obsidian carga los plugins después de abrir la bóveda: Mosaic no puede mostrar un selector antes del arranque de Obsidian.

## Actualización desde 0.1.0

La primera carga de 0.2.0 activa el panel al iniciar. Después se respeta el valor elegido por el usuario. Las antiguas pestañas `dashboard-view` se retiran al restaurar el espacio de trabajo; las notas y los Canvas permanecen intactos.

## Instalación manual

Copia `main.js`, `manifest.json` y `styles.css` desde la release en `<tu bóveda>/<carpeta de configuración>/plugins/mosaicbackend/` y activa Mosaic-Backend en los plugins de la comunidad. La carpeta de configuración suele ser `.obsidian`.

## Privacidad y red

El selector no utiliza red, telemetría ni credenciales. El plugin solo realiza una carga de red si configuras una URL HTTP(S) como imagen de fondo. Las rutas del registro de bóvedas se usan localmente y no se guardan en los ajustes del plugin.

## Desarrollo y validación 🛠️

JavaScript CommonJS sin compilación ni dependencias de desarrollo obligatorias. `main.js` es el archivo distribuido.

- `node --check main.js`: comprobación de sintaxis.
- `node --test tests/*.test.cjs`: pruebas de navegación, errores de apertura, guardado, migración y limpieza del modal con una API simulada.

Estas pruebas no sustituyen una comprobación manual dentro de Obsidian, especialmente del cambio entre bóvedas y de los diálogos de cierre.

## Autoría y licencia

Autor: Daniel. Coautores: Claude (Anthropic) y ChatGPT (OpenAI).

[Licencia MIT](LICENSE).
