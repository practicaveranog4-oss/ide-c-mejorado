// IDE C: arranque, ejercicios, pasos, ▶ Play y tests.
import { Editor } from './editor.js?v=202612232317';
import { Runner } from './runner.js?v=202612232317';
import { listaEjercicios, cargarEjercicio, archivosGuardados, guardar, borrarGuardado, solucionCambio, MODO_PROFESOR, cargarSolucion } from './ejercicios.js?v=202612232317';
import { traducirMensaje } from './mensajes.js?v=202612232317';
import { modeloDe } from './modelos.js?v=202612232317';
const MOD = () => modeloDe(E?.ej);   // cómo se dibuja y compara la estructura del ejercicio
import { prepararTests, describirTest, armarTests, mismaSalida, solucionCompleta, agregarPlantilla, funcionesDefinidas, funcionesPropias, funcionesDelArchivo, armarVisual, leerVolcados, normalizar, mensajes as mensajesCompilador } from './proyecto.js?v=202612232317';
import { Asistente, NOMBRES_SUGERIDOS } from './asistente.js?v=202612232317';
import { activarDivisores } from './divisores.js?v=202612232317';
import { correrTests, htmlResultados, htmlTest, lineasMarcadas } from './tests.js?v=202612232317';
import { foto, animarCambios, animacionesActivas } from './animar.js?v=202612232317';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Markdown mínimo de los enunciados: `código`, **negrita** y párrafos.
const md = s => esc(s).split(/\n\n+/).map(p => `<p>${p.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</p>`).join('');

let E = null;          // {ej, originales, ocultos}
let archivos = {};     // nombre → texto actual
let paso = 0;          // paso elegido
let estadoPasos = [];  // por paso: null | 'ok' | 'falla'
let textoProbado = []; // por paso: el texto de sus funciones cuando se probaron (para recordar el estado solo si no cambiaron)
let okPasos = [];     // por paso: cuántos de sus tests pasaron la última vez (null: sin probar) — para el progreso del lab
let ocupado = false;

const runner = new Runner();
runner.listo.then(() => estado('Compilador listo.'), e => estado('No se pudo cargar el compilador: ' + e.message, true));

let tSelector = null, tVisual = null;
// Avance automático (por defecto): al escribir se vuelve a ejecutar y se avanza hasta donde llega la
// función. Sin él, se ejecuta con ↻ y se avanza a mano desde el comienzo.
const avanceAuto = true;   // al escribir se vuelve a ejecutar solo (los botones de la ventana mueven el paso)
// Animaciones y reproducción (#90): la foto del último dibujo de cada caja (para compararla con el paso
// siguiente), si el próximo dibujo se anima, la reproducción automática en curso y si el próximo dibujo
// parte en el paso 1 (recién elegida una función en el mapa).
let animarProximo = false, fotos = null, reproduccion = null, alInicio = false;
const editor = new Editor($('editor'), $('pestanas'), {
  alCambiar: (nombre, texto) => {
    archivos[nombre] = texto;
    guardar(E.ej, archivos);
    // vista en vivo: al dejar de escribir, se vuelve a ejecutar y avanza hasta donde llegue
    if (nombre === E.ej.alumno && !$('vis-panel').hidden && avanceAuto) { clearTimeout(tVisual); tVisual = setTimeout(ejecutarEnVivo, 900); }
    if (nombre === E.ej.alumno) { clearTimeout(tSelector); tSelector = setTimeout(dibujarPasos, 300); }
    // sin la ventana a la vista, el resultado de arriba quedaría viejo: se avisa que hay que volver a probar
    if (nombre === E.ej.alumno && $('vis-panel').hidden && !angosto.matches && /tests pasan|No compila/.test($('estado').textContent))
      estado('Cambiaste el código: ▶ Probar para ver cuántos tests pasan.');
  },
});
const asistente = new Asistente($('asistente'), editor, () => ({ ej: E.ej, archivos, ocultos: E.ocultos }), {
  // al entrar a una función con el cursor, se elige su paso
  alCambiarFuncion: f => { const k = E.ej.pasos.findIndex(p => p.funciones.includes(f)); if (k >= 0 && k !== paso) elegirPaso(k, false); else dibujarPasos(); },
  alPiezas: textos => { elegibles = new Set(textos); marcarElegibles(); },
});

// ---------- Tocar el dibujo para elegir una pieza ----------
// Cada parte del dibujo (.toque) trae las expresiones que la nombran (map->capacity, aux->next…). Si el
// asistente espera una pieza, las partes que sirven se marcan, y tocar una la elige.
let elegibles = new Set();
// En el dibujo del test la estructura se llama como en el test (L, tree, map); en la función que se escribe,
// como su parámetro (list…): «L->current» → «list->current».
function enLaFuncion(cands) {
  const v = E?.ej?.visual?.variable, fn = asistente.contexto?.().fn;
  const p = fn?.params.find(q => q.base === E.ej.visual.tipo && q.ptr === 1)?.nombre;
  if (!v || !p || p === v) return cands;
  return [...new Set(cands.flatMap(c => c === v || c.startsWith(v + '->') || c.startsWith(v + '[') ? [p + c.slice(v.length), c] : [c]))];
}
function marcarElegibles() {
  for (const t of document.querySelectorAll('#vivo-zoom .toque, #vis-cuadros .toque'))
    t.classList.toggle('elegible', enLaFuncion(t.dataset.expr.split('|')).some(c => elegibles.has(c)));
}
for (const id of ['vivo-zoom', 'vis-cuadros']) new MutationObserver(marcarElegibles).observe(document.getElementById(id), { childList: true });
// Una flecha es parte del puntero de donde sale: se le agrega una zona para tocar (y pasar el mouse) con las
// expresiones de la zona que contiene su punto de partida.
function flechasTocables() {
  for (const svg of document.querySelectorAll('#vivo-zoom svg.memoria')) {
    if (svg.dataset.flechas) continue;
    svg.dataset.flechas = '1';
    const zonas = [...svg.querySelectorAll('rect.toque')].map(z => ({ z, x: +z.getAttribute('x'), y: +z.getAttribute('y'), w: +z.getAttribute('width'), h: +z.getAttribute('height') }));
    const capa = [];
    for (const f of svg.querySelectorAll('path.flecha')) {
      const m = /^M\s*(-?[\d.]+)[ ,](-?[\d.]+)/.exec(f.getAttribute('d') ?? '');
      if (!m) continue;
      const x = +m[1], y = +m[2];
      const dentro = zonas.filter(r => x >= r.x - 1 && x <= r.x + r.w + 1 && y >= r.y - 1 && y <= r.y + r.h + 1).sort((a, b) => a.w * a.h - b.w * b.h)[0];
      if (!dentro) continue;
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      t.setAttribute('d', f.getAttribute('d'));
      t.setAttribute('class', 'toque linea');
      t.dataset.expr = dentro.z.dataset.expr;
      capa.push(t);
    }
    svg.append(...capa);
  }
  marcarElegibles();
}
new MutationObserver(flechasTocables).observe(document.getElementById('vivo-zoom'), { childList: true, subtree: true });
// en la ventana, el dibujo (ajustado al alto) queda pegado arriba, no centrado
new MutationObserver(() => { for (const s of document.querySelectorAll('#vivo-zoom svg.memoria')) s.setAttribute('preserveAspectRatio', 'xMidYMin meet'); }).observe(document.getElementById('vivo-zoom'), { childList: true, subtree: true });
// Al pasar sobre el dibujo (o al tocarlo sin un comando abierto): cómo se llega a esa parte (L->current->data),
// con el camino destacado en el dibujo (L, su campo current, el dato del nodo).
const rotulo = document.createElement('div');
rotulo.className = 'rotulo-dibujo'; rotulo.hidden = true;
document.body.append(rotulo);
const tramosDe = x => x.match(/^[A-Za-z_]\w*|->\s*[A-Za-z_]\w*|\[[^\[\]]*\]/g) ?? [x];
function mostrarCamino(t, x, y) {
  const todas = t.dataset.expr.split('|'), corte = todas.indexOf('¦');
  const cands = corte < 0 ? todas : todas.slice(0, corte);   // los alias (no las de respaldo); como en el dibujo
  const estructura = vis?.cuadros[vis.i]?.dentro ? vis.cuadros[vis.i].fn?.lista : E.ej.visual.variable;
  // la principal: la que parte de la estructura (L->…), si hay; y otras del mismo tipo de final (aux->data)
  const delMismo = cands;
  const principal = delMismo.find(c => c.startsWith(estructura + '->') || c === estructura) ?? delMismo[0];
  const otras = delMismo.filter(c => c !== principal).slice(0, 2);
  const editando = asistente.armando?.editando >= 0;   // con una parte de la línea elegida: tocar la reemplaza
  rotulo.innerHTML = [principal, ...otras].map((c, k) => `<div>${k ? '<span>= </span>' : ''}<code>${esc(c)}</code></div>`).join('')
    + (editando ? '<div class="pista">clic: reemplaza la parte elegida</div>' : '');
  rotulo.hidden = false;
  rotulo.style.left = `${Math.min(x + 12, innerWidth - rotulo.offsetWidth - 8)}px`;
  rotulo.style.top = `${y + 16}px`;
  // el camino: cada prefijo de la expresión (L, L->current, L->current->data)
  const svg = t.closest('svg');
  svg.querySelectorAll('.toque.camino, .toque.apuntado').forEach(z => z.classList.remove('camino', 'apuntado'));
  // si es un puntero, lo apuntado (el nodo completo): las otras zonas que también se nombran así
  for (const z of svg.querySelectorAll('rect.toque')) { const cs = z.dataset.expr.split('|'); if (z !== t && cs.length > 1 && cs.includes(principal)) z.classList.add('apuntado'); }
  const ts = tramosDe(principal);
  for (let k = 1; k <= ts.length; k++) {
    const pre = ts.slice(0, k).join('');
    for (const z of svg.querySelectorAll('.toque')) if (z.dataset.expr.split('|').includes(pre)) { z.classList.add('camino'); break; }
  }
}
function ocultarCamino() {
  rotulo.hidden = true;
  document.querySelectorAll('.toque.camino, .toque.apuntado').forEach(z => z.classList.remove('camino', 'apuntado'));
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest?.('#vivo-zoom .toque');
  if (t) mostrarCamino(t, e.clientX, e.clientY); else if (!rotulo.hidden) ocultarCamino();
});
let tRotulo = null;
// Menú para escoger cuando varias formas de nombrar lo tocado sirven (aux, tree->root…)
const menuDibujo = document.createElement('div');
menuDibujo.className = 'menu-dibujo'; menuDibujo.hidden = true;
document.body.append(menuDibujo);
function escoger(opciones, x, y, alElegir) {
  menuDibujo.innerHTML = '<div class="nota">¿Cuál?</div>' + opciones.map((o, k) => `<button data-k="${k}"><code>${esc(o)}</code></button>`).join('');
  menuDibujo.hidden = false;
  menuDibujo.style.left = `${Math.max(8, Math.min(x - 20, innerWidth - menuDibujo.offsetWidth - 8))}px`;
  menuDibujo.style.top = `${Math.min(y + 12, innerHeight - menuDibujo.offsetHeight - 8)}px`;
  menuDibujo.querySelectorAll('[data-k]').forEach(b => b.onclick = ev => { ev.stopPropagation(); menuDibujo.hidden = true; alElegir(opciones[+b.dataset.k]); });
}
// Tocar el dibujo sin un comando abierto (#49): un menú con lo que se puede hacer con lo tocado, agrupado
// como en el asistente (Lista, Pila, Control…). Elegir uno empieza ese comando con lo tocado ya puesto.
function menuAcciones(expr, acciones, x, y, declarar, renombrar) {
  const porCat = new Map();
  for (const a of acciones) { if (!porCat.has(a.cat)) porCat.set(a.cat, []); porCat.get(a.cat).push(a); }
  const MAX = 14;
  let n = 0, html = `<div class="nota">Con <code>${esc(expr)}</code>:</div>`;
  if (declarar) html += `<button data-decl="1">Nueva variable con <code>${esc(expr)}</code></button>`;
  if (renombrar) html += `<button data-ren="1">✎ Cambiarle el nombre a <code>${esc(expr)}</code></button>`;
  for (const [cat, as] of porCat) {
    if (n >= MAX) break;
    html += `<div class="cat-menu">${esc(cat ?? '')}</div>` + as.slice(0, MAX - n).map(a => `<button data-k="${acciones.indexOf(a)}"><code>${esc(a.etiqueta)}</code></button>`).join('');
    n += as.length;
  }
  menuDibujo.innerHTML = html;
  menuDibujo.classList.add('acciones');
  menuDibujo.hidden = false;
  menuDibujo.style.left = `${Math.max(8, Math.min(x - 20, innerWidth - menuDibujo.offsetWidth - 8))}px`;
  menuDibujo.style.top = `${Math.max(8, Math.min(y + 12, innerHeight - menuDibujo.offsetHeight - 8))}px`;
  menuDibujo.querySelectorAll('[data-k]').forEach(b => b.onclick = ev => { ev.stopPropagation(); menuDibujo.hidden = true; menuDibujo.classList.remove('acciones'); asistente.hacerAccion(acciones[+b.dataset.k]); });
  const d = menuDibujo.querySelector('[data-decl]');
  if (d) d.onclick = ev => { ev.stopPropagation(); menuDibujo.hidden = true; menuDibujo.classList.remove('acciones'); declarar(); };
  const rn = menuDibujo.querySelector('[data-ren]');
  if (rn) rn.onclick = ev => { ev.stopPropagation(); menuDibujo.classList.remove('acciones'); renombrar(); };
}
document.addEventListener('click', e => {
  if (!menuDibujo.hidden && !e.target.closest('.menu-dibujo')) { menuDibujo.hidden = true; menuDibujo.classList.remove('acciones'); }
  const t = e.target.closest?.('#vivo-zoom .toque, #vis-cuadros .toque, #vivo-vars [data-expr]');
  if (!t) return;
  ocultarCamino();
  const cands = enLaFuncion(t.dataset.expr.split('|'));
  // el nombre de una variable (su etiqueta): cambiarle el nombre (si no hay un hueco esperando ni un borrador)
  const ctx = asistente.contexto();
  const variable = ctx.fn && cands.find(c => /^[A-Za-z_]\w*$/.test(c) && ctx.vars.some(v => v.nombre === c));
  const esperando = asistente.armando && asistente.armando.editando !== -1 && asistente.piezasActuales?.length;
  const enBorrador = asistente.borrador && editor.cm.getCursor().line === asistente.borrador.linea;
  const renombrarVar = () => {
    const usados = new Set(ctx.texto.slice(ctx.fn.cuerpo, ctx.fn.fin).match(/\b[A-Za-z_]\w*\b/g) ?? []);   // los nombres que ya usa la función
    const opciones = [...NOMBRES_SUGERIDOS.filter(n => !usados.has(n)).slice(0, 6), '✎ otro…'];
    escoger(opciones, e.clientX, e.clientY, n => {
      const nuevo = n === '✎ otro…' ? prompt(`Nuevo nombre para «${variable}»:`, variable)?.trim() : n;
      if (!nuevo) return;
      if (!asistente.renombrar(variable, nuevo)) estado(`No se puede usar «${nuevo}» (no es un nombre válido o ya se usa en la función).`, true);
      else estado(`«${variable}» ahora se llama «${nuevo}».`);
    });
    menuDibujo.querySelector('.nota').textContent = `Renombrar «${variable}» a:`;
  };
  const puedeRenombrar = variable && cands.every(c => /^[A-Za-z_]\w*$/.test(c)) && !esperando && !enBorrador;
  // sin un comando abierto (ni un borrador en esta línea): qué se puede hacer con lo tocado
  if (!asistente.armando && !enBorrador) {
    const ac = asistente.acciones(cands);
    if (ac?.acciones.length) {
      const vacia = ctx.linea && !ctx.linea.texto.trim();
      menuAcciones(ac.expr, ac.acciones, e.clientX, e.clientY, vacia ? () => {
        const r = asistente.tocar([ac.expr], true);
        if (r?.elegir) escoger(r.elegir, e.clientX, e.clientY, texto => asistente.tocar([texto], true));
      } : null, puedeRenombrar && ac.expr === variable ? renombrarVar : null);
      return;
    }
    if (puedeRenombrar) { renombrarVar(); return; }
    if (!ctx.fn) { estado(`Pon el cursor dentro de tu función en ${E.ej.alumno} para usar lo que tocas en el dibujo.`); }
  }
  const r = asistente.tocar(cands);
  if (r?.elegir) { escoger(r.elegir, e.clientX, e.clientY, texto => asistente.tocar([texto], true)); return; }
  t.classList.add('tocado'); setTimeout(() => t.classList.remove('tocado'), 400);
  if (r === 'sin-hueco' && t.closest('svg')) {   // sin comando abierto: se muestra cómo se llega ahí (un rato)
    mostrarCamino(t, e.clientX, e.clientY);
    clearTimeout(tRotulo); tRotulo = setTimeout(ocultarCamino, 2500);
  }
  else if (r === 'no-sirve') estado(`${cands[0]} no sirve en este hueco (es de otro tipo).`, true);
});
activarDivisores(document.getElementById('codigo'), () => { editor.refrescar(); setTimeout(remarcarEjecucion, 0); });   // (después: vis aún no existe al iniciar)

