// Genera ejercicios/lab1-tda/ejercicio.json: los pasos y los tests del Lab 1 (uso de listas y pilas,
// como Lab1_UsoDeListas del curso). La salida esperada se calcula aquí, simulando las operaciones
// de arraylist.c; después se valida con: node herramientas/probar-nativo.mjs ejercicios/lab1-tda
// Uso: node herramientas/generar-lab1.mjs
import { writeFileSync } from 'node:fs';
import { describir } from './describir.mjs';

// ---------- simulación de la solución sobre arreglos de enteros ----------
const balanceados = s => {
  const p = [], par = { ')': '(', ']': '[', '}': '{' };
  for (const c of s) {
    if ('([{'.includes(c)) p.push(c);
    else if (c in par) { if (p.pop() !== par[c]) return 0; }
  }
  return p.length ? 0 : 1;
};

// T(nombre, entrada, llamada, salida): la salida se calcula según la función
function T(nombre, entrada, llamada) {
  const [f, x] = llamada, e = entrada, salida = {};
  if (f === 'crea_lista') Object.assign(salida, { lista: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], punterosDistintos: true });
  if (f === 'sumaLista') Object.assign(salida, { retornos: [e.lista.reduce((a, b) => a + b, 0)], lista: e.lista });
  if (f === 'eliminaElementos') salida.lista = e.lista.filter(v => v !== x);
  if (f === 'copia_pila') Object.assign(salida, { pilas: { P1: e.pilas.P1, P2: e.pilas.P1 }, punteros: { P1: 'P1', P2: 'P1' } });
  if (f === 'parentesisBalanceados') salida.retornos = [balanceados(e.cadena)];
  return { nombre, entrada, llamadas: [llamada], salida };
}

