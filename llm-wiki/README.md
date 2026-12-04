# Mosaic · llm-wiki

Plugin de Obsidian (`mosaicbackend`, «Mosaic-Backend»). Selector interactivo de bóvedas con UI en español, compatible con Obsidian ≥ 1.5.0 y licencia MIT.

- [Estructura](estructura.md): archivos y piezas del código.
- [Registro](registro.md): historial y pendientes.

## Reglas
- Sin dashboard interno (notas recientes, carpetas ni grafo); solo backend y selector visual de bóvedas.
- El selector se abre desde la cinta lateral o la paleta de comandos. La apertura automática exige activar **Abrir al iniciar** en los ajustes de la bóveda.
- En 0.3.2 el modal ocupa casi toda la ventana y recibe el foco inicial para navegar con las flechas. Pulsa `/` para buscar. Los ajustes de desenfoque y oscurecimiento afectan al fondo ambiental.
- Desde 0.3.3 puedes separar las etiquetas cortas con comas o punto y coma. Cada etiqueta se muestra por separado y participa en la búsqueda. La vista previa se actualiza mientras escribes y los cambios se aplican al pulsar **Guardar tarjeta**.
- Desde 0.4.0, las tarjetas y preferencias de escritorio se comparten entre bóvedas de la misma instalación. `showSelectorOnStartup` conserva su valor por bóveda. En móvil los ajustes se guardan en `data.json`.
- Al cambiar de bóveda: guardar → abrir destino → cerrar la ventana (opcional) solo si `vault-open` devuelve `true`.
- No editar `obsidian.json` ni leer notas de otras bóvedas ni persistir rutas del disco en `vaultProfiles` (indexar por ID).
- Móvil: sin APIs de Electron.
- Todo recurso y listener global (`keydown`, `pointermove`, `wheel`) se libera con `this.cleanups`.

## Probar
```bash
node --check main.js && node --test tests/*.test.cjs
```

## Publicar
1. Subir la versión en `manifest.json` y añadirla en `versions.json` con su `minAppVersion`.
2. Reescribir `RELEASE_NOTES.md`.
3. Push a `main`. Una release existente no se modifica.
