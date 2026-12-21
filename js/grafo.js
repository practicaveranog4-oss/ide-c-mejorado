// Lab 5 (grafo dirigido con listas de adyacencia): tests declarativos, su descripción y el dibujo
// de las listas de adyacencia (cada nodo con su fila de aristas [destino | peso]).
//
// Un grafo se escribe como sus nodos en orden, cada uno con sus aristas:
//   [["Santiago", [["Lima", 230], ["Bogota", 350]]], ["Lima", []]]
// (null: no hay grafo todavía, lo crea createGraph).

const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cadena = t => JSON.stringify(String(t));

// Funciones que reciben textos que deben copiar (addNode, addEdge): el texto va en memoria dinámica
// que se llena con # al volver (textoTemporal / borrarTexto de ayudas.c).
const COPIAN = new Set(['addNode', 'addEdge']);

const textoAristas = as => as.length ? as.map(([t, w]) => `${t} ${w}`).join(', ') : 'sin aristas';
export function textoGrafo(grafo) {
  if (grafo == null) return ['grafo: NULL'];
  return [`nodos: ${grafo.length ? grafo.map(([n]) => n).join(', ') : 'ninguno'}`, ...grafo.map(([n, as]) => `${n} -> ${textoAristas(as)}`)];
}
function textoRetorno(f, r) {
  if (r === null || r === undefined) return 'NULL';
  if (f === 'getEdges') return `[${r.map(([t, w]) => `${t} ${w}`).join(', ')}]`;
  if (f === 'getAdjacentLabels') return `[${r.join(', ')}]`;
  return String(r);
}

