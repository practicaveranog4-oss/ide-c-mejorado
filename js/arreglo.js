// Modelo «arreglo» (Lab 1, uso de listas y pilas): el estudiante USA una lista sobre arreglo
// (arraylist.c del curso: void* data[100]; int current; int size;) y una pila hecha con ella (stack.h).
// Aquí: los tests declarativos y el dibujo de las listas, pilas y la cadena de un test.

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const valorTexto = v => v === null || v === undefined ? 'NULL' : String(v);
const cadenaC = s => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const lista = l => `[${(l ?? []).join(', ')}]`;

// ---------- Tests declarativos ----------
//   entrada: {} (la lista la crea la llamada, p. ej. crea_lista) · {lista: [3, 1, 3]}
//            · {pilas: {P1: [3, 2, 1], P2: []}} (cada pila desde el tope) · {colas: {C: [1, 2, 3]}} (desde el frente) · {cadena: "([)]"}
//   llamadas: [["sumaLista"]] · [["eliminaElementos", 3]] · [["copia_pila"]]   (los argumentos enteros van después)
//   salida: {retornos: [7]} (si la función retorna un entero), {lista: [...]}, {pilas: {P1: [...], P2: [...]}},
//           {punterosDistintos: true} (cada elemento con su propio malloc),
//           {punteros: {P1: "P1", P2: "P1"}} (la pila tiene, en orden, los mismos punteros que tenía esa pila al comienzo)
export function generarTestArreglo(t, retornos) {
  const e = t.entrada ?? {}, s = t.salida ?? {};
  const lineas = [], args = [], esperado = [];
  if (Array.isArray(e.lista)) {
    lineas.push(e.lista.length ? `int v[] = {${e.lista.join(', ')}};` : '', `List * L = listaCon(${e.lista.length}, ${e.lista.length ? 'v' : 'NULL'});`, 'nombrar(L, "L", 0);');
    args.push('L');
  }
  for (const [p, datos] of Object.entries(e.pilas ?? {})) {
    lineas.push(datos.length ? `int v${p}[] = {${datos.join(', ')}};` : '', `Stack * ${p} = pilaCon(${datos.length}, ${datos.length ? 'v' + p : 'NULL'});   // desde el tope`,
      `nombrar(${p}, "${p}", 1);`, `void * antes${p}[100]; guardarPunteros(${p}, antes${p});`);
    args.push(p);
  }
  for (const [c, datos] of Object.entries(e.colas ?? {})) {
    lineas.push(datos.length ? `int v${c}[] = {${datos.join(', ')}};` : '', `Queue * ${c} = colaCon(${datos.length}, ${datos.length ? 'v' + c : 'NULL'});   // desde el frente`,
      `nombrar(${c}, "${c}", 3);`);
    args.push(c);
  }
  if (typeof e.cadena === 'string') { lineas.push(`char cadena[] = ${cadenaC(e.cadena)};`, 'nombrar(cadena, "cadena", 2);'); args.push('cadena'); }
  let k = 0;
  for (const [f, ...extra] of t.llamadas ?? []) {
    const tipo = retornos.get(f) ?? 'void';
    const as = [...args, ...extra.map(String)].join(', ');
    if (/^List \*$/.test(tipo)) { lineas.push(`List * L = ${f}(${as});`, 'nombrar(L, "L", 0);'); }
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
  for (const [c, datos] of Object.entries(s.colas ?? {})) {
    lineas.push(`mostrarCola("${c}", ${c});`);
    esperado.push(`${c}: ${lista(datos)} (frente: ${datos.length ? datos[0] : 'ninguno'})`);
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
    : e.colas ? partes(e.colas)
    : typeof e.cadena === 'string' ? `cadena "${e.cadena}"` : 'sin lista';
  const llamadas = (t.llamadas ?? []).map(([f, ...a]) => `${f}(${[...(Array.isArray(e.lista) ? ['L'] : []), ...Object.keys(e.pilas ?? {}), ...Object.keys(e.colas ?? {}), ...(typeof e.cadena === 'string' ? ['cadena'] : []), ...a].join(', ')})`).join(', ');
  const rets = (s.retornos ?? []).map(valorTexto);
  const queda = Array.isArray(s.lista) ? `queda ${lista(s.lista)}` : s.pilas ? `quedan ${partes(s.pilas)}` : s.colas ? `queda ${partes(s.colas)}` : '';
  const salida = [rets.length ? `retorna ${rets.join(', ')}` : '', queda].filter(Boolean).join('; ');
  return { entrada, llamadas, salida };
}

// ---------- Estado para dibujar ----------
// {listas: [{nombre, tipo: 'List' | 'Stack', datos: [3, {c: '('}, null, '?', ...], dir, size, current, dirs}],
//  cadena: {nombre, texto: "..." o {t: "..."}}, vars: [{nombre, lista: dir | null} | {nombre, dato} | {nombre, valor} | {nombre, cadena: 1}]}
// (los tests dan solo nombre, tipo y datos; los volcados de oculto/vis.c traen también dir, size, current y dirs)
export function estadoEntradaArreglo(t) {
  const e = t.entrada ?? {};
  const listas = [];
  if (Array.isArray(e.lista)) listas.push({ nombre: 'L', tipo: 'List', datos: e.lista });
  for (const [p, d] of Object.entries(e.pilas ?? {})) listas.push({ nombre: p, tipo: 'Stack', datos: d });
  for (const [c, d] of Object.entries(e.colas ?? {})) listas.push({ nombre: c, tipo: 'Queue', datos: d });
  const cadena = typeof e.cadena === 'string' ? { nombre: 'cadena', texto: e.cadena } : null;
  return listas.length || cadena ? { listas, cadena } : null;
}
export function estadoSalidaArreglo(t) {
  const s = t.salida ?? {};
  const listas = [];
  if (Array.isArray(s.lista)) listas.push({ nombre: 'L', tipo: 'List', datos: s.lista });
  for (const [p, d] of Object.entries(s.pilas ?? {})) listas.push({ nombre: p, tipo: 'Stack', datos: d });
  for (const [c, d] of Object.entries(s.colas ?? {})) listas.push({ nombre: c, tipo: 'Queue', datos: d });
  return { listas, cadena: null };
}
export function textoEsperadoArreglo(t) {
  return (t.salida?.retornos ?? []).map(r => `<span class="ret">↩ ${esc(valorTexto(r))}</span>`).join(' ');
}
export const vacioArreglo = estado => !(estado?.listas ?? []).length && !estado?.cadena;

const elemTexto = d => d === null ? 'NULL' : d === '?' ? '?' : typeof d === 'object' ? ('c' in d ? `'${d.c}'` : d.libre ? '✗' : '?') : String(d);
const textoDe = c => typeof c?.texto === 'string' ? c.texto : c?.texto?.t ?? null;

// Lo que se espera al final (para anotar el dibujo de la entrada): cómo deben quedar las estructuras.
export function esperadoArreglo(estado, salida) {
  const partes = [];
  if (Array.isArray(salida?.lista)) partes.push(`L = ${lista(salida.lista)}`);
  for (const [p, d] of Object.entries(salida?.pilas ?? {})) partes.push(`${p} = ${lista(d)}`);
  for (const [c, d] of Object.entries(salida?.colas ?? {})) partes.push(`${c} = ${lista(d)}`);
  return partes.length ? { texto: `→ queda ${partes.join(', ')}` } : {};
}

// Al final de un test: cada lista o pila, ¿quedó como se espera? (y, si se pide, ¿con los mismos punteros?)
export function compararArreglo(estado, salida) {
  const marcas = { listas: new Map() }, fallas = [];
  const de = n => (estado?.listas ?? []).find(l => l.nombre === n);
  const quiere = {};
  if (Array.isArray(salida?.lista)) quiere.L = salida.lista;
  Object.assign(quiere, salida?.pilas ?? {}, salida?.colas ?? {});
  for (const [n, datos] of Object.entries(quiere)) {
    const l = de(n);
    const ok = l && Array.isArray(l.datos) && l.datos.length === datos.length && l.datos.every((d, i) => d === datos[i]);
    marcas.listas.set(n, ok ? 'ok' : 'mal');
    if (!ok) fallas.push(n);
  }
  for (const [n, otra] of Object.entries(salida?.punteros ?? {})) {
    if (n === otra) continue;   // «conserva sus punteros»: no se puede ver en el estado final (sin el comienzo)
    if (otra in quiere && marcas.listas.get(otra) !== 'ok') continue;   // la otra quedó mal (P1 vaciada): no sirve para comparar
    const a = de(n)?.dirs, b = de(otra)?.dirs;
    if (a && b && (a.length !== b.length || a.some((x, i) => x !== b[i]))) { marcas.listas.set(n, 'mal'); if (!fallas.includes(n)) fallas.push(`punteros:${n}`); }
  }
  return { marcas, fallas };
}
export const nombresFallasArreglo = new Proxy({}, { get: (_, k) => String(k).startsWith('punteros:') ? `los punteros de ${String(k).slice(9)} (deben ser los mismos, no copias)` : k === 'L' ? 'la lista L' : /^C\d*$/.test(String(k)) ? `la cola ${String(k)}` : `la pila ${String(k)}` });

// Variables de la función: enteros, datos (el entero o carácter al que apunta) y a qué estructura apunta cada puntero.
// El programa se cayó en esta línea: ¿usa *p con un p que vale NULL? (#51: p. ej. pop de una pila vacía)
export function diagnosticarArreglo(linea, estado) {
  const vars = estado?.vars ?? [];
  const nulos = [...new Set([...(linea ?? '').matchAll(/(?:^|[^\w)\]\s]|\breturn)\s*\*\s*([A-Za-z_]\w*)/g)].map(m => m[1]))]
    .filter(n => vars.some(v => v.nombre === n && (v.dato === null || v.lista === null)));
  if (!nulos.length) return null;
  const n = nulos[0];
  return `<code>${esc(n)}</code> es NULL, y <code>*${esc(n)}</code> lee lo que hay en esa dirección: el programa se cae. ¿De dónde viene <code>${esc(n)}</code>? (<code>pop</code> y <code>top</code> de una pila vacía, y <code>first</code>/<code>next</code> al final, retornan NULL): revisa que no sea NULL antes de usarlo.`;
}

