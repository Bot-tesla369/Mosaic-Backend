# Registro

## Historial (lo más reciente arriba)
| Fecha | Cambio |
|---|---|
| 2026-11-29 | Se crea `llm-wiki/` |
| 2026-11-28 | Release 0.2.0: panel flotante y selector de bóvedas |
| 2026-11-28 | Release 0.1.0: cambio de nombre a `mosaicbackend` |
| 2026-11-25 | Versión inicial |

## Pendiente de validar
- Prueba manual en Obsidian: cambio de bóveda y diálogos de cierre.
- Experiencia en móvil.

## Cuidado con
- Los canales IPC son internos de Obsidian (firma comprobada en 1.15.1): pueden cambiar.
- Los tests exportan por nombre `DashboardPlugin`, `DashboardView`, `DashboardModal` y `VaultBackend`.
- `dashboard-view` solo existe para retirar pestañas de 0.1.0.
- Según el código, un cambio en las notas redibuja el panel abierto (1,5 s) y se pierden filtros y posición del grafo.