// Letra y ajuste de líneas (se recuerdan en el navegador). En pantallas angostas, ajuste activado.
const pref = { letra: 14, ajustar: innerWidth < 1000, teclado: !matchMedia('(pointer: coarse)').matches };   // en pantallas táctiles, sin teclado
try { Object.assign(pref, JSON.parse(localStorage.getItem('ide-c:vista') || '{}')); } catch { /* sin almacenamiento */ }
function aplicarVista() {
  pref.letra = Math.min(24, Math.max(10, pref.letra));
  editor.letra(pref.letra);
  editor.ajustar(pref.ajustar);
  $('ajustar').classList.toggle('activo', pref.ajustar);
  editor.teclado(pref.teclado);
  $('teclado').classList.toggle('activo', pref.teclado);
  if (typeof ponerEnter === 'function') setTimeout(ponerEnter);   // sin teclado: ↵ al final de la línea
  try { localStorage.setItem('ide-c:vista', JSON.stringify(pref)); } catch { /* sin almacenamiento */ }
}
$('letra-menos').onclick = () => { pref.letra--; aplicarVista(); };
$('letra-mas').onclick = () => { pref.letra++; aplicarVista(); };
$('ajustar').onclick = () => { pref.ajustar = !pref.ajustar; aplicarVista(); };
// ↵ (sin teclado): un botón al final de la línea del cursor que agrega una línea nueva debajo,
// con la sangría que corresponde (en una «}», la línea va antes, dentro del bloque)
function nuevaLinea(n) {
  const cm = editor.cm, l = cm.getLine(n);
  const ind = (l.match(/^\s*/) || [''])[0] + (/\{\s*$/.test(l) ? '    ' : '');
  if (/^\s*\}/.test(l)) {
    cm.replaceRange(ind + '    \n', { line: n, ch: 0 });
    cm.setCursor({ line: n, ch: ind.length + 4 });
  } else {
    cm.replaceRange('\n' + ind, { line: n, ch: l.length });
    cm.setCursor({ line: n + 1, ch: ind.length });
  }
  cm.focus();
}
let marcaEnter = null;
function ponerEnter() {
  marcaEnter?.clear(); marcaEnter = null;
  const cm = editor.cm;
  if (pref.teclado || editor.actual !== E?.ej?.alumno || cm.getOption('readOnly') === 'nocursor') return;
  const n = cm.getCursor().line;
  const b = document.createElement('span');
  b.className = 'enter-linea'; b.textContent = '↵'; b.title = 'Nueva línea debajo';
  b.onmousedown = b.ontouchstart = e => { e.preventDefault(); e.stopPropagation(); nuevaLinea(n); };
  marcaEnter = cm.setBookmark({ line: n, ch: cm.getLine(n).length }, { widget: b });
}
editor.cm.on('cursorActivity', () => setTimeout(ponerEnter));
editor.cm.on('swapDoc', () => setTimeout(ponerEnter));

// Celular: con el teclado abierto (escribiendo en el editor) se esconde el asistente de abajo.
// El teclado se detecta por el foco del editor (con teclado activado) o porque la pantalla visible se achica.
function tecladoAbierto() {
  const vv = window.visualViewport;
  const achica = vv ? vv.height < innerHeight * 0.75 : false;
  document.body.classList.toggle('escribiendo', innerWidth <= 1000 && pref.teclado && (editor.cm.hasFocus() || achica));
  editor.refrescar();
}
editor.cm.on('focus', () => setTimeout(tecladoAbierto, 50));
editor.cm.on('blur', () => setTimeout(tecladoAbierto, 150));
window.visualViewport?.addEventListener('resize', tecladoAbierto);
$('teclado').onclick = () => { pref.teclado = !pref.teclado; aplicarVista(); if (pref.teclado) editor.cm.focus(); tecladoAbierto(); };
aplicarVista();

