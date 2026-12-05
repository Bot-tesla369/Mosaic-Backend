# Mosaic-Backend 🧩

Selector visual e interactivo de bóvedas para Obsidian, sin dashboard ni paneles pesados. Interfaz en español, archivos locales y sin servicios externos.

## Vista previa de Mosaic 0.3.3

Carrusel con las etiquetas **Personal** y **Skill** en una bóveda de demostración.

![Carrusel de Mosaic con la bóveda Cuaderno y dos etiquetas independientes](docs/screenshots/mosaic-carousel.png)

En **Personalizar**, escribe `Personal, Skill` en **Etiquetas cortas**. Puedes separar hasta ocho etiquetas con comas o punto y coma. La vista previa actualiza el texto y las etiquetas sin mover la portada. Pulsa **Guardar tarjeta** para aplicar los cambios.

![Editor de Mosaic con el campo Etiquetas cortas y su vista previa en la tarjeta](docs/screenshots/mosaic-editor.png)

## Abrir Mosaic cuando lo necesites

Desde la versión 0.3.1, Obsidian abre la bóveda con su espacio de trabajo habitual. Para mostrar Mosaic, pulsa su icono en la cinta lateral o abre la paleta de comandos (`Ctrl+P` o `Cmd+P`) y busca **Mosaic-Backend: Abrir selector de bóvedas** o **Mosaic-Backend: Cambiar de bóveda**.

Si prefieres ver el selector al entrar, activa **Abrir al iniciar** en los ajustes de Mosaic-Backend. En escritorio, el cambio se aplica a todas las bóvedas con Mosaic activo. Está desactivado por defecto.

## Qué incluye

- **Solo selector/backend de bóvedas:** se ha retirado el antiguo dashboard (notas recientes, carpetas y grafo) para priorizar una experiencia rápida enfocada en cambiar entre bóvedas.
- **Tarjetas personalizables por bóveda:** cada bóveda puede tener **título personalizado**, **descripción breve**, **varias etiquetas cortas**, **color de acento**, **desenfoque**, **oscurecimiento** y **fondo propio** (5 animaciones fluidas, imagen local/URL o color sólido).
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

## Portadas y ajustes compartidos

Las bóvedas abiertas con la misma instalación de Obsidian comparten tarjetas, portadas y todas las preferencias del selector, incluido **Abrir al iniciar** desde Mosaic 0.4.1. Puedes personalizar una tarjeta desde cualquier bóveda. Al pulsar **Guardar tarjeta**, el cambio queda disponible también en las ventanas ya abiertas.

Las imágenes que eliges del equipo o de los adjuntos de la bóveda actual se copian al guardar para que se vean desde las demás bóvedas. Se admiten PNG, JPEG, WebP y GIF de hasta 3 MiB. Las imágenes HTTPS usan su URL original. Las portadas y los ajustes se comparten localmente en el equipo. En móvil, la configuración se guarda en la bóveda.

Actualiza Mosaic en cada bóveda que uses. Al abrir una bóveda actualizada, Mosaic incorpora los perfiles anteriores que aún falten en el almacén compartido. Si **Abrir al iniciar** todavía carece de un valor global, se adopta el valor de la primera bóveda actualizada que lo inicialice. Los valores compartidos ya guardados prevalecen y los ajustes anteriores siguen en el `data.json` de cada bóveda.

## Instalación manual

Copia `main.js`, `manifest.json` y `styles.css` desde la release en `<tu bóveda>/<carpeta de configuración>/plugins/mosaicbackend/` y activa Mosaic-Backend en los plugins de la comunidad. La carpeta de configuración suele ser `.obsidian`.

## Privacidad y red

El almacén compartido es local. Mosaic solo realiza una carga de red si configuras una URL `https://` como imagen de fondo. Las rutas del registro de bóvedas se usan localmente y no se guardan en los perfiles.

## Desarrollo y validación 🛠️

JavaScript CommonJS sin compilación ni dependencias de desarrollo obligatorias. `main.js` es el archivo distribuido.

- `node --check main.js`: comprobación de sintaxis.
- `node --test tests/*.test.cjs`: pruebas del selector, inicio manual, preferencias, perfiles de bóveda, filtros, errores de apertura, guardado y limpieza del modal con una API simulada.

## Autoría y licencia

Autor: Daniel. Coautores: Claude (Anthropic) y ChatGPT (OpenAI).

[Licencia MIT](LICENSE).
