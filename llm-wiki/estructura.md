# Estructura

## Archivos
| Ruta | Contenido |
|---|---|
| `main.js` | Todo el código: CommonJS a mano, sin build ni `package.json`; se distribuye tal cual |
| `manifest.json`, `versions.json` | Versión del plugin y versión mínima de Obsidian |
| `styles.css` | Estilos `.mosaic-*` (carrusel, crossfade, animaciones GPU, cuadrícula y drawer) |
| `docs/screenshots/` | Capturas de la interfaz para `README.md` |
| `tests/navigation.test.cjs` | Pruebas de arranque, navegación y ajustes con API de Obsidian e IPC simulados |
| `.github/workflows/release.yml` | Pruebas y release |
| `README.md`, `RELEASE_NOTES.md` | Documentación y notas de la release |
| `llm-wiki/` | Memoria del proyecto |

## `main.js`
| Pieza | Función |
|---|---|
| `DashboardPlugin` | Ciclo de vida, comandos `open` y `switch-vault`, `switchVault` y limpieza de pestañas 0.1.0 |
| `DashboardModal` | Panel flotante sin cabecera nativa |
| `DashboardView` | Selector interactivo (`slide`/`fade`/`stack`, gestos, cuadrícula, crossfade ambiental y drawer de personalización por bóveda) |
| `VaultBackend` | IPC de Electron: `vault`, `vault-list`, `vault-open` |
| `SharedSettingsStore` | JSON por preferencia y perfil, escrituras atómicas y recarga de otras ventanas en escritorio |
| `DashboardSettingTab`, `DEFAULT_SETTINGS`, `sanitizeSettings` | Ajustes globales y saneado estricto de `vaultProfiles` |

`showSelectorOnStartup` registra la elección a partir de 0.3.1 y se comparte entre bóvedas de escritorio desde 0.4.1. Al inicializarlo se toma el valor de la primera bóveda actualizada. El ajuste antiguo `openOnStartup` podía contener `true` por defecto. Retirar las pestañas `dashboard-view` es independiente de esa preferencia.

Cada perfil de `vaultProfiles` guarda `tags` como lista. Al cargar datos anteriores se conserva el valor de `tag` como una etiqueta. El editor mantiene un borrador y actualiza los nodos de la tarjeta existente hasta guardarlo.

El almacén compartido usa `mosaic-backend/` en la configuración de usuario de Linux (`$XDG_CONFIG_HOME` o `~/.config`), Application Support en macOS o LocalAppData en Windows. Cada perfil usa `vault-<id>.json` y cada preferencia su propia entrada. Restablecer una tarjeta guarda `null` para evitar reimportar versiones antiguas. Los adjuntos se incorporan al guardar usando la API de archivos de la bóveda de origen.