let tEstado = null;
function estado(texto, error = false) {
  const e = $('estado');
  e.textContent = texto;
  e.style.color = error ? 'var(--mal-texto)' : '';
  // en el celular es un aviso flotante que se esconde solo (los errores duran más)
  e.classList.add('visible');
  clearTimeout(tEstado);
  tEstado = setTimeout(() => e.classList.remove('visible'), error ? 6000 : 2500);
}
// En el celular no hay encabezado: el selector de ejercicio va arriba de la pestaña Función
// y el estado pasa a ser un aviso flotante.
const angosto = matchMedia('(max-width: 1000px)');
// La ventana de ejecución (solo el dibujo, los puntos de los tests y ◀ ▶) es la misma en los dos: en el
// celular va sobre el editor; en el computador, en el panel derecho (en vez de la vista detallada).
function acomodar() {
  if (angosto.matches) {
    // celular: el selector de lab, el menú ⋯ y el progreso, arriba de la pestaña Funciones; las pestañas, abajo
    $('cabecera-movil').append($('ejercicio'), $('menu-mas')); $('cabecera-movil').after($('progreso'));
    document.body.append($('estado'), $('pestanas-movil')); $('editor').before($('vivo')); $('dataarcade').after($('enunciado'));
  } else {
    document.querySelector('header h1').after($('ejercicio'), $('progreso')); document.querySelector('header').append($('estado'), $('menu-mas'));
    $('codigo').before($('pestanas-movil')); $('vis-resultado').after($('vivo')); $('panel-enunciado').append($('enunciado'));
  }
}
// Pestañas del panel derecho (computador): Enunciado · Tests · Ejecución. Tests y Ejecución son la lista
// (#vista-tests) y la ventana (#vis-panel) de siempre; la pestaña solo dice cuál se ve.
function pestanaDer(t) {
  if (t === 'ejecucion' && !E?.ej.visual) t = 'tests';
  $('col-tests').dataset.tab = t;
  for (const b of document.querySelectorAll('.pestanas-der [data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === t));
}
document.querySelector('.pestanas-der').onclick = e => {
  const b = e.target.closest('[data-tab]');
  if (!b || !E) return;
  const visualizando = $('col-tests').classList.contains('visualizando');
  if (b.dataset.tab === 'tests' && visualizando) $('vis-volver').onclick();
  if (b.dataset.tab === 'ejecucion' && !visualizando) abrirVisual(visElegido && +visElegido.split('.')[0] === paso ? visElegido : `${paso}.0`);
  pestanaDer(b.dataset.tab);
};
angosto.addEventListener('change', acomodar);
acomodar();
$('estado').onclick = () => $('estado').classList.remove('visible');

function ocupar(si) {
  ocupado = si;
  for (const id of ['probar-paso', 'probar-todo', 'verificar-curso', 'vis-dibujar']) $(id).disabled = si;
  $('detener').hidden = !si;
}

// ---------- Ejercicio, pasos y funciones ----------

async function abrirEjercicio(id, fn = null) {
  E = await cargarEjercicio(id);
  $('ejercicio').value = id;
  try { localStorage.setItem('ide-c:ej', id); } catch { /* sin almacenamiento */ }
  prepararTests(E.ej, E.originales);   // tests declarativos (entrada, llamadas, salida) → código y salida esperada
  let solucionNueva = false;
  if (MODO_PROFESOR && E.ej.solucion) {
    const sol = await pedirSolucion(E.ej);
    if (solucionCambio(E.ej, sol)) { borrarGuardado(E.ej); solucionNueva = true; }   // #78: la copia era de otra solución
    E.originales[E.ej.alumno] = solucionCompleta(E.ej, E.originales[E.ej.alumno], sol);
  }
  archivos = archivosGuardados(E.ej, E.originales);
  estadoPasos = E.ej.pasos.map(() => null);
  okPasos = E.ej.pasos.map(() => null);
  textoProbado = E.ej.pasos.map(() => null);
  recordarEstados();   // lo que se probó antes en este lab (si esas funciones no cambiaron)
  pasoMostrado = null;   // otro lab: el panel derecho se acomoda de nuevo
  $('titulo-ejercicio').textContent = E.ej.titulo;
  $('descripcion').textContent = E.ej.descripcion;
  $('desc-lab').hidden = !E.ej.descripcion;
  // «Ver en DataArcade»: el minijuego de la misma estructura, si el ejercicio lo declara
  pintarDataArcade();
  // celular: «Ver» (la ventana de ejecución) solo en los labs con dibujo
  $('pestana-ver').hidden = !E.ej.visual;
  $('tab-ejecucion').hidden = !E.ej.visual;   // sin visualización (p. ej. el Lab 5 por ahora), sin pestaña Ejecución
  editor.cargar(E.ej.archivos.map(a => ({ nombre: a.nombre, texto: archivos[a.nombre], editable: a.editable })));
  // ?funcion=pushFront (p. ej. desde DataArcade): abre esa función, como si se hubiera elegido arriba
  const k = fn ? E.ej.pasos.findIndex(p => p.funciones.includes(fn)) : -1;
  if (k >= 0) elegirPaso(k, true, fn); else elegirPaso(0, false);
  $('resumen-tests').textContent = '';
  asistente.dibujar();
  actualizarURL(k >= 0 ? fn : null);
  // (en el panel izquierdo y no en la barra de estado: ahí lo tapan al tiro los tests que se corren solos)
  $('aviso-solucion').hidden = !solucionNueva;
}

// La URL dice qué se está viendo (?ej=…&funcion=…), para copiarla y compartir esa función.
// Solo cambia la dirección, sin recargar; los demás parámetros (?profesor) se conservan.
function actualizarURL(fn) {
  try {
    const u = new URL(location.href);
    u.searchParams.set('ej', $('ejercicio').value);
    if (fn) u.searchParams.set('funcion', fn); else u.searchParams.delete('funcion');
    history.replaceState(null, '', u);
  } catch { /* sin history (vista previa) */ }
}

// El selector de arriba: todas las funciones de los pasos, con su estado.
// Elegir una lleva a su paso; si aún no está en el archivo, se crea con su plantilla.
// Los ejercicios extra (paso.extra, #74) van aparte: en el mapa bajo «Ejercicios extra», numerados E1, E2…,
// y no cuentan en el avance del lab (se cuentan por separado).
const numPaso = k => {
  const p = E.ej.pasos[k];
  return p.extra ? `E${E.ej.pasos.slice(0, k + 1).filter(x => x.extra).length}` : String(E.ej.pasos.slice(0, k + 1).filter(x => !x.extra).length);
};
function dibujarPasos() {
  const texto = archivos[E.ej.alumno] ?? '';
  const enArchivo = new Set(funcionesDefinidas(texto, E.ej.funciones));
  const propias = new Set(funcionesPropias(E.ej, texto));
  const actual = asistente.fnAnterior && E.ej.pasos[paso].funciones.includes(asistente.fnAnterior) ? asistente.fnAnterior : E.ej.pasos[paso].funciones[0];
  const opcion = (p, k) => p.funciones.map(f => {
    const marca = estadoPasos[k] === 'ok' ? ' ✅' : estadoPasos[k] === 'falla' ? ' ❌' : '';
    const nota = !enArchivo.has(f) ? '  + crear' : !propias.has(f) ? '  (vacía)' : '';
    return `<option value="${f}"${f === actual ? ' selected' : ''}>${numPaso(k)}. ${f}${marca}${nota}</option>`;
  }).join('');
  const hayExtras = E.ej.pasos.some(p => p.extra);
  $('funcion').innerHTML = E.ej.pasos.map((p, k) => p.extra ? '' : opcion(p, k)).join('')
    + (hayExtras ? `<optgroup label="Ejercicios extra">${E.ej.pasos.map((p, k) => p.extra ? opcion(p, k) : '').join('')}</optgroup>` : '');
  // el mapa del lab (columna izquierda): cada función con su estado y sus tests
  const TIT = { pasa: 'Pasa todos sus tests', falla: 'Falla algún test', escrita: 'Escrita, aún sin probar', vacia: 'Aún no la escribes' };
  const itemMapa = (p, k) => p.funciones.map(f => {
    const est = estadoPasos[k] === 'ok' ? 'pasa' : estadoPasos[k] === 'falla' ? 'falla' : propias.has(f) ? 'escrita' : 'vacia';
    const n = p.tests.length, cuenta = okPasos[k] != null ? `${okPasos[k]}/${n}` : `${n} test${n === 1 ? "" : "s"}`;
    return `<li><button type="button" data-f="${esc(f)}" class="fn-mapa ${est}${f === actual ? ' actual' : ''}"${f === actual ? ' aria-current="true"' : ''} title="${TIT[est]}${!enArchivo.has(f) ? ' (tocar: se crea en ' + esc(E.ej.alumno) + ')' : ''}">`
      + `<span class="punto-mapa ${est}"></span><span class="n">${numPaso(k)}.</span><code>${esc(f)}</code><span class="cuenta">${cuenta}</span></button></li>`;
  }).join('');
  $('mapa').innerHTML = E.ej.pasos.map((p, k) => p.extra ? '' : itemMapa(p, k)).join('')
    + (hayExtras ? `<li class="mapa-seccion" title="Opcionales: para practicar más. No cuentan en el avance del lab.">Ejercicios extra</li>${E.ej.pasos.map((p, k) => p.extra ? itemMapa(p, k) : '').join('')}` : '');
  $('probar-paso').textContent = `▶ Probar ${E.ej.pasos[paso].funciones.join(' y ')}`;
  pintarEstadoFn(propias);
  pintarDataArcade(actual);
  guardarEstados();
  dibujarProgreso();
}

// El estado de cada función (pasa / falla y cuántos tests) se guarda por lab, junto con el texto de sus
// funciones: al volver al lab (o al recargar) se recupera el de las que no cambiaron desde que se probaron.
const claveEstados = () => `ide-c-estados:${E.ej.id}${MODO_PROFESOR ? ':profesor' : ''}`;
function textoPaso(k) {
  const t = archivos[E.ej.alumno] ?? '', fs = funcionesDelArchivo(t);
  return E.ej.pasos[k].funciones.map(n => { const f = fs.find(x => x.nombre === n); return f ? t.slice(f.cuerpo, f.fin).replace(/\s+/g, ' ') : ''; }).join('\n');
}
function guardarEstados() {
  try {
    const d = E.ej.pasos.map((p, k) => estadoPasos[k] && textoProbado[k] != null ? { e: estadoPasos[k], ok: okPasos[k], t: textoProbado[k] } : null);
    localStorage.setItem(claveEstados(), JSON.stringify(d));
  } catch { /* sin almacenamiento */ }
}
function recordarEstados() {
  try {
    const d = JSON.parse(localStorage.getItem(claveEstados()) ?? 'null');
    if (!Array.isArray(d)) return;
    d.forEach((x, k) => { if (x && k < E.ej.pasos.length && x.t === textoPaso(k)) { estadoPasos[k] = x.e; okPasos[k] = x.ok; textoProbado[k] = x.t; } });
  } catch { /* guardado viejo o sin almacenamiento */ }
}

// Bajo el enunciado, en qué está la función elegida (si ya está en el archivo): vacía (solo el encabezado),
// escrita sin probar, pasa o falla. Antes decía siempre «Ya está… ▶ Probar», aunque estuviera vacía.
function pintarEstadoFn(propias) {
  const caja = $('estado-fn');
  if (!caja) return;   // aún no está en el archivo: se ve ✎ Escribir
  const p = E.ej.pasos[paso], n = p.tests.length, ok = okPasos[paso];
  const ir = `<a href="#" id="ir-codigo">ir al código</a>`;
  const escrita = p.funciones.some(f => propias.has(f));
  caja.className = 'descripcion estado-fn' + (estadoPasos[paso] === 'ok' ? ' pasa' : estadoPasos[paso] === 'falla' ? ' falla' : '');
  caja.innerHTML = !escrita ? `Está en ${esc(E.ej.alumno)}, pero vacía: solo tiene el encabezado (${ir}). Escríbela y después ▶ Probar.`
    : estadoPasos[paso] === 'ok' ? `✓ Pasa sus ${n} test${n === 1 ? '' : 's'} (${ir}).`
    : estadoPasos[paso] === 'falla' ? `Pasa ${ok ?? 0} de ${n} tests (${ir}): en la pestaña Ejecución se ve qué falla.`
    : `Ya la escribiste (${ir}): ▶ Probar para revisarla.`;
  $('ir-codigo').onclick = e => { e.preventDefault(); asistente.irAFuncion(p.funciones[0]); irPestana('centro'); };
}

// «🎮 DataArcade»: si la función elegida tiene un nivel que le corresponde en DataArcade (dataarcadeFunciones
// en ejercicio.json: pushFront → #/listas?nivel=1), el enlace va directo a ese nivel; si no, a la práctica
// general de la estructura (dataarcade). Sin ninguno de los dos (Labs 3 y 4), no se muestra.
function pintarDataArcade(fn = E.ej.pasos[paso]?.funciones[0]) {
  const a = $('dataarcade'), url = E.ej.dataarcadeFunciones?.[fn] ?? E.ej.dataarcade;
  a.hidden = !url;
  if (!url) return;
  a.href = url;
  const nivel = /[?&]nivel=(\d+)/.exec(url)?.[1];
  a.textContent = nivel ? `🎮 ${fn} en DataArcade (nivel ${nivel})` : '🎮 Ver en DataArcade';
  a.title = (nivel ? `Practica ${fn} de forma visual: el nivel ${nivel} de DataArcade es esta misma operación` : 'Practica la estructura de forma visual en DataArcade') + ' (se abre en otra pestaña)';
}

// El avance del lab, arriba: «18/33 tests · 5 de 12 funciones». Cuenta lo último que se probó de cada función.
// Los extras no cuentan aquí: van aparte, «· extras 1 de 5».
function dibujarProgreso() {
  const del = (extra, f) => E.ej.pasos.reduce((n, p, k) => n + (!!p.extra === extra ? f(p, k) : 0), 0);
  const total = del(false, p => p.tests.length);
  const ok = del(false, (p, k) => okPasos[k] ?? 0);
  const fns = del(false, p => p.funciones.length);
  const listas = del(false, (p, k) => estadoPasos[k] === 'ok' ? p.funciones.length : 0);
  const extras = del(true, p => p.funciones.length), extrasOk = del(true, (p, k) => estadoPasos[k] === 'ok' ? p.funciones.length : 0);
  $('progreso-relleno').style.width = `${total ? (100 * ok / total).toFixed(1) : 0}%`;
  $('progreso-texto').textContent = `${ok}/${total} tests · ${listas} de ${fns} funciones` + (extras ? ` · extras ${extrasOk} de ${extras}` : '');
  $('progreso').title = okPasos.some(x => x != null) ? 'Tests que pasan del lab, según lo último que probaste de cada función' : 'Aún no pruebas ninguna función: ▶ Probar o ▶▶ Probar todas';
}
$('mapa').onclick = e => {
  const b = e.target.closest('.fn-mapa');
  if (!b || !E) return;
  $('funcion').value = b.dataset.f;
  $('funcion').onchange();
};
$('funcion').onchange = () => {
  if (!E) return;   // aún cargando el ejercicio
  const f = $('funcion').value, k = E.ej.pasos.findIndex(p => p.funciones.includes(f));
  // el próximo dibujo de la ejecución parte en el paso 1 (también si es la misma función: «desde el principio»)
  if (k >= 0) { alInicio = !!E.ej.visual; detenerReproduccion(); elegirPaso(k, true, f); actualizarURL(f); }
};

function elegirPaso(k, conFoco = true, fn = null) {
  paso = k;
  const p = E.ej.pasos[k];
  const faltan = p.funciones.filter(f => !funcionesDefinidas(archivos[E.ej.alumno], [f]).length);
  $('enunciado').innerHTML = md(p.enunciado) + (faltan.length
    ? `<button id="escribir">✎ Escribir ${faltan.map(f => `<code>${f}</code>`).join(' y ')} en ${E.ej.alumno}</button>`
    : `<p class="descripcion estado-fn" id="estado-fn"></p>`);
  if (faltan.length) $('escribir').onclick = () => {
    editor.abrir(E.ej.alumno);
    editor.poner(E.ej.alumno, agregarPlantilla(editor.texto(E.ej.alumno), p));
    asistente.irAFuncion(faltan[0]);
    elegirPaso(k, false);
    irPestana('centro');
  };
  dibujarPasos();
  // al elegir otra función: la vista en vivo con su primer test. En el panel derecho se ve el enunciado si
  // aún no la escribes, y la ejecución si ya está escrita
  const escrita = p.funciones.some(f => funcionesPropias(E.ej, archivos[E.ej.alumno] ?? '').includes(f));
  if (k !== pasoMostrado) { pasoMostrado = k; pestanaDer(escrita ? (E.ej.visual ? 'ejecucion' : 'tests') : 'enunciado'); }
  if (E.ej.visual) {
    const otroTest = !visElegido || +visElegido.split('.')[0] !== k || $('vis-panel').hidden;
    quedarseEnEnunciado = $('col-tests').dataset.tab === 'enunciado';
    if (otroTest) abrirVisual(`${k}.0`, avanceAuto ? 'auto' : 'inicio', !avanceAuto);
    quedarseEnEnunciado = false;
    // también si ya se veía un test de esta función (abierto con 👁 Ver) pero el resumen es de otra
    if (avanceAuto && (otroTest || estadosVivo?.paso !== k)) ejecutarEnVivo();
  }
  else if (testsMostrados !== k) mostrarTestsSinCorrer();
  if (conFoco) { asistente.irAFuncion(fn ?? p.funciones[0]); if (faltan.length) elegirPaso(k, false); }
}

// ---------- Mensajes del compilador ----------

function htmlCompilacion(lista, titulo, avisos = false) {
  if (!lista?.length) return '';
  const visibles = new Set(E.ej.archivos.map(a => a.nombre));
  const lineas = lista.map(m => {
    const donde = m.archivo && visibles.has(m.archivo)
      ? `<a data-archivo="${esc(m.archivo)}" data-linea="${m.linea}">${esc(m.archivo)}:${m.linea}</a>: ` : '';
    const t = traducirMensaje(m.texto);   // en castellano, con el original en chico
    return t.texto ? `<div>${donde}${esc(t.texto)} <span class="original" title="Mensaje original del compilador">(${esc(m.texto)})</span></div>`
      : `<div>${donde}${esc(m.texto)}</div>`;
  });
  // (el primer mensaje a la vista; el resto, plegado: una lista larga en rojo espanta y tapa el panel)
  const [primero, ...resto] = lineas;
  const n = lista.length;
  return `<div class="compilacion${avisos ? ' avisos' : ''}"><h4>${titulo}${n > 1 ? ` <span class="n-mensajes">· ${n} mensajes</span>` : ''}</h4>${primero}`
    + (resto.length ? `<details class="mas-mensajes"><summary>Ver ${resto.length === 1 ? 'el otro mensaje' : `los otros ${resto.length} mensajes`}</summary>${resto.join('')}</details>` : '') + '</div>';
}

function mostrarCompilacion(contenedor, lista, ok) {
  contenedor.innerHTML = ok ? htmlCompilacion(lista, 'Advertencias', true) : htmlCompilacion(lista, 'No compila');
  contenedor.querySelectorAll('a[data-archivo]').forEach(a => a.onclick = () => editor.abrir(a.dataset.archivo, +a.dataset.linea));
  editor.marcarErrores(ok ? [] : (lista ?? []).filter(m => m.archivo));
}

// Los errores de ejecución, en castellano.
function traducir(error) {
  return error
    .replace('Runtime error: NULL pointer dereference', 'Error de ejecución: se desreferenció un puntero NULL')
    .replace('Runtime error: array index out of bounds', 'Error de ejecución: índice fuera del arreglo')
    .replace('Runtime error: division by zero', 'Error de ejecución: división por cero')
    .replace('Runtime error: stack overflow (infinite recursion?)', 'Error de ejecución: se llenó la pila (¿recursión infinita?)')
    .replace('Runtime error: invalid memory access', 'Error de ejecución: acceso a memoria inválido')
    .replace('Runtime error:', 'Error de ejecución:');
}

// ---------- Tests ----------

// La lista de tests de la función elegida, antes de correrlos (cada uno con su «👁 Ver»).
let testsMostrados = null;
function mostrarTestsSinCorrer() {
  testsMostrados = paso;
  const tests = E.ej.pasos[paso].tests.map((t, idx) => ({ ...t, paso, idx: E.ej.visual ? idx : null }));   // sin visualización, sin 👁 Ver
  cerrarVisual();
  $('compilacion-tests').innerHTML = '';
  $('resumen-tests').textContent = '';
  $('resultados').innerHTML = `<p class="nota">Tests de <code>${esc(E.ej.pasos[paso].funciones.join(', '))}</code>: ▶ Probar los corre${E.ej.visual ? '; 👁 Ver ejecuta uno paso a paso y muestra la memoria' : ''}.</p>`
    + htmlResultados(tests, tests.map(() => ({ estado: 'sin-correr', obtenido: '', error: null })));
}

// todos: false = la función elegida · true = las que escribió el estudiante
// · 'curso' = todos los tests con el código oculto del curso (sin las funciones del estudiante)
async function probar(todos) {
  if (ocupado) return;
  if ($('col-tests').classList.contains('visualizando')) cerrarVisual();   // los resultados van en la lista de tests
  pestanaDer('tests');
  if (angosto.matches) irPestana('tests');   // celular: a la pestaña Tests
  ocupar(true);
  const curso = todos === 'curso';
  // «todos»: los pasos de las funciones que escribió el estudiante (no las plantillas vacías)
  const propias = new Set(funcionesPropias(E.ej, archivos[E.ej.alumno] ?? ''));
  const pasos = curso ? E.ej.pasos.map((p, k) => k) : todos ? E.ej.pasos.map((p, k) => k).filter(k => E.ej.pasos[k].funciones.some(f => propias.has(f))) : [paso];
  if (!todos && !E.ej.pasos[paso].funciones.some(f => propias.has(f))) {
    const f = E.ej.pasos[paso].funciones.join(' y ');
    estado(`Aún no implementas ${f}: escríbela en ${E.ej.alumno} antes de probarla.`, true);
    $('resultados').innerHTML = `<p class="nota">Aún no implementas <code>${esc(f)}</code> (no está en ${esc(E.ej.alumno)} o está vacía). Escríbela y vuelve a tocar ▶ Probar.<br>Si quieres ver que los tests pasan con la versión del curso, usa ✔ Verificar código del curso.</p>`;
    $('resumen-tests').textContent = '';
    ocupar(false); return;
  }
  if (!pasos.length) { estado('Aún no has escrito ninguna función: elige un paso y toca ✎ Escribir.', true); ocupar(false); return; }
  const tests = pasos.flatMap(k => E.ej.pasos[k].tests.map((t, idx) => ({ ...t, paso: k, idx: E.ej.visual ? idx : null })));
  cerrarVisual();
  testsMostrados = todos ? null : paso;
  $('compilacion-tests').innerHTML = '';
  estado('Compilando y probando…');
  const dibujar = res => {
    ultimo = { tests, res, codigo: curso ? '(código del curso)' : archivos[E.ej.alumno] };
    $('copiar-reporte').hidden = false;
    $('resultados').innerHTML = htmlResultados(tests, res.map(r => ({ ...r, error: r.error && traducir(r.error) })));
    const ok = res.filter(r => r.estado === 'ok').length;
    $('resumen-tests').textContent = `${ok}/${tests.length}`;
  };
  try {
    const aProbar = curso ? { ...archivos, [E.ej.alumno]: '' } : archivos;   // list.c vacío: todo usa el código del curso
    const { compilacion, resultados } = await correrTests(runner, E.ej, aProbar, E.ocultos, tests, dibujar);
    const compilo = !resultados.some(r => r.estado === 'sin-compilar');
    mostrarCompilacion($('compilacion-tests'), compilacion, compilo);
    if (!curso) for (const k of pasos) {
      const delPaso = resultados.filter((r, i) => tests[i].paso === k);
      estadoPasos[k] = delPaso.every(r => r.estado === 'ok') ? 'ok' : 'falla';
      okPasos[k] = delPaso.filter(r => r.estado === 'ok').length;
      textoProbado[k] = textoPaso(k);
    }
    dibujarPasos();
    const ok = resultados.filter(r => r.estado === 'ok').length;
    estado((curso ? 'Código del curso: ' : '') + (compilo ? `${ok} de ${tests.length} tests pasan.` : 'No compila.'), !compilo || ok < tests.length);
  } catch (e) {
    estado('No se pudo probar: ' + e.message, true);
    $('resultados').innerHTML = htmlResultados(tests, tests.map(() => ({ estado: 'sin-compilar', obtenido: '', error: null })));
  }
  ocupar(false);
}

// Reporte en texto (código + resultados), para pedir ayuda.
let ultimo = null;
function reporte() {
  const { tests, res, codigo } = ultimo;
  const marca = { ok: 'OK', falla: 'FALLA', error: 'ERROR', pendiente: 'PENDIENTE', 'sin-compilar': 'NO COMPILÓ' };
  const partes = tests.map((t, i) => {
    const r = res[i] ?? {};
    let s = `[${marca[r.estado] ?? r.estado}] ${t.nombre}`;
    if (r.estado === 'falla' || r.estado === 'error')
      s += `\n  código:\n${t.codigo.replace(/^/gm, '    ')}\n  esperado:\n${t.esperado.replace(/^/gm, '    ')}\n  obtenido:\n${(r.obtenido || '(nada)').replace(/^/gm, '    ')}` + (r.error ? `\n  ${traducir(r.error)}` : '');
    return s;
  });
  const comp = $('compilacion-tests').innerText.trim();
  return `${E.ej.titulo ?? E.ej.id}\n\n==== ${E.ej.alumno} ====\n${codigo}\n\n` + (comp ? `==== Compilador ====\n${comp}\n\n` : '') + `==== Tests ====\n${partes.join('\n')}\n`;
}
$('copiar-reporte').onclick = async () => {
  if (!ultimo) return;
  const texto = reporte();
  try { await navigator.clipboard.writeText(texto); estado('Reporte copiado: pégalo en un mensaje o correo.'); }
  catch { prompt('Copia el reporte:', texto); }
};

// ---------- Paneles, vistas y botones ----------

// ---------- Visualización ----------

// La visualización se abre en el panel de Tests, desde el botón «👁 Ver» de cada test.
let visElegido = null;
// 👁 Ver desde la lista de resultados: si el test falla (sin caerse), se abre en el último paso,
// donde se ve en rojo lo que no coincide; con ◀ se recorre la ejecución hacia atrás.
let alFinalSiFalla = false;
let llevarEditor = false;
let quedarseEnEnunciado = false;   // la ventana se abre sola al elegir una función: no le quita el lugar al enunciado
let pasoMostrado = null;           // la función cuyo panel derecho ya se acomodó (al elegirla de nuevo, no se cambia la pestaña)
// Vista en vivo: el panel derecho ejecuta un test con el código actual y se para en la última línea
// que alcanzó a correr la función del ejercicio (o en la que falló). Se vuelve a ejecutar sola al
// escribir. posicion: 'auto' (eso), 'mantener' (el paso en que estaba) o 'inicio'.
function abrirVisual(clave, posicion = avanceAuto ? 'auto' : 'inicio', ejecutar = true) {
  if (!E.ej.visual) { estado('Este ejercicio aún no tiene visualización.', true); return; }
  const [k] = clave.split('.').map(Number);
  if (visElegido?.split('.')[0] !== String(k) || !$('vis-test-sel').options.length)
    $('vis-test-sel').innerHTML = E.ej.pasos[k].tests.map((t, i) => `<option value="${k}.${i}">${esc(t.nombre)}</option>`).join('');
  visElegido = clave;
  llevarEditor = true;   // al terminar de dibujar, el editor va a tu función (o a la línea donde se cayó)
  $('vis-test-sel').value = clave;
  $('vista-tests').hidden = true;
  $('vis-panel').hidden = false;
  $('col-tests').classList.add('visualizando');
  if (!quedarseEnEnunciado) pestanaDer('ejecucion');
  // celular: tocar un test de la lista lo abre en «Ver»
  if (angosto.matches && $('codigo').dataset.movil === 'tests') { vivoCerrado = false; irPestana('centro'); }
  if (ejecutar) dibujarVisual(!alFinalSiFalla, posicion);   // desde 👁 Ver se vuelve a dibujar siempre (para abrir en el final)
}
$('vis-test-sel').onchange = () => abrirVisual($('vis-test-sel').value);
$('vis-siguiente-test').onclick = () => {   // al siguiente test de la función (después del último, vuelve al primero)
  const s = $('vis-test-sel');
  s.selectedIndex = (s.selectedIndex + 1) % s.options.length;
  abrirVisual(s.value);
};
function cerrarVisual() { $('vis-panel').hidden = true; $('vista-tests').hidden = false; $('col-tests').classList.remove('visualizando'); editor.marcarEjecucion(null, null); mostrarVivo(); if ($('col-tests').dataset.tab === 'ejecucion') pestanaDer('tests'); }
$('vis-volver').onclick = () => { cerrarVisual(); if (testsMostrados !== paso) mostrarTestsSinCorrer(); };
$('vis-dibujar').onclick = () => dibujarVisual(false, avanceAuto ? 'auto' : 'inicio');
$('resultados').addEventListener('click', e => {
  const det = e.target.closest('.detalle-test');
  if (det) { e.preventDefault(); e.stopPropagation(); const d = det.closest('details'); d.open = !d.open; return; }
  // 👁 Ver o la fila del test (en los labs con visualización, la lista es un índice)
  const b = e.target.closest('.ver-vis') ?? e.target.closest('summary[data-vis]');
  if (b) { e.preventDefault(); e.stopPropagation(); alFinalSiFalla = true; abrirVisual(b.dataset.vis); }
});

// Dibuja el test elegido. Si la función del paso es del estudiante, también se ve por dentro
// (línea a línea en su archivo, con sus variables) en cada línea del test que la llama.
let visDibujado = null;   // {test, codigo}: para no volver a dibujar si nada cambió
let visPendiente = null;   // si llega un pedido mientras se ejecuta otro, se hace después
async function dibujarVisual(soloSiCambio = false, posicion = 'auto') {
  if (ocupado) { visPendiente = [soloSiCambio, posicion]; return; }
  const [k, i] = visElegido.split('.').map(Number);
  const test = E.ej.pasos[k].tests[i];
  const codigoAlumno = archivos[E.ej.alumno] ?? '';
  if (soloSiCambio && visDibujado?.test === visElegido && visDibujado.codigo === codigoAlumno) { mostrarVivo(); return; }   // ya dibujado: solo volver a mostrarlo
  const lineasTest = test.codigo.split('\n'), lineasAlumno = codigoAlumno.split('\n');
  const propias = new Set(funcionesPropias(E.ej, codigoAlumno));
  // se puede entrar a todas las funciones que escribió el estudiante (no solo a la del paso)
  const lineaDe = pos => codigoAlumno.slice(0, pos).split('\n').length;
  const fns = funcionesDelArchivo(codigoAlumno).filter(f => propias.has(f.nombre)).map(f => {
    const lista = f.params.find(q => q.base === E.ej.visual.tipo && q.ptr === 1)?.nombre
      ?? new RegExp(`\\b${E.ej.visual.tipo}\\s*\\*\\s*(\\w+)`).exec(codigoAlumno.slice(f.cuerpo, f.fin))?.[1];
    // sin la estructura a la vista (p. ej. minimum recibe un TreeNode *): se dibuja desde sus punteros
    return { nombre: f.nombre, cabecera: lineaDe(f.cuerpo), fin: lineaDe(f.fin), lista: lista ?? E.ej.visual.variable, sinEstructura: !lista };
  });
  const detalle = fns.length ? fns.map(f => f.nombre) : null;
  const delPaso = E.ej.pasos[k].funciones.filter(f => propias.has(f));
  ocupar(true);
  $('vivo-veredicto').classList.add('ejecutando');   // (no se borra el veredicto anterior: al escribir se vuelve a ejecutar seguido)
  const caja = $('vis-cuadros');
  try {
    let r = await runner.ejecutar(armarVisual(E.ej, archivos, E.ocultos, test, detalle));
    let sinDetalle = false;
    if (!r.compilado?.ok) {
      // ¿el error es del código del estudiante? se compila tal cual: así el mensaje muestra su código
      const tal = await runner.ejecutar(armarTests(E.ej, archivos, E.ocultos, [test]));
      if (!tal.compilado?.ok) r = tal;
      else if (detalle) {   // compila tal cual: falló la instrumentación de sus funciones; se intenta sin ella
        const r2 = await runner.ejecutar(armarVisual(E.ej, archivos, E.ocultos, test, null));
        if (r2.compilado?.ok) { sinDetalle = mensajesDe(r).map(x => (x.archivo ? `${x.archivo}:${x.linea}: ` : '') + x.texto).slice(0, 3).join('\n') || true; r = r2; }
      }
    }
    if (!r.compilado?.ok) {   // no compila (por ejemplo, a medio escribir): se deja el último dibujo, atenuado
      mostrarCompilacion($('vis-compilacion'), mensajesDe(r), false);
      caja.classList.add('desactualizado');
      // en la ventana del celular: el primer error (en castellano) y, si había, el último dibujo atenuado
      const m1 = mensajesDe(r).find(x => x.archivo === E.ej.alumno) ?? mensajesDe(r)[0];
      const t1 = m1 ? (traducirMensaje(m1.texto).texto ?? m1.texto) : '';
      const previo = $('vivo-zoom').querySelector('.vivo-fila');
      $('vivo-zoom').innerHTML = previo ? `<div class="desactualizado">${previo.outerHTML}</div>` : '';
      $('vivo').classList.remove('pasa'); $('vivo').classList.add('falla'); $('vivo-nota').innerHTML = '';
      vivoMensaje = true; mostrarVivo();
      const enAlumno = m1?.archivo === E.ej.alumno && m1.linea;
      resultadoVivo(`<div class="v-titulo v-mal">⚠ No compila${m1?.linea ? ` (línea ${m1.linea})` : ''}</div><p class="v-texto">${esc(t1)}</p>`
        + (enAlumno ? `<p class="v-lugar">${enlaceLinea(m1.linea, `Ir a la línea ${m1.linea} de ${esc(E.ej.alumno)} ›`)}</p>` : '')
        + `<details class="v-detalle"><summary>Mensaje completo del compilador</summary>${htmlCompilacion(mensajesDe(r), '')}</details>`);
      $('vivo-paso').textContent = 'El dibujo (atenuado) es de la última vez que compiló.'; $('vivo-barra').hidden = true;
      visDibujado = { test: visElegido, codigo: codigoAlumno };
      alInicio = false;
    } else {
      $('vis-compilacion').innerHTML = '';
      caja.classList.remove('desactualizado');
      vivoMensaje = false;
      const d = r.llamadas.get(0) ?? {};
      const { salida, cuadros, ultima, falla } = leerVolcados(d.stdout);
      // si se cayó (o la revisión de punteros lo detuvo): un último paso en la línea que falló,
      // con la memoria de justo antes
      const seCayo = !!(d.error || !d.ok || falla);
      if (seCayo && ultima) cuadros.push({ ...ultima, error: true, estado: cuadros.at(-1)?.estado ?? null, salida });
      const textoFalla = falla && { NULL: 'Error de ejecución: se siguió un puntero NULL (->)', BASURA: 'Error de ejecución: se siguió un puntero con basura (->)', LIBERADO: 'Error de ejecución: se usó un nodo ya liberado (->)' }[falla.tipo];
      const aviso = sinDetalle ? `<p class="nota">No se pudo preparar la vista por dentro de tus funciones (hay una línea que no supe instrumentar); se muestra solo el test.</p>${typeof sinDetalle === 'string' ? `<details class="nota"><summary>Detalle (para el profesor)</summary><pre>${esc(sinDetalle)}</pre></details>` : ''}`
        : !delPaso.length ? `<p class="nota">Tu <code>${esc(E.ej.pasos[k].funciones.join(', '))}</code> aún no está escrita: el test usa la del curso y no se puede entrar a ella.</p>` : '';
      // a qué función pertenece cada volcado de adentro (por su línea) y qué llamada es
      const cuenta = new Map();
      for (const c of cuadros) if (c.dentro) {
        const f = fns.find(f => c.linea >= f.cabecera && c.linea <= f.fin) ?? fns[0];
        c.fn = f;
        if (c.linea === f.cabecera && !c.condicion && !c.error) cuenta.set(f.nombre, (cuenta.get(f.nombre) ?? 0) + 1);
        c.llamada = Math.max(cuenta.get(f.nombre) ?? 0, 1);
      }
      for (const c of cuadros) if (c.dentro) c.llamadas = cuenta.get(c.fn.nombre) ?? 1;
      const antes = posicion === 'mantener' && vis ? vis.i : -1;
      detenerReproduccion();
      vis = { cuadros, i: Math.min(antes, cuadros.length - 1), test, lineasTest, lineasAlumno, aviso, fns, paso: k,
        error: textoFalla ?? (seCayo ? traducir(d.error ?? d.stderr ?? 'No se pudo ejecutar') : null) };
      vis.salidaFinal = salida;
      vis.seCayo = seCayo;
      vis.sinEscribir = !delPaso.length;
      // al final del test: lo obtenido comparado con lo esperado (para el veredicto y el dibujo de lo esperado)
      const cf = cuadros.at(-1);
      vis.comparacionFinal = cf && !cf.error && !cf.dentro && test.salida ? MOD().comparar(cf.estado, test.salida) : null;
      vis.lugares = MOD().lugares(cuadros.map(c => c.estado));   // cada nodo en un lugar fijo durante toda la ejecución
      if (posicion === 'auto') vis.i = pasoAuto();
      if (posicion === 'cursor') vis.i = pasoCursor() ?? pasoAuto();
      // recién elegida una función en el mapa: el reproductor parte al inicio del test (#90)
      if (alInicio) { alInicio = false; vis.i = 0; }
      if (irAEntrada) {   // deslizar en el celular: la línea de definición de la función (su entrada)
        irAEntrada = false;
        const fnsPaso = E.ej.pasos[k].funciones;
        const j = cuadros.findIndex(c => c.dentro && !c.condicion && fnsPaso.includes(c.fn?.nombre) && c.linea === c.fn.cabecera);
        if (j >= 0) { vis.i = j; const l = cuadros[j].fn.cabecera - 1; editor.cm.setCursor({ line: l, ch: editor.cm.getLine(l).length }); }
      }
      const pasa = !seCayo && mismaSalida(test.esperado, salida);
      const alFinal = alFinalSiFalla && !pasa && !seCayo && !!test.salida && !vis.sinEscribir;
      alFinalSiFalla = false;
      if (alFinal) vis.i = cuadros.length - 1;
      vis.pasa = pasa;   // antes de dibujar: la ventana se tiñe verde o roja según esto
      mostrarPaso();
      visDibujado = { test: visElegido, codigo: codigoAlumno };
      resultadoVivo(htmlVeredicto());
      // abierto desde la interfaz (👁 Ver, otro test): el editor va a tu función, o a la línea donde se cayó
      if (llevarEditor) { llevarEditor = false; llevarEditorA(); }
    }
  } catch (e) {
    estado('No se pudo ejecutar: ' + e.message, true);
    resultadoVivo('');
  }
  $('vivo-veredicto').classList.remove('ejecutando');
  ocupar(false);
  if (visPendiente) { const p = visPendiente; visPendiente = null; if (p[0] === 'vivo') ejecutarEnVivo(); else dibujarVisual(...p); }
}

// Dónde pararse: en la línea que falló; si no, al final de la primera llamada a la función del
// ejercicio (lo último que alcanzó a correr); si no está escrita, en la línea del test que la llama.
function pasoAuto() {
  const C = vis.cuadros, fnsPaso = E.ej.pasos[vis.paso].funciones;
  if (C.at(-1)?.error) return C.length - 1;
  const j = C.findIndex(c => c.dentro && fnsPaso.includes(c.fn?.nombre));
  if (j >= 0) { vis.i = j; return finDeLlamada(j); }
  const re = new RegExp(`\\b(${fnsPaso.join('|')})\\s*\\(`);
  const t = C.findIndex(c => !c.dentro && re.test(vis.lineasTest[c.linea - 1] ?? ''));
  return t >= 0 ? t : C.length - 1;
}

// Después de editar: el momento justo después de la línea donde está el cursor (en la primera llamada),
// para ver ahí lo recién escrito (una variable declarada dentro de un ciclo ya no existe al final).
function pasoCursor() {
  if (editor.actual !== E.ej.alumno) return null;
  const linea = editor.cm.getCursor().line + 1, C = vis.cuadros, fnsPaso = E.ej.pasos[vis.paso].funciones;
  if (C.at(-1)?.error) return null;
  const j0 = C.findIndex(c => c.dentro && fnsPaso.includes(c.fn?.nombre));
  if (j0 < 0) return null;
  const fn = C[j0].fn;
  if (linea <= fn.cabecera || linea > fn.fin) return null;
  // la primera vez que se pasa por esa línea o, si no se alcanza, por una posterior; si no, por una anterior
  const enLlamada = C.map((c, k) => [c, k]).filter(([c]) => c.dentro && !c.condicion && !c.error && c.fn === fn && c.llamada === C[j0].llamada);
  const sig = enLlamada.filter(([c]) => c.linea >= linea).sort((a, b) => a[0].linea - b[0].linea || a[1] - b[1])[0];
  if (sig) return sig[1];
  const ant = enLlamada.filter(([c]) => c.linea < linea);
  return ant.length ? ant.at(-1)[1] : null;
}

// ---------- Tocar una línea de la función: la ejecución vuelve (o va) a ese momento ----------
let tLinea = null, tocado = 0;   // solo cuando el estudiante toca o mueve el cursor (no cuando lo mueve la app)
for (const ev of ['mousedown', 'touchstart', 'keydown']) editor.cm.getWrapperElement().addEventListener(ev, () => { tocado = Date.now(); }, true);
editor.cm.on('cursorActivity', () => {
  clearTimeout(tLinea);
  if (Date.now() - tocado > 1500) return;
  tLinea = setTimeout(() => {
    if (!ejecucionVisible() || editor.actual !== E.ej.alumno || ocupado) return;
    const linea = editor.cm.getCursor().line + 1, act = vis.cuadros[vis.i];
    if (act?.dentro && act.linea === linea) return;
    const candidatos = vis.cuadros.map((c, k) => [c, k]).filter(([c]) => c.dentro && !c.error && c.linea === linea && !c.condicion || c.dentro && c.condicion && c.linea === linea);
    if (!candidatos.length) return;
    // de preferencia en la misma llamada que se está viendo
    const misma = candidatos.find(([c]) => act?.dentro && c.fn === act.fn && c.llamada === act.llamada);
    vis.i = (misma ?? candidatos[0])[1];
    mostrarPaso();
  }, 250);
});

// ---------- Ventana de ejecución en la pestaña Código (celular) ----------
let vivoCerrado = false, resumenVivo = '';
// El resumen y los puntos son de un paso: solo se muestran si el test que se ve es de ese paso
// (con 👁 Ver se puede abrir un test de otra función que la elegida a la izquierda).
const pasoVisto = () => visElegido ? +visElegido.split('.')[0] : paso;
// Tests de la función en la ventana: «1/3» y un punto por test (verde pasa, rojo no; el que se ve, marcado)
let estadosVivo = null;   // {paso, estados: ['ok', 'falla', …]}
function pintarTestsVivo() {
  const caja = $('vivo-tests');
  if (!estadosVivo || estadosVivo.paso !== pasoVisto()) { caja.innerHTML = ''; return; }
  const { estados, paso: k } = estadosVivo, actual = visElegido ? +visElegido.split('.')[1] : -1;
  const ok = estados.filter(e => e === 'ok').length;
  // «Tests ✓1 ✗2 ✗3»: cada test de la función, con su número; el que se ve, marcado
  caja.innerHTML = `<span class="rot-tests" title="${ok} de ${estados.length} pasan">Tests</span>`
    + estados.map((e, i) => `<button class="chip-test ${e === 'ok' ? 'ok' : 'mal'}${i === actual ? ' actual' : ''}" data-t="${i}" title="Test ${i + 1}${e === 'ok' ? ' (pasa)' : ' (no pasa)'}: ${esc(E.ej.pasos[k].tests[i]?.nombre ?? '').replace(/"/g, '&quot;')}">${e === 'ok' ? '✓' : '✗'}${i + 1}</button>`).join('');
  caja.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { irAEntrada = true; abrirVisual(`${k}.${b.dataset.t}`); });
}
// El veredicto del test, arriba de la ventana de ejecución.
function resultadoVivo(html) {
  $('vivo-veredicto').innerHTML = html;
  $('vivo-veredicto').classList.toggle('v-vacio', !html);
}
// La función del paso que se probó: {nombre, cabecera, fin} (si el estudiante la escribió).
const fnDelPaso = () => vis?.fns?.find(f => E.ej.pasos[vis.paso].funciones.includes(f.nombre)) ?? null;
const enlaceLinea = (linea, texto) => `<a href="#" class="ir-linea" data-linea="${linea}">${texto}</a>`;
const lugarFn = fn => fn ? enlaceLinea(fn.cabecera, `Tu <code>${esc(fn.nombre)}</code> · líneas ${fn.cabecera} a ${fn.fin} ›`) : '';
// La primera línea de la salida que no coincide con lo esperado (y cuántas más hay).
function primeraDiferencia(esperado, obtenido) {
  const a = normalizar(esperado ?? '').split('\n'), b = normalizar(obtenido ?? '').split('\n');
  const dif = [];
  for (let k = 0; k < Math.max(a.length, b.length); k++) if ((a[k] ?? '') !== (b[k] ?? '')) dif.push(k);
  return dif.length ? { esperado: a[dif[0]] ?? '', obtenido: b[dif[0]] ?? '', mas: dif.length - 1 } : null;
}
// Pasa, falla (la primera línea que no coincide y qué revisar), se cae (dónde y por qué) o aún no está
// escrita; y un enlace a tu función. (No compila se arma en dibujarVisual.)
function htmlVeredicto() {
  const resumen = resumenVivo && estadosVivo?.paso === pasoVisto() ? `<span class="v-resumen">${esc(resumenVivo)}</span>` : '';
  const fn = fnDelPaso(), u = vis.cuadros.at(-1);
  if (vis.sinEscribir) return `<div class="v-titulo">✎ Aún no escribes tu <code>${esc(E.ej.pasos[vis.paso].funciones.join(', '))}</code>${resumen}</div><p class="v-texto">Abajo: la entrada y cómo debe quedar al final.</p>`;
  if (vis.seCayo) {
    const dentro = !!(u?.error && u.dentro);
    // (si la línea no es de esa función, por ejemplo is_equal_string, que llama el mapa: «de graph.c»)
    const enFn = u?.fn && u.linea >= u.fn.cabecera && u.linea <= u.fn.fin;
    const donde = !u?.error ? '' : dentro ? (enFn ? ` en la línea ${u.linea} de tu <code>${esc(u.fn.nombre)}</code>` : ` en la línea ${u.linea} de ${esc(E.ej.alumno)}`) : ` en la línea ${u.linea} del test`;
    return `<div class="v-titulo v-mal">💥 Tu programa se cae${donde}${resumen}</div>${u?.error ? htmlDiagnostico(u, dentro) : ''}`
      + (vis.error && !u?.error ? `<p class="v-texto">${esc(vis.error)}</p>` : '')
      + `<p class="v-lugar">${dentro ? enlaceLinea(u.linea, `Ir a la línea ${u.linea} de ${esc(E.ej.alumno)} ›`) : lugarFn(fn)}</p>`;
  }
  if (vis.pasa) return `<div class="v-titulo v-bien">✅ Este test pasa${resumen}</div><p class="v-lugar">${lugarFn(fn)}</p>`;
  const d = primeraDiferencia(vis.test.esperado, vis.salidaFinal);
  const fallas = vis.comparacionFinal?.fallas ?? [];
  return `<div class="v-titulo v-mal">❌ Este test falla${resumen}</div>`
    + (d ? `<div class="v-dif"><span>Se esperaba</span><code>${esc(d.esperado) || '(nada)'}</code><span>Quedó</span><code class="mal">${esc(d.obtenido) || '(nada)'}</code></div>`
      + (d.mas ? `<p class="v-texto">Y ${d.mas} línea${d.mas > 1 ? 's' : ''} más distinta${d.mas > 1 ? 's' : ''} (en «Ver la salida en texto», al final).</p>` : '') : '')
    + (fallas.length ? `<p class="v-texto">Revisa: ${fallas.map(f => esc(MOD().nombresFallas[f])).join(', ')}.</p>` : '')
    + `<p class="v-lugar">${lugarFn(fn)}</p>`;
}
// El editor muestra tu función (o la línea donde se cayó) y la destaca un momento, sin mover tu cursor.
let llevarAlMostrar = false;   // celular: el editor está en otra pestaña; se lleva al volver a Código
function llevarEditorA(linea = null) {
  if (!vis || editor.actual !== E.ej.alumno) return;
  if (!editor.cm.getWrapperElement().offsetParent) { llevarAlMostrar = true; return; }
  const u = vis.cuadros.at(-1), fn = fnDelPaso();
  const [desde, hasta] = linea ? [linea, linea] : u?.error && u.dentro ? [u.linea, u.linea] : fn ? [fn.cabecera, fn.fin] : [0, 0];
  if (!desde) return;
  editor.cm.scrollIntoView({ from: { line: desde - 1, ch: 0 }, to: { line: Math.min(hasta, desde + 12) - 1, ch: 0 } }, 60);
  destellar(desde, hasta);
}
function destellar(desde, hasta) {
  const cm = editor.cm, ls = [];
  for (let l = desde - 1; l < hasta && l < cm.lineCount(); l++) { cm.addLineClass(l, 'background', 'destello'); ls.push(l); }
  setTimeout(() => ls.forEach(l => cm.removeLineClass(l, 'background', 'destello')), 1800);
}
$('vivo-veredicto').addEventListener('click', e => {
  const a = e.target.closest('a.ir-linea');
  if (!a) return;
  e.preventDefault();
  const l = +a.dataset.linea;
  irACodigo(l);
  const fn = fnDelPaso();
  if (fn && l === fn.cabecera) destellar(fn.cabecera, fn.fin); else destellar(l, l);
});
// Vuelve a poner (o quitar) la marca amarilla según si la ejecución se ve.
function remarcarEjecucion() {
  if (!vis || !E) return;
  const c = vis.cuadros[vis.i];
  editor.marcarEjecucion(E.ej.alumno, ejecucionVisible() && c?.dentro ? c.linea : null);
}
// ¿Se está viendo la ejecución? (celular: la ventana abierta; computador: la columna de tests visible)
function ejecucionVisible() {
  if (!vis || $('vis-panel').hidden) return false;
  return innerWidth <= 1000 ? !vivoCerrado : !$('codigo').classList.contains('sin-der');
}
function mostrarVivo() {
  $('vivo').hidden = vivoCerrado || (!vis && !vivoMensaje) || $('vis-panel').hidden; $('vivo-abrir').hidden = !vivoCerrado;
  document.body.classList.toggle('con-vivo', !$('vivo').hidden);   // celular: sin las barras de arriba, el dibujo parte arriba
  marcarPestanaMovil();
}
// ☰ en la ventana: muestra (u oculta) las barras de arriba (pestañas, archivos, letra, teclado)
$('vivo-menu').onclick = () => document.body.classList.toggle('barras');
let vivoMensaje = false;   // la ventana tiene algo que decir aunque no haya ejecución (no compila)
// al cerrar la ventana, el editor deja de marcar la línea de la ejecución (queda el marcado de bloques)
$('vivo-cerrar').onclick = () => { detenerReproduccion(); vivoCerrado = true; mostrarVivo(); editor.marcarEjecucion(null, null); };
// ◀ ▶ en la ventana: un paso de la ejecución (también dentro de los ciclos), y el editor va a esa línea
const pasoVivo = d => {
  if (!vis || vivoMensaje) return;
  const j = Math.max(0, Math.min(vis.cuadros.length - 1, vis.i + d));
  if (j === vis.i) return;
  animarProximo = d === 1;   // solo se anima al avanzar un paso (#90)
  vis.i = j; mostrarPaso();
  const c = vis.cuadros[j];
  if (c?.dentro) editor.cm.scrollIntoView({ line: c.linea - 1, ch: 0 }, 60);
};
$('vivo-atras').onclick = () => { detenerReproduccion(); pasoVivo(-1); };
$('vivo-sig').onclick = () => { detenerReproduccion(); pasoVivo(1); };
$('vivo-inicio').onclick = () => { detenerReproduccion(); if (vis) pasoVivo(-vis.i); };
// Final: al último paso del test (donde se compara con lo esperado)
$('vivo-fin').onclick = () => { detenerReproduccion(); if (vis) pasoVivo(vis.cuadros.length - 1 - vis.i); };
// Reproducir (#90): avanza solo, un paso por segundo (con la animación de cada paso), hasta el final.
// Se detiene con cualquier otro control, al cambiar de test o al volver a ejecutar.
// velocidad: ½×, 1× o 2× (se recuerda)
const VELOCIDADES = [0.5, 1, 2];
let velocidad = 1;
try { velocidad = VELOCIDADES.includes(+localStorage.getItem('ide-c:velocidad')) ? +localStorage.getItem('ide-c:velocidad') : 1; } catch { /* sin almacenamiento */ }
const pasoMs = () => 1000 / velocidad;
const rotularVelocidad = () => { $('vivo-vel').textContent = velocidad === 0.5 ? '½×' : `${velocidad}×`; $('vivo-vel').title = `Velocidad de la reproducción: ${velocidad === 0.5 ? 'lenta' : velocidad === 1 ? 'normal' : 'rápida'} (tocar para cambiar)`; };
$('vivo-vel').onclick = () => {
  velocidad = VELOCIDADES[(VELOCIDADES.indexOf(velocidad) + 1) % VELOCIDADES.length];
  try { localStorage.setItem('ide-c:velocidad', String(velocidad)); } catch { /* sin almacenamiento */ }
  rotularVelocidad();
  if (reproduccion) { clearInterval(reproduccion); reproduccion = setInterval(avanzarReproduccion, pasoMs()); }
};
rotularVelocidad();
function avanzarReproduccion() {
  if (!vis || vis.i >= vis.cuadros.length - 1) { detenerReproduccion(); return; }
  pasoVivo(1);
  if (vis.i >= vis.cuadros.length - 1) detenerReproduccion();
}
function detenerReproduccion() {
  if (!reproduccion) return;
  clearInterval(reproduccion); reproduccion = null;
  rotularPlay();
}
function rotularPlay() {
  const b = $('vivo-play'), en = !!reproduccion;
  b.classList.toggle('reproduciendo', en);
  b.title = en ? 'Pausar (barra espaciadora)' : 'Reproducir: avanza solo, un paso por segundo (barra espaciadora)';
  b.setAttribute('aria-label', en ? 'Pausar' : 'Reproducir');
  b.innerHTML = en ? '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>'
    : '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4 2v12l10-6z"/></svg>';
}
function alternarReproduccion() {
  if (reproduccion) { detenerReproduccion(); return; }
  if (!vis || vivoMensaje || vis.sinEscribir) return;
  // en el último paso: vuelve a empezar
  if (vis.i >= vis.cuadros.length - 1) { vis.i = 0; mostrarPaso(); }
  // antes de entrar a tu función (el test arma la estructura): se salta directo a la entrada
  const fnsPaso = E.ej.pasos[vis.paso].funciones;
  const entrada = vis.cuadros.findIndex(c => c.dentro && fnsPaso.includes(c.fn?.nombre));
  if (entrada > vis.i) { vis.i = entrada; mostrarPaso(); editor.cm.scrollIntoView({ line: vis.cuadros[entrada].linea - 1, ch: 0 }, 60); }
  reproduccion = setInterval(avanzarReproduccion, pasoMs());
  rotularPlay();
  if (entrada <= 0 || vis.i !== entrada) avanzarReproduccion();
}
$('vivo-play').onclick = alternarReproduccion;
// la barra de la línea de tiempo: el paso n (de 1 a la cantidad de pasos)
$('vivo-barra').oninput = e => {
  detenerReproduccion();
  if (!vis || vivoMensaje) return;
  vis.i = Math.max(0, Math.min(vis.cuadros.length - 1, +e.target.value - 1)); mostrarPaso();
  const c = vis.cuadros[vis.i];
  if (c?.dentro) editor.cm.scrollIntoView({ line: c.linea - 1, ch: 0 }, 60);
};
// hasta la línea donde está el cursor: el próximo momento en que la ejecución pasa por ella
$('vivo-hasta').onclick = () => {
  detenerReproduccion();
  if (!vis || vivoMensaje) return;
  if (editor.actual !== E.ej.alumno) { estado(`Pon el cursor en una línea de ${E.ej.alumno}`); return; }
  const linea = editor.cm.getCursor().line + 1;
  const j = vis.cuadros.findIndex((c, k) => k > vis.i && c.dentro && c.linea === linea);
  if (j < 0) { estado(`La ejecución no pasa por la línea ${linea}${vis.i > 0 ? ' desde aquí' : ''}`); return; }
  pasoVivo(j - vis.i);
};
$('vivo-abrir').onclick = () => { vivoCerrado = false; mostrarVivo(); if (vis) mostrarPaso(); };
// Gestos en el dibujo: dos dedos acercan/alejan, doble toque vuelve al tamaño normal y deslizar
// hacia el lado cambia de test (y deja el cursor en la definición de la función: la entrada).
{
  const caja = $('vivo-cuerpo'), dedos = new Map();
  let zoom = 1, inicio = null, pellizco = null, ultimoToque = 0;
  // se escala el dibujo sin cambiar su ancho (así los dibujos crecen igual que las letras) y se recorre con el dedo
  // centro (x, y en pantalla): ese punto del dibujo queda bajo los dedos
  const aplicarZoom = (centro = null) => {
    const z = $('vivo-zoom'), r = caja.getBoundingClientRect(), antes = parseFloat(z.dataset.zoom || '1');
    const px = centro ? centro.x - r.left : 0, py = centro ? centro.y - r.top : 0;
    const cx = (caja.scrollLeft + px) / antes, cy = (caja.scrollTop + py) / antes;   // en coordenadas del dibujo
    z.dataset.zoom = zoom;
    z.style.width = zoom > 1 ? `${caja.clientWidth}px` : '';
    z.style.transform = zoom > 1 ? `scale(${zoom})` : '';
    caja.style.touchAction = zoom > 1 ? 'pan-x pan-y' : '';
    // (la ventana tiene alto fijo: con zoom, el dibujo se recorre con el dedo)
    if (centro) { caja.scrollLeft = cx * zoom - px; caja.scrollTop = cy * zoom - py; }
  };
  caja.addEventListener('pointerdown', e => {
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 1) inicio = { x: e.clientX, y: e.clientY, t: Date.now() };
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }; inicio = null; }
  });
  caja.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pellizco && dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      zoom = Math.min(3, Math.max(1, pellizco.z * Math.hypot(a.x - b.x, a.y - b.y) / pellizco.d));
      aplicarZoom({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
  });
  const soltar = e => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pellizco = null;
    if (!inicio || dedos.size) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) cambiarTest(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !e.target.closest?.('.toque.elegible')) {   // toque: doble toque = tamaño normal
      if (Date.now() - ultimoToque < 350) { zoom = zoom > 1 ? 1 : 2; aplicarZoom({ x: e.clientX, y: e.clientY }); }
      ultimoToque = Date.now();
    }
    inicio = null;
  };
  caja.addEventListener('pointerup', soltar);
  caja.addEventListener('pointercancel', soltar);

  // Computador: la rueda del mouse acerca y aleja (en el punto bajo el mouse); con el dibujo acercado,
  // arrastrar con el botón apretado lo mueve. Un arrastre no cuenta como clic (no toca el dibujo).
  caja.addEventListener('wheel', e => {
    const nuevo = Math.min(4, Math.max(1, zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015))));
    if (Math.abs(nuevo - zoom) < 0.001) return;   // ya en el tamaño normal: la rueda hace lo de siempre
    e.preventDefault();
    zoom = nuevo < 1.03 ? 1 : nuevo;
    aplicarZoom({ x: e.clientX, y: e.clientY });
    pintarZoom();
  }, { passive: false });
  let arrastre = null, arrastro = false;
  caja.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || zoom <= 1) return;
    arrastre = { x: e.clientX, y: e.clientY, sl: caja.scrollLeft, st: caja.scrollTop }; arrastro = false;
  });
  addEventListener('pointermove', e => {
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    if (!arrastro && Math.hypot(dx, dy) < 4) return;
    arrastro = true; caja.classList.add('arrastrando');
    caja.scrollLeft = arrastre.sl - dx; caja.scrollTop = arrastre.st - dy;
  });
  addEventListener('pointerup', () => { arrastre = null; caja.classList.remove('arrastrando'); });
  // después de arrastrar, el clic que sigue no toca el dibujo (ni abre el menú de lo tocado)
  caja.addEventListener('click', e => { if (arrastro) { e.stopPropagation(); e.preventDefault(); arrastro = false; } }, true);
  // botón para volver al tamaño normal (se ve solo con el dibujo acercado)
  const volver = document.createElement('button');
  volver.id = 'vivo-zoom-normal'; volver.className = 'zoom-normal'; volver.hidden = true;
  volver.title = 'Volver al tamaño normal (también: doble clic en el dibujo)';
  $('vivo-linea').append(volver);   // junto a «Paso n de m»: no tapa el veredicto ni el dibujo
  const pintarZoom = () => { volver.hidden = zoom <= 1; volver.textContent = `🔍 ${Math.round(zoom * 100)} % · normal`; caja.classList.toggle('acercado', zoom > 1); };
  volver.onclick = () => { zoom = 1; aplicarZoom(); caja.scrollLeft = caja.scrollTop = 0; pintarZoom(); };
  caja.addEventListener('pointerup', () => setTimeout(pintarZoom, 0));   // el doble clic y los dedos también cambian el zoom
}
// Pasa al test siguiente (+1) o anterior (−1) y se para en la entrada de la función del ejercicio.
function cambiarTest(dir) {
  const s = $('vis-test-sel'), n = s.options.length;
  if (!n) return;
  s.selectedIndex = (s.selectedIndex + dir + n) % n;
  irAEntrada = true;
  abrirVisual(s.value);
}
let irAEntrada = false;

