// Escribe aquí tus funciones, una a la vez.
// Las que no escribas usan la solución del curso (oculta), así puedes probar cada una por separado.
// Usa la lista, la pila y la cola solo con sus operaciones (arraylist.h, stack.h y queue.h).
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "arraylist.h"
#include "stack.h"
#include "queue.h"

// Funciones auxiliares que puedes usar para revisar tus ejercicios (no las modifiques).
void imprime_lista(List *L) {
   int *dato;
   dato = (int*)first(L);
   printf("[");
   while(dato != NULL) {
      printf("%d ", *dato);
      dato = (int*)next(L);
   }
   printf("]\n");
}

// Ojo: la pila se vacía al imprimir y se imprime desde el tope.
void imprime_y_vacia_pila(Stack *P) {
   void *dato;
   printf("[");
   while((dato = pop(P)) != NULL) {
      printf("%d ", *(int*)dato);
   }
   printf("]\n");
}
