# Mosaic-Backend

Panel de inicio para tu vault de Obsidian. La interfaz está en español.

## Cómo abrirlo
- El icono del panel en la cinta izquierda, o `Ctrl+P` → «Dashboard: Abrir panel».
- También puede abrirse al arrancar Obsidian (opción «Abrir al iniciar»).

## Qué incluye
- **Notas recientes:** las últimas modificadas (entre 3 y 50).
- **Carpetas:** árbol desplegable con recuento de notas y filtro por nombre o ruta.
- **Red neuronal:** grafo de las notas enlazadas. Arrastra para moverlo, usa la rueda para el zoom, haz doble clic para recentrar y clic en un nodo para abrir la nota.
- **Ajustes:** carpetas ocultas, número máximo de nodos, color de acento, fondo sólido o con imagen (desenfoque y oscurecimiento) y secciones visibles. jhlkjhl

## Uso de red
El plugin solo accede a internet si configuras una URL `http(s)://` como imagen de fondo: Obsidian descarga la imagen desde ese servidor.

## Instalación manual
Copia `main.js`, `manifest.json` y `styles.css` en `<tu vault>/<carpeta de configuración>/plugins/dashboard/` y activa el plugin.

## Autoría
- **Autor:** Daniel
- **Coautores:** Claude (Anthropic) y ChatGPT (OpenAI)

## Licencia
[MIT](LICENSE)
