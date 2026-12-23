// Volcado de la memoria del grafo para la visualización (oculto).
// Imprime una línea «@@VIS <línea> {json}» con el grafo: cada nodo (par del mapa) con su lista de
// aristas, las aristas (Edge *), y las variables de la función. Revisa cada puntero antes de
// usarlo, para no caerse con punteros basura. Va al final del programa: ve struct Graph (graph.c),
// struct Map (map.c), struct List y Node (list.c).
#include <stdint.h>
#include <stdarg.h>
#include <unistd.h>

#undef malloc
#undef calloc
#undef free
#define __MAXL 256
static void * __lib[__MAXL];
static int __nl;
static void __olvidar(void * p) { for (int i = 0; i < __nl; i++) if (__lib[i] == p) { __lib[i] = __lib[--__nl]; return; } }
void __liberar(void * p) { if (p != NULL && __nl < __MAXL) { __olvidar(p); __lib[__nl++] = p; } free(p); }
void * __reservar(unsigned long n) { void * p = malloc(n); __olvidar(p); return p; }
void * __reservarc(unsigned long a, unsigned long b) { void * p = calloc(a, b); __olvidar(p); return p; }
static int __libre(void * p) { for (int i = 0; i < __nl; i++) if (__lib[i] == p) return 1; return 0; }

static int __valido(void * p, unsigned long tam) {
    uintptr_t a = (uintptr_t)p;
    return p != NULL && a > 4096 && ((uintptr_t)p) % sizeof(int) == 0 && a + tam <= (uintptr_t)sbrk(0);
}
static int __validoTexto(void * p) {
    uintptr_t a = (uintptr_t)p;
    return p != NULL && a > 4096 && a < (uintptr_t)sbrk(0);
}

static void __texto(const char * nombre, const char * s) {   // "nombre":{"t":"texto"} (o null, o "?")
    if (nombre) printf("\"%s\":", nombre);
    if (s == NULL) { printf("null"); return; }
    if (!__validoTexto((void *)s)) { printf("\"?\""); return; }
    printf("{\"t\":\"");
    for (int i = 0; i < 24 && __validoTexto((void *)(s + i)) && s[i]; i++) {
        unsigned char c = (unsigned char)s[i];
        if (c == '"' || c == '\\') printf("\\%c", c);
        else if (c < 32 || c > 126) printf("?");
        else printf("%c", c);
    }
    printf("\"}");
}

// Registro de lo que se dibuja: aristas (Edge *) y listas (List *).
#define __MAXA 64
#define __MAXLS 32
#define __MAXN 32
static Edge * __aristas[__MAXA];
static int __na;
static List * __listas[__MAXLS];
static int __nls;
static int __deNodo[__MAXLS];   // 1: es la lista de aristas de un nodo (sus elementos son Edge *)
static MapPair * __pares[__MAXN];
static int __npar;

static int __arista(Edge * e) {   // -1 NULL, -2 basura
    if (e == NULL) return -1;
    if (!__valido(e, sizeof(Edge))) return -2;
    for (int i = 0; i < __na; i++) if (__aristas[i] == e) return i;
    if (__na == __MAXA) return -2;
    __aristas[__na] = e;
    return __na++;
}
static int __lista(List * L, int deNodo) {
    if (L == NULL) return -1;
    if (!__valido(L, sizeof(List))) return -2;
    for (int i = 0; i < __nls; i++) if (__listas[i] == L) { if (deNodo) __deNodo[i] = 1; return i; }
    if (__nls == __MAXLS) return -2;
    __listas[__nls] = L;
    __deNodo[__nls] = deNodo;
    return __nls++;
}
static int __par(MapPair * p) {
    if (p == NULL) return -1;
    for (int i = 0; i < __npar; i++) if (__pares[i] == p) return i;
    return -2;
}
static void __indice(const char * nombre, int i) {
    if (nombre) printf("\"%s\":", nombre);
    if (i == -1) printf("null"); else if (i == -2) printf("\"?\""); else printf("%d", i);
}