// Con avance automático: se corren todos los tests de la función y se muestra el primero que falla.
async function ejecutarEnVivo() {
  if (ocupado) { visPendiente = ['vivo']; return; }
  const k = paso, tests = E.ej.pasos[k].tests.map((t, idx) => ({ ...t, paso: k, idx }));
  ocupar(true);
  let res = null;
  try { res = (await correrTests(runner, E.ej, archivos, E.ocultos, tests)).resultados; } catch { /* se ve al dibujar */ }
  ocupar(false);
  if (res && !res.some(r => r.estado === 'sin-compilar')) {
    const ok = res.filter(r => r.estado === 'ok').length;
    resumenVivo = `${ok}/${tests.length} tests pasan`;
    const escrita = E.ej.pasos[k].funciones.some(f => funcionesPropias(E.ej, archivos[E.ej.alumno] ?? '').includes(f));
    estadoPasos[k] = !escrita ? undefined : ok === tests.length ? 'ok' : 'falla';
    okPasos[k] = escrita ? ok : null;
    textoProbado[k] = textoPaso(k);
    // computador: el estado de arriba sigue a lo que se ve (antes quedaba el resultado del último ▶ Probar)
    if (escrita && !angosto.matches) estado(`${E.ej.pasos[k].funciones.join(' y ')}: ${ok} de ${tests.length} tests pasan.`, ok < tests.length);
    if (!escrita) resumenVivo = '';
    dibujarPasos();
    // no se cambia de test solo (confunde): se queda en el que se está viendo; los puntos dicen cuáles pasan
    estadosVivo = escrita ? { paso: k, estados: res.map(r => r.estado) } : null;
  } else { resumenVivo = ''; estadosVivo = null; }
  pintarTestsVivo();
  dibujarVisual(false, 'cursor');
}

