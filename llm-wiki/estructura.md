# Estructura

## Archivos
| Ruta | Contenido |
|---|---|
| `main.js` | Todo el código: CommonJS a mano, sin build ni `package.json`; se distribuye tal cual |
| `manifest.json`, `versions.json` | Versión y compatibilidad |
| `styles.css` | `dash-*` (dashboard), `mosaic-*` (modal y bóvedas) |
| `tests/navigation.test.cjs` | Pruebas con API de Obsidian e IPC simulados |
| `.github/workflows/release.yml` | Pruebas y release |
| `README.md`, `RELEASE_NOTES.md` | Documentación y notas de la release |
| `llm-wiki/` | Memoria del proyecto |

## `main.js`
| Pieza | Función |
|---|---|
| `DashboardPlugin` | Ciclo de vida, comandos `open` y `switch-vault`, `switchVault`, migración de ajustes |
| `DashboardModal` | Panel flotante |
| `DashboardView` | Renderiza bóvedas y secciones |
| `registerSection` | Secciones `recent`, `folders` y `graph` (canvas con física propia) |
| `VaultBackend` | IPC de Electron: `vault`, `vault-list`, `vault-open` |
| `DashboardSettingTab`, `DEFAULT_SETTINGS` | Ajustes |
