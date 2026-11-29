# Mosaic · llm-wiki

Plugin de Obsidian (`mosaicbackend`, «Mosaic-Backend»): panel flotante con dashboard y selector de bóvedas. Versión 0.2.0, Obsidian ≥ 1.5.0, UI en español, licencia MIT.

- [Estructura](estructura.md): archivos y piezas del código.
- [Registro](registro.md): historial y pendientes.

## Reglas
- Al cambiar de bóveda: guardar → abrir destino → cerrar la ventana (opcional) solo si `vault-open` devuelve `true`.
- No editar `obsidian.json` ni leer notas de otras bóvedas.
- Móvil: sin APIs de Electron.
- Todo recurso del render se libera con `ctx.onCleanup`.

## Probar
```bash
node --check main.js && node --test tests/*.test.cjs
```

## Publicar
1. Subir la versión en `manifest.json` y añadirla en `versions.json` con su `minAppVersion`.
2. Reescribir `RELEASE_NOTES.md`.
3. Push a `main`. Una release existente no se modifica.