// Resultado de la comparación con lo esperado: lo que retornó (verde/rojo) y qué no coincide.
// Las variables de la función en el paso que se ve (int, double, punteros a datos…) y lo que retorna,
// como fichas bajo el dibujo; la que cambió desde el paso anterior se destaca (así se ve crecer una suma).
let varsAntes = null;   // {i, valores: Map nombre → texto} del paso anterior que se mostró
function pintarVariables(estado, i) {
  const caja = $('vivo-vars');
  const html = estado ? MOD().htmlVariables(estado) : '';
  caja.innerHTML = html;
  const valores = new Map([...caja.querySelectorAll('tr')].slice(1).map(tr => [tr.cells[0]?.textContent, tr.cells[1]?.textContent]));
  // cada ficha se puede tocar como una parte del dibujo (#49): «suma» → qué hacer con suma
  caja.querySelectorAll('tr').forEach((tr, k) => { if (k && tr.cells[0]) { tr.dataset.expr = tr.cells[0].textContent.trim(); tr.classList.add('toque-var'); } });
  // solo se compara con el paso inmediatamente anterior o siguiente (al saltar lejos no tiene sentido)
  // (al avanzar un paso, la ficha que cambió destella, y «↩ retorna» aparece con un salto: #90)
  const animar = animarProximo && animacionesActivas() && varsAntes?.i === i - 1;
  if (varsAntes && Math.abs(varsAntes.i - i) === 1)
    caja.querySelectorAll('tr').forEach((tr, k) => {
      if (k && varsAntes.valores.get(tr.cells[0]?.textContent) !== tr.cells[1]?.textContent) { tr.classList.add('cambio'); if (animar) tr.classList.add('anim-ficha'); }
    });
  const ret = caja.querySelector('.retorno');
  if (ret && animar && !varsAntes?.retorno) ret.classList.add('anim-retorno');
  varsAntes = estado ? { i, valores, retorno: !!ret } : null;
}

