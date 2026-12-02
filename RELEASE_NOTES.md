## 🧩 Mosaic-Backend 0.3.0 — Selector interactivo de bóvedas (sin dashboard)

- **Solo backend/selector:** se elimina el dashboard interno (notas recientes, carpetas y grafo) para enfocar Mosaic-Backend en un selector rápido, visual e interactivo entre bóvedas.
- **Tarjetas personalizables por bóveda:** título propio, descripción breve, etiqueta corta, color de acento, desenfoque, oscurecimiento y fondo independiente (animación fluida, imagen local/URL o color sólido).
- **Transiciones estilo teléfono:** modos **Deslizar** (carrusel), **Desvanecer** y **Apilado** con crossfade ambiental en el fondo del panel.
- **Navegación fluida:** arrastre táctil o con ratón, rueda/trackpad, teclado (`←` / `→`, `Enter`, `/`, `E`, `Esc`), paginador píldora y vista en cuadrícula alternativa.
- **Compatibilidad:** conserva el backend IPC seguro (`vault`, `vault-list`, `vault-open`), guardado previo antes de cambiar de bóveda, cierre opcional de la ventana anterior y retiro de pestañas heredadas de 0.1.0.

### Validación

Sintaxis de JavaScript (`node --check main.js`) y suite `tests/navigation.test.cjs` superadas con API e IPC simulados.
