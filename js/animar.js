// Animaciones al avanzar un paso de la ejecución (#90, nivel 1).
//
// Cada paso se dibuja entero de nuevo. Para animar, se saca una «foto» del dibujo (qué formas, flechas y
// textos hay y dónde están) y, si se avanzó exactamente un paso, se compara con la foto anterior: a lo
// que cambió se le pone una clase con una animación CSS (css/ide.css). Los nodos tienen un lugar fijo
// durante toda la ejecución (lugaresDe, lugaresArbol, posiciones del grafo), así que una forma en el
// mismo lugar es la misma pieza. Sirve igual para los 5 dibujos: no depende del modelo.
//
//   anim-aparece  una forma o un texto nuevo (malloc, un nodo agregado)
//   anim-traza    una flecha nueva o que cambió (se traza desde su origen)
//   anim-visita   la forma a la que pasó a apuntar una variable (aux, current, i…): se ilumina y salta
//   anim-cambia   un texto que cambió en el mismo lugar (un dato, size, un peso)
//   anim-libera   un nodo que pasó a liberado (free): se desvanece
//   anim-desliza  (nivel 2) el marcador de una variable que pasó a otra pieza (aux = aux->next) viaja
//                 desde donde estaba; la pieza a la que llega salta al final (anim-llega)

const CLASES = ['anim-aparece', 'anim-traza', 'anim-visita', 'anim-visita-dentro', 'anim-cambia', 'anim-libera', 'anim-desliza', 'anim-llega'];
const r = v => Math.round(parseFloat(v) || 0);
const FORMAS = 'rect, circle, ellipse';
const esPieza = el => /\b(nodo|celda|casilla)\b/.test(el.getAttribute('class') ?? '') && !el.classList.contains('toque');
const clases = el => [...el.classList].filter(c => !CLASES.includes(c)).sort().join(' ');

// dónde está un elemento: su geometría (redondeada) y los transform de los <g> que lo contienen
function lugar(el) {
  let t = '';
  for (let p = el.parentElement; p && p.tagName.toLowerCase() !== 'svg'; p = p.parentElement) t += p.getAttribute('transform') ?? '';
  const a = k => r(el.getAttribute(k)), tag = el.tagName.toLowerCase();
  const g = tag === 'rect' ? `${a('x')},${a('y')},${a('width')},${a('height')}`
    : tag === 'circle' ? `${a('cx')},${a('cy')},${a('r')}`
    : tag === 'ellipse' ? `${a('cx')},${a('cy')},${a('rx')},${a('ry')}`
    : tag === 'text' ? `${a('x')},${a('y')}`
    : tag === 'line' ? `${a('x1')},${a('y1')},${a('x2')},${a('y2')}`
    : (el.getAttribute('d') ?? '').replace(/-?\d+(\.\d+)?/g, m => r(m));
  return `${t}${tag}:${g}`;
}

// el punto final de una flecha (el último par de números de su trazo), en coordenadas del svg
function punta(el) {
  if (el.tagName.toLowerCase() === 'line') return [+el.getAttribute('x2'), +el.getAttribute('y2')];
  const n = (el.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g);
  return n && n.length >= 2 ? [+n.at(-2), +n.at(-1)] : null;
}
const bbox = el => { try { return el.getBBox(); } catch { return null; } };
// la pieza entera (el nodo o la casilla, no una celda de adentro) que está en un punto, o la más cercana
// a menos de `cerca`
function piezaEn(svg, [x, y], cerca = 14) {
  let mejor = null, dmin = cerca;
  for (const el of svg.querySelectorAll(FORMAS)) {
    if (!esPieza(el) || el.closest('defs') || !/\b(nodo|casilla)\b/.test(el.getAttribute('class'))) continue;
    const b = bbox(el); if (!b) continue;
    const d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height));
    if (d < dmin || (d === 0 && mejor && b.width * b.height < mejor.area)) { dmin = d; mejor = { el, area: b.width * b.height }; }
  }
  return mejor?.el ?? null;
}
// lo que está dibujado dentro de una pieza (sus celdas, textos, puntos): salta con ella
function contenido(svg, pieza) {
  const b = bbox(pieza); if (!b) return [];
  return [...svg.querySelectorAll('rect, circle, ellipse, text')].filter(el => {
    if (el === pieza || el.closest('defs') || el.classList.contains('toque')) return false;
    const c = bbox(el);
    return c && c.x >= b.x - 2 && c.y >= b.y - 2 && c.x + c.width <= b.x + b.width + 2 && c.y + c.height <= b.y + b.height + 2;
  });
}