function htmlComparacion(cmp) {
  const rets = cmp.retornos.map(r => r.obtenido === r.esperado ? `<span class="ret ok">↩ ${esc(r.obtenido)}</span>`
    : `<span class="ret mal">↩ ${esc(r.obtenido)} <small>(se espera ${esc(r.esperado)})</small></span>`).join(' ');
  const nombres = MOD().nombresFallas;
  const todoBien = !cmp.fallas.length && cmp.retornos.every(r => r.obtenido === r.esperado);
  return `<div class="comparacion">${rets}${todoBien ? '<span class="res-bien">✓ como se espera</span>'
    : cmp.fallas.length ? `<span class="res-mal">✗ revisa: ${cmp.fallas.map(f => nombres[f]).join(', ')}</span>` : ''}</div>`;
}

// Explicación de un paso con error (la línea y qué puntero no se podía seguir).
function htmlDiagnostico(c, dentro) {
  const codigoLinea = dentro ? vis.lineasAlumno[c.linea - 1] : vis.lineasTest[c.linea - 1];
  let diag = MOD().diagnosticar(codigoLinea ?? '', c.estado, dentro ? c.fn.lista : E.ej.visual.variable);
  if (!diag && !dentro) {   // ¿la línea del test llama a una función tuya? el error pudo ser adentro
    const llamada = vis.fns.find(f => new RegExp(`\\b${f.nombre}\\s*\\(`).test(codigoLinea ?? ''));
    if (llamada) diag = `el error ocurrió dentro de tu <code>${esc(llamada.nombre)}</code>, llamada desde esta línea (revisa los punteros que sigue con <code>-></code>).`;
  }
  return `<p class="diagnostico">En <code>${esc((codigoLinea ?? '').trim().replace(/;$/, ''))}</code>${diag ? ': ' + diag : '.'}</p>`;
}

