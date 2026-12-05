# Registro

## Historial (lo más reciente arriba)
| Fecha | Cambio |
|---|---|
| 2026-12-04 | 0.4.1: **Abrir al iniciar** usa el mismo almacén que el resto de preferencias de escritorio. Se comprobó que dos bóvedas ven el mismo valor y que una bóveda reabierta conserva el valor global aunque su copia antigua difiera. Queda pendiente la comprobación visual en Obsidian. |
| 2026-12-04 | 0.4.0: las bóvedas comparten perfiles, portadas y preferencias en escritorio. Se migran los datos antiguos y las imágenes locales quedan incorporadas. Pasaron 18 pruebas de Node, una verificación de migración de tres bóvedas con portadas locales y una prueba en Chromium sin interfaz del editor y la navegación. Queda pendiente la comprobación visual dentro de Obsidian. |
| 2026-12-04 | 0.3.3: el editor actualiza la tarjeta y el fondo sin reconstruir el carrusel. Las etiquetas separadas se guardan como lista y se conservan las anteriores. Pasaron 14 pruebas de Node y una prueba en Chromium sin interfaz que comprobó que la portada conserva su posición al escribir, el guardado, el cierre del borrador y la vista de cuadrícula. El README incluye capturas de demostración del carrusel y del editor. |
| 2026-12-04 | 0.3.2: modal casi a pantalla completa, portada del carrusel ampliada y cabecera uniforme. El desvanecimiento, el desenfoque y el oscurecimiento ambientales quedan detrás de la portada. Las flechas funcionan al abrir y `/` enfoca la búsqueda. Pasaron las 13 pruebas de Node y una prueba en Chromium sin interfaz con los estilos de Obsidian 1.15.1 y BentoVault, en tamaños de escritorio y móvil. |
| 2026-12-02 | 0.3.1: el selector abre manualmente por defecto, también al actualizar. Se prueba la carga con preferencias anteriores y la apertura opcional por bóveda. |
| 2026-12-01 | Release 0.3.0: elimina el dashboard; selector interactivo de bóvedas estilo móvil con títulos, descripciones, etiquetas, fondos animados/imagen/color, transiciones `slide`/`fade`/`stack`, gestos táctiles/ratón, drawer inline, capturas y README actualizado |
| 2026-11-29 | Se crea `llm-wiki/` |
| 2026-11-28 | Release 0.2.0: panel flotante y selector de bóvedas |
| 2026-11-28 | Release 0.1.0: cambio de nombre a `mosaicbackend` |
| 2026-11-25 | Versión inicial |

## Pendiente de validar
- Prueba manual en Obsidian 1.5+: cambio de bóveda, gestos de deslizamiento/desvanecimiento y personalización por bóveda.
- Experiencia en móvil.

## Cuidado con
- Los canales IPC son internos de Obsidian (firma comprobada en 1.15.1): pueden cambiar.
- Los tests exportan por nombre `DashboardPlugin`, `DashboardView`, `DashboardModal` y `VaultBackend`.
- `dashboard-view` solo existe para retirar pestañas de 0.1.0.
- `loadSettings()` preserva propiedades desconocidas de versiones previas en `data.json`.
