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
// las funciones que retornan algo (y la ayuda que lo imprime)
const RETORNAN = { getWeight: 'retornoEntero', gradoSalida: 'retornoEntero', costoRuta: 'retornoEntero', getEdges: 'retornoAristas', getAdjacentLabels: 'retornoEtiquetas' };
function textoRetorno(f, r) {
  if (r === null || r === undefined) return 'NULL';
  if (f === 'getEdges') return `[${r.map(([t, w]) => `${t} ${w}`).join(', ')}]`;
  if (f === 'getAdjacentLabels') return `[${r.join(', ')}]`;
  return String(r);
}

// Una llamada [f, ...args] puede terminar con {grafo: null}: se llama con el grafo NULL (addNode(NULL, "Lima")).
const esSinGrafo = a => a && typeof a === 'object' && !Array.isArray(a);
const partes = todos => ({ sinGrafo: todos.some(esSinGrafo), args: todos.filter(a => !esSinGrafo(a)) });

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
  let k = 0, nt = 0, nr = 0;
  for (const [f, ...todos] of t.llamadas ?? []) {
    if (f === 'createGraph') { lineas.push(`Graph * ${variable} = createGraph();`); continue; }
    const { sinGrafo, args } = partes(todos);
    // los textos: en memoria que se borra al volver (si la función debe copiarlos) o literales
    const temporales = [];
    const as = args.map(a => {
      if (a === null) return 'NULL';
      // una lista de nombres (costoRuta): se arma antes, con los textos literales
      if (Array.isArray(a)) {
        const nombre = `ruta${++nr}`;
        lineas.push(`List * ${nombre} = list_create();`);
        for (const x of a) lineas.push(`list_pushBack(${nombre}, ${cadena(x)});`);
        return nombre;
      }
      if (typeof a !== 'string') return String(a);
      if (!COPIAN.has(f)) return cadena(a);
      const nombre = `texto${++nt}`;
      lineas.push(`char * ${nombre} = textoTemporal(${cadena(a)});`);
      temporales.push([nombre, a.length]);
      return nombre;
    });
    const llamada = `${f}(${[sinGrafo ? 'NULL' : variable, ...as].join(', ')})`;
    const r = s.retornos?.[k];
    if (RETORNAN[f] === 'retornoEntero') { lineas.push(`retornoEntero(${llamada});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
    else if (f === 'getEdges') { lineas.push(`retornoAristas(${llamada}, ${variable}, ${as[0]});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
    else if (f === 'getAdjacentLabels') { lineas.push(`retornoEtiquetas(${llamada}, ${variable}, ${as[0]});`); esperado.push(`retorna: ${textoRetorno(f, r)}`); k++; }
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
  const llamadas = (t.llamadas ?? []).map(([f, ...todos]) => {
    if (f === 'createGraph') return 'g = createGraph()';
    const { sinGrafo, args } = partes(todos);
    return `${f}(${[sinGrafo ? 'NULL' : 'g', ...args.map(x => x === null ? 'NULL' : Array.isArray(x) ? `[${x.join(', ')}]` : typeof x === 'string' ? `"${x}"` : x)].join(', ')})`;
  }).join('; ');
  let k = 0;
  const rets = (t.llamadas ?? []).filter(([f]) => RETORNAN[f]).map(([f]) => textoRetorno(f, s.retornos?.[k++]));
  return { entrada: g(e.grafo), llamadas, salida: (rets.length ? `retorna ${rets.join(', ')}; ` : '') + `queda ${g(s.grafo)}` };
}

// ---------- Dibujo ----------
// Se prioriza el grafo clásico (círculos y flechas con su peso, cada nodo en un lugar fijo); las listas
// de adyacencia (la memoria: cada nodo con su fila [destino | peso]) van en un desplegable bajo él
// (decisión de Mati, 21/12). Los dos destacan lo mismo: las variables de la función y lo que no coincide.
//
// Un estado de dibujo, venga de un test o de vis.c, se normaliza a:
//   {grafo: 'ok' | null | '?', mapa: 'ok' | null | '?', nodos: [{label, aristas: [{t, w, id}] | null | '?', lista}],
//    sueltas: [{id, t, w}], listas: [{id, elems: [texto | {arista}]}] (las que no son de un nodo), vars}
// label y t: un texto, null o '?' (basura).

// Posiciones fijas de los nodos (las elige el generador: visual.posiciones en ejercicio.json, como un mapa).
let POS = {};
export function usarPosiciones(p) { if (p) POS = p; }

const txt = x => x === null || x === undefined ? null : x === '?' ? '?' : typeof x === 'object' ? x.t : String(x);
const estadoDe = grafo => grafo == null ? { grafo: null, nodos: [] }
  : { grafo: 'ok', mapa: 'ok', nodos: grafo.map(([label, as]) => ({ label, aristas: as.map(([t, w]) => ({ t, w })) })) };

export function normalizar(e) {
  if (!e || e.normal) return e;
  if (!('listas' in e) && !('aristas' in e)) return { ...e, normal: true };   // ya viene de un test
  const G = e.grafo === null ? null : e.grafo === '?' ? '?' : 'ok';
  const mapa = G !== 'ok' ? G : e.grafo.mapa === null ? null : e.grafo.mapa === '?' ? '?' : 'ok';
  const A = (e.aristas ?? []).map((a, id) => ({ id, t: txt(a.t), w: a.w, libre: !!a.libre }));
  const listas = e.listas ?? [];
  const usadas = new Set(), deNodo = new Set();
  const nodos = (e.nodos ?? []).map(n => {
    const L = n.lista;
    let aristas = L === null ? null : L === '?' || !listas[L] ? '?' : listas[L].elems.map(x => Number.isInteger(x) ? (usadas.add(x), A[x]) : { t: '?', w: '?' });
    if (Number.isInteger(L)) deNodo.add(L);
    return { label: txt(n.label), aristas, lista: L };
  });
  const sueltas = A.filter(a => !usadas.has(a.id));
  const otras = listas.map((l, id) => ({ id, elems: l.elems.map(x => Number.isInteger(x) ? { arista: x } : txt(x)) })).filter(l => !deNodo.has(l.id));
  return { grafo: G, mapa, nodos, sueltas, listas: otras, aristasPorId: A, vars: e.vars ?? [], normal: true };
}

export const estadoEntradaGrafo = t => ({ ...estadoDe(t.entrada?.grafo), normal: true, pos: t.posiciones });
export const estadoSalidaGrafo = t => ({ ...estadoDe(t.salida?.grafo), normal: true, pos: t.posiciones });
export const vacioGrafo = estado => { const e = normalizar(estado); return !e || (e.grafo !== 'ok' && !(e.vars ?? []).length); };

export function textoEsperadoGrafo(t) {
  let k = 0;
  return (t.llamadas ?? []).filter(([f]) => ['getWeight', 'getEdges', 'getAdjacentLabels'].includes(f))
    .map(([f]) => `<span class="ret">↩ ${esc(textoRetorno(f, t.salida?.retornos?.[k++]))}</span>`).join(' ');
}

// ---------- Comparación con lo esperado (al final de un test) ----------
const claveArista = (n, a) => `${n}→${a.t}`;
export function compararGrafo(estado, salida) {
  const e = normalizar(estado), esp = salida?.grafo;
  const marcas = { nodos: new Map(), aristas: new Map() }, fallas = [];
  if (esp === undefined) return { marcas, fallas };
  if (!e || e.grafo !== 'ok') return { marcas, fallas: esp === null ? [] : ['grafo'] };
  if (e.mapa !== 'ok') return { marcas, fallas: ['mapa'] };
  let nodosMal = 0, aristasMal = 0, textosMal = 0;
  e.nodos.forEach((n, i) => {
    const en = esp[i];
    const ok = en && en[0] === n.label;
    marcas.nodos.set(i, ok ? 'ok' : 'mal');
    if (!ok) { nodosMal++; if (n.label === '?' || /#/.test(n.label ?? '')) textosMal++; }
    const as = Array.isArray(n.aristas) ? n.aristas : [];
    if (!Array.isArray(n.aristas)) { if (en) aristasMal++; return; }
    as.forEach((a, k) => {
      const ea = en?.[1]?.[k];
      const bien = ok && ea && ea[0] === a.t && ea[1] === a.w;
      marcas.aristas.set(`${i}.${k}`, bien ? 'ok' : 'mal');
      if (!bien) { aristasMal++; if (a.t === '?' || /#/.test(a.t ?? '')) textosMal++; }
    });
    if (ok && (en[1] ?? []).length > as.length) aristasMal++;
  });
  if (esp.length > e.nodos.length) nodosMal++;
  if (nodosMal) fallas.push('nodos');
  if (aristasMal) fallas.push('aristas');
  if (textosMal) fallas.push('textos');
  return { marcas, fallas };
}
export const nombresFallasGrafo = { grafo: 'el grafo (g)', mapa: 'el mapa (adjacencyMap)', nodos: 'los nodos del grafo', aristas: 'las aristas (destino y peso, en orden)', textos: 'las copias de los nombres (label, target)' };

// Lo que se espera al final, anotado bajo el dibujo: «→ queda Santiago → Lima 230; Lima».
export function esperadoGrafo(estado, salida) {
  const e = normalizar(estado), esp = salida?.grafo;
  if (esp === undefined) return {};
  const actual = e?.grafo === 'ok' && e.mapa === 'ok' ? e.nodos.map(n => [n.label, Array.isArray(n.aristas) ? n.aristas.map(a => [a.t, a.w]) : n.aristas]) : null;
  const corto = g => g === null ? 'sin grafo' : g.length ? g.map(([n, as]) => `${n}${as.length ? ` → ${as.map(([d, w]) => `${d} ${w}`).join(', ')}` : ''}`).join('; ') : 'grafo vacío';
  return { texto: JSON.stringify(actual) === JSON.stringify(esp) ? '' : `→ queda ${corto(esp)}` };
}

// ---------- Variables ----------
// Por qué se cayó el programa en una línea (👁 Ver): el puntero NULL o con basura que la línea sigue
// (par->value, e->target, g->adjacencyMap) o el texto NULL que le pasa a strcmp / strlen / strcpy.
export function diagnosticarGrafo(linea, estado, nombre = 'g') {
  if (!estado) return null;
  const vars = estado.vars ?? [];
  const c = s => `<code>${esc(s)}</code>`;
  // qué es cada nombre: {clase, valor} (valor null: NULL; '?': basura; otro: apunta a algo)
  const queEs = n => {
    if (n === nombre) return { clase: 'grafo', valor: estado.grafo === null ? null : estado.grafo === '?' ? '?' : 1 };
    const v = vars.find(x => x.nombre === n);
    if (!v) return null;
    for (const k of ['arista', 'par', 'lista', 'texto', 'dato']) if (k in v) return { clase: k, valor: v[k] };
    return null;
  };
  const sin = linea.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/\/\/.*$/, '').replace(/\(\s*(?:const\s+)?(?:char|Edge|List|MapPair|Graph|void)\s*\*\s*\)/g, '');
  // 1. a->campo con a NULL o basura
  for (const m of sin.matchAll(/\b([A-Za-z_]\w*)\s*->\s*([A-Za-z_]\w*)/g)) {
    if (/(->|\.)\s*$/.test(sin.slice(0, m.index))) continue;
    const q = queEs(m[1]);
    if (!q || (q.valor !== null && q.valor !== '?')) continue;
    const hace = `la línea hace ${c(`${m[1]}->${m[2]}`)}`;
    if (q.valor === '?') return q.clase === 'grafo'
      ? `${c(m[1])} tiene basura: todavía no apunta a un grafo (¿falta ${c(`${m[1]} = (Graph *)malloc(sizeof(Graph))`)}?), y ${hace}.`
      : `${c(m[1])} tiene basura (no se inicializó o apunta a memoria inválida), y ${hace}.`;
    if (q.clase === 'grafo') return `${c(m[1])} es NULL, y ${hace}. La primera línea de la función (${c(`if (!${m[1]} || …) return`)}) es la que revisa eso: no la borres.`;
    if (q.clase === 'par') return `${c(m[1])} es NULL, y ${hace}. ${c('map_search')} retorna NULL cuando el nodo no está en el mapa: revisa ${c(`if (${m[1]} == NULL)`)} antes de usarlo.`;
    if (q.clase === 'arista') return `${c(m[1])} es NULL, y ${hace}. ${c('list_first')} y ${c('list_next')} retornan NULL cuando no quedan aristas: el ciclo debe seguir solo mientras ${c(`${m[1]} != NULL`)}.`;
    return `${c(m[1])} es NULL, y ${hace} (no se puede seguir un puntero NULL).`;
  }
  // 2. un texto NULL en strcmp, strlen, strcpy (con gcc, el programa se cae)
  for (const m of sin.matchAll(/\b(strcmp|strncmp|strlen|strcpy)\s*\(([^()]*)\)/g)) {
    for (const a of m[2].split(',').map(x => x.trim())) {
      if (/^key[12]$/.test(a)) return `el mapa llama a ${c('is_equal_string')} para comparar los nombres, y le llegó un texto NULL (desde ${c('map_search')} o ${c('map_insert')}). Revisa que el texto que buscas no sea NULL: eso hace la primera línea de tu función.`;
      const q = queEs(a);
      if (q?.clase === 'texto' && q.valor === null) return `${c(a)} es NULL, y ${c(m[1])} no puede leer un texto NULL. La primera línea de la función revisa que los textos no sean NULL: no la borres.`;
    }
  }
  return null;
}

export function htmlVariablesGrafo(estado) {
  const e = normalizar(estado), vars = e?.vars ?? [];
  const nodoDeLista = L => e.nodos.find(n => n.lista === L)?.label;
  const listaTexto = L => {
    if (L === null) return 'NULL';
    if (L === '?') return '? (basura)';
    const de = nodoDeLista(L);
    if (de != null) return `la lista de aristas de ${de}`;
    const l = (e.listas ?? []).find(x => x.id === L);
    return l ? `[${l.elems.map(x => typeof x === 'object' && x ? `Edge * ${e.aristasPorId[x.arista]?.t ?? '?'}` : x ?? 'NULL').join(', ')}]` : 'una lista';
  };
  const aristaTexto = a => a === null ? 'NULL' : a === '?' ? '? (basura)' : e.aristasPorId[a]?.libre ? 'liberada (free)' : `→ ${e.aristasPorId[a]?.t ?? '?'} ${e.aristasPorId[a]?.w ?? ''}`;
  const valor = v => 'valor' in v ? String(v.valor)
    : 'texto' in v ? (v.texto === null ? 'NULL' : v.texto === '?' ? '? (basura)' : `"${v.texto.t}"`)
    : 'dato' in v ? (v.dato === null ? 'NULL' : v.dato === '?' ? '? (basura)' : `→ ${v.dato}`)
    : 'arista' in v ? aristaTexto(v.arista)
    : 'par' in v ? (v.par === null ? 'NULL' : v.par === '?' ? '? (basura)' : `→ par ${e.nodos[v.par]?.label ?? '?'}`)
    : 'lista' in v ? listaTexto(v.lista) : '';
  const ret = vars.find(v => v.nombre === 'return');
  const otras = vars.filter(v => v.nombre !== 'return');
  let h = '';
  if (ret) h += `<p class="retorno">↩ retorna <b>${esc(valor(ret))}</b></p>`;
  if (otras.length) h += `<table class="tabla-vars"><tr><th>variable</th><th>valor</th></tr>${otras.map(v =>
    `<tr><td><code>${esc(v.nombre)}</code></td><td><code>${esc(valor(v))}</code></td></tr>`).join('')}</table>`;
  return h;
}

// ---------- SVG ----------
const R = 38;
const marcador = c => `<marker id="g-punta-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="punta ${c}"/></marker>`;

// Lugar de cada nodo: el elegido en el generador, o el siguiente libre de una grilla abajo.
function lugares(nombres, pos) {
  const L = new Map(), ocupados = Object.values(pos);
  const maxY = ocupados.length ? Math.max(...ocupados.map(p => p[1])) : 0;
  let libre = 0;
  for (const n of nombres) {
    if (L.has(n)) continue;
    if (pos[n]) { L.set(n, pos[n]); continue; }
    L.set(n, [70 + (libre % 6) * 110, maxY + 100 + Math.floor(libre / 6) * 90]);
    libre++;
  }
  return L;
}

export function svgGrafo(estado, nombre = 'g', opciones = {}) {
  const e = normalizar(estado);
  if (!e) return '';
  const pos = opciones.pos ?? e.pos ?? POS;
  const marcas = opciones.marcas ?? { nodos: new Map(), aristas: new Map() };
  const vars = e.vars ?? [];
  const s = [];
  if (e.grafo !== 'ok' || e.mapa !== 'ok') {
    const que = e.grafo === null ? `${nombre}: NULL (todavía no hay grafo)` : e.grafo === '?' ? `${nombre}: ? (basura)` : e.mapa === null ? `${nombre}->adjacencyMap: NULL` : `${nombre}->adjacencyMap: ? (basura)`;
    s.push(`<text x="8" y="24" class="nota-svg">${esc(que)}</text>`);
    const extra = opciones.esperado?.texto ? `<text x="8" y="46" class="nota-svg" style="fill:var(--ok)">${esc(opciones.esperado.texto)}</text>` : '';
    return `<svg class="memoria grafo" viewBox="0 0 460 ${extra ? 60 : 40}" style="max-width:${Math.round(460 * (opciones.escala ?? 0.8))}px" role="img" aria-label="Grafo">${s.join('')}${extra}</svg>`;
  }
  // qué destacar: el nodo (por un par, su lista o un texto con su nombre) y la arista de las variables
  const varsDeNodo = new Map(), varsDeArista = new Map(), exprNodo = new Map(), exprArista = new Map(), zonas = [];
  const toque = (x, y, w, h, cands) => { if (cands.length) zonas.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" class="toque" data-expr="${esc(cands.join('|'))}"/>`); };
  const agregar = (m, k, n) => { if (!m.has(k)) m.set(k, []); m.get(k).push(n); };
  for (const v of vars) {
    const nom = v.nombre === 'return' ? '↩' : v.nombre;
    if (Number.isInteger(v.par)) agregar(varsDeNodo, v.par, nom);
    if (Number.isInteger(v.lista)) { const i = e.nodos.findIndex(n => n.lista === v.lista); if (i >= 0) agregar(varsDeNodo, i, nom); }
    if (v.texto && typeof v.texto === 'object') { const i = e.nodos.findIndex(n => n.label === v.texto.t); if (i >= 0) agregar(varsDeNodo, i, nom); }
    if (Number.isInteger(v.arista)) agregar(varsDeArista, v.arista, nom);
    if (v.nombre === 'return') continue;   // para tocar (#49): las expresiones que nombran cada pieza
    if (Number.isInteger(v.par)) agregar(exprNodo, v.par, v.nombre);
    if (Number.isInteger(v.lista)) { const i = e.nodos.findIndex(n => n.lista === v.lista); if (i >= 0) agregar(exprNodo, i, v.nombre); }
    if (v.texto && typeof v.texto === 'object') { const i = e.nodos.findIndex(n => n.label === v.texto.t); if (i >= 0) agregar(exprNodo, i, v.nombre); }
    if (Number.isInteger(v.arista)) agregar(exprArista, v.arista, v.nombre);
  }
  // los destinos que no son nodos (addEdge a «Quito») se dibujan como un círculo punteado
  const nombres = e.nodos.map(n => n.label ?? '(NULL)');
  const fantasmas = [];
  for (const n of e.nodos) for (const a of Array.isArray(n.aristas) ? n.aristas : []) if (a.t && !nombres.includes(a.t) && !fantasmas.includes(a.t)) fantasmas.push(a.t);
  const L = lugares([...nombres, ...fantasmas], pos);
  const xs = [...L.values()].map(p => p[0]), ys = [...L.values()].map(p => p[1]);
  const x0 = Math.min(...xs, 60) - R - 30, y0 = Math.min(...ys, 60) - R - 30;
  let ancho = Math.max(...xs, 200) + R + 40 - x0, alto = Math.max(...ys, 60) + R + 30 - y0;
  const P = n => { const p = L.get(n); return [p[0] - x0, p[1] - y0]; };
  if (!L.size) { s.push(`<text x="34" y="48" class="nota-svg grafo-rot">grafo vacío: el mapa existe, pero todavía no hay nodos</text>`); ancho = Math.max(ancho, 520); alto = Math.max(alto, 70); }
  // aristas: recta entre los bordes de los círculos; si también existe la contraria, curva
  const existe = new Set();
  e.nodos.forEach(n => { if (Array.isArray(n.aristas)) for (const a of n.aristas) existe.add(`${n.label}→${a.t}`); });
  e.nodos.forEach((n, i) => {
    if (!Array.isArray(n.aristas)) return;
    n.aristas.forEach((a, k) => {
      if (!a.t || a.t === '?' || !L.has(a.t) || !L.has(n.label ?? '(NULL)')) return;
      const [x1, y1] = P(n.label ?? '(NULL)'), [x2, y2] = P(a.t);
      const d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const curva = existe.has(`${a.t}→${n.label}`) ? 22 : 0;
      const nx = -uy, ny = ux;
      const sx = x1 + ux * R + nx * curva * 0.35, sy = y1 + uy * R + ny * curva * 0.35, ex = x2 - ux * (R + 2) + nx * curva * 0.35, ey = y2 - uy * (R + 2) + ny * curva * 0.35;
      const cx = (x1 + x2) / 2 + nx * curva, cy = (y1 + y2) / 2 + ny * curva;
      const marca = marcas.aristas.get(`${i}.${k}`);
      const destacada = varsDeArista.has(a.id);
      const clase = marca === 'mal' ? 'mal' : destacada ? 'current' : 'next';
      s.push(`<path d="M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" class="flecha ${clase}${destacada ? ' gruesa' : ''}" marker-end="url(#g-punta-${clase})"/>`);
      const lx = (x1 + x2) / 2 + nx * (curva + 13), ly = (y1 + y2) / 2 + ny * (curva + 13);
      const rot = destacada ? ` · ${varsDeArista.get(a.id).join(', ')}` : '';
      toque(lx - 22, ly - 10, 44, 20, exprArista.get(a.id) ?? []);
      s.push(`<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" class="peso${marca === 'mal' ? ' mal-texto' : destacada ? ' destacado' : ''}">${esc(a.w)}${esc(rot)}</text>`);
    });
  });
  // nodos
  const nodo = (label, i, fantasma = false) => {
    const [x, y] = P(label);
    const marca = i >= 0 ? marcas.nodos.get(i) : null;
    const dest = i >= 0 && varsDeNodo.has(i);
    s.push(`<circle cx="${x}" cy="${y}" r="${R}" class="nodo grafo-nodo${fantasma ? ' fuera' : ''}${marca ? ' ' + marca : ''}${dest ? ' destacado' : ''}"/>`);
    const t = label.length > 10 ? label.slice(0, 9) + '…' : label;
    const fs = Math.min(17, Math.floor((2 * R - 4) / (t.length * 0.58)));   // que el nombre quepa en el círculo
    s.push(`<text x="${x}" y="${y + 5}" class="dato grafo-label" style="font-size:${fs}px">${esc(t)}</text>`);
    if (fantasma) s.push(`<text x="${x}" y="${y + R + 14}" class="nota-svg" text-anchor="middle">no es nodo</text>`);
    // la zona para tocar queda dentro del círculo: las flechas que salen del borde no se toman como suyas
    if (i >= 0) toque(x - R * 0.7, y - R * 0.7, Math.round(R * 1.4), Math.round(R * 1.4), [...(exprNodo.get(i) ?? []), `map_search(${nombre}->adjacencyMap, "${label}")`]);
    if (dest) {
      const et = varsDeNodo.get(i).join(', '), w = Math.max(24, et.length * 8.6 + 12);
      s.push(`<rect x="${x - w / 2}" y="${y - R - 22}" width="${w}" height="17" rx="3" class="etiqueta"/><text x="${x}" y="${y - R - 9}" class="var">${esc(et)}</text>`);
    }
    if (i >= 0 && !Array.isArray(e.nodos[i].aristas)) s.push(`<text x="${x}" y="${y + R + 14}" class="nota-svg mal-texto" text-anchor="middle">lista ${e.nodos[i].aristas === null ? 'NULL' : '?'}</text>`);
  };
  nombres.forEach((n, i) => nodo(n, i));
  fantasmas.forEach(n => nodo(n, -1, true));
  // aristas sueltas (un Edge * de una variable, que todavía no está en ninguna lista) y listas sueltas
  let y = alto + 6;
  const fila = (rot, items) => {
    s.push(`<text x="8" y="${y + 22}" class="nota-svg grafo-rot">${esc(rot)}</text>`);
    let x = 8 + Math.max(70, rot.length * 9 + 14);
    if (!items.length) s.push(`<text x="${x}" y="${y + 22}" class="nota-svg grafo-rot">(vacía)</text>`);
    for (const it of items) {
      // (un item puede ser {texto, liberado}: una arista ya liberada, removeEdge)
      const texto = typeof it === 'object' && it ? it.texto : it, lib = typeof it === 'object' && it?.liberado;
      const w = Math.max(60, String(texto).length * 9.5 + 20);
      s.push(`<rect x="${x}" y="${y}" width="${w}" height="32" class="nodo${lib ? ' liberado' : ''}"/><text x="${x + w / 2}" y="${y + 21}" class="dato grafo-caja${lib ? ' liberado' : ''}">${esc(texto)}</text>`);
      x += w + 8;
    }
    ancho = Math.max(ancho, x + 10);
    y += 42;
  };
  for (const a of e.sueltas ?? []) fila(`${(varsDeArista.get(a.id) ?? ['Edge']).join(', ')}:`, [a.libre ? { texto: 'liberada (free)', liberado: true } : `${a.t === '' ? '""' : a.t ?? 'NULL'} | ${a.w}`]);
  for (const l of e.listas ?? []) {
    const nom = vars.filter(v => v.lista === l.id).map(v => v.nombre === 'return' ? '↩ retorna' : v.nombre).join(', ') || 'lista';
    fila(`${nom}:`, l.elems.map(x => typeof x === 'object' && x ? `Edge * ${e.aristasPorId[x.arista]?.t ?? '?'}` : x ?? 'NULL'));
  }
  if (opciones.esperado?.texto && opciones.esperado.texto.length <= 44) { s.push(`<text x="8" y="${y + 14}" class="nota-svg" style="fill:var(--ok)">${esc(opciones.esperado.texto)}</text>`); ancho = Math.max(ancho, opciones.esperado.texto.length * 7 + 16); y += 22; }
  alto = y;
  const defs = `<defs>${['next', 'current', 'mal'].map(marcador).join('')}</defs>`;
  const grafo = `<svg class="memoria grafo" viewBox="0 0 ${ancho.toFixed(0)} ${alto.toFixed(0)}" style="max-width:${Math.round(ancho * (opciones.escala ?? 1.15))}px;max-height:${Math.round(alto * (opciones.escala ?? 1.15))}px" role="img" aria-label="Grafo">${defs}${s.join('')}${zonas.join('')}</svg>`;
  if (opciones.sinListas) return grafo;
  return `<div class="grafo-dibujo">${grafo}${desplegableListas(e, nombre, opciones, varsDeNodo, varsDeArista, marcas)}</div>`;
}

// Las listas de adyacencia, en un desplegable bajo el grafo (recuerda si se dejó abierto).
let listasAbiertas = false;
if (typeof window !== 'undefined') window.__grafoListas = v => { listasAbiertas = v; };
function desplegableListas(e, nombre, opciones, varsDeNodo, varsDeArista, marcas) {
  return `<details class="grafo-listas"${listasAbiertas ? ' open' : ''} ontoggle="window.__grafoListas && window.__grafoListas(this.open)"><summary>Listas de adyacencia (cómo está en memoria)</summary>${svgListas(e, nombre, { ...opciones, varsDeNodo, varsDeArista, marcas })}</details>`;
}

const CH = 30;
export function svgListas(estado, nombre = 'g', opciones = {}) {
  const e = normalizar(estado);
  const nodos = e?.nodos ?? [];
  const varsDeNodo = opciones.varsDeNodo ?? new Map(), varsDeArista = opciones.varsDeArista ?? new Map();
  const marcas = opciones.marcas ?? { nodos: new Map(), aristas: new Map() };
  const s = [];
  const X0 = 40, WN = 116, WT = 112, WW = 44, GAP = 26, FILA = CH + 16;
  let y = 8, ancho = X0 + WN + 40;
  s.push(`<text x="4" y="${y + 18}" class="nombre">${esc(nombre)}</text>`);
  if (!nodos.length) {
    s.push(`<text x="${X0}" y="${y + 18}" class="nota-svg grafo-rot">${e?.grafo === null ? 'NULL' : 'sin nodos (mapa vacío)'}</text>`);
    ancho = Math.max(ancho, X0 + 170);
    y += FILA;
  }
  nodos.forEach((n, i) => {
    const mn = marcas.nodos.get(i), dn = varsDeNodo.has(i);
    s.push(`<rect x="${X0}" y="${y}" width="${WN}" height="${CH}" class="nodo${mn ? ' ' + mn : ''}${dn ? ' destacado' : ''}"/>`);
    s.push(`<text x="${X0 + WN / 2}" y="${y + CH / 2 + 5}" class="dato grafo-caja">${esc(n.label ?? 'NULL')}</text>`);
    let x = X0 + WN;
    if (!Array.isArray(n.aristas)) { s.push(`<text x="${x + 10}" y="${y + CH / 2 + 5}" class="nota-svg grafo-rot mal-texto">lista ${n.aristas === null ? 'NULL' : '?'}</text>`); x += 90; }
    else if (!n.aristas.length) { s.push(`<text x="${x + 10}" y="${y + CH / 2 + 5}" class="nota-svg grafo-rot">sin aristas</text>`); x += 90; }
    else n.aristas.forEach((a, k) => {
      const ma = marcas.aristas.get(`${i}.${k}`), da = varsDeArista.has(a.id);
      const cl = `nodo${ma ? ' ' + ma : ''}${da ? ' destacado' : ''}`;
      s.push(`<line x1="${x}" y1="${y + CH / 2}" x2="${x + GAP - 4}" y2="${y + CH / 2}" class="flecha next"/>`,
        `<polygon points="${x + GAP - 4},${y + CH / 2 - 4} ${x + GAP},${y + CH / 2} ${x + GAP - 4},${y + CH / 2 + 4}" class="punta next"/>`);
      x += GAP;
      s.push(`<rect x="${x}" y="${y}" width="${WT}" height="${CH}" class="${cl}"/>`,
        `<text x="${x + WT / 2}" y="${y + CH / 2 + 5}" class="dato grafo-caja">${esc(a.t ?? 'NULL')}</text>`,
        `<rect x="${x + WT}" y="${y}" width="${WW}" height="${CH}" class="${cl}"/>`,
        `<text x="${x + WT + WW / 2}" y="${y + CH / 2 + 5}" class="dato grafo-caja">${esc(a.w)}</text>`);
      if (da) { const et = varsDeArista.get(a.id).join(', '); s.push(`<text x="${x + (WT + WW) / 2}" y="${y - 3}" class="var">${esc(et)}</text>`); }
      x += WT + WW;
    });
    ancho = Math.max(ancho, x + 20);
    y += FILA;
  });
  const alto = y + 4;
  return `<svg class="memoria grafo-listas-svg" viewBox="0 0 ${ancho} ${alto}" style="max-width:${Math.round(ancho * (opciones.escala ?? 0.8))}px" role="img" aria-label="Listas de adyacencia del grafo">${s.join('')}</svg>`;
}
