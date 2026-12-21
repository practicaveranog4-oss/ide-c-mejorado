// Genera ejercicios/lab5-grafo/ejercicio.json: los pasos y los tests (la salida esperada se calcula
// simulando la referencia; después se valida con: node herramientas/probar-nativo.mjs ejercicios/lab5-grafo).
// Es el Lab5_graph del curso (rilianx/Lab5_graph): grafo dirigido con listas de adyacencia, sobre el
// mapa y la lista del curso. Uso: node herramientas/generar-lab5.mjs
import { writeFileSync } from 'node:fs';
import { describir } from './describir.mjs';

// Un grafo: sus nodos en orden de inserción, cada uno con sus aristas [destino, peso].
// El de las rutas de vuelo del test.c del curso:
const RUTAS = [
  ['Santiago', [['Lima', 230], ['Bogota', 350]]],
  ['Lima', [['Bogota', 180], ['Miami', 340]]],
  ['Bogota', [['Miami', 210]]],
  ['Miami', [['Nueva York', 180]]],
  ['Nueva York', []],
];
const copia = g => g == null ? null : g.map(([n, as]) => [n, as.map(a => [...a])]);

// simulación de la referencia
const buscar = (g, l) => g.find(([n]) => n === l);
// (con un argumento NULL, o el grafo NULL, como en el curso: no hace nada y retorna NULL o -1)
const F = {
  createGraph: () => ({ grafo: [] }),
  addNode: (g, l) => { if (g && l != null && !buscar(g, l)) g.push([l, []]); },
  addEdge: (g, s, d, w) => { if (!g || s == null || d == null) return; const n = buscar(g, s); if (n) n[1].push([d, w]); },
  getEdges: (g, l) => ({ r: g && l != null ? buscar(g, l)?.[1].map(a => [...a]) ?? null : null }),
  getWeight: (g, a, b) => ({ r: g && a != null && b != null ? buscar(g, a)?.[1].find(([d]) => d === b)?.[1] ?? -1 : -1 }),
  getAdjacentLabels: (g, l) => ({ r: g && l != null ? buscar(g, l)?.[1].map(([d]) => d) ?? null : null }),
};
// una llamada con el grafo NULL: [f, ...args, SIN_GRAFO]
const SIN_GRAFO = { grafo: null };

// Un test: el grafo de entrada (null: lo crea createGraph), las llamadas y la salida calculada.
function T(nombre, grafo, ...llamadas) {
  let g = copia(grafo);
  const retornos = [];
  for (const [f, ...todos] of llamadas) {
    const sinGrafo = todos.some(a => a && typeof a === 'object'), args = todos.filter(a => !(a && typeof a === 'object'));
    const r = F[f](sinGrafo ? null : g, ...args);
    if (r?.grafo) g = r.grafo;
    if (r && 'r' in r) retornos.push(r.r);
  }
  const salida = { grafo: g };
  if (retornos.length) salida.retornos = retornos;
  return { nombre, entrada: { grafo: copia(grafo) }, llamadas, salida };
}

