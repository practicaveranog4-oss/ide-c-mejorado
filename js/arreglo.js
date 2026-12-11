// Modelo «arreglo» (Lab 1, uso de listas y pilas): el estudiante USA una lista sobre arreglo
// (arraylist.c del curso: void* data[100]; int current; int size;) y una pila hecha con ella (stack.h).
// Aquí: los tests declarativos y el dibujo de las listas, pilas y la cadena de un test.

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const valorTexto = v => v === null || v === undefined ? 'NULL' : String(v);
const cadenaC = s => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const lista = l => `[${(l ?? []).join(', ')}]`;

// ---------- Tests declarativos ----------
//   entrada: {} (la lista la crea la llamada, p. ej. crea_lista) · {lista: [3, 1, 3]}
//            · {pilas: {P1: [3, 2, 1], P2: []}} (cada pila desde el tope) · {cadena: "([)]"}
//   llamadas: [["sumaLista"]] · [["eliminaElementos", 3]] · [["copia_pila"]]   (los argumentos enteros van después)
//   salida: {retornos: [7]} (si la función retorna un entero), {lista: [...]}, {pilas: {P1: [...], P2: [...]}},
//           {punterosDistintos: true} (cada elemento con su propio malloc),
//           {punteros: {P1: "P1", P2: "P1"}} (la pila tiene, en orden, los mismos punteros que tenía esa pila al comienzo)
export function generarTestArreglo(t, retornos) {
  const e = t.entrada ?? {}, s = t.salida ?? {};
  const lineas = [], args = [], esperado = [];
  if (Array.isArray(e.lista)) {
    lineas.push(e.lista.length ? `int v[] = {${e.lista.join(', ')}};` : '', `List * L = listaCon(${e.lista.length}, ${e.lista.length ? 'v' : 'NULL'});`);
    args.push('L');
  }
  for (const [p, datos] of Object.entries(e.pilas ?? {})) {
    lineas.push(datos.length ? `int v${p}[] = {${datos.join(', ')}};` : '', `Stack * ${p} = pilaCon(${datos.length}, ${datos.length ? 'v' + p : 'NULL'});   // desde el tope`,
      `void * antes${p}[100]; guardarPunteros(${p}, antes${p});`);
    args.push(p);
  }
  if (typeof e.cadena === 'string') { lineas.push(`char cadena[] = ${cadenaC(e.cadena)};`); args.push('cadena'); }
  let k = 0;
  for (const [f, ...extra] of t.llamadas ?? []) {
    const tipo = retornos.get(f) ?? 'void';
    const as = [...args, ...extra.map(String)].join(', ');
    if (/^List \*$/.test(tipo)) { lineas.push(`List * L = ${f}(${as});`); }
    else if (tipo === 'void') lineas.push(`${f}(${as});`);
    else { lineas.push(`printf("retorna: %d\\n", ${f}(${as}));`); esperado.push(`retorna: ${valorTexto(s.retornos?.[k++])}`); }
  }
  if (Array.isArray(s.lista)) {
    lineas.push('mostrarLista("lista", L);');
    esperado.push(`lista: ${lista(s.lista)}, size ${s.lista.length}`);
  }
  if (s.punterosDistintos) { lineas.push('punterosDistintos(L);'); esperado.push('cada elemento con su propia memoria: sí'); }
  for (const [p, datos] of Object.entries(s.pilas ?? {})) {
    lineas.push(`mostrarPila("${p}", ${p});`);
    esperado.push(`${p}: ${lista(datos)} (tope: ${datos.length ? datos[0] : 'ninguno'})`);
  }
  for (const [p, de] of Object.entries(s.punteros ?? {})) {
    lineas.push(`mismosPunteros("${p}", ${p}, "${de}", antes${de});`);
    esperado.push(`${p} ${p === de ? 'conserva sus punteros' : `tiene los mismos punteros que ${de}`}: sí`);
  }
  return { codigo: lineas.filter(Boolean).join('\n'), esperado: esperado.join('\n') };
}

export function describirTestArreglo(t) {
  const e = t.entrada ?? {}, s = t.salida ?? {};
  const partes = o => Object.entries(o ?? {}).map(([p, d]) => `${p} ${lista(d)}`).join(', ');
  const entrada = Array.isArray(e.lista) ? `L = ${lista(e.lista)}`
    : e.pilas ? partes(e.pilas)
    : typeof e.cadena === 'string' ? `cadena "${e.cadena}"` : 'sin lista';
  const llamadas = (t.llamadas ?? []).map(([f, ...a]) => `${f}(${[...(Array.isArray(e.lista) ? ['L'] : []), ...Object.keys(e.pilas ?? {}), ...(typeof e.cadena === 'string' ? ['cadena'] : []), ...a].join(', ')})`).join(', ');
  const rets = (s.retornos ?? []).map(valorTexto);
  const queda = Array.isArray(s.lista) ? `queda ${lista(s.lista)}` : s.pilas ? `quedan ${partes(s.pilas)}` : '';
  const salida = [rets.length ? `retorna ${rets.join(', ')}` : '', queda].filter(Boolean).join('; ');
  return { entrada, llamadas, salida };
}

