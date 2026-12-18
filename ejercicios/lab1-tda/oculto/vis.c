// Volcado de la memoria del Lab 1 (uso de listas y pilas) para la visualización (oculto).
// Imprime una línea «@@VIS <línea> {json}» con las listas y pilas del test (las que el test nombró con
// nombrar()), las que aparecen en las variables de la función del estudiante (p. ej. una pila auxiliar)
// y la cadena. Cada elemento se muestra como el entero (o el carácter) al que apunta: el tamaño de su
// malloc dice cuál de los dos es. Revisa cada puntero antes de usarlo.
#include <stdint.h>
#include <stdarg.h>
#include <unistd.h>
#include "arraylist.h"

#undef malloc
#undef calloc
#undef free
// arraylist.h no incluye <stdlib.h>: si el estudiante lo incluyó después de los #define de malloc/free,
// sus prototipos quedaron con otro nombre. Se declaran aquí los de verdad.
#include <stdio.h>
void * malloc(unsigned long);
void * calloc(unsigned long, unsigned long);
void free(void *);
void exit(int);

// ---------- memoria: qué se reservó (y de qué tamaño) y qué se liberó ----------
#define __MAXR 512
static void * __res[__MAXR];
static unsigned long __tam[__MAXR];
static int __nr;
#define __MAXL 128
static void * __lib[__MAXL];
static int __nl;
static void __olvidar(void * p) { for (int i = 0; i < __nl; i++) if (__lib[i] == p) { __lib[i] = __lib[--__nl]; return; } }
static void __anotar(void * p, unsigned long n) {
    if (p == NULL) return;
    for (int i = 0; i < __nr; i++) if (__res[i] == p) { __tam[i] = n; return; }
    if (__nr < __MAXR) { __res[__nr] = p; __tam[__nr++] = n; }
}
void __liberar(void * p) { if (p != NULL && __nl < __MAXL) { __olvidar(p); __lib[__nl++] = p; } free(p); }
void * __reservar(unsigned long n) { void * p = malloc(n); __olvidar(p); __anotar(p, n); return p; }
void * __reservarc(unsigned long a, unsigned long b) { void * p = calloc(a, b); __olvidar(p); __anotar(p, a * b); return p; }
static int __libre(void * p) { for (int i = 0; i < __nl; i++) if (__lib[i] == p) return 1; return 0; }
static long __tamano(void * p) { for (int i = 0; i < __nr; i++) if (__res[i] == p) return (long)__tam[i]; return -1; }

static int __valido(void * p, unsigned long tam) {
    uintptr_t a = (uintptr_t)p;
    return p != NULL && a > 4096 && a + tam <= (uintptr_t)sbrk(0);
}

// ---------- estructuras nombradas por el test ----------
#define __MAXE 8
static void * __eptr[__MAXE];
static const char * __enom[__MAXE];
static int __etipo[__MAXE];   // 0 List, 1 Stack, 2 texto (char *), 3 Queue
static int __ne;
void nombrar(void * p, const char * nombre, int tipo) {
    for (int i = 0; i < __ne; i++) if (__eptr[i] == p || __enom[i] == nombre) { __eptr[i] = p; __enom[i] = nombre; __etipo[i] = tipo; return; }
    if (__ne < __MAXE) { __eptr[__ne] = p; __enom[__ne] = nombre; __etipo[__ne++] = tipo; }
}

static void __caracter(char c) {
    if (c == '"' || c == '\\') printf("\\%c", c);
    else if (c < 32 || c > 126) printf("?");
    else printf("%c", c);
}

// Un elemento: el entero (o el carácter, si su malloc fue de 1 byte) al que apunta.
static void __elemento(void * d) {
    if (d == NULL) { printf("null"); return; }
    if (__libre(d)) { printf("{\"libre\":1}"); return; }
    long t = __tamano(d);
    if (t == 1 && __valido(d, 1)) { printf("{\"c\":\""); __caracter(*(char *)d); printf("\"}"); return; }
    if (__valido(d, sizeof(int))) printf("%d", *(int *)d); else printf("\"?\"");
}

// Una lista (o pila): sus elementos (data[0..size-1]), size y current.
static void __lista(const char * nombre, const char * tipo, List * L) {
    printf("{\"nombre\":\"%s\",\"tipo\":\"%s\",", nombre, tipo);
    if (L == NULL) { printf("\"nulo\":1}"); return; }
    if (((uintptr_t)L) % sizeof(void *) || !__valido(L, sizeof(List)) || __libre(L)) { printf("\"basura\":1}"); return; }
    int n = L->size;
    if (n < 0 || n > 100) { printf("\"basura\":1}"); return; }
    printf("\"dir\":%lu,\"size\":%d,\"current\":%d,\"datos\":[", (unsigned long)(uintptr_t)L, n, L->current);
    for (int i = 0; i < n; i++) { if (i) printf(","); __elemento(L->data[i]); }
    printf("],\"dirs\":[");   // la dirección de cada elemento: para ver si dos pilas tienen los mismos punteros
    for (int i = 0; i < n; i++) printf(i ? ",%lu" : "%lu", (unsigned long)(uintptr_t)L->data[i]);
    printf("]}");
}

