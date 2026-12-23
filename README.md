# IDE C · Estructuras de Datos

Un IDE en el navegador para hacer los labs del curso: archivos `.h`/`.c`, un asistente para armar el código eligiendo piezas y tests con salida esperada vs. obtenida. No necesita servidor: el código C se compila y ejecuta dentro del navegador con [xcc-wasm](https://www.npmjs.com/package/@basthon/xcc-wasm) (el compilador [xcc](https://github.com/tyfkda/xcc) compilado a WebAssembly).

## Cómo funciona un ejercicio

- La app trae la **implementación completa** de la estructura, oculta (`oculto/list_ref.c.enc`, cifrada).
- El estudiante escribe **una función a la vez** en `list.c`. Cada función que define reemplaza a la del curso; las que no escribió usan la referencia. Así cada función se prueba por separado.
- Los **tests usan solo la interfaz** (`list.h`): cada test es un trozo de C que llama a la interfaz e imprime algo, y se compara su salida con la esperada.
- **▶ Probar <función>** compila `list.c` + la referencia y corre los tests de la función elegida; **▶▶ Probar todas**, los de todas las funciones que el estudiante ya escribió.
- **Asistente de comandos** (bajo el editor, como en Puntero C): se elige la función que se implementa y se arman líneas eligiendo piezas: declarar variables, reservar memoria (`malloc`, `createNode`), asignar campos, `if`/`else`/`while`, `return`. Las piezas son las variables y campos que existen en ese punto y del tipo que corresponde (`list->head`, `nuevo->next`…). También se puede escribir con el teclado.
- Las columnas cambian de ancho arrastrando los divisores (doble clic: ocultar/mostrar).

Errores que la app explica: no compila (con enlace a la línea), desreferencia de `NULL`, índice fuera de un arreglo, división por cero, recursión infinita y ciclos infinitos (se detienen a los 4 s).

## Estructura

```
index.html
favicon.svg        el logo «Puntero» (#69): pestaña del navegador; apple-touch-icon.png (180 px) para la pantalla de inicio del celular
css/ide.css
js/main.js         interfaz: ejercicio, pasos y tests
js/asistente.js    comandos para armar líneas (plantillas con huecos y piezas según el tipo)
js/divisores.js    columnas de ancho ajustable
js/editor.js       editor con pestañas de archivo (CodeMirror 5)
js/proyecto.js     lógica pura: funciones y variables del archivo, armar el programa, comparar salidas
js/tests.js        correr los tests y mostrar esperado vs. obtenido
js/modelos.js      lo que depende de la estructura del ejercicio (lista o tabla hash): dibujo, entrada/salida de los tests, comparación, diagnóstico
js/visual.js       dibujo de una lista doble (Lab 2)
js/tabla.js        tests declarativos y dibujo de una tabla hash (Lab 3)
js/arbol.js        tests declarativos y dibujo de un árbol binario de búsqueda (Lab 4)
js/arreglo.js      tests y dibujo de listas sobre arreglo y pilas (Lab 1)
js/cifrado.js      descifrar la referencia y la solución (AES-GCM)
js/mensajes.js     mensajes del compilador en castellano (y mensajes-xcc.js, generados)
js/runner.js       habla con el worker y lo reinicia si algo se cuelga
js/worker.js       compila y ejecuta con xcc-wasm (en un Web Worker)
js/ejercicios.js   carga los ejercicios y guarda lo del estudiante (localStorage)
ejercicios/        un directorio por lab
vendor/            xcc-wasm y CodeMirror (MIT) y las letras Inter y JetBrains Mono (OFL), para no depender de un CDN
herramientas/      validar con gcc, cifrar, generar los tests (Labs 1, 3 y 4), servir, versión, prueba de humo
.github/workflows/ la prueba de humo en cada PR
```

Son módulos ES nativos, sin paso de compilación: la carpeta se publica tal cual.

## Agregar un lab

1. Crear `ejercicios/<id>/` con:
   - los archivos visibles (por ejemplo `list.h` con la interfaz y los structs, y `list.c` casi vacío);
   - `oculto/<ref>.c`: la implementación completa, con cada función de la interfaz entre `#ifndef ALUMNO_<funcion>` … `#endif`;
   - `oculto/ayudas.c` (opcional): funciones para los tests, que usan solo la interfaz;
   - `ejercicio.json`: archivos (cuáles se pueden editar), funciones de la interfaz, `estructuras` (los campos de cada struct y su tipo, para las piezas del asistente), `constructores` (como `createNode`) y pasos. Cada paso tiene su enunciado, la plantilla de cada función y sus tests (`nombre`, `codigo`, `esperado`). Opcional: `migrar`, pares [antes, después] que se reemplazan en lo que el estudiante tiene guardado (por ejemplo, si cambia el nombre de un .h).
   - `modelo` (opcional): `"tabla"` para una tabla hash, `"arbol"` para un árbol binario de búsqueda, `"arreglo"` para los labs que **usan** una lista sobre arreglo y una pila (Lab 1); si no, es una lista. `compilar` (opcional): archivos visibles que también se compilan (en el Lab 1, `arraylist.c`, el TDA que el estudiante usa). Sin `visual`, el lab no tiene 👁 Ver y en el celular los tests van en su propia pestaña. Sin `solucion`, no tiene modo profesor. Con `visual.textos` se muestran también las variables `char *`. Los campos de `estructuras` pueden ser `"Node"` (puntero, forma corta), `"Pair **"`, `"long"`, `"char *"`…; con campos enteros o arreglos el asistente agrega plantillas para índices (`long pos = hash(_, _);`, `_ = (_ + 1) % _;`, `calloc`, `is_equal`, `for`). `constructores` puede tener varios parámetros (`params`) y `llamadas` lista otras funciones que se pueden llamar desde el asistente (`enlarge(map)`, `searchMap`…).
2. Agregarlo a `ejercicios/index.json`.
3. Validarlo con gcc: `node herramientas/probar-nativo.mjs ejercicios/<id>` (con la referencia deben pasar todos). Con un archivo de estudiante como segundo argumento se puede ver qué tests fallan.

## Publicar

Con GitHub Pages (Settings → Pages → la rama y la carpeta de la app). Hace falta un servidor: abriendo `index.html` directo desde el disco (`file://`) el navegador no deja cargar los ejercicios ni el compilador. Para probar en local: `node herramientas/servir.mjs` en esta carpeta y abrir http://localhost:8000. Sirve los archivos **sin caché**, así que al cambiar de rama basta con un Ctrl+R normal. Con `python3 -m http.server` también funciona, pero Chrome puede seguir usando los JS y el CSS de la rama anterior.

Antes de cada commit que se publica, conviene correr `node herramientas/version.mjs`: pone un número de versión en las URLs de los JS y el CSS para que el navegador no mezcle archivos nuevos con otros viejos guardados en caché. También escribe `version.txt`: la app lo revisa al abrirse y al volver a la pestaña, y si la versión publicada es otra, se recarga sola con la nueva (lo escrito por el estudiante queda guardado).

Con varias personas y ramas:

- **Al publicar:** correr `version.mjs` **una vez en `main`, después de hacer merge de los PR**, y subirlo en un commit propio (`git commit -am "Versión AAAAMMDDhhmm"`). No hay que correrlo dentro de cada PR: cambia `index.html` y todos los `js/`, y dos PR que lo hagan chocan entre sí.
- **Mientras se desarrolla:** el número `?v=` no cambia al pasar de una rama a otra, así que con otro servidor Chrome puede seguir usando los JS de la rama anterior. Con `node herramientas/servir.mjs` no pasa. Con otro servidor, deja DevTools (F12) abierto con **Network → Disable cache** (*Inhabilitar caché*) y recarga con Ctrl+Shift+R.

### Qué necesita un lab nuevo (para que la ventana de ejecución funcione igual que en los Labs 1 a 4)

La ventana es una sola (`js/main.js`); cada lab aporta su **modelo** en `js/modelos.js` (como `lista`, `tabla`, `arbol` o `arreglo`). Para que un lab nuevo tenga el mismo veredicto, dibujos y retroalimentación, su modelo y sus tests deben traer:

1. **Una salida de test legible.** El veredicto muestra la primera línea distinta tal cual («Se esperaba / Quedó»): cada línea con su nombre y en palabras (`valores: 1273 reto, 5239 auto`, `enlaces: problema: el prev del 1 no apunta al 0`), no números sueltos. Lo que retorna, con su valor (`retorna: 6980, valor hoja`).
2. **`comparar(estado, salida)`**, que marca en rojo lo que no coincide, y **`nombresFallas`** con nombres claros para el «Revisa: …» (`los prev`, `los valores (value) de los nodos`).
3. **`estadoSalida(test)` y `svg(estado, nombre, opciones)`**, para dibujar «Se esperaba» al lado de tu resultado, y **`esperado`**, para anotar sobre tu dibujo el valor que se esperaba (`→ 6980 debe tener «hoja»`).
4. **`htmlVariables(estado)`**, con las variables de la función que no están en el dibujo (enteros, datos, lo que retorna): salen como fichas sobre el dibujo (`suma 6`, `↩ retorna 6`) y la que cambió se destaca.
5. **`diagnosticar(linea, estado)`** (opcional), para explicar una caída en palabras (`tope es NULL…`).
6. Un **`oculto/vis.c`** que vuelque la estructura y las variables (`@@VIS`), con `__ck` y `__ckn`, y `__volcarr` (lo que retornó la función, en los pasos del test), y su entrada en `codigosDeRetorno` (`js/proyecto.js`).

Y, como en los otros labs: los tests se generan con su `herramientas/generar-labN.mjs`, se validan con `probar-nativo.mjs` (solución y errores típicos) y se prueba la ventana con un test que pasa, uno que falla, una caída y uno que no compila.

### Revisión de punteros

En los tests y en 👁 Ver, las funciones del estudiante se compilan con una revisión que detiene el programa con «💥 El test se cae» (el intérprete del navegador no siempre lo hace solo):
- `p->campo` con `p` NULL, basura o liberado (`__ck`).
- `*p` con `p` NULL (`__ckn`, #51): solo para variables puntero de un tipo conocido y cuando el `*` es unario (no en `int *p` ni en `a * b`). En el Lab 1, la nota dice cuál variable es NULL (por ejemplo, `pop` de una pila vacía).
- `strcmp`, `strncmp`, `strlen` y `strcpy` con un texto NULL (`TEXTOS_CK` en `proyecto.js`): con gcc el programa se cae, y el intérprete leía la dirección 0 y seguía. Es un `#define` antes de incluir el archivo del estudiante, así que también cubre `is_equal_string` (que llama el mapa) y los demás archivos del programa.

Si el código del estudiante no compila con la revisión, se prueba sin ella.

### Enlaces a un lab o a una función

- `?ej=lab2-lista` abre ese lab.
- `?ej=lab2-lista&funcion=pushFront` abre el lab con esa función elegida (enunciado, ✎ Escribir y su dibujo), como si se hubiera elegido en el selector. Si la función no está en ese lab, abre el lab normal. `funcion` sin `ej` no se usa.
- **Hacia DataArcade:** «🎮 Ver en DataArcade» (columna izquierda) depende de la función elegida. En `ejercicio.json`, `dataarcadeFunciones` lleva una función a su nivel (`pushFront` → `#/listas?nivel=1`, `parentesisBalanceados` → `#/pilas-colas?nivel=3`; el botón dice «pushFront en DataArcade (nivel 1)») y `dataarcade` es la práctica general de la estructura, para las demás funciones. Hoy: Lab 2 (pushFront, pushCurrent y popCurrent son los niveles 1 a 3 de listas) y Lab 1 (listas o pilas; parentesisBalanceados es el nivel 3 de pilas y colas). Labs 3 y 4: DataArcade aún no tiene tabla hash ni árbol, así que no hay enlace.
- La dirección se actualiza al elegir otra función u otro lab, así que se puede copiar desde el navegador para compartir una función. DataArcade usa estos enlaces en «Impleméntalo en IDE C».

## Tests declarativos

Cada test se describe con datos, no con código (en `ejercicio.json`) y lleva una `descripcion` escrita a mano: qué entra y qué se espera que haga la función (se muestra bajo el dibujo y en la lista de tests). Las descripciones están en `herramientas/descripciones/<lab>.json` (clave: el nombre del test, o `función|nombre` si se repite); los generadores de Lab 3 y 4 las agregan y fallan si a un test le falta la suya. Para Lab 2: `node herramientas/describir.mjs lab2-lista`.


```json
{ "nombre": "elimina un nodo del medio y retorna su dato",
  "entrada": { "lista": [1, 2, 3], "current": 1 },
  "llamadas": [["popCurrent"]],
  "salida": { "retornos": [2], "lista": [1, 3], "current": 3 } }
```

- `entrada.lista`: los datos de la lista de entrada (`null` si la crea la primera llamada, como `createList`); `current`: la posición donde queda current (opcional).
- `llamadas`: las funciones que se llaman, con su argumento entero si tienen (`["pushFront", 7]`).
- `salida`: lo que retorna cada llamada que retorna algo, cómo queda la lista (head y tail se deducen) y dónde queda current (si se omite, no se revisa). Siempre se revisa que los enlaces `prev`/`next` sean consistentes.

`prepararTests` (`js/proyecto.js`) genera el código C del test (con `listaCon`, `irA`, `retorno` y `resultado` de `ayudas.c`) y la salida esperada; en la app se muestran como Entrada / Llamada / Se espera. También se puede escribir un test con `codigo` y `esperado` directamente.

### Lab 1 (uso de listas y pilas)

```json
{ "nombre": "repetidos seguidos: elimina los 2 de [1, 2, 2, 3]",
  "entrada": { "lista": [1, 2, 2, 3] },
  "llamadas": [["eliminaElementos", 2]],
  "salida": { "lista": [1, 3] } }
```

Es el `Lab1_UsoDeListas` del curso: el estudiante no implementa la lista ni la pila, las usa (`arraylist.c` y `stack.h`, iguales a los del curso; y `queue.h` para el extra `invertirCola`). La entrada puede ser `lista`, `pilas` (`{"P1": [3, 2, 1], "P2": []}`, cada una desde el tope), `colas` (`{"C": [1, 2, 3]}`, desde el frente) o `cadena`; en la salida se revisan `retornos`, `lista`, `pilas`, `punteros` (que una pila tenga los mismos punteros, en orden, que otra al comienzo) y `punterosDistintos` (un `malloc` por elemento). Los tests se generan con `node herramientas/generar-lab1.mjs`. Para 👁 Ver, el test nombra sus estructuras con `nombrar(L, "L", 0)` (no hace nada fuera de la visualización) y `oculto/vis.c` vuelca todas las listas y pilas del test, las que aparecen en las variables de la función (una pila auxiliar) y la cadena; cada elemento se muestra como el entero o el carácter al que apunta (según el tamaño de su `malloc`). Con `visual.clases`, las variables `List *`, `Stack *`, `int *` y `char *` de la función se vuelcan con su nombre.

### Lab 4 (árbol binario de búsqueda)

```json
{ "nombre": "900 queda a la izquierda de 1273",
  "entrada": { "arbol": [5239, 1273, 8213, 6980] },
  "llamadas": [["insertTreeMap", 900]],
  "salida": { "arbol": [5239, 1273, 900, 8213, 6980], "current": 900 } }
```

El árbol se da por sus claves en preorden (insertarlas en ese orden arma el mismo árbol; `[]` es vacío y `null`, que lo crea `createTreeMap`). Un argumento de texto es un nodo: `["minimum", "root->left"]` llama a `minimum(tree->root->left)`. Se revisan la forma del árbol (`5239(1273(900, -), 8213(6980, -))`), **el valor de cada nodo** (línea `valores: 1273 reto, 5239 auto, …`; cada clave guarda siempre la misma palabra, `palabraDe` en `js/arbol.js`), que cada `parent` apunte a su padre, `lower_than` y `current` (si viene). Lo que retorna una función se imprime con su valor (`retorna: 6980, valor hoja`), como lo revisa el `test.c` del curso. En el dibujo cada nodo va en la columna de su clave (fija durante toda la ejecución) y en la fila de su profundidad; un `parent` solo se dibuja si está mal (en rojo). Los tests se generan con `node herramientas/generar-lab4.mjs`. `comandos` en `ejercicio.json` agrega comandos propios al asistente: `{"cat": "Control", "texto": "if (is_equal(⟨TreeMap *⟩, ⟨void *⟩, ⟨void *⟩)) {", "bloque": true}` (cada ⟨tipo⟩ es un hueco). Además: `⟨*⟩` acepta cualquier puntero (lo que se guarda en un TDA genérico), `⟨=dato|d⟩` pide un nombre nuevo (con esas sugerencias) y `"etiqueta"` cambia el texto del botón cuando dos comandos se verían iguales. NULL no se ofrece tras `*` ni como la lista/pila de una llamada. El Lab 1 los usa para las operaciones de arraylist.h y stack.h (`herramientas/generar-lab1.mjs`).

### Lab 3 (tabla hash)

```json
{ "nombre": "colisión: «mano» (hash 7) avanza hasta la 9",
  "entrada": { "tabla": ["olla", null, "case", null, "cesa", null, "saco", "carro", "casa", null] },
  "llamadas": [["insertMap", "mano", 7]],
  "salida": { "tabla": ["olla", null, "case", null, "cesa", null, "saco", "carro", "casa", "mano"], "size": 7, "current": 9 } }
```

`null` es una casilla vacía y `"~cesa"` (en la entrada) o `"~"` (en la salida) un par inválido (key NULL). Se arma con `tablaCon` de `ayudas.c` y se revisan las claves de cada casilla, **el valor de cada par** (línea `valores: olla 4, case 6, …`), `size`, `capacity` y `current` (si viene); lo que retorna una función sale con su valor (`retorna: carro, valor 2`). El generador agrega `entrada.valores` y `salida.valores` (un número por casilla, `null` si no hay par válido): en la entrada cada clave tiene un valor fijo (`VALOR` en `generar-lab3.mjs`), al insertar se usa el que se pasa, una clave repetida no cambia su valor y `enlarge` reubica cada par con el suyo. Los tests del Lab 3 se generan con `node herramientas/generar-lab3.mjs` (calcula la salida simulando la referencia) y se validan con `probar-nativo.mjs`. La función `hash` usa `unsigned long long`, para dar lo mismo en gcc y en el navegador.

### Lab 5 (grafo)

```json
{ "nombre": "agrega la ruta Santiago → Lima (230)",
  "entrada": { "grafo": [["Santiago", []], ["Lima", []]] },
  "llamadas": [["addEdge", "Santiago", "Lima", 230]],
  "salida": { "grafo": [["Santiago", [["Lima", 230]]], ["Lima", []]] } }
```

Es el `Lab5_graph` del curso: grafo dirigido con listas de adyacencia sobre el mapa y la lista del curso (`map.c`, `list.c`, que se compilan como el `arraylist.c` del Lab 1; en `map.c` se quitó la segunda definición de `Node` y `struct List`, porque en IDE C todo se compila junto). `struct Graph`, `is_equal_string` y `destroyGraph` vienen en `graph.c`, como en el curso. El grafo se escribe como sus nodos en orden de inserción, cada uno con sus aristas `[destino, peso]` (`null`: lo crea `createGraph`); `ayudas.c` lo arma sin usar las funciones del estudiante (`grafoCon`, `aristaCon`) y lo imprime (`nodos: …` y una línea `Santiago -> Lima 230, Bogota 350` por nodo). Los textos que `addNode` y `addEdge` deben copiar van en memoria que se llena con `#` al volver (como en `contarPalabras`). `getAdjacentLabels` revisa que la lista sea nueva y que tenga textos y no `Edge *`. `getEdges` debe retornar la misma lista del mapa (`retornoAristas` dice si es otra). Cada función tiene un test «con NULL» (un texto NULL y el grafo NULL, como `["addNode", "Lima", {"grafo": null}]`): sin la primera línea que trae la plantilla (`if (!g || !label) return;`), el programa se cae. Los tests se generan con `node herramientas/generar-lab5.mjs` (con el grafo de rutas del `test.c` del curso).

👁 Ver (`oculto/vis.c`, dibujo en `js/grafo.js`) muestra el **grafo clásico**: cada nodo es un círculo en un lugar fijo (`visual.posiciones` en `ejercicio.json`, como un mapa; un nodo sin lugar va a una grilla abajo), cada arista una flecha con su peso (curva si también existe la contraria) y un destino que no es nodo, un círculo punteado. Las variables de la función se marcan sobre él (`par` y `label` en su nodo, `e` en su arista) y, al comparar, lo distinto va en rojo. Las **listas de adyacencia** (cada nodo con su fila `[destino | peso]`, como en memoria) van en un desplegable bajo el grafo, que recuerda si se dejó abierto. `vis.c` vuelca los `Edge *`, `MapPair *` y `List *` de las variables (códigos 0, 5 y 6). Si el programa se cae, `diagnosticarGrafo` explica el puntero NULL (`par` de `map_search`, `e` al final de la lista, `g`) o el texto NULL que llegó a `strcmp`.

**Extras (22/12):** `gradoSalida` (cuántas aristas salen; −1 si el nodo no existe), `removeEdge` (saca la primera arista a `dest` con `list_popCurrent` y libera su `target` y la arista; 👁 Ver la muestra como «liberada (free)») y `costoRuta` (suma de los tramos de una lista de nombres; −1 si falta uno). En los tests, una lista de nombres se escribe como un arreglo (`["costoRuta", ["Santiago", "Lima", "Miami"]]`) y el test la arma con `list_create` y `list_pushBack`. Que `removeEdge` no libere memoria no lo puede detectar ningún test: se ve en 👁 Ver.

## Ejercicios extra (#74)

Además de los ejercicios del curso, cada lab trae **ejercicios extra opcionales** (los eligió Mati con el profesor, 17/12; los del Lab 5, Mati el 22/12): Lab 1, 5; Labs 2 a 5, 3 cada uno.

- En `ejercicio.json` son pasos como los demás, con `"extra": true` y título `Extra N. <función>`, **al final** de la lista de pasos (así los estados guardados de los pasos del curso no se corren).
- En el mapa van bajo el título «Ejercicios extra», numerados E1, E2…; en el selector, en su propio grupo. El avance de arriba cuenta solo los del curso; los extra van aparte: `28/28 tests · 7 de 7 funciones · extras 1 de 3`.
- La función va también en `funciones` y, si hay un nivel parecido en DataArcade, en `dataarcadeFunciones`.

**Agregar un ejercicio a un lab (paso a paso):**
1. **Tests:** en el generador del lab (`herramientas/generar-lab1/3/4/5.mjs`; en el Lab 2, a mano en `ejercicio.json`), un paso nuevo con `extra: true`, su enunciado, su plantilla y sus tests. En los generadores, la salida esperada se calcula simulando la referencia: hay que agregar la simulación de la función nueva (`F` en Labs 3 y 5, el `if (f === …)` de `T()` en Labs 1 y 4). En el Lab 5, si la función retorna algo, va también en `RETORNAN` de `js/grafo.js`.
2. **Descripciones:** una por test en `herramientas/descripciones/<lab>.json` (clave `función|nombre` si el nombre se puede repetir). Con `SOLO=1 node herramientas/generar-lab3.mjs` (y en el Lab 4) se imprime solo la salida esperada de los extra, para escribirlas. Después, correr el generador.
3. **Referencia:** agregar la solución al final de `ejercicios/<lab>/fuente/<ref>.c`, entre `#ifndef ALUMNO_<función>` … `#endif`, y crear la referencia cifrada **sin contraseña** con `node herramientas/cifrar.mjs referencia ejercicios/<lab>`. `solucion.enc` (modo profesor) no cambia todavía.
4. **Probar:** `node herramientas/probar-nativo.mjs ejercicios/<lab>` (con la referencia pasan todos) y con un archivo de estudiante con errores típicos (deben fallar); en la app, ▶ Probar y 👁 Ver; `python herramientas/humo.py …`.
5. **Modo profesor (Mati, en su terminal):** con el mismo `fuente/<ref>.c`, `node herramientas/cifrar.mjs cifrar ejercicios/<lab> "CONTRASEÑA"` y commit de los dos `.enc`. La contraseña no se escribe en el chat, issues ni commits.

**Ayudas de los tests que trajeron los extra:**
- **Lab 1:** `queue.h` (solo lectura): `create_queue`, `enqueue`, `dequeue`, `front`, `isEmpty`, con los nombres de DataArcade, hecha sobre la lista como `stack.h`. En los tests, `entrada.colas` / `salida.colas` (`{"C": [1, 2, 3]}`, desde el frente), con `colaCon` y `mostrarCola` de `ayudas.c`; en el dibujo la cola va horizontal con «frente» y «final».
- **Labs 1, 3 y 4:** `retornoEntero(n)` imprime lo que retorna una función numérica (`retorna: 6`).
- **Lab 2:** `entrada.otra` arma una segunda lista (`List * otra`) que se pasa después de `L` (en `concatenar`); `resultadoOtra` revisa al final que quede vacía.
- **Lab 3:** `entrada.size` deja `map->size` desactualizado a propósito (`sizeValidos`). El texto de `contarPalabras` va en memoria dinámica (`textoTemporal`) y al volver se llena con `#` (`borrarTexto`): si una clave apunta dentro del texto en vez de a una copia, se ve `###`, igual con gcc y en la app.

**Pruebas exhaustivas (#84):** los 16 extra se probaron con 47 errores típicos de estudiante (una solución completa con un solo error cada uno): todos se detectan y la app y gcc fallan exactamente los mismos tests. La tabla está en el PR #84.

## Visualización

**Ventana de ejecución (#47):** de arriba hacia abajo: el test (qué entra y qué se espera); el **veredicto** en palabras (✅ pasa; ❌ falla, con la primera línea de la salida que no coincide —«Se esperaba / Quedó»— y qué revisar; 💥 se cae, en qué línea y por qué; ⚠ no compila, con el mensaje en castellano) y un enlace a tu función o a la línea; el dibujo (al final de un test que falla, **tu resultado y lo que se esperaba**, uno sobre otro); «Ver la salida en texto»; la **línea de tiempo** («Paso n de m» y una barra); las variables de tu función como fichas sobre el dibujo (`suma 6`, `↩ retorna 6`; la que cambió, destacada); los tests de la función (✓1 ✗2…) y los controles con su nombre: Inicio, Atrás, Adelante, Final (el último paso del test) y Hasta mi cursor. Al abrir un test (👁 Ver, la fila de la lista, otro test) el editor va a tu función, o a la línea donde se cayó, y la destaca un momento. En los labs con dibujo, la lista de tests es un índice: tocar un test lo abre en la ventana y «detalle» lo despliega ahí mismo.

**Acercar y mover el dibujo:** en el computador, la **rueda del mouse** acerca o aleja (hasta 400 %, en el punto bajo el mouse) y, ya acercado, **arrastrar** con el botón apretado lo mueve; un arrastre no cuenta como clic en el dibujo. «🔍 N % · normal» (junto a «Paso n de m») o doble clic vuelven al tamaño normal. En el celular, lo mismo con dos dedos.

**En el celular:** la misma ventana va en la pestaña **Ver**, sobre el editor (ver «Interfaz»). Se acerca con dos dedos (doble toque: tamaño normal) y **tocar una línea** de la función lleva la ejecución a ese momento (la cabecera: al entrar a la función).

**Vista en vivo:** la ventana muestra siempre la ejecución de un test de la función elegida (se cambia con los tests de abajo, ✓1 ✗2, o desde la pestaña Tests), parada donde termina la llamada a esa función: lo último que alcanzó a correr, o la línea que falló. Con el **avance automático** (activado por defecto), al dejar de escribir se vuelve a ejecutar sola; si el código a medio escribir no compila, queda el último dibujo atenuado. Se corren todos los tests de la función y se muestra el **primero que falla**. El dibujo es estático después de cada línea: la `List` con `head`, `tail` y `current`, y cada nodo como `[prev | dato | next]` con flechas; los punteros basura se marcan con `?`.

Se recorre **paso a paso**, como un depurador: Inicio, Atrás, Adelante, Final y Hasta mi cursor (también con ← → y la barra de la línea de tiempo). Adelante entra a la función del estudiante (línea a línea en su archivo, con sus variables) y sigue en el test al terminar la llamada.

**Animaciones y reproducción (#90):** al avanzar un paso (Adelante, →, o ▶ Reproducir), el dibujo destaca lo que cambió: una flecha nueva se traza, un nodo nuevo aparece, el nodo o la casilla al que pasó a apuntar una variable (`aux`, `current`, `i`) se ilumina y salta, un dato que cambió destella y un nodo liberado se desvanece. Además (nivel 2), el marcador de una variable que pasó a otra pieza (`aux = aux->next`, `current` en el arreglo del Lab 1, `e` en el grafo) **viaja** desde donde estaba, y la pieza salta cuando llega. `js/animar.js` saca una «foto» de cada dibujo (formas, flechas y textos con su lugar) y la compara con la del paso anterior; como los nodos tienen un lugar fijo, sirve igual para los 5 dibujos sin tocar sus funciones `svg…`. No se anima al retroceder o saltar, en la entrada anotada ni en «Tu resultado / Se esperaba». Las animaciones están en `css/ide.css` (`anim-…`), duran unos 400 ms y no cambian colores; se apagan con «menos movimiento» del sistema o con «✨ Animaciones» del menú ⋯ (`ide-c:animaciones` en `localStorage`). **▶ Reproducir** (junto a la barra, o la barra espaciadora) avanza solo hasta el final, a ½×, 1× o 2× (botón de al lado, `ide-c:velocidad`); si el test aún no entra a la función del paso, el primer ▶ salta directo a la entrada. Cualquier otro control lo detiene. En el paso 💥, la línea que falló queda en rojo en el editor, la variable culpable (la que es NULL o tiene basura en esa línea) se marca en rojo y tiembla en sus fichas y en el dibujo, y la ventana destella. «↩ retorna» es más grande y aparece con un salto. Si no compila, se ve el primer mensaje y el resto queda plegado. Al elegir una función en el mapa, la ejecución parte en el paso 1.

Cómo funciona: `js/proyecto.js` (`instrumentar`) agrega `__volcar(línea, L);` después de cada instrucción del test; `oculto/vis.c` imprime una línea `@@VIS` con la lista en JSON (revisa cada puntero antes de seguirlo); `js/visual.js` la dibuja en SVG. En `ejercicio.json`, la clave `visual` indica el archivo del volcado, la variable y su tipo.

Dentro de las funciones del estudiante se ven también **sus variables**: los punteros a nodos como etiquetas amarillas en el dibujo, y los enteros, `double` y datos `void *` (con el entero al que apuntan) como fichas sobre el dibujo. Antes de cada `return` se guarda lo que retorna y se destaca («↩ retorna 6»). La variable de un `for` también se ve, con o sin llaves (`for (long i = 0; …; i++)` + una línea), y también si es un puntero de un tipo que se dibuja (`for (Edge * e = …; e != NULL; …)`): en la tabla hash, un entero que vale un índice se marca sobre su casilla.

**Lo que retornó, hasta el final del test (#85):** la línea del test que imprime lo que retornó la función (`retorno(f(...))`, `retornoNodo`, `retornoEntero`) guarda el valor en `__retN`, y desde ahí los volcados del test usan `__volcarr` (en cada `vis.c`), que lo agrega como `return`: la ficha «↩ retorna 9» y el nodo o par retornado (pintado) se ven hasta el último paso, también en «Tu resultado» cuando el test falla. Qué código de volcado lleva cada función de retorno lo dice `codigosDeRetorno` (`js/proyecto.js`), según el modelo del lab.

**Otra estructura como parámetro:** se dibuja la primera estructura que recibe la función (en `concatenar(list, otra)`, `list`); de las demás del mismo tipo se ven sus nodos sueltos, marcados `otra->head` y `otra->tail`.

## Asistente

Bajo el editor. Se elige una categoría (Variables, Asignar, Memoria, Control, Llamar, Retorno…) y un comando con huecos (`_`), que se llenan con piezas del tipo que corresponde o escribiendo.

**Tocar el dibujo para escribir (#49):** con el cursor en tu función y sin un comando a medio armar, tocar una parte del dibujo (una lista o pila, un nodo, un campo, la tabla, una variable de las fichas) abre un menú con **lo que se puede hacer con ella**, agrupado como en el asistente: `pushBack(L, _)`, `while (aux != NULL) { … }`, `free(x)`, `return suma;`… Elegir uno escribe esa línea con la parte tocada ya puesta; los huecos que faltan se llenan abajo o tocando otra parte del dibujo. Lo tocado no se ofrece como destino de una asignación (salvo en «Asignar», al final del menú). El menú también trae «Nueva variable con …» (en una línea vacía) y «Cambiarle el nombre». Si hay un hueco esperando, tocar el dibujo lo llena, como antes. En Lab 1 se pueden tocar las listas, las pilas y la cadena.

**Piezas sugeridas (#34):** al llenar un hueco, arriba de las piezas aparece la fila «Sugeridas» con hasta 4: las expresiones que usa la solución del curso en esa función (la referencia oculta), por frecuencia. Se calculan solas en todos los labs (un lab nuevo no necesita nada extra). Solo aparecen las que existen en ese punto y calzan con el tipo del hueco; las variables locales de la solución se traducen a las del estudiante del mismo tipo cuando hay una sola posible (`new` → `nuevo`). Dicen qué partes se usan, no en qué orden ni en qué línea.

En el asistente, tocar una línea la **selecciona** (si abre un bloque, el bloque completo con su else); ＋/− agregan o quitan la instrucción siguiente; **↑ ↓** mueven la selección (al chocar con un bloque entran en él, al llegar al borde de su bloque salen, ajustando la sangría) y 🗑 la borra. En un `if`/`while` se puede **agregar a la condición** con `&&` o `||`.

El asistente sugiere nombres de variables sacados del código base (los `.h` y el código del curso: `nuevo`, `aux`, `siguiente`…), y después algunos genéricos.

## Interfaz (rediseño #61)

**Colores y letras:** paleta 2 · índigo, en variables al comienzo de `css/ide.css` (`--acento`, `--sel`, `--ok`, `--mal`, `--mal-texto`, `--numeros`…), con su versión oscura. El acento es **solo de la interfaz**: el dibujo (`svg.memoria`) conserva sus colores (head verde, tail morado, prev azul, su rojo de error) y su letra (`--mono-dibujo`), porque mide los textos con ella. Letras: Inter y JetBrains Mono, servidas desde `vendor/fonts` (licencia OFL), **sin ligaduras** (así `->` y `!=` se ven como se escriben). Textos con contraste de al menos 4,5:1.

**Encabezado y barra de acciones:** arriba, el progreso del lab (`#progreso`: «31/33 tests · 7 de 8 funciones», según lo último que se probó de cada función) y el menú ⋯ (`#menu-mas`: 🌙 modo oscuro / ☀ claro, ✨ animaciones sí / no, modo profesor / volver al normal y ⟲ Restaurar archivos). El tema elegido se guarda en `localStorage` (`ide-c:tema`) y se aplica antes de pintar (script en `index.html`); sin elegir, se sigue el del sistema. En el CSS, cada regla oscura va dos veces: con `prefers-color-scheme` (si no se eligió claro) y con `:root[data-theme="dark"]`. Sobre el editor, una barra fija (`.barra-acciones`) con ▶ Probar <función>, ▶▶ Probar todas, ■ Detener y «Más» (✔ Verificar código del curso, 📋 Copiar reporte); los `id` de los botones no cambiaron. Si se prueba con la ventana de ejecución abierta, los resultados van a la lista de tests.

**Mapa del lab (columna izquierda):** la columna izquierda lista todas las funciones (`#mapa`, botones `.fn-mapa` con `data-f`), cada una con su estado — ● pasa, ● falla, ○ escrita sin probar, ○ por escribir — y sus tests (`4/5`, o `5 tests` si no se ha probado). El estado se guarda por lab (`localStorage`, clave `ide-c-estados:<lab>`, aparte en modo profesor) junto con el texto que tenían sus funciones al probarse: al volver al lab o al recargar, se recupera el de las funciones que no cambiaron. Tocar una hace lo mismo que elegirla en el `<select id="funcion">`, que sigue existiendo oculto (lo usan el código y los enlaces `&funcion=`).

**Panel derecho con pestañas:** Enunciado · Tests · Ejecución (`.pestanas-der`, `#col-tests[data-tab]`). Tests y Ejecución son las dos vistas de siempre (`#vista-tests` y `#vis-panel` con la ventana `#vivo`): la pestaña solo dice cuál se ve, y `pestanaDer()` la cambia. Reglas: al elegir una función, Enunciado si aún no está escrita y Ejecución si ya lo está; ▶ / ▶▶ Probar van a Tests; tocar un test de la lista (o 👁) va a Ejecución; volver a una pestaña la deja como estaba (mismo test y paso). En el computador, el `#enunciado` vive en la pestaña; en el celular vuelve a la pestaña Función (`acomodar()`). «📋 Todos los tests», ✕, el selector de test y › se ocultan en el computador: los reemplazan las pestañas y los tests de abajo de la ventana (✓1 ✗2). Queda ↻ (volver a ejecutar).

**Celular:** pestañas abajo (`#pestanas-movil`, botones de 52 px): **Funciones** (selector de lab, ⋯, progreso, mapa y enunciado), **Código** (el editor solo, con ▶ Probar arriba), **Tests** (la lista, en todos los labs) y **Ver** (la ventana de ejecución sobre el editor; solo en labs con dibujo). Código y Ver son la misma pestaña (`data-movil="centro"`) con la ventana cerrada o abierta: `marcarPestanaMovil()` marca la que corresponde. ▶ Probar lleva a Tests; tocar un test de la lista lo abre en Ver. `acomodar()` mueve el selector de lab, ⋯ y el progreso a `#cabecera-movil` en el celular y los devuelve al encabezado en el computador.

## Pruebas

- **Con gcc, sin navegador:** `node herramientas/probar-nativo.mjs ejercicios/<lab> [archivo.c]` corre los tests de un lab con la referencia (deben pasar todos) o con un archivo de estudiante.
- **Prueba de humo de la interfaz:** `python herramientas/humo.py http://localhost:8010 [carpeta-capturas]`, con el servidor en ese puerto (`node herramientas/servir.mjs 8010`; requiere `pip install playwright`). Recorre en los 4 labs, en computador y celular, lo que no se puede perder: selector, progreso, menú ⋯, mapa, pestañas, editor, asistente, ventana de ejecución, tests, guardado y modo profesor.
- **En GitHub:** la misma prueba de humo corre sola en cada PR y en cada push a `main` (`.github/workflows/humo.yml`). El resultado sale en el PR (✔ o ✘), y las capturas quedan como *artifact* del run por 7 días. Si un cambio mueve algo a propósito, se actualiza `humo.py` en el mismo PR.

**Probar en el celular.** La app necesita una dirección segura (https o `localhost`): con `http://IP-del-PC:8000` el navegador no da `crypto.subtle`, no se pueden abrir los archivos cifrados del lab y la app muestra un aviso arriba. Formas de probar una rama en el celular:
1. **Android + Chrome, por USB (recomendada):** depuración USB activada en el celular; en el PC, Chrome → `chrome://inspect/#devices` → *Port forwarding* → `8000` → `localhost:8000` (marcar *Enable*). En el celular, abrir `http://localhost:8000`.
2. **Android + Chrome, por wifi:** en el celular, `chrome://flags/#unsafely-treat-insecure-origin-as-secure` → agregar `http://IP-del-PC:8000` → *Enabled* → *Relaunch*. Solo para probar.
3. **iPhone u otro:** mergear y probar en la app publicada (https).

## Errores

- **Revisión de punteros:** el intérprete (xcc-wasm) no detiene el programa al seguir un puntero NULL (escribe en una dirección inválida y sigue). Por eso, en las funciones del estudiante, cada `a->campo` pasa por `__ck`, que detiene el programa y avisa la línea si `a` es NULL, basura o (en la visualización) un nodo liberado. Los tests muestran «Error de ejecución en list.c:N: se siguió un puntero NULL», y la visualización marca esa línea y explica qué parte era NULL. Si el código del estudiante no compila con la revisión, se prueba sin ella.
- **Mensajes del compilador en castellano** (`js/mensajes.js`): los más comunes tienen traducción y pista escritas a mano; **todos** los demás (277 textos sacados de `cc.wasm` y `runtime.wasm`) se tradujeron con un modelo (Claude Haiku) a `herramientas/mensajes-xcc.jsonl`, y `node herramientas/generar-mensajes.mjs` los convierte en `js/mensajes-xcc.js` (cada `%s`, `%d`… pasa a ser un grupo de captura). El original queda al lado en chico. La página no llama a ningún modelo: todo está en los archivos.

## Modo profesor

Con `?profesor` en la URL (https://rilianx.github.io/ide-c/?profesor), `list.c` parte con todas las funciones de los pasos ya hechas (las de la referencia) y aparece la marca **Profesor** arriba. Sirve para mostrar en clase los tests y la visualización paso a paso con las funciones completas. Lo que se cambie en este modo se guarda aparte: no toca lo del modo normal. «⟲ Restaurar archivos» vuelve a las funciones del curso.

Pide una **contraseña**: la solución legible está en `oculto/solucion.enc`, cifrada con AES-GCM (clave derivada de la contraseña con PBKDF2) y sin la contraseña no se puede leer. La contraseña se recuerda mientras la pestaña esté abierta.

Junto a la copia de cada lab se guarda una huella de la solución (#78): si la solución cambió (por ejemplo, al agregar ejercicios), al abrir el lab se descarta la copia guardada, se carga la nueva y un recuadro bajo la descripción del lab lo avisa.

## Archivos cifrados

- `oculto/solucion.enc`: la solución completa, con comentarios (modo profesor; con la contraseña).
- `oculto/list_ref.c.enc`: la misma solución compactada (sin comentarios), cifrada con una clave que va en la página (`js/cifrado.js`). La usa el modo estudiante para las funciones que aún no escribe: como el navegador tiene que compilarla, esto solo evita que se lea abriendo el archivo; quien sepa usar las herramientas del navegador la puede sacar.
- Los fuentes en claro van en `ejercicios/<ej>/fuente/`, que **no se sube a git**. Para editar la solución:

```
node herramientas/cifrar.mjs descifrar ejercicios/lab2-lista CONTRASEÑA   # crea fuente/list_ref.c
# editar fuente/list_ref.c
node herramientas/cifrar.mjs cifrar ejercicios/lab2-lista CONTRASEÑA      # vuelve a crear los .enc
node herramientas/probar-nativo.mjs ejercicios/lab2-lista                 # comprobar: deben pasar todos
```

Para cambiar la contraseña: descifrar con la antigua y cifrar con la nueva.

`node herramientas/cifrar.mjs referencia ejercicios/<lab>` crea solo la referencia compactada (`oculto/<ref>.c.enc`), sin contraseña: sirve para agregar ejercicios sin tocar `solucion.enc` (ver «Ejercicios extra»).

## Pendiente

- Labs: los 5 labs del curso con sus ejercicios extra.
- Registro, entregas e historial: después de tener todos los labs; idea del profesor, sin servidor y en planillas (#76).
- Celular: pulir el soporte (pantallas chicas, teclado).
- Visualización: marcar nodos liberados en la tabla hash y el árbol (en la lista ya se marcan).
- Las tareas del equipo están en los issues del repositorio.
