# NutriScan Gratis

Versión estática para publicar en GitHub Pages. No necesita Node.js, servidor propio, cuenta de OpenAI ni claves API.

## Funciones
- Búsqueda por nombre y código EAN mediante la API pública de Open Food Facts.
- Ficha nutricional: solo muestra nutrientes para los que hay datos.
- Cálculo por cantidad/unidad a partir de valores por 100 g o 100 ml.
- Enlaces de búsqueda a supermercados y fabricantes. Cada tienda controla sus resultados y puede cambiar sus direcciones o bloquear búsquedas automatizadas.
- Escaneo de código de barras con `BarcodeDetector` cuando el navegador lo admite y concede acceso a cámara.
- OCR de fotografías en el navegador mediante Tesseract.js. Extrae texto; no es un sistema de visión artificial ni identifica de forma fiable la imagen frontal del producto.
- Historial local en el navegador.

## Publicar en GitHub Pages
1. Crea un repositorio público llamado `nutriscan` en https://github.com/new.
2. Sube el contenido de esta carpeta a la raíz del repositorio: `index.html`, `public/` y `README.md`.
3. En GitHub abre **Settings → Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**.
5. En **Branch**, selecciona `main` y carpeta `/(root)`. Pulsa **Save**.
6. Espera a que GitHub Pages publique la web. La URL aparecerá en esa misma sección, normalmente `https://TU-USUARIO.github.io/nutriscan/`.

## Notas
- GitHub Pages aloja páginas estáticas; no ejecuta un backend.
- La búsqueda de Open Food Facts requiere conexión a internet y depende de la disponibilidad de su API y de la calidad de sus datos comunitarios.
- Las tiendas no ofrecen todas una API pública. Por eso esta versión abre búsquedas en sus webs y no extrae automáticamente los resultados de todas ellas.
- El OCR carga Tesseract.js y los datos de idioma desde un CDN al usarlo. La primera lectura puede tardar y requiere conexión.
- El escaneo de cámara normalmente requiere HTTPS, que GitHub Pages proporciona.
- Los datos de nutrición son orientativos. Contrasta siempre con el etiquetado del envase.