// {codigo, esperado} de un test declarativo del grafo.
export function generarTestGrafo(t, retornos, variable = 'g') {
  const e = t.entrada ?? {}, s = t.salida ?? {};
  const lineas = [], esperado = [];
  const creado = Array.isArray(e.grafo);
  if (!creado) lineas.push('ensuciarMemoria();   // memoria con basura: se nota si algo no se inicializa');
  else {
    if (e.grafo.length) lineas.push(`const char * nodos[] = {${e.grafo.map(([n]) => cadena(n)).join(', ')}};`);
    lineas.push(`Graph * ${variable} = grafoCon(${e.grafo.length}, ${e.grafo.length ? 'nodos' : 'NULL'});`);
    for (const [n, as] of e.grafo) for (const [d, w] of as) lineas.push(`aristaCon(${variable}, ${cadena(n)}, ${cadena(d)}, ${w});`);
  }
  let k = 0, nt = 0;
  for (const [f, ...args] of t.llamadas ?? []) {
    if (f === 'createGraph') { lineas.push(`Graph * ${variable} = createGraph();`); continue; }
    // los textos: en memoria que se borra al volver (si la función debe copiarlos) o literales
    const temporales = [];
    const as = args.map(a => {
      if (typeof a !== 'string') return String(a);
      if (!COPIAN.has(f)) return cadena(a);
      const nombre = `texto${++nt}`;
      lineas.push(`char * ${nombre} = textoTemporal(${cadena(a)});`);
      temporales.push([nombre, a.length]);
      return nombre;
    });
    const llamada = `${f}(${[variable, ...as].join(', ')})`;
    const r = s.retornos?.[k];
    if (f === 'getWeight') { lineas.push(`retornoEntero(${llamada});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
    else if (f === 'getEdges') { lineas.push(`retornoAristas(${llamada});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
    else if (f === 'getAdjacentLabels') { lineas.push(`retornoEtiquetas(${variable}, ${as[0]}, ${llamada});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
    else lineas.push(`${llamada};`);
    for (const [nombre, n] of temporales) lineas.push(`borrarTexto(${nombre}, ${n});   // el texto deja de existir`);
  }
  lineas.push(`resultado(${variable});`);
  esperado.push(...textoGrafo(s.grafo));
  return { codigo: lineas.join('\n'), esperado: esperado.join('\n') };
}

// Descripción corta: entrada, llamadas y lo que se espera.
export function describirTestGrafo(t) {
  const e = t.entrada ?? {}, s = t.salida ?? {};
  const g = grafo => grafo == null ? 'sin grafo' : grafo.length ? grafo.map(([n, as]) => `${n}${as.length ? ` → ${as.map(([d, w]) => `${d} (${w})`).join(', ')}` : ''}`).join('; ') : 'grafo vacío';
  const llamadas = (t.llamadas ?? []).map(([f, ...a]) => f === 'createGraph' ? 'g = createGraph()' : `${f}(${['g', ...a.map(x => typeof x === 'string' ? `"${x}"` : x)].join(', ')})`).join('; ');
  let k = 0;
  const rets = (t.llamadas ?? []).filter(([f]) => ['getWeight', 'getEdges', 'getAdjacentLabels'].includes(f)).map(([f]) => textoRetorno(f, s.retornos?.[k++]));
  return { entrada: g(e.grafo), llamadas, salida: (rets.length ? `retorna ${rets.join(', ')}; ` : '') + `queda ${g(s.grafo)}` };
}

// ---------- Dibujo (en el detalle del test; 👁 Ver viene después) ----------

// Estado del dibujo: {nodos: [{label, aristas: [{t, w}]}]} (null: sin grafo).
const estadoDe = grafo => grafo == null ? null : { nodos: grafo.map(([label, as]) => ({ label, aristas: as.map(([t, w]) => ({ t, w })) })) };
export const estadoEntradaGrafo = t => estadoDe(t.entrada?.grafo);
export const estadoSalidaGrafo = t => estadoDe(t.salida?.grafo) ?? { nodos: [], nulo: true };
export const vacioGrafo = estado => !estado?.nodos?.length;

export function textoEsperadoGrafo(t) {
  let k = 0;
  return (t.llamadas ?? []).filter(([f]) => ['getWeight', 'getEdges', 'getAdjacentLabels'].includes(f))
    .map(([f]) => `<span class="ret">↩ ${esc(textoRetorno(f, t.salida?.retornos?.[k++]))}</span>`).join(' ');
}

const CH = 30;
export function svgGrafo(estado, nombre = 'g', opciones = {}) {
  const nodos = estado?.nodos ?? [];
  const s = [];
  const X0 = 40, WN = 116, WT = 112, WW = 44, GAP = 26, FILA = CH + 16;
  let y = 8, ancho = X0 + WN + 40;
  s.push(`<text x="4" y="${y + 18}" class="nombre">${esc(nombre)}</text>`);
  if (!nodos.length) {
    s.push(`<text x="${X0}" y="${y + 18}" class="nota-svg">${estado?.nulo ? 'NULL' : 'sin nodos (mapa vacío)'}</text>`);
    ancho = Math.max(ancho, X0 + 170);
    y += FILA;
  }
  for (const n of nodos) {
    // el nodo (la clave del mapa)
    s.push(`<rect x="${X0}" y="${y}" width="${WN}" height="${CH}" class="nodo"/>`);
    s.push(`<text x="${X0 + WN / 2}" y="${y + CH / 2 + 5}" class="dato">${esc(n.label)}</text>`);
    let x = X0 + WN;
    if (!n.aristas.length) { s.push(`<text x="${x + 10}" y="${y + CH / 2 + 5}" class="nota-svg">sin aristas</text>`); x += 90; }
    for (const a of n.aristas) {
      // flecha → [destino | peso]
      s.push(`<line x1="${x}" y1="${y + CH / 2}" x2="${x + GAP - 4}" y2="${y + CH / 2}" class="flecha next"/>`,
        `<polygon points="${x + GAP - 4},${y + CH / 2 - 4} ${x + GAP},${y + CH / 2} ${x + GAP - 4},${y + CH / 2 + 4}" class="punta next"/>`);
      x += GAP;
      s.push(`<rect x="${x}" y="${y}" width="${WT}" height="${CH}" class="nodo"/>`,
        `<text x="${x + WT / 2}" y="${y + CH / 2 + 5}" class="dato">${esc(a.t)}</text>`,
        `<rect x="${x + WT}" y="${y}" width="${WW}" height="${CH}" class="nodo"/>`,
        `<text x="${x + WT + WW / 2}" y="${y + CH / 2 + 5}" class="dato num">${esc(a.w)}</text>`);
      x += WT + WW;
    }
    ancho = Math.max(ancho, x + 20);
    y += FILA;
  }
  const alto = y + 4;
  return `<svg class="memoria grafo" viewBox="0 0 ${ancho} ${alto}" style="max-width:${Math.round(ancho * (opciones.escala ?? 0.8))}px" role="img" aria-label="Listas de adyacencia del grafo">${s.join('')}</svg>`;
}
