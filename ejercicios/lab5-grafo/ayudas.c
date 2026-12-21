// ayudas.c: funciones auxiliares que usan los tests.
// NO se deben cambiar (este archivo es de solo lectura).
//
// Cada test arma un grafo de entrada (grafoCon, aristaCon), llama a tu función y muestra lo
// que retorna y cómo quedó el grafo (resultado). Estas funciones trabajan directo sobre el
// mapa y las listas del curso (map_insert, list_pushBack…), sin llamar a tus funciones.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <unistd.h>
#include "graph.h"
#include "list.h"
#include "map.h"

// ¿El puntero apunta a memoria reservada? (para no caerse con punteros basura)
static int valido(void * p) {
    uintptr_t a = (uintptr_t)p;
    return p != NULL && a > 4096 && a < (uintptr_t)sbrk(0);
}

// Llena con basura un poco de memoria y la libera: si createGraph no inicializa algo, se nota.
void ensuciarMemoria(void) {
    void * p[8];
    for (int i = 0; i < 8; i++) { p[i] = malloc(sizeof(Graph *) * 4); memset(p[i], 0x5A, sizeof(Graph *) * 4); }
    for (int i = 7; i >= 0; i--) free(p[i]);
}

static char * copia(const char * t) {
    char * c = (char *)malloc(strlen(t) + 1);
    strcpy(c, t);
    return c;
}

// Un grafo con los nodos dados (en ese orden) y sin aristas.
Graph * grafoCon(int n, const char ** nodos) {
    Graph * g = (Graph *)malloc(sizeof(Graph));
    g->adjacencyMap = map_create(is_equal_string);
    for (int i = 0; i < n; i++) map_insert(g->adjacencyMap, copia(nodos[i]), list_create());
    return g;
}

// Agrega la arista src -> dest con su peso (src ya es un nodo del grafo).
void aristaCon(Graph * g, const char * src, const char * dest, int peso) {
    MapPair * par = map_search(g->adjacencyMap, (void *)src);
    Edge * e = (Edge *)malloc(sizeof(Edge));
    e->target = copia(dest);
    e->weight = peso;
    list_pushBack((List *)par->value, e);
}

// Un texto en memoria dinámica, que la función recibe como label (addNode, addEdge)…
char * textoTemporal(const char * t) {
    return copia(t);
}

// …y que al volver se llena con # (si guardaste el puntero en vez de una copia, se verá ###).
void borrarTexto(char * t, int n) {
    memset(t, '#', n);
}

// Imprime un texto guardado en el grafo (o NULL, o basura).
static void texto(const char * t) {
    if (t == NULL) { printf("NULL"); return; }
    if (!valido((void *)t)) { printf("basura"); return; }
    printf("%s", t);
}

// Las aristas de una lista: «Lima 230, Bogota 350» (o «sin aristas»).
static void aristas(List * L) {
    int n = 0;
    for (Edge * e = (Edge *)list_first(L); e != NULL && n < 50; e = (Edge *)list_next(L), n++) {
        if (n) printf(", ");
        if (!valido(e)) { printf("basura"); break; }
        texto(e->target);
        printf(" %d", e->weight);
    }
    if (!n) printf("sin aristas");
}

// Cómo quedó el grafo:
//   nodos: Santiago, Lima, Miami
//   Santiago -> Lima 230, Bogota 350
//   Lima -> sin aristas
void resultado(Graph * g) {
    if (g == NULL) { printf("grafo: NULL\n"); return; }
    if (!valido(g)) { printf("grafo: basura\n"); return; }
    if (g->adjacencyMap == NULL) { printf("adjacencyMap: NULL\n"); return; }
    if (!valido(g->adjacencyMap)) { printf("adjacencyMap: basura\n"); return; }
    MapPair * pares[50];
    int n = 0;
    for (MapPair * p = map_first(g->adjacencyMap); p != NULL && n < 50; p = map_next(g->adjacencyMap)) pares[n++] = p;
    printf("nodos: ");
    for (int i = 0; i < n; i++) { if (i) printf(", "); texto((char *)pares[i]->key); }
    if (!n) printf("ninguno");
    printf("\n");
    for (int i = 0; i < n; i++) {
        texto((char *)pares[i]->key);
        printf(" -> ");
        List * L = (List *)pares[i]->value;
        if (L == NULL) printf("NULL (sin lista de aristas)");
        else if (!valido(L)) printf("basura");
        else aristas(L);
        printf("\n");
    }
}

// Lo que retornó una función que retorna un número (getWeight): «retorna: 340».
void retornoEntero(long n) {
    printf("retorna: %ld\n", n);
}

// La lista de aristas de un nodo, como está en el mapa (o NULL si el nodo no existe).
static List * suLista(Graph * g, const char * label) {
    if (g == NULL || label == NULL) return NULL;
    MapPair * par = map_search(g->adjacencyMap, (void *)label);
    return par ? (List *)par->value : NULL;
}

// Lo que retornó getEdges: «retorna: [Lima 230, Bogota 350]» (o NULL), y si es la lista del
// mapa o una copia (debe ser la misma lista).
void retornoAristas(List * L, Graph * g, const char * label) {
    if (L == NULL) { printf("retorna: NULL\n"); return; }
    if (!valido(L)) { printf("retorna: basura\n"); return; }
    List * suya = suLista(g, label);
    if (suya != NULL && L != suya) { printf("retorna: otra lista (debe ser la misma lista de aristas que está en el mapa)\n"); return; }
    printf("retorna: [");
    int n = 0;
    for (Edge * e = (Edge *)list_first(L); e != NULL && n < 50; e = (Edge *)list_next(L), n++) {
        if (n) printf(", ");
        if (!valido(e)) { printf("basura"); break; }
        texto(e->target);
        printf(" %d", e->weight);
    }
    printf("]\n");
}

// Lo que retornó getAdjacentLabels: «retorna: [Lima, Bogota]», y si es una lista nueva o la
// misma lista de aristas del nodo (que no se debe entregar: tiene Edge *, no textos).
void retornoEtiquetas(List * L, Graph * g, const char * label) {
    if (L == NULL) { printf("retorna: NULL\n"); return; }
    if (!valido(L)) { printf("retorna: basura\n"); return; }
    List * suyas = suLista(g, label);
    if (L == suyas) { printf("retorna: la misma lista de aristas del nodo (debe ser una lista nueva)\n"); return; }
    printf("retorna: [");
    int n = 0;
    for (void * d = list_first(L); d != NULL && n < 50; d = list_next(L), n++) {
        if (n) printf(", ");
        int esArista = 0;   // ¿guardaste el Edge * en vez de su target?
        if (suyas) for (Edge * e = (Edge *)list_first(suyas); e != NULL; e = (Edge *)list_next(suyas)) if ((void *)e == d) esArista = 1;
        if (esArista) printf("(un Edge *, no su target)");
        else texto((char *)d);
    }
    printf("]\n");
}