// ---------- Paso a paso ----------
// vis.cuadros: los volcados en orden de ejecución (los del test y los de adentro de la función).
// vis.i: el cuadro que se muestra (-1 = antes de empezar). «Siguiente» avanza una línea del test
// (sin entrar a la función) o, si ya se está adentro, una línea de la función.
let vis = null;
// «Entrar siempre»: Siguiente entra a la función del estudiante en vez de pasarla de largo (se recuerda).
let entrarSiempre = true;
try { entrarSiempre = localStorage.getItem('ide-c:entrar') !== 'no'; } catch { /* sin almacenamiento */ }
const enTest = i => i < 0 || !vis.cuadros[i].dentro;
function proximoDelTest(i) { for (let k = i + 1; k < vis.cuadros.length; k++) if (!vis.cuadros[k].dentro) return k; return null; }
function finDeLlamada(i) {
  const c = vis.cuadros[i];
  // el último cuadro de esta llamada (saltando las llamadas a otras funciones que hace adentro,
  // como enlarge → insertMap)
  let k = i;
  for (let j = i + 1; vis.cuadros[j]?.dentro; j++) {
    const x = vis.cuadros[j];
    if (x.fn === c.fn) { if (x.llamada === c.llamada) k = j; else break; }
  }
  return k;
}
function anteriorDelTest(i) { for (let k = i - 1; k >= 0; k--) if (!vis.cuadros[k].dentro) return k; return -1; }
const acciones = {
  inicio: () => -1,
  fin: () => vis.cuadros.length - 1,
  siguiente: i => enTest(i) && entrarSiempre && vis.cuadros[i + 1]?.dentro ? i + 1
    : enTest(i) ? proximoDelTest(i) ?? (vis.cuadros.length - 1 > i ? vis.cuadros.length - 1 : null) : i + 1 < vis.cuadros.length ? i + 1 : null,
  atras: i => i < 0 ? null : enTest(i) ? anteriorDelTest(i) : i - 1,
  entrar: i => enTest(i) && vis.cuadros[i + 1]?.dentro ? i + 1 : null,
  saltar: i => enTest(i) && vis.cuadros[i + 1]?.dentro ? proximoDelTest(i) : null,   // pasar la llamada sin entrar
  // salir: primero al final de la llamada actual (si la función se llama varias veces en la línea); luego al test
  salir: i => enTest(i) ? null : finDeLlamada(i) !== i ? finDeLlamada(i) : proximoDelTest(i) ?? vis.cuadros.length - 1,
};
function mover(accion) {
  if (!vis) return;
  detenerReproduccion();
  const j = acciones[accion](vis.i);
  if (j === null || j === undefined || j === vis.i) return;
  animarProximo = accion === 'siguiente' && j === vis.i + 1;
  vis.i = j; mostrarPaso();
}

function mostrarPaso() {
  const { cuadros, i } = vis, c = cuadros[i], dentro = c && c.dentro;
  const numerar = (lineas, desde, actual, archivo) => lineas.map((l, k) =>
    `<div class="lc${desde + k === actual ? (c?.error ? ' actual falla' : ' actual') : ''}"><span class="n">${archivo && desde + k === actual ? '▶' : ''}${desde + k}</span><code>${esc(l) || ' '}</code></div>`).join('');
  let codigo;
  if (dentro) {
    const ini = c.fn.cabecera, fin = c.fn.fin, llamadas = c.llamadas;
    codigo = `<h4>Dentro de tu <code>${esc(c.fn.nombre)}</code>${llamadas > 1 ? ` · llamada ${c.llamada} de ${llamadas}` : ''} <a class="ir" data-linea="${c.linea}" title="Ir a esta línea en la pestaña Código">${esc(E.ej.alumno)}:${c.linea} ✎</a></h4>`
      + `<div class="codigo-paso">${numerar(vis.lineasAlumno.slice(ini - 1, fin), ini, c.linea, true)}</div>`;
  } else {
    codigo = `<h4>Test: ${esc(vis.test.nombre)}</h4><div class="codigo-paso">${numerar(vis.lineasTest, 1, c ? c.linea : 0, false)}</div>`;
  }
  const quePaso = i < 0 ? 'Antes de empezar.' : c.error ? `💥 Falló la línea ${c.linea} ${dentro ? 'de ' + esc(E.ej.alumno) : 'del test'}.` : dentro
    ? (c.condicion ? `Al evaluar la condición de la línea ${c.linea} de ${esc(E.ej.alumno)}.`
      : c.linea === c.fn.cabecera ? `Al entrar a ${esc(c.fn.nombre)}.`
      : c.estado?.vars?.some(v => v.nombre === 'return') ? `Retorna (línea ${c.linea} de ${esc(E.ej.alumno)}).`
      : `Después de la línea ${c.linea} de ${esc(E.ej.alumno)}.`)
      + (finDeLlamada(i) === i ? (cuadros[i + 1]?.dentro ? ' La llamada terminó; Adelante entra a la próxima.' : ` Terminó tu ${esc(c.fn.nombre)}.`) : '')
    : c.condicion ? `Al evaluar la condición de la línea ${c.linea} del test.` : `Después de la línea ${c.linea} del test.`;
  const dibujo = i < 0 ? '<p class="nota">Toca Siguiente ▶ para ejecutar la primera línea' + (cuadros[0]?.dentro ? ', o ⤵ Entrar para verla por dentro' : '') + '.</p>'
    : null;
  const ultimo = i === cuadros.length - 1;
  // al final de un test declarativo: el estado obtenido marcado (verde = como se espera, rojo = no)
  let comparacion = null;
  if (ultimo && c && !c.error && !dentro && vis.test.salida) {
    comparacion = MOD().comparar(c.estado, vis.test.salida);
    const obtenidos = [...(vis.salidaFinal ?? '').matchAll(/^retorna: (.*)$/gm)].map(m => m[1].trim());
    // lo esperado, tal como lo imprime el test (en hash y árbol, con su valor: «6980, valor hoja»)
    const esperados = [...(vis.test.esperado ?? '').matchAll(/^retorna: (.*)$/gm)].map(m => m[1].trim());
    comparacion.retornos = (vis.test.salida.retornos ?? []).map((r, k) => ({ esperado: esperados[k] ?? (r === null ? 'NULL' : String(r)), obtenido: obtenidos[k] ?? '—' }));
  }
  const indices = dentro ? new Set([...vis.lineasAlumno.slice(c.fn.cabecera - 1, c.fn.fin).join('\n').matchAll(/\[\s*([A-Za-z_]\w*)\s*\]/g)].map(m => m[1])) : null;   // variables que se usan como índice
  // al final, junto a lo marcado en rojo: el valor que se esperaba («size 6 →5», «→ queda …»)
  const esperadoFinal = comparacion ? MOD().esperado(c.estado, vis.test.salida) : undefined;
  const dibujoFinal = dibujo ?? MOD().svg(c.estado, dentro ? c.fn.lista : E.ej.visual.variable, { lugares: vis.lugares, marcas: comparacion?.marcas, indices, sinEstructura: dentro && c.fn.sinEstructura, esperado: esperadoFinal });
  const proxFn = cuadros[i + 1]?.dentro ? cuadros[i + 1].fn.nombre : '';
  const salida = (i < 0 ? '' : ultimo ? vis.salidaFinal : c.salida).trim();
  const puede = a => { const j = acciones[a](i); return j !== null && j !== undefined && j !== i; };
  const proxEntra = puede('entrar');
  $('vis-cuadros').innerHTML = vis.aviso + `<div class="paso-barra">
      <button data-a="inicio" title="Al comienzo">⏮</button>
      <button data-a="atras" title="Paso anterior (←)">◀<span class="txt"> Atrás</span></button>
      <button data-a="siguiente" class="principal" title="Siguiente línea (→)"><span class="txt">Siguiente </span>▶</button>
      <button data-a="entrar" title="Ver por dentro la llamada de la siguiente línea (↓)"${proxEntra && !entrarSiempre ? '' : ' hidden'}>⤵<span class="txt"> Entrar en ${esc(proxFn)}</span></button>
      <button data-a="saltar" title="Ejecutar la siguiente línea sin entrar a ${esc(proxFn)}"${proxEntra && entrarSiempre ? '' : ' hidden'}>⤼<span class="txt"> Sin entrar</span></button>
      <button data-a="salir" title="Ir al final de esta llamada; otra vez: volver al test (↑)"${dentro ? '' : ' hidden'}>⤴<span class="txt">${dentro && finDeLlamada(i) !== i ? ' Terminar la llamada' : ' Volver al test'}</span></button>
      <button data-a="fin" title="Al final">⏭</button>
      <label class="entrar-siempre" title="Siguiente ▶ entra a tu función en vez de pasarla de largo"><input type="checkbox" id="entrar-siempre"${entrarSiempre ? ' checked' : ''}> entrar<span class="txt"> a mi función</span></label>
      <span class="paso-info">${quePaso}</span>
    </div>
    <div class="paso-cuerpo${dentro ? ' dentro' : ''}">
      <div class="paso-codigo">${codigo}</div>
      <div class="paso-dibujo">${dibujoFinal}${comparacion ? htmlComparacion(comparacion) : ''}${c && !c.error ? MOD().htmlVariables(c.estado) : ''}
        ${ultimo && vis.error ? `<p class="error-ej">${esc(vis.error)}</p>` : ''}
        ${c?.error ? htmlDiagnostico(c, dentro) : ''}
        ${vis.test.salida ? '<details class="salida-texto"><summary>salida en texto</summary>' : ''}<div class="salidas vis-salidas">
          <div><h4>Esperado</h4><pre class="vis-salida">${esc(vis.test.esperado)}</pre></div>
          <div><h4>${ultimo ? 'Obtenido' : 'Impreso hasta aquí'}${ultimo ? (mismaSalida(vis.test.esperado, salida) ? ' ✅' : ' ❌') : ''}</h4><pre class="vis-salida${ultimo && !mismaSalida(vis.test.esperado, salida) ? ' distinta' : ''}">${esc(salida) || '<span class="vacio">(nada)</span>'}</pre></div>
        </div>${vis.test.salida ? '</details>' : ''}
      </div>
    </div>`;
  const caja = $('vis-cuadros');
  caja.querySelectorAll('[data-a]').forEach(b => { b.disabled = !puede(b.dataset.a); b.onclick = () => mover(b.dataset.a); });
  caja.querySelectorAll('a[data-linea]').forEach(a => a.onclick = () => irACodigo(+a.dataset.linea));
  $('entrar-siempre').onchange = e => {
    entrarSiempre = e.target.checked;
    try { localStorage.setItem('ide-c:entrar', entrarSiempre ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
    mostrarPaso();
  };
  // en el editor del centro se marca la línea de la función que se está ejecutando
  editor.marcarEjecucion(E.ej.alumno, dentro && ejecucionVisible() ? c.linea : null, !!c?.error);
  // la ventana de ejecución sobre el editor (celular): el resultado, el paso y el dibujo
  const d = describirTest(vis.test);
  $('vivo-info').innerHTML = `${esc(vis.test.nombre)} · ${quePaso}`;
  // qué entra y qué se espera (escrita a mano en el ejercicio); si no cabe, al tocarla se ve completa
  $('vivo-desc').innerHTML = `<b class="vivo-titulo">${esc(vis.test.nombre)}</b>${vis.test.descripcion ? `<span>${esc(vis.test.descripcion)}</span>` : ''}`;
  $('vis-test-desc').innerHTML = htmlTest(vis.test);
  // celular: solo el dibujo; en la línea de definición de la función, también la salida esperada
  const esEntrada = c?.dentro && !c.condicion && !c.error && c.linea === c.fn?.cabecera;
  const sal = vis.test.salida;
  // en la entrada (la línea de definición, o si la función aún no está escrita): un solo dibujo, el de la
  // entrada, con lo que se espera al final anotado encima (→ 7, → gato, ↩); si no hay entrada (createMap),
  // la llamada y el dibujo de lo que debe quedar
  const sinEntradaHtml = () => `<div class="vivo-fila"><code class="llamada-vivo">${esc(d?.llamadas ?? '')}</code><span class="flecha-vivo">→</span>${MOD().svg(MOD().estadoSalida(vis.test), E.ej.visual.variable, { sinDirecciones: true })}</div>`;
  if (vis.sinEscribir && sal) {   // la función del paso aún no está escrita
    const ent = MOD().estadoEntrada(vis.test);
    $('vivo-zoom').innerHTML = !ent ? sinEntradaHtml() : `<div class="vivo-fila">${MOD().anotado(ent, sal, E.ej.visual.variable, { sinDirecciones: true })}</div>`;
    $('vivo').classList.remove('pasa', 'falla');
    $('vivo-nota').innerHTML = '';
    $('vivo-barra').hidden = true; $('vivo-play').hidden = true; $('vivo-paso').textContent = '';
    pintarVariables(null, -1);
    pintarTestsVivo();
    mostrarVivo();
    fotos = null; animarProximo = false;
    return;
  }
  // al final de un test que falla: tu resultado (lo distinto en rojo) y, al lado, lo que se esperaba
  const lado = (rot, svg, cls = '') => `<div class="lado-res${cls}"><span class="rot-lado">${rot}</span><div class="vivo-fila">${svg}</div></div>`;
  if (esEntrada && sal) {
    $('vivo-zoom').innerHTML = MOD().vacio(c.estado) ? sinEntradaHtml()
      : `<div class="vivo-fila">${MOD().anotado(c.estado, sal, c.fn.lista, { lugares: vis.lugares, sinEstructura: c.fn.sinEstructura })}</div>`;
  } else if (comparacion && !vis.pasa) {
    const esp = MOD().svg(MOD().estadoSalida(vis.test), E.ej.visual.variable, { sinDirecciones: true });
    $('vivo-zoom').innerHTML = `<div class="comparar-res">${lado('Tu resultado', dibujoFinal, ' tuyo')}${lado('Se esperaba', esp, ' esperado')}</div>`;
  } else $('vivo-zoom').innerHTML = /<svg/.test(dibujoFinal) ? `<div class="vivo-fila">${dibujoFinal}</div>`
    // (sin nada que dibujar: la estructura todavía no se crea en el test, o ya se liberó; antes quedaba en blanco)
    : `<p class="nota vivo-sin-dibujo">No hay nada que dibujar en este paso: la estructura todavía no existe, está vacía o ya se liberó. Avanza con <b>Adelante</b>.</p>`;
  $('vivo').classList.toggle('pasa', !!vis.pasa);
  $('vivo').classList.toggle('falla', !vis.pasa);
  // al final: la salida en texto (Esperado y Obtenido, con las líneas distintas marcadas), plegada
  $('vivo-nota').innerHTML = ultimo && !c?.error ? `<details class="salida-texto"><summary>Ver la salida en texto</summary><div class="salidas">`
    + `<div><h4>Esperado</h4><pre>${lineasMarcadas(vis.test.esperado, vis.salidaFinal ?? '')}</pre></div>`
    + `<div><h4>Obtenido</h4><pre>${vis.salidaFinal?.trim() ? lineasMarcadas(vis.salidaFinal, vis.test.esperado) : '<span class="vacio">(nada)</span>'}</pre></div></div></details>` : '';
  // las variables de tu función en este paso (como fichas: suma = 6) y lo que retorna
  // (en el test, después de llamar a tu función, solo lo que retornó: «↩ retorna 9»)
  pintarVariables(c && (dentro || (!c.error && c.estado?.vars?.some(v => v.nombre === 'return'))) ? c.estado : null, i);   // (también en el paso 💥: la culpable se marca)
  // la línea de tiempo: paso n de m y qué pasó en él
  $('vivo-barra').hidden = false; $('vivo-play').hidden = false;
  $('vivo-barra').max = cuadros.length; $('vivo-barra').min = 1; $('vivo-barra').value = Math.max(1, i + 1);
  $('vivo-paso').innerHTML = i < 0 ? 'Antes de empezar.' : `<b>Paso ${i + 1} de ${cuadros.length}</b> · ${quePaso}`;
  pintarTestsVivo();
  mostrarVivo();
  // Animaciones (#90): al avanzar un paso, lo que cambió respecto del dibujo anterior. No en la entrada
  // anotada ni en la comparación «Tu resultado / Se esperaba».
  const cajaPanel = $('vis-cuadros').querySelector('.paso-dibujo');
  const animable = animarProximo && animacionesActivas() && fotos?.vis === vis && fotos.i === i - 1 && !comparacion && !(esEntrada && sal);
  fotos = animable
    ? { vis, i, zoom: animarCambios($('vivo-zoom'), fotos.zoom), panel: animarCambios(cajaPanel, fotos.panel) }
    : { vis, i, zoom: foto($('vivo-zoom')), panel: foto(cajaPanel) };
  animarProximo = false;
  marcarCaida(c, dentro);
}
// Dónde se cae (#90): en el paso 💥, la variable culpable (la que es NULL o tiene basura en la línea
// que falló) se marca en rojo y tiembla, en sus fichas y en el dibujo; y la ventana tiembla una vez.
function culpableDe(linea, estado) {
  const vars = estado?.vars ?? [];
  const sin = (linea ?? '').replace(/"(?:\\.|[^"\\])*"/g, '""');
  const nombres = [...sin.matchAll(/\b([A-Za-z_]\w*)\s*->/g), ...sin.matchAll(/(?:^|[^\w)\]])\*\s*([A-Za-z_]\w*)/g)].map(m => m[1]);
  for (const m of sin.matchAll(/\b(?:strcmp|strncmp|strlen|strcpy)\s*\(([^()]*)\)/g)) nombres.push(...m[1].split(',').map(a => a.trim()));
  for (const n of nombres) {
    const v = vars.find(x => x.nombre === n);
    if (v && Object.entries(v).some(([k, x]) => k !== 'nombre' && (x === null || x === '?'))) return n;
  }
  return null;
}
function marcarCaida(c, dentro) {
  const cuerpo = $('vivo-cuerpo');
  cuerpo.classList.remove('cae');
  if (!c?.error) return;
  const linea = dentro ? vis.lineasAlumno[c.linea - 1] : vis.lineasTest[c.linea - 1];
  const culpable = culpableDe(linea, c.estado);
  if (culpable) {
    $('vivo-vars').querySelectorAll('tr').forEach(tr => { if (tr.cells[0]?.textContent.trim() === culpable) tr.classList.add('culpable'); });
    document.querySelectorAll('#vivo-zoom svg text.var, #vis-cuadros svg text.var').forEach(t => {
      if (t.textContent.split(',').map(x => x.trim()).includes(culpable)) t.classList.add('culpable');
    });
  }
  void cuerpo.offsetWidth;   // (para que la animación vuelva a correr)
  if (animacionesActivas()) cuerpo.classList.add('cae');
}
document.addEventListener('keydown', e => {
  if ($('vis-panel').hidden || !vis || /^(SELECT|INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); detenerReproduccion(); pasoVivo(e.key === 'ArrowRight' ? 1 : -1); return; }   // como ◀ ▶
  if (e.key === ' ' && !/^(BUTTON|A|SUMMARY)$/.test(document.activeElement?.tagName)) { e.preventDefault(); alternarReproduccion(); return; }
  const a = { Home: 'inicio', End: 'fin' }[e.key];
  if (a) { e.preventDefault(); mover(a); }
});