static void __textoJson(char * s) {
    printf("{\"t\":\"");
    for (int i = 0; i < 40 && __valido(s + i, 1) && s[i]; i++) __caracter(s[i]);
    printf("\"}");
}

// Variables: tipos[k] = 1 void * (dato), 2 entero, 3 double, 5 Stack *, 6 int *, 7 char *, 8 List *, 9 Queue *.
static void __volcarCon(const char * marca, int linea, List * L, const char * nomL, int nv, const char ** nombres, void ** ptrs,
                        const int * tipos, const long * ents, const double * dbls) {
    fflush(stdout);
    printf("@@%s %d {\"listas\":[", marca, linea);
    int primera = 1;
    const char * cadena = NULL;
    char * textoCadena = NULL;
    // las del test, en su orden
    for (int i = 0; i < __ne; i++) {
        if (__etipo[i] == 2) { cadena = __enom[i]; textoCadena = (char *)__eptr[i]; continue; }
        if (!primera) printf(",");
        primera = 0;
        __lista(__enom[i], __etipo[i] == 1 ? "Stack" : __etipo[i] == 3 ? "Queue" : "List", (List *)__eptr[i]);
    }
    // las de la función que el test no conoce (una pila auxiliar, la lista que se está creando…)
    void * vistos[20]; int nvi = 0;
    for (int k = -1; k < nv && k < 16; k++) {
        void * p = k < 0 ? (void *)L : ptrs[k];
        int t = k < 0 ? 8 : tipos[k];
        const char * nom = k < 0 ? nomL : nombres[k];
        if ((t != 5 && t != 8 && t != 9) || p == NULL || nom == NULL) continue;
        int conocida = 0;
        for (int i = 0; i < __ne; i++) if (__eptr[i] == p) conocida = 1;
        for (int j = 0; j < nvi; j++) if (vistos[j] == p) conocida = 1;
        if (conocida) continue;
        if (nvi < 20) vistos[nvi++] = p;
        if (!primera) printf(",");
        primera = 0;
        __lista(nom, t == 5 ? "Stack" : t == 9 ? "Queue" : "List", (List *)p);
    }
    printf("]");
    if (cadena) {
        printf(",\"cadena\":{\"nombre\":\"%s\",\"texto\":", cadena);
        if (textoCadena && __valido(textoCadena, 1)) __textoJson(textoCadena); else printf("null");
        printf("}");
    }
    // variables: los punteros a listas como etiquetas (a qué estructura apuntan); el resto, su valor
    printf(",\"vars\":[");
    int nimp = 0;
    for (int k = -1; k < nv && k < 16; k++) {
        void * p = k < 0 ? (void *)L : ptrs[k];
        int t = k < 0 ? 8 : tipos[k];
        const char * nom = k < 0 ? nomL : nombres[k];
        if (nom == NULL) continue;
        printf(nimp++ ? ",{" : "{");
        printf("\"nombre\":\"%s\",", nom);
        if (t == 5 || t == 8 || t == 9) {   // apunta a una lista, pila o cola: cuál (por su dirección)
            if (p == NULL) printf("\"lista\":null");
            else printf("\"lista\":%lu", (unsigned long)(uintptr_t)p);
        }
        else if (t == 1 || t == 6) {   // void * / int *: el entero (o carácter) al que apunta
            printf("\"dato\":");
            __elemento(p);
        }
        else if (t == 7) {   // char *: la cadena del test, o un carácter suelto
            char * s = (char *)p;
            if (s == NULL) printf("\"dato\":null");
            else if (s == textoCadena) printf("\"cadena\":1");
            else { printf("\"dato\":"); __elemento(s); }
        }
        else if (t == 2) printf("\"valor\":%ld", ents[k]);
        else printf("\"valor\":%g", dbls[k]);
        printf("}");
    }
    printf("]}\n");
}

int __voy(int n) { fflush(stdout); printf("@@L %d\n", n); fflush(stdout); return 0; }
int __voyf(int n) { fflush(stdout); printf("@@LF %d\n", n); fflush(stdout); return 0; }

void * __ck(void * p, int linea) {
    const char * tipo = p == NULL ? "NULL" : !__valido(p, 1) ? "BASURA" : __libre(p) ? "LIBERADO" : 0;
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

int __volcar(int linea, List * L) { __volcarCon("VIS", linea, NULL, NULL, 0, 0, 0, 0, 0, 0); return 0; }

int __volcarv(int linea, List * L, int nv, ...) {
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
    __volcarCon("VISF", linea, NULL, NULL, nv < 16 ? nv : 16, nombres, ptrs, tipos, ents, dbls);   // las List * llegan como variables (8)
    return 0;
}

// Después de cada línea del test, desde la que muestra lo que retornó la función: el valor va como «return»,
// para que el dibujo lo marque hasta el final del test. tipo: el código de volcado (2: entero, en n).
int __volcarr(int linea, List * L, int tipo, void * p, long n) {
    const char * nombres[1] = {"return"}; void * ptrs[1] = {p}; int tipos[1] = {tipo}; long ents[1] = {n}; double dbls[1] = {0};
    __volcarCon("VIS", linea, NULL, NULL, 1, nombres, ptrs, tipos, ents, dbls);
    return 0;
}
