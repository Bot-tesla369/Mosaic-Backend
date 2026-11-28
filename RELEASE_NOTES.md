## 🧩 Panel flotante y selector de bóvedas

- Dashboard en un modal amplio: sin notas, Canvas ni pestañas nuevas.
- Tarjetas de bóvedas registradas con búsqueda y señal de la bóveda actual.
- Comando «Cambiar de bóveda» y acceso al gestor nativo.
- Inicio automático configurable y migración de las antiguas pestañas del dashboard.
- Conserva notas recientes, carpetas, grafo y personalización.
- Al abrir una nota se cierra el panel para volver al editor.
- Cambio entre bóvedas con cierre opcional de la ventana anterior, únicamente después del guardado de ajustes y de la aceptación de apertura del destino.
- Liberación de eventos y animaciones al cerrar el panel.

### Compatibilidad y límites

El selector de escritorio utiliza canales internos de Obsidian y puede requerir adaptación ante futuras actualizaciones. Se comprobó su firma en Obsidian 1.15.1. El cambio abre el destino y después solicita cerrar la ventana anterior; no reemplaza la bóveda dentro de la misma ventana. En cada bóveda destino debe instalarse y habilitarse Mosaic para disponer allí del panel. En móvil se ofrece la bóveda actual y el gestor nativo.

### Instalación

Descarga `main.js`, `manifest.json` y `styles.css` y cópialos a `<bóveda>/.obsidian/plugins/mosaicbackend/`. Activa el plugin o reinicia Obsidian si ya estaba instalado.

### Validación

Sintaxis de JavaScript y 10 pruebas automatizadas de navegación, guardado, errores, migración y ciclo de vida del modal. La validación automatizada usa una API simulada; no acredita una prueba manual de cambio entre bóvedas en Obsidian.
