// Escribe aquí tus funciones, una a la vez.
// Las que no escribas usan la implementación del curso (oculta),
// así puedes probar cada función por separado.
#include <stdlib.h>
#include <string.h>
#include "graph.h"
#include "list.h"
#include "map.h"

/* =========================================
 *         ESTRUCTURAS INTERNAS
 *   (no las borres: tus funciones las usan)
 * ========================================= */

struct Graph {
    // Un solo mapa basta: Llave (char* label) -> Valor (List* de Edge*)
    Map* adjacencyMap;
};

// Función auxiliar para comparar strings en el mapa
int is_equal_string(void *key1, void *key2) {
    return strcmp((char*)key1, (char*)key2) == 0;
}

// Ya viene hecha: libera todo el grafo (aristas, listas, etiquetas y el mapa).
void destroyGraph(Graph* g) {
    if (!g) return;

    MapPair* pair = map_first(g->adjacencyMap);
    while (pair != NULL) {
        char* label = (char*)pair->key;
        List* edgesList = (List*)pair->value;

        // 1. Liberar cada Arista (y su string 'target')
        Edge* e = (Edge*)list_first(edgesList);
        while (e != NULL) {
            free(e->target); // Liberamos la copia del string destino
            free(e);         // Liberamos la arista
            e = (Edge*)list_next(edgesList);
        }

        // 2. Liberar la Lista
        list_clean(edgesList);
        free(edgesList);

        // 3. Liberar la llave del mapa (el label origen)
        free(label);

        pair = map_next(g->adjacencyMap);
    }

    // 4. Limpiar y liberar el mapa y el grafo
    map_clean(g->adjacencyMap);
    free(g->adjacencyMap);
    free(g);
}

/* =========================================
 *         TUS FUNCIONES
 * ========================================= */