// La máscara de una flecha punteada: una copia de su trazo, blanca y más gruesa (para que también cubra
// la punta), que se traza con anim-traza. Se quita al terminar, y la flecha queda como siempre.
let mascaras = 0;
function trazarConMascara(svg, el) {
  const NS = 'http://www.w3.org/2000/svg', id = `anim-mascara-${++mascaras}`;
  let defs = svg.querySelector('defs');
  if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.prepend(defs); }
  const m = document.createElementNS(NS, 'mask');
  // (en coordenadas del dibujo y grande: el recuadro de una flecha recta no tiene alto)
  Object.entries({ id, maskUnits: 'userSpaceOnUse', x: -10000, y: -10000, width: 20000, height: 20000 }).forEach(([k, v]) => m.setAttribute(k, v));
  const c = document.createElementNS(NS, el.tagName.toLowerCase());
  for (const k of ['d', 'x1', 'y1', 'x2', 'y2', 'transform']) if (el.hasAttribute(k)) c.setAttribute(k, el.getAttribute(k));
  Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': 16, 'stroke-linecap': 'round', pathLength: 1, class: 'anim-traza' }).forEach(([k, v]) => c.setAttribute(k, v));
  m.append(c); defs.append(m);
  el.setAttribute('mask', `url(#${id})`);
  setTimeout(() => { el.removeAttribute('mask'); m.remove(); }, 500);
}

const nombresDe = el => el.textContent.split(',').map(n => n.trim()).filter(Boolean);
// lo que forma el marcador de una variable: su texto, el recuadro de atrás y la flechita que baja a la pieza
function marcador(svg, texto) {
  const t = bbox(texto); if (!t) return [texto];
  const cx = t.x + t.width / 2, cy = t.y + t.height / 2;
  const grupo = [texto];
  for (const r of svg.querySelectorAll('rect.etiqueta')) {
    const b = bbox(r);
    if (b && cx >= b.x - 1 && cx <= b.x + b.width + 1 && cy >= b.y - 1 && cy <= b.y + b.height + 1) grupo.push(r);
  }
  for (const p of svg.querySelectorAll('path.flecha.var')) {
    const n = (p.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g);
    if (n && Math.hypot(+n[0] - cx, +n[1] - (t.y)) < 24) grupo.push(p);
  }
  return grupo;
}
const deslizar = (el, dx, dy) => {
  el.classList.remove(...CLASES);
  el.style.setProperty('--dx', `${dx}px`); el.style.setProperty('--dy', `${dy}px`);
  el.classList.add('anim-desliza');
};

// La foto de un dibujo: por cada svg, sus piezas, flechas, textos y etiquetas de variables.
export function foto(caja) {
  if (!caja) return null;
  const f = { piezas: new Map(), flechas: new Set(), textos: new Map(), etiquetas: new Map(), marcadores: new Map(), marcos: [] };
  caja.querySelectorAll('svg').forEach((svg, s) => {
    for (const el of svg.querySelectorAll(FORMAS)) if (esPieza(el) && !el.closest('defs')) f.piezas.set(`${s}|${lugar(el)}`, clases(el));
    for (const el of svg.querySelectorAll('path.flecha, line.flecha')) f.flechas.add(`${s}|${clases(el)}|${lugar(el)}`);
    // marcadores de variables (aux, current, i…): dónde está cada nombre (nivel 2: se deslizan)
    for (const el of svg.querySelectorAll('text.var')) for (const n of nombresDe(el)) f.marcadores.set(`${s}|${n}`, [+el.getAttribute('x'), +el.getAttribute('y')]);
    // el marco de current en un arreglo (Lab 1): un rect.flecha que pasa de una casilla a otra
    for (const el of svg.querySelectorAll('rect.flecha')) f.marcos.push([s, clases(el), +el.getAttribute('x'), +el.getAttribute('y')]);
    for (const el of svg.querySelectorAll('text')) {
      if (el.classList.contains('etiqueta')) f.etiquetas.set(`${s}|${el.textContent}`, lugar(el));
      else f.textos.set(`${s}|${lugar(el)}`, el.textContent);
    }
  });
  return f;
}

