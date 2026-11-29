# Mosaic · memoria del proyecto

Actualizado: 2026-11-29 · versión 0.2.0

## Qué es
Plugin de Obsidian (`mosaicbackend`, «Mosaic-Backend»): modal con dashboard y selector de bóvedas. UI en español, licencia MIT. Obsidian ≥ 1.5.0.

## Archivos
- `main.js`: todo el código. CommonJS escrito a mano, sin build ni `package.json`; es lo que se distribuye.
- `styles.css`: clases `dash-*` (dashboard) y `mosaic-*` (modal y bóvedas).
- `tests/navigation.test.cjs`: API de Obsidian e IPC simulados.
- `.github/workflows/release.yml`: pruebas y release.

## Mapa de `main.js`
- `DashboardPlugin`: ciclo de vida, comandos `open` y `switch-vault`, `switchVault`, migración de ajustes.
- `DashboardModal` → `DashboardView` (`Component`): renderiza bóvedas y secciones.
- Secciones (`registerSection`): `recent`, `folders`, `graph` (canvas con física propia).
- `VaultBackend`: IPC de Electron `vault`, `vault-list`, `vault-open`.
- `DashboardSettingTab` y `DEFAULT_SETTINGS`: ajustes.

## Reglas que no romper
- Al cambiar de bóveda: guardar → abrir destino → cerrar ventana solo si `vault-open` devuelve `true`.
- No editar `obsidian.json` ni leer notas de otras bóvedas.
- Móvil: sin APIs de Electron.
- Todo recurso del render se libera con `ctx.onCleanup`.

## Probar y publicar
```bash
node --check main.js && node --test tests/*.test.cjs
```
Para publicar: subir la versión en `manifest.json`, añadirla en `versions.json` (con su `minAppVersion`), reescribir `RELEASE_NOTES.md` y hacer push a `main`. Si la release ya existe, el workflow no la modifica.

## Cuidado con
- Los canales IPC son internos de Obsidian (firma comprobada en 1.15.1): pueden cambiar.
- Los tests exportan por nombre `DashboardPlugin`, `DashboardView`, `DashboardModal` y `VaultBackend`.
- `dashboard-view` solo existe para retirar pestañas de 0.1.0.
- Cualquier cambio en las notas re-renderiza el panel abierto (1,5 s): se pierden filtros y posición del grafo.

## Pendiente de validar
Prueba manual en Obsidian (cambio de bóveda y diálogos de cierre) y experiencia en móvil.