const pasos = [
  { titulo: '1. createGraph', funciones: ['createGraph'],
    enunciado: 'Implementa `Graph* createGraph()`: crea y retorna un **grafo vacío**.\n\n1. Reserva memoria para la estructura `Graph` (`malloc(sizeof(Graph))`).\n2. Inicializa su mapa interno `adjacencyMap` con el constructor del mapa: `map_create(is_equal_string)` (las claves son los nombres de los nodos, que son textos).\n3. Retorna el grafo.\n\n`struct Graph` e `is_equal_string` están al comienzo de `graph.c`: no los borres.',
    plantillas: { createGraph: 'Graph* createGraph() {\n    return NULL;\n}\n' },
    tests: [
      T('crea un grafo vacío', null, ['createGraph']),
      T('el mapa queda listo para usar: se le puede agregar un nodo', null, ['createGraph'], ['addNode', 'Santiago']),
    ] },
  { titulo: '2. addNode', funciones: ['addNode'],
    enunciado: 'Implementa `void addNode(Graph* g, const char* label)`: agrega un **nodo** (vértice) al grafo.\n\n- Primero revisa si el nodo ya existe en `g->adjacencyMap` (`map_search`). Si existe, no hace nada.\n- Si no existe, crea una **copia** del texto `label` (`malloc(strlen(label) + 1)` y `strcpy`), una **lista vacía** para sus aristas (`list_create()`) e inserta el par (copia, lista) en el mapa (`map_insert`).\n\nLa copia es necesaria: el `label` que recibes puede dejar de existir después (en los tests se borra con # al volver).\n\nSi `g` o `label` es `NULL`, no hace nada: eso revisa la primera línea, que ya viene escrita (no la borres).',
    plantillas: { addNode: 'void addNode(Graph* g, const char* label) {\n    if (!g || !label) return;\n\n}\n' },
    tests: [
      T('agrega Santiago a un grafo vacío', [], ['addNode', 'Santiago']),
      T('el segundo nodo queda después del primero', [['Santiago', []]], ['addNode', 'Lima']),
      T('un nodo repetido no cambia nada (ni sus aristas)', [['Santiago', [['Lima', 230]]], ['Lima', []]], ['addNode', 'Santiago']),
      T('varios seguidos, con uno repetido', [], ['addNode', 'Lima'], ['addNode', 'Bogota'], ['addNode', 'Lima']),
      T('un nombre con espacio: «Nueva York»', [['Miami', []]], ['addNode', 'Nueva York']),
      T('con NULL no hace nada (ni se cae)', [['Santiago', []]], ['addNode', null], ['addNode', 'Lima', SIN_GRAFO]),
    ] },
  { titulo: '3. addEdge', funciones: ['addEdge'],
    enunciado: 'Implementa `void addEdge(Graph* g, const char* src, const char* dest, int weight)`: agrega una **arista dirigida** de `src` a `dest` con peso `weight`.\n\n- Busca en el mapa la lista de aristas de `src` (`map_search`: el valor del par es esa lista). Si `src` no existe, termina.\n- Reserva memoria para un `Edge` nuevo; asígnale `weight` y una **copia** de `dest` en `target`.\n- Agrégalo al **final** de la lista de aristas de `src` (`list_pushBack`).\n\nComo en el curso, no se revisa que `dest` sea un nodo del grafo. Si `g`, `src` o `dest` es `NULL`, no hace nada (la primera línea, que ya viene escrita).',
    plantillas: { addEdge: 'void addEdge(Graph* g, const char* src, const char* dest, int weight) {\n    if (!g || !src || !dest) return;\n\n}\n' },
    tests: [
      T('agrega la ruta Santiago → Lima (230)', [['Santiago', []], ['Lima', []]], ['addEdge', 'Santiago', 'Lima', 230]),
      T('dos rutas desde Santiago, en orden', [['Santiago', []], ['Lima', []], ['Bogota', []]], ['addEdge', 'Santiago', 'Lima', 230], ['addEdge', 'Santiago', 'Bogota', 350]),
      T('el origen no existe: no hace nada', [['Santiago', []]], ['addEdge', 'Quito', 'Santiago', 400]),
      T('el destino no es un nodo: igual se agrega', [['Santiago', []]], ['addEdge', 'Santiago', 'Quito', 400]),
      T('agrega al final de una lista con aristas', RUTAS, ['addEdge', 'Miami', 'Santiago', 500]),
      T('con NULL no hace nada (ni se cae)', [['Santiago', [['Lima', 230]]], ['Lima', []]],
        ['addEdge', null, 'Lima', 100], ['addEdge', 'Santiago', null, 100], ['addEdge', 'Santiago', 'Lima', 100, SIN_GRAFO]),
    ] },
  { titulo: '4. getEdges', funciones: ['getEdges'],
    enunciado: 'Implementa `List* getEdges(Graph* g, const char* label)`: busca el nodo `label` en el mapa y retorna su **lista de aristas** (los `Edge *` que salen de él). Si el nodo no existe, retorna `NULL`.\n\nRetorna la misma lista que está en el mapa (no una copia). Si `g` o `label` es `NULL`, retorna `NULL` (la primera línea, que ya viene escrita).',
    plantillas: { getEdges: 'List* getEdges(Graph* g, const char* label) {\n    if (!g || !label) return NULL;\n\n    return NULL;\n}\n' },
    tests: [
      T('las rutas que salen de Santiago', RUTAS, ['getEdges', 'Santiago']),
      T('las rutas que salen de Lima', RUTAS, ['getEdges', 'Lima']),
      T('un nodo sin aristas: lista vacía (no NULL)', RUTAS, ['getEdges', 'Nueva York']),
      T('un nodo que no existe: NULL', RUTAS, ['getEdges', 'Quito']),
      T('con NULL retorna NULL (sin caerse)', RUTAS, ['getEdges', null], ['getEdges', 'Santiago', SIN_GRAFO]),
    ] },
  { titulo: '5. getWeight', funciones: ['getWeight'],
    enunciado: 'Implementa `int getWeight(Graph* g, const char* label1, const char* label2)`: retorna el **peso** de la arista de `label1` a `label2`.\n\n- Obtén la lista de aristas de `label1` (puedes usar tu `getEdges`).\n- Recórrela (`list_first`, `list_next`) y compara el `target` de cada arista con `label2` (`strcmp(...) == 0`).\n- Si coinciden, retorna su `weight`. Si el origen no existe o la lista se termina sin encontrarlo, retorna `-1`.\n\nEl grafo es **dirigido**: que exista A → B no significa que exista B → A. Si `g` o algún texto es `NULL`, retorna `-1` (la primera línea, que ya viene escrita).',
    plantillas: { getWeight: 'int getWeight(Graph* g, const char* label1, const char* label2) {\n    if (!g || !label1 || !label2) return -1;\n\n    // Si no existe el origen o terminamos de iterar sin encontrar el destino\n    return -1;\n}\n' },
    tests: [
      T('Lima → Miami pesa 340', RUTAS, ['getWeight', 'Lima', 'Miami']),
      T('la segunda arista: Santiago → Bogota pesa 350', RUTAS, ['getWeight', 'Santiago', 'Bogota']),
      T('no hay ruta directa Santiago → Nueva York: -1', RUTAS, ['getWeight', 'Santiago', 'Nueva York']),
      T('es dirigido: Miami → Lima no existe (-1)', RUTAS, ['getWeight', 'Miami', 'Lima']),
      T('el origen no existe: -1', RUTAS, ['getWeight', 'Quito', 'Lima']),
      T('con NULL retorna -1 (sin caerse)', RUTAS, ['getWeight', 'Santiago', null], ['getWeight', null, 'Lima'], ['getWeight', 'Lima', 'Miami', SIN_GRAFO]),
      T('las rutas del curso, de principio a fin', null, ['createGraph'],
        ['addNode', 'Santiago'], ['addNode', 'Lima'], ['addNode', 'Bogota'], ['addNode', 'Miami'], ['addNode', 'Nueva York'],
        ['addEdge', 'Santiago', 'Lima', 230], ['addEdge', 'Santiago', 'Bogota', 350], ['addEdge', 'Lima', 'Bogota', 180],
        ['addEdge', 'Lima', 'Miami', 340], ['addEdge', 'Bogota', 'Miami', 210], ['addEdge', 'Miami', 'Nueva York', 180],
        ['getEdges', 'Santiago'], ['getWeight', 'Lima', 'Miami'], ['getWeight', 'Santiago', 'Nueva York']),
    ] },
  { titulo: '6. getAdjacentLabels', funciones: ['getAdjacentLabels'],
    enunciado: 'Implementa `List* getAdjacentLabels(Graph* g, const char* label)`: retorna una **lista nueva** con solo los **nombres** (los `char *`) de los nodos adyacentes a `label`, en el orden de sus aristas.\n\n- Obtén la lista de aristas de `label`. Si el nodo no existe, retorna `NULL`.\n- Crea una lista nueva (`list_create()`).\n- Recorre las aristas y agrega a la lista nueva solo el campo `target` de cada una (no el `Edge *`).\n- Retorna la lista nueva. La lista de aristas del nodo no cambia.\n\nSi `g` o `label` es `NULL`, retorna `NULL` (la primera línea, que ya viene escrita).',
    plantillas: { getAdjacentLabels: '// Retorna una nueva List* que contiene elementos de tipo char* (las etiquetas)\nList* getAdjacentLabels(Graph* g, const char* label) {\n    if (!g || !label) return NULL;\n\n    return NULL;\n}\n' },
    tests: [
      T('los vecinos de Santiago: Lima y Bogota', RUTAS, ['getAdjacentLabels', 'Santiago']),
      T('los vecinos de Lima, en el orden de sus aristas', RUTAS, ['getAdjacentLabels', 'Lima']),
      T('un nodo sin aristas: lista vacía', RUTAS, ['getAdjacentLabels', 'Nueva York']),
      T('un nodo que no existe: NULL', RUTAS, ['getAdjacentLabels', 'Quito']),
      T('con NULL retorna NULL (sin caerse)', RUTAS, ['getAdjacentLabels', null], ['getAdjacentLabels', 'Santiago', SIN_GRAFO]),
    ] },
];

