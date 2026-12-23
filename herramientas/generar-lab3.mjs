// Genera ejercicios/lab3-hash/ejercicio.json: los pasos y los tests (la salida esperada se calcula
// simulando la referencia; después se valida con: node herramientas/probar-nativo.mjs ejercicios/lab3-hash).
// Uso: node herramientas/generar-lab3.mjs
import { writeFileSync } from 'node:fs';
import { describir } from './describir.mjs';
const h = (k, c) => { let x = 0n; for (const ch of k) x = (x * 33n + BigInt(ch.toLowerCase().charCodeAt(0))) & ((1n << 64n) - 1n); return Number(x % BigInt(c)); };
// El valor (un int) de cada clave en las tablas de entrada; al insertar, el valor es el que se pasa.
const VALOR = { casa: 1, carro: 2, saco: 3, olla: 4, cesa: 5, case: 6, gato: 7, mano: 8, pato: 9, uva: 10, sol: 11, lago: 12, holo: 13 };
const valorDe = k => VALOR[String(k).replace(/^~/, '')] ?? 0;
// simulación de la referencia sobre {t: claves ('~' inválido, null), v: valores, size, current}
const valido = k => k != null && k !== '~' && !k.startsWith('~');
function insert(m, k, v) {
  // la primera casilla disponible (NULL o un par inválido), pero la clave puede estar más adelante:
  // se sigue revisando hasta una casilla NULL (o una vuelta) antes de insertar (consulta de DataArcade, 23/12)
  let p = h(k, m.t.length), libre = -1;
  for (let n = 0; n < m.t.length && m.t[p] != null; n++, p = (p + 1) % m.t.length) {
    if (m.t[p] === k) return;   // repetida: no cambia ni el valor
    if (!valido(m.t[p]) && libre < 0) libre = p;
  }
  if (libre < 0) libre = p;
  p = libre;
  m.t[p] = k; m.v[p] = v; m.size++; m.current = p;
  if (m.size > 0.7 * m.t.length) enlarge(m);
}
function enlarge(m) {
  const old = m.t, oldV = m.v;
  m.t = Array(old.length * 2).fill(null); m.v = Array(old.length * 2).fill(null); m.size = 0;
  old.forEach((k, i) => { if (valido(k)) insert(m, k, oldV[i]); });   // cada par se lleva su valor
}
function search(m, k) { let p = h(k, m.t.length), n = 0; while (m.t[p] != null && n < m.t.length) { if (m.t[p] === k) { m.current = p; return k; } p = (p + 1) % m.t.length; n++; } return null; }
function erase(m, k) { if (search(m, k) == null) return; const p = m.current; m.t[p] = '~' + k; m.size--; }
function first(m) { for (let i = 0; i < m.t.length; i++) if (valido(m.t[i])) { m.current = i; return m.t[i]; } return null; }
function next(m) { for (let i = m.current + 1; i < m.t.length; i++) if (valido(m.t[i])) { m.current = i; return m.t[i]; } return null; }
// extras (#74)
function update(m, k, v) { if (search(m, k) != null) m.v[m.current] = v; else insert(m, k, v); }
function contar(m, texto) {
  for (const w of texto.split(' ').filter(Boolean)) {
    if (search(m, w) != null) m.v[m.current]++; else insert(m, w, 1);
  }
}
const sizeValidos = m => m.t.filter(valido).length;
const F = { insertMap: insert, searchMap: search, eraseMap: erase, firstMap: first, nextMap: next, enlarge,
  updateMap: update, contarPalabras: contar, sizeValidos };