// Lleva el editor a esa línea del archivo del estudiante.
function irACodigo(linea) {
  irPestana('centro');
  editor.abrir(E.ej.alumno, linea);
}
const mensajesDe = r => r.compilado ? mensajesCompilador(r.compilado.mensajes) : [{ archivo: null, linea: null, texto: 'El compilador no respondió.' }];

$('probar-paso').onclick = () => probar(false);
$('probar-todo').onclick = () => probar(true);
$('verificar-curso').onclick = () => probar('curso');
$('detener').onclick = () => runner.detener?.();
$('restaurar').onclick = () => {
  if (!confirm('¿Volver a los archivos originales? Se pierde lo que escribiste en este ejercicio.')) return;
  borrarGuardado(E.ej);
  abrirEjercicio(E.ej.id);
};
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); probar(e.shiftKey); }
});

// Modo profesor: pide la contraseña (se recuerda mientras la pestaña esté abierta) y descifra
// la solución. Sin la contraseña correcta, vuelve al modo normal.
async function pedirSolucion(ej) {
  let clave = null;
  try { clave = sessionStorage.getItem('ide-c:clave-profesor'); } catch { /* sin almacenamiento */ }
  for (let intento = 0; ; intento++) {
    if (!clave) clave = await pedirClave(intento > 0);
    if (!clave) { location.search = ''; throw new Error('modo profesor cancelado'); }
    try {
      const sol = await cargarSolucion(ej, clave);
      try { sessionStorage.setItem('ide-c:clave-profesor', clave); } catch { /* sin almacenamiento */ }
      return sol;
    } catch (e) {
      if (!/contraseña/.test(e.message)) throw e;
      clave = null;
    }
  }
}

// Cuadro para escribir la contraseña (en la página, no una ventana del navegador).
function pedirClave(error) {
  const d = $('dialogo-clave');
  $('clave-error').hidden = !error;
  $('clave-profesor').value = '';
  return new Promise(listo => {
    d.onclose = () => listo(d.returnValue === 'ok' ? $('clave-profesor').value : null);
    d.showModal();
    $('clave-profesor').focus();
  });
}

// ---------- Pestañas del celular ----------
// En pantallas angostas se ve una sección a la vez: Función, Código o Tests.
function irPestana(p) {
  $('codigo').dataset.movil = p;
  marcarPestanaMovil();
  try { localStorage.setItem('ide-c:pestana', p); } catch { /* sin almacenamiento */ }
  if (p === 'centro') setTimeout(() => { editor.refrescar(); if (llevarAlMostrar) { llevarAlMostrar = false; llevarEditorA(); } }, 0);
}
// la pestaña marcada: «Ver» si en Código está abierta la ventana; si no, la que se ve
function marcarPestanaMovil() {
  const m = $('codigo').dataset.movil, activa = m === 'centro' && !$('vivo').hidden ? 'ver' : m;
  document.querySelectorAll('#pestanas-movil button').forEach(b => b.classList.toggle('activa', b.dataset.p === activa));
}
document.querySelectorAll('#pestanas-movil button').forEach(b => b.onclick = () => {
  const p = b.dataset.p, visualizando = $('col-tests').classList.contains('visualizando');
  if (p === 'tests' && visualizando) $('vis-volver').onclick();   // la lista (la ventana se cierra)
  if (p === 'centro') { vivoCerrado = true; mostrarVivo(); editor.marcarEjecucion(null, null); }   // Código: el editor solo
  if (p === 'ver' && E) {   // Ver: la ventana sobre el editor, con el test de la función elegida
    vivoCerrado = false;
    if (!visualizando) abrirVisual(visElegido && +visElegido.split('.')[0] === paso ? visElegido : `${paso}.0`);
    mostrarVivo(); if (vis) mostrarPaso();
  }
  irPestana(p === 'ver' ? 'centro' : p);
});
let pestanaInicial = 'pasos';
try { pestanaInicial = localStorage.getItem('ide-c:pestana') || 'pasos'; } catch { /* sin almacenamiento */ }
if (!['pasos', 'centro', 'tests'].includes(pestanaInicial)) pestanaInicial = 'centro';   // ya no hay pestaña de ejecución: está en la ventana (salvo en ejercicios sin visualización)
irPestana(pestanaInicial);

// ---------- Inicio ----------

$('modo-profesor').hidden = !MODO_PROFESOR;
$('cerrar-aviso-solucion').onclick = () => { $('aviso-solucion').hidden = true; };
// ⋯ Modo profesor: entra (pide la contraseña) o vuelve al modo normal, en el mismo lab
{
  const u = new URL(location.href);
  if (MODO_PROFESOR) { u.searchParams.delete('profesor'); $('ir-profesor').textContent = '👤 Volver al modo normal'; } else u.searchParams.set('profesor', '');
  $('ir-profesor').href = u.search.replace(/profesor=(&|$)/, 'profesor$1') || '?';
}
// ⋯ Modo oscuro / claro: se guarda en este navegador; sin elegir, se sigue el del sistema
const oscuroSistema = matchMedia('(prefers-color-scheme: dark)');
const temaActual = () => document.documentElement.dataset.theme ?? (oscuroSistema.matches ? 'dark' : 'light');
const rotularTema = () => { $('tema').textContent = temaActual() === 'dark' ? '☀ Modo claro' : '🌙 Modo oscuro'; };
$('tema').onclick = () => {
  const t = temaActual() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('ide-c:tema', t); } catch { /* sin almacenamiento */ }
  rotularTema();
};
// la descripción del lab: abierta o cerrada según la última vez (al principio, abierta)
try { $('desc-lab').open = localStorage.getItem('ide-c:desc-lab') !== 'cerrada'; } catch { $('desc-lab').open = true; }
$('desc-lab').ontoggle = () => { try { localStorage.setItem('ide-c:desc-lab', $('desc-lab').open ? 'abierta' : 'cerrada'); } catch { /* sin almacenamiento */ } };
oscuroSistema.addEventListener('change', rotularTema);
rotularTema();
// Animaciones del dibujo (#90): se pueden apagar (se recuerda); con «menos movimiento» del sistema no hay
const rotularAnimaciones = () => {
  const no = document.body.classList.contains('sin-animaciones'), sistema = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('animaciones').textContent = sistema ? '✨ Animaciones: no (el sistema pide menos movimiento)' : no ? '✨ Animaciones: no' : '✨ Animaciones: sí';
};
try { if (localStorage.getItem('ide-c:animaciones') === 'no') document.body.classList.add('sin-animaciones'); } catch { /* sin almacenamiento */ }
$('animaciones').onclick = () => {
  const no = document.body.classList.toggle('sin-animaciones');
  try { localStorage.setItem('ide-c:animaciones', no ? 'no' : 'si'); } catch { /* sin almacenamiento */ }
  rotularAnimaciones();
};
rotularAnimaciones();
// los menús ⋯ y «Más» se cierran al elegir algo o al tocar fuera
document.addEventListener('click', e => document.querySelectorAll('details.menu-mas[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.menu-mas-lista button')) d.open = false; }));
if (MODO_PROFESOR) document.title += ' · Profesor';

// Un error que impide usar la app (no se pudo abrir el lab): un aviso fijo arriba, que no se borra solo
// (el estado del celular es un aviso que desaparece, y «Compilador listo» lo taparía).
function avisoFatal(texto) {
  let a = document.querySelector('.aviso-fatal');
  if (!a) { a = document.createElement('div'); a.className = 'aviso-fatal'; a.setAttribute('role', 'alert'); document.body.prepend(a); }
  a.innerHTML = texto;
}
if (!globalThis.crypto?.subtle)
  avisoFatal(`<b>IDE C no puede abrir los labs en esta dirección</b> (${esc(location.origin)}): el navegador solo lo permite en una dirección segura, `
    + `<b>https</b> (la app publicada) o <b>localhost</b> (en el mismo computador). Si estás probando en el celular con la IP del computador, `
    + `abre la app publicada o usa una de las formas del README («Probar en el celular»).`);

const lista = await listaEjercicios();
$('ejercicio').innerHTML = lista.map(e => `<option value="${esc(e.id)}">${esc(e.titulo)}</option>`).join('');
$('ejercicio').onchange = () => abrirEjercicio($('ejercicio').value).catch(e => { if (globalThis.crypto?.subtle) avisoFatal(`<b>No se pudo abrir el lab</b>: ${esc(e.message)}.`); });
const parametros = new URLSearchParams(location.search);
let ejInicial = parametros.get('ej');
try { ejInicial ??= localStorage.getItem('ide-c:ej'); } catch { /* sin almacenamiento */ }
// ?funcion=… solo vale junto al ?ej= de la misma URL (no con el último lab guardado)
try {
  await abrirEjercicio(lista.some(e => e.id === ejInicial) ? ejInicial : lista[0].id, parametros.get('ej') ? parametros.get('funcion') : null);
} catch (e) {
  if (globalThis.crypto?.subtle) avisoFatal(`<b>No se pudo abrir el lab</b>: ${esc(e.message)}. Recarga la página; si sigue, avísale al profesor.`);
}

// ---------- Actualización ----------
// El celular puede guardar la página vieja en caché. version.txt (lo escribe herramientas/version.mjs) dice
// cuál es la versión publicada; si no es la que está corriendo, se recarga con la nueva (lo escrito por el
// estudiante queda guardado en el navegador). Se revisa al abrir y cada vez que se vuelve a la pestaña.
const VERSION = new URL(import.meta.url).searchParams.get('v');
async function revisarVersion() {
  if (!VERSION || location.protocol === 'file:') return;
  let publicada;
  try { publicada = (await (await fetch(`version.txt?t=${Date.now()}`, { cache: 'no-store' })).text()).trim(); } catch { return; }
  if (!/^\d+$/.test(publicada) || publicada === VERSION) return;
  try { if (sessionStorage.getItem('ide-c:recargada') === publicada) return; sessionStorage.setItem('ide-c:recargada', publicada); } catch { /* sin almacenamiento */ }
  estado('Hay una versión nueva: actualizando…');
  const u = new URL(location.href);
  u.searchParams.set('v', publicada);
  location.replace(u.toString());
}
revisarVersion();
// Pie de página con la versión que se está viendo, para identificarla al mostrarla (p. ej. en GitHub Pages).
// El número es la fecha y hora UTC en que se corrió version.mjs; se muestra en la hora local.
if (VERSION && /^\d{12}$/.test(VERSION)) {
  const [a, m, d, h, mi] = VERSION.match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/).slice(1).map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d, h, mi)).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  $('pie').innerHTML = `IDE C · versión del ${esc(fecha)} <span title="Número en version.txt">(${esc(VERSION)})</span>`;
  $('pie').hidden = false;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') revisarVersion(); });

// La descripción del test: si no cabe, al tocarla se ve completa (y otra vez, en una línea)
$('vivo-desc').onclick = () => $('vivo-desc').classList.toggle('completa');
