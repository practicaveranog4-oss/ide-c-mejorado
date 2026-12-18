#ifndef QUEUE_H
#define QUEUE_H
#include "arraylist.h"

// La cola, hecha con la lista (como la pila en stack.h). Los nombres son los de DataArcade.
typedef List Queue;

// Esta función crea una cola vacía y devuelve un puntero a la cola.
Queue *create_queue() { return create_list(); }

// Esta función agrega un elemento al final de la cola.
void enqueue(Queue *queue, void *data) { pushBack(queue, data); }

// Esta función devuelve un puntero al primer elemento de la cola (el frente), sin sacarlo.
// Si la cola está vacía retorna NULL.
void *front(Queue *queue) { return first(queue); }

// Esta función saca el primer elemento de la cola (el frente) y lo devuelve.
// Si la cola está vacía retorna NULL.
void *dequeue(Queue *queue) { return popFront(queue); }

// Esta función retorna 1 si la cola está vacía y 0 si no.
int isEmpty(Queue *queue) { return get_size(queue) == 0; }

#endif /* QUEUE_H */