// Los elementos de una lista (a lo más 30), recorriendo sus nodos sin tocar current.
#define __MAXE 30
static int __elementos(List * L, void ** datos) {
    int n = 0;
    Node * x = L->head;
    while (x != NULL && n < __MAXE) {
        if (!__valido(x, sizeof(Node))) { datos[n++] = (void *)1; break; }   // basura
        datos[n++] = x->data;
        x = x->next;
    }
    return n;
}

// Variables: tipos[k] = 0 Edge *, 1 dato (void *), 2 entero, 3 double, 4 texto (char *), 5 MapPair *, 6 List *.
static void __volcarCon(const char * marca, int linea, Graph * G, int nv, const char ** nombres, void ** ptrs,
                        const int * tipos, const long * ents, const double * dbls) {
    fflush(stdout);
    printf("@@%s %d {", marca, linea);
    __na = 0; __nls = 0; __npar = 0;
    Map * M = NULL;
    if (G == NULL) printf("\"grafo\":null");
    else if (!__valido(G, sizeof(Graph))) printf("\"grafo\":\"?\"");
    else {
        printf("\"grafo\":{\"dir\":%lu,\"mapa\":", (unsigned long)(uintptr_t)G);
        if (G->adjacencyMap == NULL) printf("null");
        else if (!__valido(G->adjacencyMap, sizeof(Map)) || !__valido(G->adjacencyMap->ls, sizeof(List))) printf("\"?\"");
        else { M = G->adjacencyMap; printf("%lu", (unsigned long)(uintptr_t)M); }
        printf("}");
    }
    // los nodos: los pares del mapa, en orden (recorriendo su lista interna sin tocar current)
    int listaDe[__MAXN];
    printf(",\"nodos\":[");
    if (M) {
        void * pares[__MAXE];
        int n = __elementos(M->ls, pares);
        for (int i = 0; i < n && __npar < __MAXN; i++) {
            MapPair * p = (MapPair *)pares[i];
            if (!__valido(p, sizeof(MapPair))) continue;
            __pares[__npar] = p;
            listaDe[__npar++] = __lista((List *)p->value, 1);
        }
        for (int i = 0; i < __npar; i++) {
            printf(i ? ",{" : "{");
            __texto("label", (char *)__pares[i]->key);
            printf(",");
            __indice("lista", listaDe[i]);
            printf("}");
        }
    }
    printf("]");
    // las variables (pueden agregar aristas y listas sueltas)
    int iv[16];
    for (int k = 0; k < nv && k < 16; k++)
        iv[k] = tipos[k] == 0 ? __arista((Edge *)ptrs[k]) : tipos[k] == 5 ? __par((MapPair *)ptrs[k]) : tipos[k] == 6 ? __lista((List *)ptrs[k], 0) : 0;
    // las listas: las de los nodos (Edge *) y las sueltas (de las variables: textos o Edge *)
    printf(",\"listas\":[");
    for (int i = 0; i < __nls; i++) {
        void * datos[__MAXE];
        int n = __elementos(__listas[i], datos);
        printf(i ? ",{" : "{");
        printf("\"dir\":%lu,\"deNodo\":%d,\"elems\":[", (unsigned long)(uintptr_t)__listas[i], __deNodo[i]);
        for (int j = 0; j < n; j++) {
            if (j) printf(",");
            void * d = datos[j];
            int ya = -1;
            for (int a = 0; a < __na; a++) if ((void *)__aristas[a] == d) ya = a;
            if (ya >= 0) printf("%d", ya);
            else if (__deNodo[i]) __indice(0, __arista((Edge *)d));
            else __texto(0, (char *)d);
        }
        printf("]}");
    }
    printf("],\"vars\":[");
    for (int k = 0; k < nv && k < 16; k++) {
        printf(k ? ",{" : "{");
        printf("\"nombre\":\"%s\",", nombres[k]);
        int t = tipos[k];
        if (t == 0) __indice("arista", iv[k]);
        else if (t == 5) __indice("par", iv[k]);
        else if (t == 6) __indice("lista", iv[k]);
        else if (t == 1) {
            if (ptrs[k] == NULL) printf("\"dato\":null");
            else if (__valido(ptrs[k], sizeof(int))) printf("\"dato\":%d", *(int *)ptrs[k]);
            else printf("\"dato\":\"?\"");
        }
        else if (t == 2) printf("\"valor\":%ld", ents[k]);
        else if (t == 3) printf("\"valor\":%g", dbls[k]);
        else __texto("texto", (char *)ptrs[k]);
        printf("}");
    }
    printf("],\"aristas\":[");
    for (int i = 0; i < __na; i++) {
        Edge * e = __aristas[i];
        printf(i ? ",{" : "{");
        printf("\"dir\":%lu,\"libre\":%d,", (unsigned long)(uintptr_t)e, __libre(e));
        // (una arista liberada ya no se lee; si solo se liberó su target, se dice así: removeEdge)
        if (__libre(e)) { printf("\"t\":null,\"w\":0}"); continue; }
        if (__libre(e->target)) printf("\"t\":\"(liberado)\"");
        else __texto("t", e->target);
        printf(",\"w\":%d}", e->weight);
    }
    printf("]}\n");
}

