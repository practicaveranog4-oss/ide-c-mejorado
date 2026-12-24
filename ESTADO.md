# Estado de IDE C · 24-12-2026

Matías Charrier (G4 · App ED/ADA). App: https://practicaveranog4-oss.github.io/ide-c-mejorado/ (versión 202612232323). Tablero: https://github.com/users/practicaveranog4-oss/projects/2/views/2. Detalle técnico en el [README](README.md).

## El cambio desde el prototipo (7-12) hasta hoy

| | Prototipo (7-12) | Hoy (24-12) |
|---|---|---|
| Labs | 3 (lista, hash, árbol) | 5 (+ listas y pilas, + grafo) |
| Funciones | 23 | 51 (34 del curso + 17 extra) |
| Tests | 90 (en hash y árbol revisan solo claves) | 256, revisan valores y errores de punteros |
| Al fallar un test | Esperado/Obtenido en texto | Frase con el error, «se esperaba / quedó», línea y variable culpable |
| Dibujo | Pasos sueltos con ◀ ▶ | Línea de tiempo, animaciones y ▶ Reproducir |
| Interfaz | Selector de función | Mapa de funciones con su estado, pestañas, modo oscuro, celular |
| Validación automática | — | 128 mutantes contra gcc y prueba de humo en cada PR |
| Extras | — | Modo profesor (5 labs) y enlaces a DataArcade |

## Qué se ha hecho y qué resultó

IDE C es un editor de C en el navegador para resolver los laboratorios de Estructuras de Datos función por función. La app compila en el navegador (xcc-wasm), prueba el código y dibuja paso a paso qué hace.

- **5 labs del curso, publicados:**

  | Lab | Funciones (extra) | Tests |
  |---|---|---|
  | Lab 1. Uso de listas y pilas | 10 (5) | 54 |
  | Lab 2. Lista enlazada | 11 (3) | 50 |
  | Lab 3. Tabla hash | 10 (3) | 44 |
  | Lab 4. Árbol binario de búsqueda | 11 (3) | 53 |
  | Lab 5. Grafo | 9 (3) | 55 |

  Total: 256 tests. La solución del curso pasa el 100 % en cada lab, con gcc y en la app. Los ejercicios extra (17) son opcionales y no cuentan en el avance del lab.
- **Pruebas revisan valores** (labs 3 y 4, #17) y **errores de punteros:** la app detiene el programa, igual que gcc, cuando se usa un puntero NULL, basura o memoria ya liberada, y cuando `strcmp`/`strlen`/`strcpy` reciben NULL.
- **Ventana de ejecución** (#47, rediseño #61): veredicto en una frase, «se esperaba / quedó», línea de tiempo, variables como fichas. Al caerse el programa, se marcan la línea y la variable culpable.
- **Animaciones** (#90): ▶ Reproducir a ½×, 1× y 2×; las flechas se trazan y lo liberado se desvanece. Se pueden apagar.
- **Modo profesor** con la solución cifrada en los 5 labs; enlaces a DataArcade por función.
- **Proceso:** 57 PR integrados y 37 issues cerrados. Prueba de humo automática en cada PR.
- **Pruebas exhaustivas (23-12):**
  - 128 errores típicos de estudiante (mutantes): la app da lo mismo que gcc en todos.
  - Cada caída se confirmó con AddressSanitizer.
  - Todas las funciones tienen al menos un mutante.
  - 👁 Ver recorrido en los 256 tests (~5600 pasos), sin problemas.
- **Validación:** presentación al profesor (14-12) y conversación (17-12), con retroalimentación positiva. Todavía **no hay pruebas con estudiantes**.

## Qué se probó y no funcionó (o quedó abierto)

- **9 mutantes pasan todos los tests** (labs 2 a 4). Los enunciados no dicen dónde queda `current` (p. ej. `nextList` al pasar el último). Hay que decidir si los tests lo exigen.
- **Mutantes inofensivos:**
  - 2 fugas de memoria (no se revisan);
  - 5 que no cambian el resultado (p. ej. `getAdjacentLabels` sin revisar NULL, porque `getEdges` ya lo hace).
- **Errores encontrados al probar, ya corregidos:**
  - el uso de memoria ya liberada pasaba sin error en la app;
  - algunos pasos de 👁 Ver quedaban en blanco;
  - `addNode` pasaba sin su línea de NULL.
- **Referencia del curso con un error:** en el Lab 3, `insertMap` puede insertar una clave repetida si hay una casilla borrada antes. Se corrigió aquí; falta avisar al profesor (#41).
- **Descartado o en pausa:**
  - pistas con IA (necesitan un servidor con la clave; quedan como posible extra);
  - la guía paso a paso del fallo;
  - migrar a otro framework.
- **Proceso:** correr `version.mjs` antes de mergear produjo un conflicto (22-12). Regla: primero merge, después versión.

## Dónde está y cómo correrlo

- **Usar la app:** no hay que instalar nada. Se abre directo en el navegador desde GitHub Pages: https://practicaveranog4-oss.github.io/ide-c-mejorado/. Se publica sola desde `main`.
- **Código:** este repo.
  - `js/` app;
  - `ejercicios/<lab>/` enunciado, tests (`ejercicio.json`) y plantillas;
  - `herramientas/` generadores de tests y utilidades.
- **Correr la app:** `node herramientas/servir.mjs` y abrir http://localhost:8000.
- **Validar un lab con gcc:** `node herramientas/probar-nativo.mjs ejercicios/lab2-lista` (todo debe pasar).
- **Prueba de humo de la interfaz:** `python3 herramientas/humo.py` (Playwright).
- **Regenerar tests** (labs 1, 3, 4 y 5): `node herramientas/generar-labN.mjs`. Nunca editar `ejercicio.json` a mano.
- **Publicar:**
  1. merge del PR;
  2. `git pull`;
  3. `node herramientas/version.mjs`;
  4. commit y push a `main` (GitHub Pages).
- **Lo que no está en el repo, a propósito:**
  - las soluciones (`fuente/`, en `.gitignore`);
  - la contraseña del modo profesor;
  - las pruebas exhaustivas (mutantes y resultados). Contienen soluciones, así que van en una copia privada, no en el repo público.

## Plan para lo que queda (propuesta: lo decide Matías)

1. **Entregas e historial (#76), primero al volver:** ya empecé a familiarizarme con Supabase (24-12). Prueba con su plan gratuito, con una app de ensayo distinta de IDE C. Cada entrega se guarda en Supabase y, en paralelo, en una planilla (Sheets/Forms), como pidió el profesor. Solo datos ficticios.
2. **Decidir el caso `current`** (9 mutantes) y, si corresponde, ajustar tests y enunciados.
3. **Entregas en IDE C:** identificación (nombre, apellido, correo institucional), entrega por lab y vista del profesor.
4. **Prueba con estudiantes** usando la pauta, y ajustes según lo que se observe.
5. **Cierre (9–10 feb):** README, arquitectura y traspaso.
