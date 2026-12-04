# Mosaic-Backend 🧩

Selector visual e interactivo de bóvedas para Obsidian, sin dashboard ni paneles pesados. Interfaz en español, archivos locales y sin servicios externos.

## Vista previa de la interfaz anterior a 0.3.2

![Selector interactivo de Mosaic-Backend](docs/screenshots/mosaic-carousel.png)

| Modo carrusel (deslizamiento estilo teléfono) | Personalización por bóveda |
|---|---|
| [![Carrusel de Mosaic-Backend](docs/screenshots/mosaic-carousel.png)](docs/screenshots/mosaic-carousel.png)<br>Tarjetas con título propio, descripción breve, etiqueta y fondo animado o imagen con crossfade ambiental. | [![Editor de tarjeta de Mosaic-Backend](docs/screenshots/mosaic-editor.png)](docs/screenshots/mosaic-editor.png)<br>Edición en vivo de título, descripción, etiqueta, tipo de fondo (animación, imagen o color), acento, desenfoque y oscurecimiento. |

## Abrir Mosaic cuando lo necesites

Desde la versión 0.3.1, Obsidian abre la bóveda con su espacio de trabajo habitual. Para mostrar Mosaic, pulsa su icono en la cinta lateral o abre la paleta de comandos (`Ctrl+P` o `Cmd+P`) y busca **Mosaic-Backend: Abrir selector de bóvedas** o **Mosaic-Backend: Cambiar de bóveda**.

Si prefieres ver el selector al entrar, activa **Abrir al iniciar** en los ajustes de Mosaic-Backend de esa bóveda. El ajuste queda desactivado al actualizar desde versiones anteriores.

## Qué incluye

- **Solo selector/backend de bóvedas:** se ha retirado el antiguo dashboard (notas recientes, carpetas y grafo) para priorizar una experiencia rápida enfocada en cambiar entre bóvedas.
- **Tarjetas personalizables por bóveda:** cada bóveda puede tener **título personalizado**, **descripción breve**, **etiqueta corta**, **color de acento**, **desenfoque**, **oscurecimiento** y **fondo propio** (5 animaciones fluidas, imagen local/URL o color sólido).
- **Transiciones estilo teléfono:** elige entre **Deslizar** (carrusel interactivo), **Desvanecer** (crossfade suave) o **Apilado**, acompañados de un fondo ambiental que cambia con desvanecimiento cruzado al pasar de una bóveda a otra.
- **Vista ampliada:** el selector ocupa casi toda la ventana de Obsidian y la portada central aprovecha el espacio del carrusel. El desenfoque y el oscurecimiento de cada bóveda se aplican al fondo ambiental y la portada conserva su nitidez.
- **Interacción fluida:**
  - Arrastra con el ratón o el dedo (`pointer` / táctil) o navega con la rueda / trackpad.
  - Usa `←` / `→` desde que abres el selector para cambiar de tarjeta y `Enter` para abrir la bóveda activa. Pulsa `E` para editar la tarjeta, `/` para enfocar el buscador o `Esc` para cerrar el panel.
  - Toggle rápido entre **Carrusel** y **Cuadrícula** en la barra superior.

## Cambio de bóvedas y compatibilidad

El selector de escritorio consulta las bóvedas registradas mediante los canales internos de Electron `vault`, `vault-list` y `vault-open`. No lee las notas de otras bóvedas, no modifica `obsidian.json` y no fusiona bóvedas.

Por defecto, después de guardar los ajustes y recibir la aceptación de apertura del destino, solicita cerrar la ventana anterior. Es una apertura seguida de cierre, no un reemplazo real dentro de la misma ventana. Si falla el guardado o la solicitud de apertura, no cierra la ventana actual.

Desactiva «Cerrar la ventana anterior al cambiar de bóveda» para conservar ambas ventanas. El botón «Gestionar o añadir bóvedas…» abre el gestor nativo de Obsidian.

**Importante:** estos canales no forman parte de la API pública de plugins y podrían cambiar. Se comprobó su firma en Obsidian 1.15.1; la versión mínima de esta edición es 1.5.0 para `Modal.setTitle`. En móvil no se utilizan APIs de Electron: se muestra la bóveda actual y el acceso al gestor nativo.

Instala y habilita Mosaic en cada bóveda donde quieras usar el selector.

## Instalación manual

Copia `main.js`, `manifest.json` y `styles.css` desde la release en `<tu bóveda>/<carpeta de configuración>/plugins/mosaicbackend/` y activa Mosaic-Backend en los plugins de la comunidad. La carpeta de configuración suele ser `.obsidian`.

## Privacidad y red

El selector no utiliza red, telemetría ni credenciales. El plugin solo realiza una carga de red si configuras una URL `https://` como imagen de fondo en una tarjeta. Las rutas del registro de bóvedas se usan localmente y no se guardan en los ajustes del plugin.

## Desarrollo y validación 🛠️

JavaScript CommonJS sin compilación ni dependencias de desarrollo obligatorias. `main.js` es el archivo distribuido.

- `node --check main.js`: comprobación de sintaxis.
- `node --test tests/*.test.cjs`: pruebas del selector, inicio manual, preferencias, perfiles de bóveda, filtros, errores de apertura, guardado y limpieza del modal con una API simulada.

## Autoría y licencia

Autor: Daniel. Coautores: Claude (Anthropic) y ChatGPT (OpenAI).

[Licencia MIT](LICENSE).
