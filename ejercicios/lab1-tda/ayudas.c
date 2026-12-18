// Funciones auxiliares de los tests: arman las listas y pilas de entrada y muestran el resultado.
// Usan solo las operaciones de arraylist.h, stack.h y queue.h.

// nombrar(p, "L", tipo): para el dibujo paso a paso (👁 Ver), qué estructura del test es cada una
// (0 lista, 1 pila, 2 cadena, 3 cola). Fuera de la visualización no hace nada.
#ifdef IDE_VISUAL
void nombrar(void * p, const char * nombre, int tipo);
#else
#define nombrar(p, nombre, tipo)
#endif

// Una lista con punteros a los enteros v[0..n-1] (cada uno con su propio malloc).
List * listaCon(int n, int v[]) {
    List * L = create_list();
    for (int i = 0; i < n; i++) {
        int * dato = (int *)malloc(sizeof(int));
        *dato = v[i];
        pushBack(L, dato);
    }
    return L;
}

// Una pila con punteros a los enteros v[0..n-1]; v[0] queda en el tope.
Stack * pilaCon(int n, int v[]) {
    Stack * P = create_stack();
    for (int i = n - 1; i >= 0; i--) {
        int * dato = (int *)malloc(sizeof(int));
        *dato = v[i];
        push(P, dato);
    }
    return P;
}

// Imprime «nombre: [1, 2, 3], size 3».
void mostrarLista(const char * nombre, List * L) {
    if (L == NULL) { printf("%s: NULL\n", nombre); return; }
    printf("%s: [", nombre);
    int n = 0;
    for (int * d = (int *)first(L); d != NULL; d = (int *)next(L)) printf(n++ ? ", %d" : "%d", *d);
    printf("], size %d\n", get_size(L));
}

// Saca los punteros de la pila (desde el tope) a «a» y la deja como estaba. Retorna cuántos son.
int punterosDe(Stack * P, void * a[]) {
    int n = 0;
    void * d;
    while ((d = pop(P)) != NULL && n < 100) a[n++] = d;
    for (int i = n - 1; i >= 0; i--) push(P, a[i]);
    return n;
}

// Imprime «P1: [3, 2, 1] (tope: 3)» sin cambiar la pila.
void mostrarPila(const char * nombre, Stack * P) {
    void * a[100];
    int n = punterosDe(P, a);
    printf("%s: [", nombre);
    for (int i = 0; i < n; i++) printf(i ? ", %d" : "%d", *(int *)a[i]);
    if (n) printf("] (tope: %d)\n", *(int *)a[0]);
    else printf("] (tope: ninguno)\n");
}

// Guarda los punteros de la pila al comienzo del test (terminados en NULL).
void guardarPunteros(Stack * P, void * a[]) {
    int n = punterosDe(P, a);
    a[n] = NULL;
}

// ¿La pila tiene, en el mismo orden, los mismos punteros que «de» tenía al comienzo?
void mismosPunteros(const char * nombre, Stack * P, const char * de, void * antes[]) {
    void * a[100];
    int n = punterosDe(P, a), igual = 1, m = 0;
    while (antes[m] != NULL) m++;
    if (n != m) igual = 0;
    for (int i = 0; igual && i < n; i++) if (a[i] != antes[i]) igual = 0;
    if (strcmp(nombre, de) == 0) printf("%s conserva sus punteros: %s\n", nombre, igual ? "sí" : "no");
    else printf("%s tiene los mismos punteros que %s: %s\n", nombre, de, igual ? "sí" : "no");
}

// ¿Cada elemento de la lista tiene su propia memoria? (si se agrega varias veces el mismo puntero, no)
void punterosDistintos(List * L) {
    void * a[100];
    int n = 0, distintos = 1;
    for (void * d = first(L); d != NULL && n < 100; d = next(L)) a[n++] = d;
    for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) if (a[i] == a[j]) distintos = 0;
    printf("cada elemento con su propia memoria: %s\n", distintos ? "sí" : "no");
}

// Una cola con punteros a los enteros v[0..n-1]; v[0] queda en el frente.
Queue * colaCon(int n, int v[]) {
    Queue * C = create_queue();
    for (int i = 0; i < n; i++) {
        int * dato = (int *)malloc(sizeof(int));
        *dato = v[i];
        enqueue(C, dato);
    }
    return C;
}

// Imprime «C: [1, 2, 3] (frente: 1)» sin cambiar la cola (la recorre como lista).
void mostrarCola(const char * nombre, Queue * C) {
    if (C == NULL) { printf("%s: NULL\n", nombre); return; }
    printf("%s: [", nombre);
    int n = 0, primero = 0;
    for (int * d = (int *)first(C); d != NULL; d = (int *)next(C)) { if (!n) primero = *d; printf(n++ ? ", %d" : "%d", *d); }
    if (n) printf("] (frente: %d)\n", primero);
    else printf("] (frente: ninguno)\n");
}

// Lo que retornó una función que retorna un número: «retorna: 6».
void retornoEntero(long n) {
    printf("retorna: %ld\n", n);
}
