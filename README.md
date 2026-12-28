# Enlaces de Acordes

Pequeña app web para visualizar acordes en un mástil de guitarra (12 trastes) y ver líneas de enlace desde la raíz hacia cada intervalo.

El mástil se muestra en **vertical** (ceja arriba, trastes hacia abajo, 6ª a la izquierda y 1ª a la derecha), pensado para verse completo y cómodo en móvil.

## Qué incluye

- `index.html`: la aplicación (single-file, sin build).
- `manifest.webmanifest`: manifiesto PWA (instalable).
- `sw.js`: service worker para cache/offline básico.
- `icons/`: iconos para instalación (Android/iOS).
- `.nojekyll`: evita procesamiento de Jekyll en GitHub Pages.

## Ejecutar localmente

Un service worker requiere servir la carpeta por HTTP (no abrir como `file://`).

Opciones rápidas:

```bash
# Python
python -m http.server 8000

# Node (si tienes npx)
npx serve .
```

Luego abre `http://localhost:8000`.

## Publicar en GitHub Pages

1. Crea un repo en GitHub y sube el contenido de esta carpeta.
2. En GitHub: **Settings → Pages**.
3. En **Build and deployment** selecciona:
   - **Source**: *Deploy from a branch*
   - **Branch**: `main` (o la que uses) y carpeta `/ (root)`
4. Guarda. La app quedará disponible en la URL de Pages del repo.

> Nota: los paths del manifest y del service worker son relativos (`./`), así que funciona bien cuando se publica en un subdirectorio de GitHub Pages (por ejemplo `usuario.github.io/mi-repo/`).

## PWA / móvil

- Es instalable en Android/Chrome y en iOS (Safari → Compartir → "Añadir a pantalla de inicio").
- Funciona offline después de la primera carga (los recursos de la app quedan cacheados).
- Los iconos de Tabler se cargan desde CDN; si no hay conexión en la primera carga, pueden no verse, pero la app seguirá funcionando.
