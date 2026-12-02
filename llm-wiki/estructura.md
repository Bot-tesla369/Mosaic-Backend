# Estructura

## Archivos
| Ruta | Contenido |
|---|---|
| `main.js` | Todo el código: CommonJS a mano, sin build ni `package.json`; se distribuye tal cual |
| `manifest.json`, `versions.json` | Versión (`0.3.0`) y compatibilidad (`1.5.0`) |
| `styles.css` | Estilos `.mosaic-*` (carrusel, crossfade, animaciones GPU, cuadrícula y drawer) |
| `docs/screenshots/` | Capturas de la interfaz para `README.md` |
| `tests/navigation.test.cjs` | Pruebas con API de Obsidian e IPC simulados (12 tests) |
| `.github/workflows/release.yml` | Pruebas y release |
| `README.md`, `RELEASE_NOTES.md` | Documentación y notas de la release |
| `llm-wiki/` | Memoria del proyecto |

## `main.js`
| Pieza | Función |
|---|---|
| `DashboardPlugin` | Ciclo de vida, comandos `open` y `switch-vault`, `switchVault`, migración de ajustes y limpieza de pestañas 0.1.0 |
| `DashboardModal` | Panel flotante sin cabecera nativa |
| `DashboardView` | Selector interactivo (`slide`/`fade`/`stack`, gestos, cuadrícula, crossfade ambiental y drawer de personalización por bóveda) |
| `VaultBackend` | IPC de Electron: `vault`, `vault-list`, `vault-open` |
| `DashboardSettingTab`, `DEFAULT_SETTINGS`, `sanitizeSettings` | Ajustes globales y saneado estricto de `vaultProfiles` |
