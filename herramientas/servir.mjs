// Servidor local para desarrollar IDE C, SIN caché del navegador.
// Uso, desde la raíz del repositorio: node herramientas/servir.mjs   (puerto: node herramientas/servir.mjs 8080)
//
// Por qué: los JS y el CSS se cargan con ?v=<versión>, y ese número es el mismo en todas las ramas.
// Con `python3 -m http.server`, Chrome guarda esos archivos y, al cambiar de rama, puede seguir
// mostrando los antiguos. Este servidor responde con «Cache-Control: no-store»: cada recarga normal
// (Ctrl+R) pide todo de nuevo. Solo para trabajar en local; GitHub Pages no lo usa.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const puerto = Number(process.argv[2] ?? 8000);
const tipos = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.c': 'text/plain; charset=utf-8', '.h': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let archivo = normalize(join(raiz, ruta));
    if (archivo !== raiz.slice(0, -1) && !archivo.startsWith(raiz)) { res.writeHead(403).end(); return; }  // no salir de la carpeta
    if ((await stat(archivo)).isDirectory()) archivo = join(archivo, 'index.html');
    const datos = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': tipos[extname(archivo).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(datos);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('No encontrado');
  }
}).listen(puerto, () => console.log(`IDE C en http://localhost:${puerto}  (sin caché; Ctrl+C para detener)`));