export function htmlVariablesArreglo(estado) {
  const vars = estado?.vars ?? [], listas = estado?.listas ?? [];
  const valor = v => 'valor' in v ? String(v.valor)
    : 'lista' in v ? (v.lista === null ? 'NULL' : `→ ${listas.find(l => l.dir === v.lista)?.nombre ?? '?'}`)
    : 'cadena' in v ? `→ ${estado?.cadena?.nombre ?? 'cadena'}`
    : 'dato' in v ? (v.dato === null ? 'NULL' : `→ ${elemTexto(v.dato)}`) : '';
  const ret = vars.find(v => v.nombre === 'return');
  const otras = vars.filter(v => v.nombre !== 'return' && !('lista' in v));   // (las listas y pilas ya están en el dibujo)
  let h = '';
  if (ret) h += `<p class="retorno">↩ retorna <b>${esc(valor(ret))}</b></p>`;
  if (otras.length) h += `<table class="tabla-vars"><tr><th>variable</th><th>valor</th></tr>${otras.map(v =>
    `<tr><td><code>${esc(v.nombre)}</code></td><td><code>${esc(valor(v))}</code></td></tr>`).join('')}</table>`;
  return h;
}

// ---------- Dibujo ----------
const CW = 44, CH = 32, X0 = 78, GAP = 30;
export function svgArreglo(estado, nombre, opciones = {}) {
  const listas = estado?.listas ?? [], cad = estado?.cadena, vars = estado?.vars ?? [];
  if (!listas.length && !cad) return '';   // p. ej. solo un retorno: se muestra aparte (↩)
  const marcas = opciones.marcas?.listas ?? new Map();
  // etiquetas: las variables de la función que apuntan a cada estructura (si se llaman distinto)
  const etiquetas = new Map();
  for (const v of vars) if ('lista' in v && v.lista !== null) {
    const l = listas.find(x => x.dir === v.lista);
    if (l && l.nombre !== v.nombre) { if (!etiquetas.has(l)) etiquetas.set(l, []); etiquetas.get(l).push(v.nombre); }
  }
  const indiceCadena = vars.find(v => 'valor' in v && /^(i|j|k|pos)$/.test(v.nombre))?.valor;
  const s = [], toques = [];   // zonas para tocar (#49): cada lista o pila, con los nombres que la nombran
  let y = 8, ancho = 180;
  const zona = (l, x, yy, w, h) => toques.push(`<rect x="${x}" y="${yy}" width="${w}" height="${h}" class="toque" data-expr="${esc([...(etiquetas.get(l) ?? []), l.nombre].filter(Boolean).join('|'))}"/>`);
  const celda = (x, y, w, txt, clase = '', marca = '') => {
    s.push(`<rect x="${x}" y="${y}" width="${w}" height="${CH}" class="nodo ${clase}"/>`);
    if (marca) s.push(`<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${CH - 2}" class="celda ${marca}"/>`);
    s.push(`<text x="${x + w / 2}" y="${y + CH / 2 + 6}" class="dato">${esc(txt)}</text>`);
  };
  const nombreY = (l, yy) => {
    s.push(`<text x="4" y="${yy}" class="nombre">${esc(l.nombre)}</text>`);
    const et = etiquetas.get(l);
    if (et) s.push(`<rect x="2" y="${yy + 6}" width="${Math.max(30, et.join(', ').length * 7 + 8)}" height="16" rx="3" class="etiqueta"/><text x="${6 + Math.max(30, et.join(', ').length * 7 + 8) / 2 - 4}" y="${yy + 18}" class="var">${esc(et.join(', '))}</text>`);
  };
  for (const l of listas) {
    const d = Array.isArray(l.datos) ? l.datos : [];
    const marca = marcas.get(l.nombre) ?? '';
    if (l.nulo || l.basura) {
      s.push(`<text x="4" y="${y + 18}" class="nombre">${esc(l.nombre)}</text><text x="${X0}" y="${y + 18}" class="nota-svg">${l.nulo ? 'es NULL (no existe)' : 'apunta a basura'}</text>`);
      y += 18 + GAP; continue;
    }
    if (l.tipo === 'Stack') {   // la pila, vertical: el tope arriba
      nombreY(l, y + 18);
      s.push(`<text x="${X0 + CW + 8}" y="${y + 20}" class="nota-svg">${d.length ? '← tope' : 'vacía'}</text>`);
      d.forEach((v, i) => celda(X0, y + i * CH, CW, elemTexto(v), '', marca));
      if (!d.length) s.push(`<rect x="${X0}" y="${y}" width="${CW}" height="${CH}" class="nodo fuera"/>`);
      if (!d.length && marca) s.push(`<rect x="${X0 + 1}" y="${y + 1}" width="${CW - 2}" height="${CH - 2}" class="celda ${marca}"/>`);
      s.push(`<line x1="${X0 - 4}" y1="${y + Math.max(d.length, 1) * CH + 2}" x2="${X0 + CW + 4}" y2="${y + Math.max(d.length, 1) * CH + 2}" class="div"/>`);
      zona(l, 0, y, X0 + CW + 4, Math.max(d.length, 1) * CH + 4);
      y += Math.max(d.length, 1) * CH + GAP;
      ancho = Math.max(ancho, X0 + CW + 76);
    } else if (l.tipo === 'Queue') {   // la cola, horizontal: el frente a la izquierda, el final a la derecha
      nombreY(l, y + 14 + CH / 2 + 6);
      d.forEach((v, i) => celda(X0 + i * CW, y + 14, CW, elemTexto(v), '', marca));
      if (d.length) {
        s.push(`<text x="${X0 + CW / 2}" y="${y + 10}" class="dir">frente</text>`);
        if (d.length > 1) s.push(`<text x="${X0 + (d.length - 1) * CW + CW / 2}" y="${y + 10}" class="dir">final</text>`);
      } else {
        s.push(`<rect x="${X0}" y="${y + 14}" width="${CW}" height="${CH}" class="nodo fuera"/>`);
        if (marca) s.push(`<rect x="${X0 + 1}" y="${y + 15}" width="${CW - 2}" height="${CH - 2}" class="celda ${marca}"/>`);
      }
      if (!d.length) s.push(`<text x="${X0 + CW + 8}" y="${y + 14 + CH / 2 + 4}" class="nota-svg">vacía</text>`);   // con datos, «frente» y «final» ya dicen por dónde sale y entra
      zona(l, 0, y + 10, X0 + Math.max(d.length, 1) * CW + 2, CH + 8);
      y += 14 + CH + GAP;
      ancho = Math.max(ancho, X0 + Math.max(d.length, 1) * CW + 70);
    } else {   // la lista, horizontal, con el índice encima y current marcado
      nombreY(l, y + 14 + CH / 2 + 6);
      const cur = Number.isInteger(l.current) ? l.current : null;
      d.forEach((v, i) => {
        s.push(`<text x="${X0 + i * CW + CW / 2}" y="${y + 10}" class="dir">${i}</text>`);
        celda(X0 + i * CW, y + 14, CW, elemTexto(v), '', marca);
      });
      if (cur !== null && cur >= 0 && cur < d.length) s.push(`<rect x="${X0 + cur * CW + 2}" y="${y + 16}" width="${CW - 4}" height="${CH - 4}" fill="none" class="flecha current" stroke-width="2.5"/>`);
      if (!d.length) s.push(`<rect x="${X0}" y="${y + 14}" width="${CW}" height="${CH}" class="nodo fuera"/>`);
      if (!d.length && marca) s.push(`<rect x="${X0 + 1}" y="${y + 15}" width="${CW - 2}" height="${CH - 2}" class="celda ${marca}"/>`);
      zona(l, 0, y + 10, X0 + Math.max(d.length, 1) * CW + 2, CH + 8);
      const nota = [d.length ? `size ${l.size ?? d.length}` : 'vacía', cur !== null ? `current ${cur}` : ''].filter(Boolean).join(' · ');
      // con muchos elementos, size y current van debajo (a la derecha el dibujo queda muy ancho y se achica)
      const abajo = d.length > 6;
      if (abajo) s.push(`<text x="${X0}" y="${y + 14 + CH + 16}" class="nota-svg">${esc(nota)}</text>`);
      else s.push(`<text x="${X0 + Math.max(d.length, 1) * CW + 8}" y="${y + 14 + CH / 2 + 4}" class="nota-svg">${esc(nota)}</text>`);
      y += 14 + CH + GAP + (abajo ? 12 : 0);
      ancho = Math.max(ancho, X0 + Math.max(d.length, 1) * CW + (abajo ? 10 : 170));
    }
  }
  if (cad) {
    const txt = textoDe(cad);
    const w = CW * 0.7;
    s.push(`<text x="4" y="${y + 14 + CH / 2 + 6}" class="nombre">${esc(cad.nombre)}</text>`);
    if (txt === null) { s.push(`<text x="${X0}" y="${y + 30}" class="nota-svg">NULL</text>`); y += 14 + CH + GAP; }
    else {
      [...txt, '\\0'].forEach((c, i) => {
        s.push(`<text x="${X0 + i * w + w / 2}" y="${y + 10}" class="dir">${i}</text>`);
        celda(X0 + i * w, y + 14, w, c, c === '\\0' ? 'fuera' : '');
      });
      if (Number.isInteger(indiceCadena) && indiceCadena >= 0 && indiceCadena <= txt.length) {
        const nom = vars.find(v => 'valor' in v && /^(i|j|k|pos)$/.test(v.nombre))?.nombre;
        s.push(`<rect x="${X0 + indiceCadena * w + 2}" y="${y + 16}" width="${w - 4}" height="${CH - 4}" fill="none" class="flecha current" stroke-width="2.5"/>`);
        s.push(`<text x="${X0 + indiceCadena * w + w / 2}" y="${y + 14 + CH + 14}" class="var" style="fill:var(--c-current)">${esc(nom)}</text>`);
      }
      toques.push(`<rect x="0" y="${y + 10}" width="${X0 + (txt.length + 1) * w}" height="${CH + 8}" class="toque" data-expr="${esc(cad.nombre)}"/>`);
      y += 14 + CH + GAP + 6;
      ancho = Math.max(ancho, X0 + (txt.length + 1) * w + 20);
    }
  }
  if (opciones.esperado?.texto) { s.push(`<text x="4" y="${y}" class="nota-svg" style="fill:var(--ok)">${esc(opciones.esperado.texto)}</text>`); y += 18; ancho = Math.max(ancho, opciones.esperado.texto.length * 7 + 10); }
  const alto = y - GAP + 14;
  return `<svg class="memoria arreglo" viewBox="0 0 ${ancho} ${alto}" style="max-width:${Math.round(ancho * (opciones.escala ?? 0.8))}px" role="img" aria-label="Listas y pilas">${s.join('')}${toques.join('')}</svg>`;
}