const B = () => ['olla', null, 'case', null, 'cesa', null, 'saco', 'carro', 'casa', null];
const con = (cambios) => { const t = B(); for (const [i, k] of Object.entries(cambios)) t[i] = k; return t; };
// test(nombre, entrada {tabla, current}, llamada [f, ...args], opciones {current: revisar current})
function T(nombre, tabla, llamada, { current, revisarCurrent = true, valores, size } = {}) {
  const entrada = { tabla, valores: valores ?? tabla.map(k => k == null ? null : valorDe(k)) };
  if (current != null) entrada.current = current;
  if (size != null) entrada.size = size;   // map->size desactualizado (sizeValidos)
  const m = { t: [...tabla], v: [...entrada.valores], size: size ?? tabla.filter(valido).length, current: current ?? -1 };
  const r = F[llamada[0]](m, llamada[1], llamada[2]);
  const salida = {};
  if (['searchMap', 'firstMap', 'nextMap', 'sizeValidos'].includes(llamada[0])) salida.retornos = [r];
  salida.tabla = m.t.map(k => k && k.startsWith('~') ? '~' : k);
  salida.valores = m.t.map((k, i) => valido(k) ? m.v[i] : null);   // el valor de cada par válido
  salida.size = m.size;
  if (revisarCurrent) salida.current = m.current;
  return { nombre, entrada, llamadas: [llamada], salida };
}
// cada par con su hash, para los enunciados
const pasos = [
  { titulo: '1. createMap', funciones: ['createMap'],
    enunciado: 'Implementa `HashMap * createMap(long capacity)`: reserva memoria para un `HashMap`, crea el arreglo `buckets` con `capacity` casillas nulas (con `calloc`), deja `size` en 0, `capacity` en la capacidad dada y `current` en -1, y retorna el mapa.',
    tests: [
      { nombre: 'crea una tabla vacía de 10 casillas', entrada: { tabla: null }, llamadas: [['createMap', 10]], salida: { tabla: Array(10).fill(null), size: 0, current: -1 } },
      { nombre: 'con otra capacidad (5)', entrada: { tabla: null }, llamadas: [['createMap', 5]], salida: { tabla: Array(5).fill(null), size: 0, current: -1 } },
    ],
    plantillas: { createMap: 'HashMap * createMap(long capacity) {\n\n}\n' } },
  { titulo: '2. insertMap', funciones: ['insertMap'],
    enunciado: 'Implementa `void insertMap(HashMap * map, char * key, void * value)`: inserta el par (key, value) y deja `current` en su posición.\n\n1. Calcula la posición con `hash(key, map->capacity)`.\n2. Si la casilla está ocupada por un par válido, avanza a la siguiente (el arreglo es **circular**: después de la última viene la 0). Una casilla está disponible si es `NULL` o si tiene un par inválido (`key == NULL`).\n3. Pon ahí el par nuevo (`createPair`) y aumenta `size`.\n\nNo insertes claves repetidas (usa `is_equal`). Ojo: un par inválido sirve para insertar, pero la clave podría estar **más adelante**; antes de insertar, sigue revisando hasta una casilla `NULL` (o una vuelta completa). Si después de insertar `size > 0.7 * capacity`, llama a `enlarge(map)`.',
    tests: [
      T('sin colisión: «gato» (hash 3) va a la casilla 3', B(), ['insertMap', 'gato', 7]),
      T('colisión: «mano» (hash 7) avanza hasta la 9', B(), ['insertMap', 'mano', 7]),
      T('colisión larga: «pato» (hash 6) avanza tres casillas hasta la 9', B(), ['insertMap', 'pato', 7]),
      T('clave repetida: «case» no se inserta', B(), ['insertMap', 'case', 9], { revisarCurrent: false }),
      T('usa la casilla de un par inválido: «uva» (hash 4)', con({ 4: '~cesa' }), ['insertMap', 'uva', 7]),
      // (consulta de DataArcade, 23/12: detenerse en el primer par inválido insertaba la clave repetida)
      T('clave repetida más allá de un par inválido: «mano» no se inserta', con({ 8: '~casa', 9: 'mano' }), ['insertMap', 'mano', 9], { revisarCurrent: false }),
      T('circular: «sol» (hash 6) pasa por la 9 y sigue en la 0', ['olla', null, null, null, null, null, 'saco', 'carro', 'casa', 'lago'], ['insertMap', 'sol', 7]),
      T('con más de 0.7 de carga llama a enlarge', con({ 3: 'gato' }), ['insertMap', 'mano', 8], { revisarCurrent: false }),
    ],
    plantillas: { insertMap: 'void insertMap(HashMap * map, char * key, void * value) {\n\n}\n' } },
  { titulo: '3. searchMap', funciones: ['searchMap'],
    enunciado: 'Implementa `Pair * searchMap(HashMap * map, char * key)`: retorna el par con esa clave y deja `current` en su posición.\n\n1. Calcula la posición con `hash(key, map->capacity)`.\n2. Si ahí no está la clave, avanza a la siguiente casilla (circular).\n3. Si llegas a una casilla `NULL`, la clave no está: retorna `NULL` sin seguir avanzando.\n\nUn par inválido (`key == NULL`) no detiene la búsqueda: hay que pasarlo.',
    tests: [
      T('encuentra «carro» en su casilla (7)', B(), ['searchMap', 'carro']),
      T('encuentra «mano» después de una colisión (casilla 9)', con({ 9: 'mano' }), ['searchMap', 'mano']),
      T('«holo» (hash 2) no está: retorna NULL', B(), ['searchMap', 'holo'], { revisarCurrent: false }),
      T('pasa sobre un par inválido y encuentra «mano»', con({ 8: '~casa', 9: 'mano' }), ['searchMap', 'mano']),
      T('se detiene en la casilla vacía: «gato» (hash 3) no se busca más allá', con({ 4: 'gato' }), ['searchMap', 'gato'], { revisarCurrent: false }),
      T('circular: «sol» (hash 6) está en la casilla 1', ['olla', 'sol', null, null, null, null, 'saco', 'carro', 'casa', 'lago'], ['searchMap', 'sol']),
    ],
    plantillas: { searchMap: 'Pair * searchMap(HashMap * map, char * key) {\n\n}\n' } },
  { titulo: '4. eraseMap', funciones: ['eraseMap'],
    enunciado: 'Implementa `void eraseMap(HashMap * map, char * key)`: busca el par con esa clave y lo invalida, poniendo su clave en `NULL` (`par->key = NULL`). **No elimines el par**. Disminuye `size`. Si la clave no está, no hace nada.',
    tests: [
      T('invalida «olla» (casilla 0)', B(), ['eraseMap', 'olla'], { revisarCurrent: false }),
      T('invalida «mano», que está después de una colisión', con({ 9: 'mano' }), ['eraseMap', 'mano'], { revisarCurrent: false }),
      T('invalida «mano» pasando sobre un par inválido', con({ 8: '~casa', 9: 'mano' }), ['eraseMap', 'mano'], { revisarCurrent: false }),
      T('«holo» no está: la tabla no cambia', B(), ['eraseMap', 'holo'], { revisarCurrent: false }),
    ],
    plantillas: { eraseMap: 'void eraseMap(HashMap * map, char * key) {\n\n}\n' } },
  { titulo: '5. firstMap', funciones: ['firstMap'],
    enunciado: 'Implementa `Pair * firstMap(HashMap * map)`: retorna el primer par **válido** del arreglo (de la casilla 0 en adelante) y deja `current` en su posición. Si no hay ninguno, retorna `NULL`.',
    tests: [
      T('retorna «olla» (casilla 0)', B(), ['firstMap']),
      T('salta un par inválido: retorna «case» (casilla 2)', con({ 0: '~olla' }), ['firstMap']),
      T('en una tabla vacía retorna NULL', Array(10).fill(null), ['firstMap']),
    ],
    plantillas: { firstMap: 'Pair * firstMap(HashMap * map) {\n\n}\n' } },
  { titulo: '6. nextMap', funciones: ['nextMap'],
    enunciado: 'Implementa `Pair * nextMap(HashMap * map)`: retorna el siguiente par **válido** después de la casilla `current` y actualiza `current`. Si no hay más, retorna `NULL`.',
    tests: [
      T('desde la casilla 0 retorna «case» (casilla 2)', B(), ['nextMap'], { current: 0 }),
      T('desde la casilla 7 retorna «casa» (casilla 8)', B(), ['nextMap'], { current: 7 }),
      T('salta un par inválido: desde la 2 retorna «saco» (casilla 6)', con({ 4: '~cesa' }), ['nextMap'], { current: 2 }),
      T('desde la última ocupada (8) retorna NULL', B(), ['nextMap'], { current: 8 }),
    ],
    plantillas: { nextMap: 'Pair * nextMap(HashMap * map) {\n\n}\n' } },
  { titulo: '7. enlarge', funciones: ['enlarge'],
    enunciado: 'Implementa `void enlarge(HashMap * map)`: duplica la capacidad y reubica los pares.\n\n1. Guarda el arreglo actual en una variable auxiliar (`Pair ** old_buckets = map->buckets;`).\n2. Duplica `capacity`.\n3. Asigna a `map->buckets` un arreglo nuevo con la nueva capacidad (casillas nulas).\n4. Deja `size` en 0.\n5. Inserta en el mapa los pares **válidos** del arreglo antiguo (usa `insertMap`).',
    tests: [
      T('duplica la capacidad y reubica los 6 pares', B(), ['enlarge'], { revisarCurrent: false }),
      T('los pares inválidos no se reinsertan', con({ 4: '~cesa' }), ['enlarge'], { revisarCurrent: false }),
    ],
    plantillas: { enlarge: 'void enlarge(HashMap * map) {\n\n}\n' } },
  // ---------- ejercicios extra (#74): opcionales, no cuentan en el avance del lab ----------
  { titulo: 'Extra 1. updateMap', funciones: ['updateMap'], extra: true,
    enunciado: 'Implementa `void updateMap(HashMap * map, char * key, void * value)`: si la clave ya está, **cambia su valor** por `value` (sin insertar otro par ni cambiar `size`); si no está, inserta el par. En los dos casos `current` queda en la posición del par.\n\nPuedes usar tus funciones: `searchMap` te da el par (y deja `current` en él); si retorna `NULL`, usa `insertMap`.',
    tests: [
      T('la clave está: «carro» pasa a valer 20', B(), ['updateMap', 'carro', 20]),
      T('la clave no está: inserta «gato» (hash 3)', B(), ['updateMap', 'gato', 7]),
      T('la clave está después de una colisión: «mano» (casilla 9)', con({ 9: 'mano' }), ['updateMap', 'mano', 30]),
      T('una clave invalidada no cuenta: «casa» se inserta de nuevo', con({ 8: '~casa' }), ['updateMap', 'casa', 12]),
    ],
    plantillas: { updateMap: 'void updateMap(HashMap * map, char * key, void * value) {\n\n}\n' } },
  { titulo: 'Extra 2. sizeValidos', funciones: ['sizeValidos'], extra: true,
    enunciado: 'Implementa `long sizeValidos(HashMap * map)`: retorna cuántos pares **válidos** hay, **recorriendo** el arreglo `buckets` (de 0 a `capacity - 1`), sin usar `map->size`. Una casilla cuenta si no es `NULL` y su par tiene `key != NULL`.\n\nSirve para revisar que `size` esté al día. En el último test `size` está mal a propósito: si retornas `map->size`, falla.',
    tests: [
      T('cuenta los 6 pares de la tabla', B(), ['sizeValidos'], { revisarCurrent: false }),
      T('un par inválido no cuenta', con({ 4: '~cesa' }), ['sizeValidos'], { revisarCurrent: false }),
      T('una tabla vacía tiene 0', Array(10).fill(null), ['sizeValidos'], { revisarCurrent: false }),
      T('solo pares inválidos: 0', ['~olla', null, '~case', null, null, null, null, null, null, null], ['sizeValidos'], { revisarCurrent: false }),
      T('size desactualizado (dice 0): igual hay que contar', B(), ['sizeValidos'], { revisarCurrent: false, size: 0 }),
    ],
    plantillas: { sizeValidos: 'long sizeValidos(HashMap * map) {\n   return 0;\n}\n' } },
  { titulo: 'Extra 3. contarPalabras', funciones: ['contarPalabras'], extra: true,
    enunciado: 'Implementa `void contarPalabras(HashMap * map, char * texto)`: cuenta cuántas veces aparece cada palabra del texto (separadas por espacios). Cada palabra es una clave y su valor es un `int *` con la cantidad.\n\nPara cada palabra: si ya está en el mapa (`searchMap`), suma 1 al entero de su valor (`(*(int *)par->value)++`); si no, insértala con un entero nuevo que valga 1 (`malloc(sizeof(int))`). La clave tiene que ser una **copia** de la palabra en memoria nueva (`malloc(strlen(palabra) + 1)` y `strcpy`): la palabra apunta dentro de `texto`, y ese texto deja de existir después (en los tests se borra con # al volver).\n\nPara separar las palabras puedes usar `strtok(texto, " ")` y después `strtok(NULL, " ")` (está en `string.h`; modifica el texto, y eso aquí se puede).',
    tests: [
      T('«gato perro gato»: gato 2, perro 1', Array(10).fill(null), ['contarPalabras', 'gato perro gato'], { revisarCurrent: false }),
      T('con colisión: «sol mar sol sol»', Array(10).fill(null), ['contarPalabras', 'sol mar sol sol'], { revisarCurrent: false }),
      T('una sola palabra', Array(10).fill(null), ['contarPalabras', 'yo'], { revisarCurrent: false }),
      T('un texto vacío no cambia la tabla', Array(10).fill(null), ['contarPalabras', ''], { revisarCurrent: false }),
      T('suma a lo que ya estaba: gato tenía 2', con({ 3: 'gato' }).map((k, i) => i === 3 ? 'gato' : null), ['contarPalabras', 'gato'], { revisarCurrent: false, valores: [null, null, null, 2, null, null, null, null, null, null] }),
      T('muchas palabras distintas: la tabla crece (enlarge)', Array(10).fill(null), ['contarPalabras', 'uno dos tres oso ojo rio sal mal'], { revisarCurrent: false }),
    ],
    plantillas: { contarPalabras: 'void contarPalabras(HashMap * map, char * texto) {\n\n}\n' } },
];
const ej = {
  id: 'lab3-hash',
  titulo: 'Lab 3. Tabla hash (mapa)',
  descripcion: 'Implementa un mapa con una tabla hash (direccionamiento abierto con sondeo lineal), una función a la vez en hashmap.c, y después 3 ejercicios extra opcionales. Las funciones que no escribas usan la implementación del curso, así puedes probar cada una por separado. createPair, hash e is_equal están en hashmap.h. En los dibujos, ~ es un par inválido (key NULL).',
  archivos: [{ nombre: 'hashmap.c', editable: true }, { nombre: 'hashmap.h', editable: false }, { nombre: 'ayudas.c', editable: false }],
  ocultos: ['oculto/hashmap_ref.c.enc', 'oculto/vis.c'],
  alumno: 'hashmap.c',
  referencia: 'oculto/hashmap_ref.c.enc',
  ayudas: 'ayudas.c',
  modelo: 'tabla',
  estructuras: { HashMap: { buckets: 'Pair **', size: 'long', capacity: 'long', current: 'long' }, Pair: { key: 'char *', value: 'void *' } },
  constructores: [{ nombre: 'createPair', tipo: 'Pair', params: ['char *', 'void *'] }],
  llamadas: [{ nombre: 'insertMap', params: ['HashMap *', 'char *', 'void *'] }, { nombre: 'enlarge', params: ['HashMap *'] }, { nombre: 'searchMap', params: ['HashMap *', 'char *'], retorno: 'Pair *' }],
  funciones: ['createMap', 'insertMap', 'searchMap', 'eraseMap', 'firstMap', 'nextMap', 'enlarge', 'updateMap', 'sizeValidos', 'contarPalabras'],
  visual: { archivo: 'oculto/vis.c', variable: 'map', tipo: 'HashMap', textos: true },
  solucion: 'oculto/solucion.enc',
  pasos,
};
// SOLO=1: solo imprime la salida esperada de los extra (para escribir sus descripciones)
const SOLO = process.env.SOLO; if (SOLO) { for (const p of pasos.filter(p => p.extra)) for (const t of p.tests) console.log(JSON.stringify([t.nombre, t.salida])); process.exit(0); }
writeFileSync(process.argv[2] ?? new URL('../ejercicios/lab3-hash/ejercicio.json', import.meta.url), JSON.stringify(describir(ej, 'lab3-hash'), null, 2) + '\n');
for (const p of pasos) for (const t of p.tests) console.log(p.titulo, '|', t.nombre, '|', JSON.stringify(t.salida));