const ej = {
  id: 'lab5-grafo',
  titulo: 'Lab 5. Grafo',
  descripcion: 'Implementa un grafo dirigido con listas de adyacencia, una función a la vez en graph.c. El grafo es un mapa: la clave es el nombre de cada nodo y el valor, su lista de aristas (Edge *, con destino y peso). Usa el mapa y la lista del curso solo con sus operaciones (map.h y list.h). Las funciones que no escribas usan la implementación del curso, así puedes probar cada una por separado.',
  archivos: [{ nombre: 'graph.c', editable: true }, { nombre: 'graph.h', editable: false }, { nombre: 'map.h', editable: false }, { nombre: 'list.h', editable: false },
    { nombre: 'map.c', editable: false }, { nombre: 'list.c', editable: false }, { nombre: 'ayudas.c', editable: false }],
  ocultos: ['oculto/graph_ref.c.enc', 'oculto/vis.c'],
  alumno: 'graph.c',
  referencia: 'oculto/graph_ref.c.enc',
  compilar: ['list.c', 'map.c'],
  ayudas: 'ayudas.c',
  modelo: 'grafo',
  estructuras: { Graph: { adjacencyMap: 'Map *' }, Edge: { target: 'char *', weight: 'int' }, MapPair: { key: 'void *', value: 'void *' } },
  constructores: [],
  llamadas: [
    { nombre: 'map_create', params: ['funcion'], retorno: 'Map *' },
    { nombre: 'map_search', params: ['Map *', 'void *'], retorno: 'MapPair *' },
    { nombre: 'map_insert', params: ['Map *', 'void *', 'void *'] },
    { nombre: 'list_create', params: [], retorno: 'List *' },
    { nombre: 'list_pushBack', params: ['List *', 'void *'] },
    { nombre: 'list_first', params: ['List *'], retorno: 'void *' },
    { nombre: 'list_next', params: ['List *'], retorno: 'void *' },
    { nombre: 'list_size', params: ['List *'], retorno: 'int' },
    { nombre: 'getEdges', params: ['Graph *', 'char *'], retorno: 'List *' },
  ],
  funciones: ['createGraph', 'addNode', 'addEdge', 'getEdges', 'getWeight', 'getAdjacentLabels'],
  // 👁 Ver: el grafo clásico (cada nodo en su lugar fijo, como un mapa) y sus listas de adyacencia en un desplegable.
  // clases: Edge * se vuelca como nodo (0); MapPair * (5) y List * (6) con su propio código.
  visual: { archivo: 'oculto/vis.c', variable: 'g', tipo: 'Graph', textos: true, clases: { MapPair: 5, List: 6 },
    posiciones: { Santiago: [80, 270], Lima: [190, 140], Quito: [310, 50], Bogota: [330, 225], Miami: [480, 110], 'Nueva York': [610, 40] } },
  comandos: [
    { cat: 'Memoria', texto: 'Graph * ⟨=g|grafo⟩ = (Graph *)malloc(sizeof(Graph));' },
    { cat: 'Memoria', texto: 'Edge * ⟨=e|arista⟩ = (Edge *)malloc(sizeof(Edge));' },
    { cat: 'Memoria', texto: 'char * ⟨=copia|nombre⟩ = (char *)malloc(strlen(⟨char *⟩) + 1);' },
    { cat: 'Memoria', texto: 'strcpy(⟨char *⟩, ⟨char *⟩);' },
    { cat: 'Mapa', texto: '⟨Map *⟩ = map_create(is_equal_string);' },
    { cat: 'Mapa', texto: 'MapPair * ⟨=par|pair⟩ = map_search(⟨Map *⟩, (void *)⟨char *⟩);' },
    { cat: 'Mapa', texto: 'map_insert(⟨Map *⟩, ⟨char *⟩, ⟨*⟩);' },
    { cat: 'Mapa', texto: 'List * ⟨=aristas|edges⟩ = (List *)⟨MapPair *⟩->value;' },
    { cat: 'Lista', texto: 'List * ⟨=lista|labels⟩ = list_create();' },
    { cat: 'Lista', texto: 'list_pushBack(⟨List *⟩, ⟨*⟩);' },
    { cat: 'Lista', texto: 'Edge * ⟨=e|arista⟩ = (Edge *)list_first(⟨List *⟩);' },
    { cat: 'Lista', texto: '⟨Edge *⟩ = (Edge *)list_next(⟨List *⟩);' },
    { cat: 'Lista', texto: 'for (Edge * e = (Edge *)list_first(⟨List *⟩); e != NULL; e = (Edge *)list_next(⟨List *⟩)) {', bloque: true },
    { cat: 'Control', texto: 'if (strcmp(⟨char *⟩, ⟨char *⟩) == 0) {', bloque: true },
    { cat: 'Control', texto: 'if (⟨*⟩ == NULL) return;' },
    { cat: 'Retorno', texto: 'return (List *)⟨MapPair *⟩->value;' },
  ],
  solucion: 'oculto/solucion.enc',
  pasos,
};
writeFileSync(process.argv[2] ?? new URL('../ejercicios/lab5-grafo/ejercicio.json', import.meta.url), JSON.stringify(describir(ej, 'lab5-grafo'), null, 2) + '\n');
for (const p of pasos) for (const t of p.tests) console.log(p.titulo, '|', t.nombre, '|', JSON.stringify(t.salida));