const pasos = [
  { titulo: '1. crea_lista', funciones: ['crea_lista'],
    enunciado: 'Implementa `List * crea_lista()`: crea una lista con `create_list()` y agrega **punteros** a los enteros del 1 al 10, en ese orden.\n\nLa lista almacena punteros (`void *`): para cada elemento reserva memoria (`int * dato = (int *)malloc(sizeof(int));`), guarda el número (`*dato = i;`) y agrégalo con `pushBack`. Al final retorna la lista.\n\nUsa la lista **solo** con sus operaciones (mira `arraylist.h`).',
    plantillas: { crea_lista: 'List* crea_lista() {\n   List* L = create_list();\n   return L;\n}\n' },
    tests: [
      T('crea una lista con los punteros a 1, 2, …, 10', {}, ['crea_lista']),
    ] },
  { titulo: '2. sumaLista', funciones: ['sumaLista'],
    enunciado: 'Implementa `int sumaLista(List * L)`: recibe una lista de punteros a enteros (`int *`) y retorna la suma de sus elementos.\n\nRecorre la lista con `first` y `next` (retornan `NULL` cuando no hay más elementos). Cada dato es un `void *`: conviértelo con `(int *)` y lee el número con `*`.',
    plantillas: { sumaLista: 'int sumaLista(List *L) {\n   return 0;\n}\n' },
    tests: [
      T('suma 1 + 2 + 3', { lista: [1, 2, 3] }, ['sumaLista']),
      T('una lista vacía suma 0', { lista: [] }, ['sumaLista']),
      T('un solo elemento', { lista: [7] }, ['sumaLista']),
      T('con negativos y ceros', { lista: [5, -2, 0, 4, -1] }, ['sumaLista']),
      T('del 1 al 10 suma 55', { lista: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, ['sumaLista']),
    ] },
  { titulo: '3. eliminaElementos', funciones: ['eliminaElementos'],
    enunciado: 'Implementa `void eliminaElementos(List * L, int elem)`: recibe una lista de punteros a enteros y elimina **todos** los elementos iguales a `elem`.\n\nRecorre la lista con `first` y `next`, y elimina con `popCurrent`. Ojo: en esta lista, `popCurrent` deja `current` en el elemento **anterior** al eliminado, así que el siguiente `next` llega al que venía después (mira `arraylist.c`).',
    plantillas: { eliminaElementos: 'void eliminaElementos(List*L, int elem){\n\n}\n' },
    tests: [
      T('elimina los 3 de [3, 1, 3, 2]', { lista: [3, 1, 3, 2] }, ['eliminaElementos', 3]),
      T('repetidos seguidos: elimina los 2 de [1, 2, 2, 3]', { lista: [1, 2, 2, 3] }, ['eliminaElementos', 2]),
      T('al comienzo y al final: elimina los 5 de [5, 5, 1, 5, 5]', { lista: [5, 5, 1, 5, 5] }, ['eliminaElementos', 5]),
      T('todos iguales: la lista queda vacía', { lista: [4, 4, 4] }, ['eliminaElementos', 4]),
      T('si no está, la lista no cambia', { lista: [1, 2, 3] }, ['eliminaElementos', 9]),
      T('lista vacía', { lista: [] }, ['eliminaElementos', 1]),
    ] },
  { titulo: '4. copia_pila', funciones: ['copia_pila'],
    enunciado: 'Implementa `void copia_pila(Stack * P1, Stack * P2)`: copia los punteros de la pila `P1` en la pila `P2` (vacía). Las dos pilas deben quedar **en el mismo orden**, con los **mismos punteros** (no copies los enteros), y `P1` debe quedar como estaba.\n\nUsa solo `push`, `pop` y `top` (mira `stack.h`). Se recomienda una **pila auxiliar** (`create_stack()`): si pasas los elementos de una pila a otra, quedan al revés.',
    plantillas: { copia_pila: 'void copia_pila(Stack* P1, Stack* P2) {\n\n}\n' },
    tests: [
      T('copia [3, 2, 1] (tope 3) en el mismo orden', { pilas: { P1: [3, 2, 1], P2: [] } }, ['copia_pila']),
      T('con repetidos', { pilas: { P1: [4, 4, 1, 9, 2], P2: [] } }, ['copia_pila']),
      T('un solo elemento', { pilas: { P1: [7], P2: [] } }, ['copia_pila']),
      T('P1 vacía: las dos quedan vacías', { pilas: { P1: [], P2: [] } }, ['copia_pila']),
    ] },
  { titulo: '5. parentesisBalanceados', funciones: ['parentesisBalanceados'],
    enunciado: 'Implementa `int parentesisBalanceados(char * cadena)`: retorna 1 si los paréntesis `()`, corchetes `[]` y llaves `{}` de la cadena están balanceados, y 0 si no. Están balanceados si cada uno que se abre se cierra con el de su tipo, en el orden inverso al que se abrió: `([{}])` sí, `([)]` no. Los demás caracteres no importan.\n\nUsa una pila:\n1. Recorre la cadena; si es de apertura, apílalo.\n2. Si es de cierre: si la pila está vacía o su tope no es el de apertura que corresponde, no está balanceada; si corresponde, sácalo de la pila.\n3. Al terminar, está balanceada solo si la pila quedó vacía.\n\nLa pila guarda punteros: para apilar un carácter, reserva memoria para él (`char * c = (char *)malloc(sizeof(char));`).',
    plantillas: { parentesisBalanceados: 'int parentesisBalanceados(char *cadena) {\n   return 0;\n}\n' },
    tests: [
      T('((())) está balanceada', { cadena: '((()))' }, ['parentesisBalanceados']),
      T('((()) no: falta cerrar uno', { cadena: '((())' }, ['parentesisBalanceados']),
      T('{([])} está balanceada', { cadena: '{([])}' }, ['parentesisBalanceados']),
      T('{[}] no: se cierran en otro orden', { cadena: '{[}]' }, ['parentesisBalanceados']),
      T('([)] no: el tipo no corresponde', { cadena: '([)]' }, ['parentesisBalanceados']),
      T(')( no: se cierra antes de abrir', { cadena: ')(' }, ['parentesisBalanceados']),
      T('()) no: sobra uno que cierra', { cadena: '())' }, ['parentesisBalanceados']),
      T('[ no: queda uno abierto', { cadena: '[' }, ['parentesisBalanceados']),
      T('la cadena vacía está balanceada', { cadena: '' }, ['parentesisBalanceados']),
      T('con otros caracteres: a(b[c]d)e', { cadena: 'a(b[c]d)e' }, ['parentesisBalanceados']),
    ] },
];

const ej = {
  id: 'lab1-tda',
  titulo: 'Lab 1. Uso de listas y pilas',
  descripcion: 'Usa una lista y una pila (no las implementas: ya están en arraylist.c y stack.h) para resolver 5 ejercicios en exercises.c, uno a la vez. Usa cada TDA solo con sus operaciones. Las funciones que no escribas usan la solución del curso, así puedes probar cada una por separado.',
  archivos: [
    { nombre: 'exercises.c', editable: true }, { nombre: 'arraylist.h', editable: false }, { nombre: 'stack.h', editable: false },
    { nombre: 'arraylist.c', editable: false }, { nombre: 'ayudas.c', editable: false },
  ],
  ocultos: ['oculto/exercises_ref.c.enc', 'oculto/vis.c'],
  alumno: 'exercises.c',
  referencia: 'oculto/exercises_ref.c.enc',
  compilar: ['arraylist.c'],
  ayudas: 'ayudas.c',
  modelo: 'arreglo',
  // DataArcade (#/pilas-colas tiene pilas; #/listas, la lista): parentesisBalanceados es su nivel 3;
  // las demás van a la práctica de su TDA
  dataarcade: 'https://practicaveranog4-oss.github.io/DataArcade/#/pilas-colas',
  dataarcadeFunciones: {
    crea_lista: 'https://practicaveranog4-oss.github.io/DataArcade/#/listas',
    sumaLista: 'https://practicaveranog4-oss.github.io/DataArcade/#/listas',
    eliminaElementos: 'https://practicaveranog4-oss.github.io/DataArcade/#/listas',
    parentesisBalanceados: 'https://practicaveranog4-oss.github.io/DataArcade/#/pilas-colas?nivel=3',
  },
  // sin variable: el test nombra sus listas y pilas con nombrar(); en las funciones del estudiante se vuelcan
  // List * (8), Stack * (5), int * (6) y char * (7) con su nombre (ver oculto/vis.c)
  visual: { archivo: 'oculto/vis.c', variable: null, tipo: 'List', clases: { List: 8, Stack: 5, int: 6, char: 7 } },
  funciones: ['crea_lista', 'sumaLista', 'eliminaElementos', 'copia_pila', 'parentesisBalanceados'],
  solucion: 'oculto/solucion.enc',   // modo profesor (?profesor): la solución con comentarios, cifrada con la contraseña del profesor
  // asistente: las operaciones del TDA (arraylist.h y stack.h) y lo que piden los ejercicios.
  // ⟨tipo⟩ es un hueco de ese tipo; ⟨*⟩, cualquier puntero; ⟨=a|b⟩, un nombre nuevo (ver js/asistente.js)
  comandos: [
    // la lista
    { cat: 'Lista', texto: 'List * ⟨=L|lista|aux⟩ = create_list();' },
    { cat: 'Lista', texto: 'int * ⟨=dato|d⟩ = (int *)first(⟨List *⟩);' },
    { cat: 'Lista', texto: '⟨int *⟩ = (int *)first(⟨List *⟩);' },
    { cat: 'Lista', texto: '⟨int *⟩ = (int *)next(⟨List *⟩);' },
    { cat: 'Lista', texto: 'pushBack(⟨List *⟩, ⟨*⟩);' },
    { cat: 'Lista', texto: 'pushFront(⟨List *⟩, ⟨*⟩);' },
    { cat: 'Lista', texto: 'pushCurrent(⟨List *⟩, ⟨*⟩);' },
    { cat: 'Lista', texto: 'popCurrent(⟨List *⟩);' },
    { cat: 'Lista', texto: 'popFront(⟨List *⟩);' },
    { cat: 'Lista', texto: 'popBack(⟨List *⟩);' },
    { cat: 'Lista', texto: 'int ⟨=n|tam⟩ = get_size(⟨List *⟩);' },
    // la pila
    { cat: 'Pila', texto: 'Stack * ⟨=aux|P|pila⟩ = create_stack();' },
    { cat: 'Pila', texto: 'push(⟨Stack *⟩, ⟨*⟩);' },
    { cat: 'Pila', texto: 'void * ⟨=dato|d⟩ = pop(⟨Stack *⟩);' },
    { cat: 'Pila', texto: 'void * ⟨=dato|d⟩ = top(⟨Stack *⟩);' },
    { cat: 'Pila', texto: 'char * ⟨=tope|t⟩ = (char *)pop(⟨Stack *⟩);' },
    { cat: 'Pila', texto: 'while ((⟨*⟩ = pop(⟨Stack *⟩)) != NULL) {', bloque: true },
    // memoria y enteros
    { cat: 'Memoria', texto: 'int * ⟨=dato|d⟩ = (int *)malloc(sizeof(int));' },
    { cat: 'Memoria', texto: 'char * ⟨=abre|c⟩ = (char *)malloc(sizeof(char));' },
    { cat: 'Variables', texto: 'int ⟨=suma|cont⟩ = 0;' },
    { cat: 'Variables', texto: 'void * ⟨=dato|d⟩ = NULL;' },
    { cat: 'Variables', texto: 'char ⟨=c⟩ = ⟨char *⟩[i];' },
    { cat: 'Asignar', texto: '*⟨int *⟩ = ⟨int⟩;', etiqueta: '*_ = _; (int)' },
    { cat: 'Asignar', texto: '*⟨char *⟩ = ⟨char⟩;', etiqueta: '*_ = _; (char)' },
    { cat: 'Asignar', texto: '⟨int⟩ += *⟨int *⟩;' },
    // control
    { cat: 'Control', texto: 'for (int i = 1; i <= 10; i++) {', bloque: true },
    { cat: 'Control', texto: 'for (int i = 0; ⟨char *⟩[i] != \'\\0\'; i++) {', bloque: true },
    { cat: 'Control', texto: 'while (⟨*⟩ != NULL) {', bloque: true },
    { cat: 'Control', texto: 'if (*⟨int *⟩ == ⟨int⟩) {', bloque: true },
    { cat: 'Control', texto: "if (c == '(' || c == '[' || c == '{') {", bloque: true },
    { cat: 'Control', texto: "else if (c == ')' || c == ']' || c == '}') {", bloque: true },
    { cat: 'Control', texto: 'if (⟨*⟩ == NULL) return ⟨int⟩;' },
    { cat: 'Control', texto: "if (c == ')' && *⟨char *⟩ != '(') return 0;" },
    { cat: 'Control', texto: "if (c == ']' && *⟨char *⟩ != '[') return 0;" },
    { cat: 'Control', texto: "if (c == '}' && *⟨char *⟩ != '{') return 0;" },
    { cat: 'Retorno', texto: 'return top(⟨Stack *⟩) == NULL;' },
  ],
  pasos,
};
writeFileSync(process.argv[2] ?? new URL('../ejercicios/lab1-tda/ejercicio.json', import.meta.url), JSON.stringify(describir(ej, 'lab1-tda'), null, 2) + '\n');
for (const p of pasos) for (const t of p.tests) console.log(p.titulo, '|', t.nombre, '|', JSON.stringify(t.salida));