// ---------- Estado para dibujar ----------
// {listas: [{nombre, tipo: 'List' | 'Stack', datos: [3, 1, ...], current, size}], cadena: {nombre, texto, i}, vars: [...]}
export function estadoEntradaArreglo(t) {
  const e = t.entrada ?? {};
  const listas = [];
  if (Array.isArray(e.lista)) listas.push({ nombre: 'L', tipo: 'List', datos: e.lista });
  for (const [p, d] of Object.entries(e.pilas ?? {})) listas.push({ nombre: p, tipo: 'Stack', datos: d });
  const cadena = typeof e.cadena === 'string' ? { nombre: 'cadena', texto: e.cadena } : null;
  return listas.length || cadena ? { listas, cadena } : null;
}
export function estadoSalidaArreglo(t) {
  const s = t.salida ?? {};
  const listas = [];
  if (Array.isArray(s.lista)) listas.push({ nombre: 'L', tipo: 'List', datos: s.lista });
  for (const [p, d] of Object.entries(s.pilas ?? {})) listas.push({ nombre: p, tipo: 'Stack', datos: d });
  return { listas, cadena: null };
}
export function textoEsperadoArreglo(t) {
  return (t.salida?.retornos ?? []).map(r => `<span class="ret">↩ ${esc(valorTexto(r))}</span>`).join(' ');
}
export const vacioArreglo = estado => !(estado?.listas ?? []).length && !estado?.cadena;

// ---------- Dibujo ----------
const CW = 40, CH = 32, X0 = 70, GAP = 26;
export function svgArreglo(estado, nombre, opciones = {}) {
  const listas = estado?.listas ?? [], cad = estado?.cadena;
  if (!listas.length && !cad) return '';   // p. ej. solo un retorno: se muestra aparte (↩)
  const s = [];
  let y = 8, ancho = 160;
  const celda = (x, y, txt, clase = '') => {
    s.push(`<rect x="${x}" y="${y}" width="${CW}" height="${CH}" class="nodo ${clase}"/>`);
    s.push(`<text x="${x + CW / 2}" y="${y + CH / 2 + 6}" class="dato">${esc(txt)}</text>`);
  };
  for (const l of listas) {
    const d = l.datos ?? [];
    if (l.tipo === 'Stack') {   // la pila, vertical: el tope arriba
      s.push(`<text x="4" y="${y + 18}" class="nombre">${esc(l.nombre)}</text>`);
      s.push(`<text x="${X0 + CW + 8}" y="${y + 20}" class="nota-svg">${d.length ? '← tope' : 'vacía'}</text>`);
      d.forEach((v, i) => celda(X0, y + i * CH, v === null ? 'NULL' : v));
      if (!d.length) s.push(`<rect x="${X0}" y="${y}" width="${CW}" height="${CH}" class="nodo fuera"/>`);
      s.push(`<line x1="${X0 - 4}" y1="${y + Math.max(d.length, 1) * CH + 2}" x2="${X0 + CW + 4}" y2="${y + Math.max(d.length, 1) * CH + 2}" class="div"/>`);
      y += Math.max(d.length, 1) * CH + GAP;
      ancho = Math.max(ancho, X0 + CW + 70);
    } else {   // la lista, horizontal, con su índice encima
      s.push(`<text x="4" y="${y + 14 + CH / 2 + 6}" class="nombre">${esc(l.nombre)}</text>`);
      d.forEach((v, i) => {
        s.push(`<text x="${X0 + i * CW + CW / 2}" y="${y + 10}" class="dir">${i}</text>`);
        celda(X0 + i * CW, y + 14, v === null ? 'NULL' : v, Number.isInteger(l.current) && l.current === i ? 'actual' : '');
      });
      if (!d.length) s.push(`<rect x="${X0}" y="${y + 14}" width="${CW}" height="${CH}" class="nodo fuera"/><text x="${X0 + CW + 8}" y="${y + 14 + CH / 2 + 4}" class="nota-svg">vacía</text>`);
      s.push(`<text x="${X0 + Math.max(d.length, 1) * CW + 8}" y="${y + 14 + CH / 2 + 4}" class="nota-svg">${d.length ? `size ${d.length}` : ''}</text>`);
      y += 14 + CH + GAP;
      ancho = Math.max(ancho, X0 + Math.max(d.length, 1) * CW + 70);
    }
  }
  if (cad) {
    const txt = cad.texto ?? '';
    s.push(`<text x="4" y="${y + 14 + CH / 2 + 6}" class="nombre">${esc(cad.nombre)}</text>`);
    [...txt, '\\0'].forEach((c, i) => {
      s.push(`<text x="${X0 + i * CW * 0.7 + CW * 0.35}" y="${y + 10}" class="dir">${i}</text>`);
      s.push(`<rect x="${X0 + i * CW * 0.7}" y="${y + 14}" width="${CW * 0.7}" height="${CH}" class="nodo ${c === '\\0' ? 'fuera' : ''} ${cad.i === i ? 'actual' : ''}"/>`);
      s.push(`<text x="${X0 + i * CW * 0.7 + CW * 0.35}" y="${y + 14 + CH / 2 + 6}" class="dato">${esc(c)}</text>`);
    });
    y += 14 + CH + GAP;
    ancho = Math.max(ancho, X0 + (txt.length + 1) * CW * 0.7 + 20);
  }
  const alto = y - GAP + 10;
  return `<svg class="memoria arreglo" viewBox="0 0 ${ancho} ${alto}" style="max-width:${Math.round(ancho * (opciones.escala ?? 0.62))}px" role="img" aria-label="Listas y pilas">${s.join('')}</svg>`;
}