// Compara el dibujo de `caja` con la foto anterior y marca lo que cambió. Devuelve la foto nueva.
export function animarCambios(caja, antes) {
  const ahora = foto(caja);
  if (!antes || !ahora) return ahora;
  // si casi todo es «nuevo», el dibujo se reacomodó (otra escala, otro encuadre): no se anima nada
  const nuevas = [...ahora.piezas.keys()].filter(k => !antes.piezas.has(k)).length;
  if (ahora.piezas.size > 3 && nuevas > ahora.piezas.size / 2) return ahora;
  const poner = (el, c) => { if (!el) return; el.classList.remove(...CLASES); el.classList.add(c); };
  caja.querySelectorAll('svg').forEach((svg, s) => {
    const visitar = new Set();
    for (const el of svg.querySelectorAll(FORMAS)) {
      if (!esPieza(el) || el.closest('defs')) continue;
      const k = `${s}|${lugar(el)}`, c = clases(el), cAntes = antes.piezas.get(k);
      if (cAntes === undefined) poner(el, 'anim-aparece');
      else if (/\bliberado\b/.test(c) && !/\bliberado\b/.test(cAntes)) poner(el, 'anim-libera');
      else if (c !== cAntes && /\b(destacado|es-current|current|actual)\b/.test(c)) visitar.add(el);
    }
    // Nivel 2: el marcador de una variable que pasó a otra pieza viaja desde donde estaba
    const deslizados = new Set();
    for (const el of svg.querySelectorAll('text.var')) {
      const nombres = nombresDe(el), x = +el.getAttribute('x'), y = +el.getAttribute('y');
      const previo = nombres.map(n => antes.marcadores.get(`${s}|${n}`)).find(Boolean);
      if (!previo || (previo[0] === x && previo[1] === y)) continue;
      for (const m of marcador(svg, el)) { deslizar(m, previo[0] - x, previo[1] - y); deslizados.add(m); }
    }
    for (const el of svg.querySelectorAll('rect.flecha')) {
      const c = clases(el), x = +el.getAttribute('x'), y = +el.getAttribute('y');
      const previos = antes.marcos.filter(([sa, ca]) => sa === s && ca === c);
      if (previos.length === 1 && (previos[0][2] !== x || previos[0][3] !== y)) { deslizar(el, previos[0][2] - x, previos[0][3] - y); deslizados.add(el); }
    }
    for (const el of svg.querySelectorAll('path.flecha, line.flecha')) {
      if (deslizados.has(el) || antes.flechas.has(`${s}|${clases(el)}|${lugar(el)}`)) continue;
      // una flecha punteada ya usa stroke-dasharray (sus puntos): se traza con una máscara que la va
      // descubriendo desde su origen; una flecha continua, con su propio trazo
      if (getComputedStyle(el).strokeDasharray !== 'none') trazarConMascara(svg, el);
      else { el.setAttribute('pathLength', '1'); poner(el, 'anim-traza'); }
      // la flecha de una variable (aux, current…) que pasó a apuntar a otra pieza: esa pieza se visita
      if (/\b(var|current)\b/.test(el.getAttribute('class') ?? '')) { const p = punta(el); if (p) visitar.add(piezaEn(svg, p)); }
    }
    for (const el of svg.querySelectorAll('text')) {
      if (deslizados.has(el)) {   // (el marcador llega a su pieza: esa pieza se visita)
        const x = +el.getAttribute('x'), y = +el.getAttribute('y');
        visitar.add(piezaEn(svg, [x, y - 20], 40) ?? piezaEn(svg, [x, y + 20], 40));
        continue;
      }
      if (el.classList.contains('etiqueta')) {
        // la etiqueta de una variable que se movió (o es nueva): la pieza de al lado es la que se visita
        if (antes.etiquetas.get(`${s}|${el.textContent}`) === lugar(el)) continue;
        poner(el, 'anim-aparece');
        const x = +el.getAttribute('x'), y = +el.getAttribute('y');
        visitar.add(piezaEn(svg, [x, y + 14], 40) ?? piezaEn(svg, [x, y - 14], 40));
        continue;
      }
      const k = `${s}|${lugar(el)}`;
      if (!antes.textos.has(k)) poner(el, 'anim-aparece');
      else if (antes.textos.get(k) !== el.textContent) poner(el, 'anim-cambia');
    }
    // si un marcador viaja, la pieza salta cuando llega
    const llegada = deslizados.size ? 'anim-llega' : null;
    for (const el of visitar) {
      if (!el || el.classList.contains('anim-aparece')) continue;
      poner(el, 'anim-visita'); if (llegada) el.classList.add(llegada);
      for (const d of contenido(svg, el)) if (!d.classList.contains('anim-cambia') && !deslizados.has(d)) { poner(d, 'anim-visita-dentro'); if (llegada) d.classList.add(llegada); }
    }
  });
  return ahora;
}

// ¿Se anima? No con «menos movimiento» del sistema ni con el interruptor del menú ⋯ apagado.
export const animacionesActivas = () => !document.body.classList.contains('sin-animaciones')
  && !matchMedia('(prefers-reduced-motion: reduce)').matches;