int __voy(int n) { fflush(stdout); printf("@@L %d\n", n); fflush(stdout); return 0; }
int __voyf(int n) { fflush(stdout); printf("@@LF %d\n", n); fflush(stdout); return 0; }

// Antes de cada «p->campo» en las funciones del estudiante: si p es NULL, basura o memoria
// liberada, se avisa y se detiene el programa (el intérprete no siempre lo detecta solo).
void * __ck(void * p, int linea) {
    const char * tipo = p == NULL ? "NULL" : !__validoTexto(p) ? "BASURA" : __libre(p) ? "LIBERADO" : 0;
    if (tipo) {
        fflush(stdout);
        printf("@@FALLA %d %s\n", linea, tipo);
        fflush(stdout);
        exit(1);
    }
    return p;
}

// Antes de cada «*p» en las funciones del estudiante: solo NULL (#51).
void * __ckn(void * p, int linea) {
    if (p == NULL) {
        fflush(stdout);
        printf("@@FALLA %d NULL\n", linea);
        fflush(stdout);
        exit(1);
    }
    return p;
}

int __volcar(int linea, Graph * G) { __volcarCon("VIS", linea, G, 0, 0, 0, 0, 0, 0); return 0; }

int __volcarv(int linea, Graph * G, int nv, ...) {
    const char * nombres[16]; void * ptrs[16]; int tipos[16]; long ents[16]; double dbls[16];
    va_list a;
    va_start(a, nv);
    for (int k = 0; k < nv && k < 16; k++) {
        tipos[k] = va_arg(a, int);
        nombres[k] = va_arg(a, const char *);
        ptrs[k] = 0; ents[k] = 0; dbls[k] = 0;
        if (tipos[k] == 2) ents[k] = va_arg(a, long);
        else if (tipos[k] == 3) dbls[k] = va_arg(a, double);
        else ptrs[k] = va_arg(a, void *);
    }
    va_end(a);
    __volcarCon("VISF", linea, G, nv < 16 ? nv : 16, nombres, ptrs, tipos, ents, dbls);
    return 0;
}

// Después de cada línea del test, desde la que muestra lo que retornó la función: el valor va como «return»,
// para que el dibujo lo marque hasta el final del test. tipo: el código de volcado (2: entero, en n).
int __volcarr(int linea, Graph * G, int tipo, void * p, long n) {
    const char * nombres[1] = {"return"}; void * ptrs[1] = {p}; int tipos[1] = {tipo}; long ents[1] = {n}; double dbls[1] = {0};
    __volcarCon("VIS", linea, G, 1, nombres, ptrs, tipos, ents, dbls);
    return 0;
}
