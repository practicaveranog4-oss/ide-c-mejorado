#!/usr/bin/env python3
"""Prueba de humo de la interfaz (#61): recorre lo que no se puede perder en los 4 labs,
en escritorio (1440 px) y en celular (390 px). Se corre antes y después de cada fase del rediseño.

Uso (con el servidor andando en otra terminal: node herramientas/servir.mjs 8010):
    pip install playwright && python -m playwright install chromium     # una vez
    python herramientas/humo.py [http://localhost:8010] [carpeta-capturas]

Imprime ✔/✘ por punto y termina con código 1 si algo falló. Deja capturas en la carpeta (por defecto /tmp/humo).
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8010'
CAPS = sys.argv[2] if len(sys.argv) > 2 else '/tmp/humo'
LABS = {'lab1-tda': 'sumaLista', 'lab2-lista': 'pushFront', 'lab3-hash': 'insertMap', 'lab4-arbol': 'insertTreeMap', 'lab5-grafo': 'addEdge'}
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
fallas = []


def ok(cond, que):
    print(('  ✔ ' if cond else '  ✘ ') + que)
    if not cond: fallas.append(que)


async def visible(pg, sel):
    loc = pg.locator(sel)
    return await loc.count() > 0 and await loc.first.is_visible()


async def abrir(b, url, ancho, alto, errores):
    ctx = await b.new_context(viewport={'width': ancho, 'height': alto}, has_touch=ancho < 600, is_mobile=ancho < 600)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(str(e)))
    await pg.goto(url)
    await pg.wait_for_function("/listo/i.test(document.querySelector('#estado')?.textContent ?? '')", timeout=90000)
    await pg.wait_for_timeout(1500)
    return pg


async def escritorio(b, lab, fn):
    print(f'{lab} · escritorio')
    errores = []
    pg = await abrir(b, f'{BASE}/?ej={lab}&funcion={fn}', 1440, 900, errores)
    for sel, que in [('#ejercicio', 'selector de lab'), ('#estado', 'estado del compilador'), ('#titulo-ejercicio', 'título del lab'),
                     ('#descripcion', 'descripción'), ('#enunciado', 'enunciado'), ('#progreso', 'progreso del lab'),
                     ('#probar-paso', '▶ Probar en la barra fija'), ('#probar-todo', '▶▶ Probar todas en la barra fija'),
                     ('#pestanas .archivo', 'pestañas de archivo'), ('#letra-menos', 'A−'), ('#letra-mas', 'A+'), ('#ajustar', 'ajuste de líneas'),
                     ('#editor .CodeMirror', 'editor'), ('#asistente', 'asistente'), ('#pie', 'pie con la versión')]:
        ok(await visible(pg, sel), que)
    ok(await pg.locator('#dataarcade').count() > 0, 'enlace a DataArcade')
    await pg.click('#menu-mas > summary'); await pg.wait_for_timeout(200)
    ok(await visible(pg, '#restaurar') and await visible(pg, '#ir-profesor'), 'menú ⋯: Restaurar archivos y Modo profesor')
    await pg.click('#menu-mas > summary'); await pg.wait_for_timeout(200)
    ok(fn in await pg.inner_text('#probar-paso'), '▶ Probar dice la función elegida')
    ok(fn in (await pg.evaluate("(document.querySelector('#funcion')?.selectedOptions?.[0]?.textContent ?? document.querySelector('#funcion')?.textContent ?? '')")), '&funcion= elige la función')
    ok(await pg.locator('#mapa .fn-mapa').count() >= 2, 'mapa del lab con las funciones')
    ok(fn in await pg.inner_text('#mapa .fn-mapa.actual'), 'mapa: la función elegida destacada')
    otra = pg.locator('#mapa .fn-mapa:not(.actual)').first
    nombre = await otra.get_attribute('data-f'); await otra.click(); await pg.wait_for_timeout(600)
    ok(nombre in await pg.inner_text('#probar-paso') and nombre in await pg.inner_text('#mapa .fn-mapa.actual'), 'mapa: tocar otra función la elige')
    await pg.locator(f'#mapa .fn-mapa[data-f="{fn}"]').click(); await pg.wait_for_timeout(600)
    ok(await pg.locator('#pestanas .archivo', has_text='🔒').count() > 0, 'archivos de solo lectura con 🔒')
    # panel derecho con pestañas: una función sin escribir abre en Enunciado; Ejecución muestra la ventana
    ok(await pg.locator('.pestanas-der [data-tab]').count() == 3, 'pestañas Enunciado · Tests · Ejecución')
    ok(await pg.get_attribute('#tab-enunciado', 'aria-selected') == 'true' and await visible(pg, '#panel-enunciado #enunciado'), 'función sin escribir: se ve el enunciado (en el panel derecho)')
    await pg.click('#tab-ejecucion'); await pg.wait_for_timeout(1500)
    ok(await visible(pg, '#vivo'), 'pestaña Ejecución: ventana de ejecución')
    ok(not await visible(pg, '#enunciado'), 'pestaña Ejecución: el enunciado no tapa la ventana')
    for sel, que in [('#vivo-veredicto', 'veredicto'), ('#vivo-zoom', 'dibujo'), ('#vivo-barra', 'línea de tiempo'),
                     ('#vivo-inicio', 'Inicio'), ('#vivo-atras', 'Atrás'), ('#vivo-sig', 'Adelante'), ('#vivo-fin', 'Final'),
                     ('#vivo-hasta', 'Hasta mi cursor'), ('#vivo-cerrar', 'cerrar ventana')]:
        ok(await pg.locator(sel).count() > 0, f'ventana: {que}')
    ok(await pg.locator('#vivo-zoom svg').count() > 0, 'ventana: hay un dibujo')
    ok(await pg.locator('#vivo-zoom .toque').count() > 0, 'dibujo tocable')
    # asistente: categorías
    ok(await pg.locator('#asistente .cat').count() > 2 or await pg.locator('#asistente').inner_text() != '', 'asistente con contenido')
    # tests: ▶▶ desde la barra fija (si la ventana estaba abierta, los resultados van igual a la lista)
    await pg.click('#probar-todo')
    await pg.wait_for_function("!/probando|compilando/i.test(document.querySelector('#estado').textContent)", timeout=120000)
    await pg.wait_for_timeout(1000)
    ok(await pg.get_attribute('#tab-tests', 'aria-selected') == 'true', '▶▶ pasa a la pestaña Tests')
    ok('Aún no has escrito' in await pg.inner_text('#estado') or await pg.locator('#resultados details, #resultados .test').count() > 0, '▶▶ responde (lista de tests, o aviso si no hay funciones escritas)')
    sinFunciones = 'Aún no has escrito' in await pg.inner_text('#estado')
    if not sinFunciones:
        await pg.click('.barra-acciones .menu-mas > summary'); await pg.wait_for_timeout(200)
    ok(sinFunciones or await visible(pg, '#copiar-reporte'), 'copiar reporte en «Más» (aparece tras probar)')
    ok(await pg.locator('#verificar-curso').count() > 0, '✔ Verificar código del curso en «Más»')
    # guardado en localStorage
    await pg.evaluate("(() => { const cm = document.querySelector('.CodeMirror').CodeMirror; cm.replaceRange('// humo\\n', {line: 0, ch: 0}); })()")
    await pg.wait_for_timeout(1500)
    await pg.reload()
    await pg.wait_for_function("/listo/i.test(document.querySelector('#estado')?.textContent ?? '')", timeout=90000)
    await pg.wait_for_timeout(1500)
    ok('// humo' in await pg.evaluate("document.querySelector('.CodeMirror').CodeMirror.getValue()"), 'lo escrito se guarda al recargar')
    await pg.screenshot(path=f'{CAPS}/{lab}-escritorio.png')
    await pg.evaluate("localStorage.clear()")
    ok(not errores, 'sin errores de JavaScript' + (f': {errores[:2]}' if errores else ''))
    await pg.context.close()


async def celular(b, lab, fn):
    print(f'{lab} · celular')
    errores = []
    pg = await abrir(b, f'{BASE}/?ej={lab}&funcion={fn}', 390, 844, errores)
    activa = lambda: pg.evaluate("document.querySelector('#pestanas-movil button.activa')?.dataset.p")
    caja = await pg.locator('#pestanas-movil').bounding_box()
    ok(caja and caja['y'] + caja['height'] >= 830, 'pestañas del celular, abajo')
    alturas = await pg.evaluate("[...document.querySelectorAll('#pestanas-movil button')].filter(b => b.offsetParent).map(b => b.offsetHeight)")
    ok(len(alturas) == 4 and min(alturas) >= 44, f'Funciones · Código · Tests · Ver, de al menos 44 px ({alturas})')
    await pg.click('#pestanas-movil [data-p=pasos]'); await pg.wait_for_timeout(400)
    ok(await visible(pg, '#col-pasos #enunciado') and await visible(pg, '#mapa'), 'Funciones: mapa y enunciado')
    ok(await visible(pg, '#cabecera-movil #ejercicio') and await visible(pg, '#cabecera-movil #menu-mas') and await visible(pg, '#col-pasos #progreso'), 'Funciones: selector de lab, ⋯ y progreso')
    await pg.click('#pestanas-movil [data-p=ver]'); await pg.wait_for_timeout(1500)
    ok(await visible(pg, '#vivo') and await activa() == 'ver', 'Ver: la ventana de ejecución')
    await pg.screenshot(path=f'{CAPS}/{lab}-celular.png')
    await pg.click('#pestanas-movil [data-p=centro]'); await pg.wait_for_timeout(600)
    ok(await visible(pg, '#editor .CodeMirror') and not await visible(pg, '#vivo'), 'Código: el editor')
    ok(await visible(pg, '#probar-paso'), 'Código: ▶ Probar visible')
    ok(await visible(pg, '#teclado'), '⌨ teclado')
    await pg.click('#pestanas-movil [data-p=tests]'); await pg.wait_for_timeout(500)
    ok(await visible(pg, '#resultados'), 'Tests: la lista')
    ok(not errores, 'sin errores de JavaScript' + (f': {errores[:2]}' if errores else ''))
    await pg.context.close()


async def profesor(b):
    print('modo profesor')
    errores = []
    ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errores.append(str(e)))
    await pg.goto(f'{BASE}/?ej=lab2-lista&profesor')
    await pg.wait_for_timeout(4000)
    ok(await visible(pg, '#dialogo-clave') or await visible(pg, '#modo-profesor'), 'diálogo de contraseña o marca Profesor')
    ok(not errores, 'sin errores de JavaScript')
    await ctx.close()


async def main():
    os.makedirs(CAPS, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for lab, fn in LABS.items():
            await escritorio(b, lab, fn)
            await celular(b, lab, fn)
        await profesor(b)
        await b.close()
    print(f'\n{"TODO BIEN" if not fallas else f"{len(fallas)} FALLAS"} · capturas en {CAPS}')
    sys.exit(1 if fallas else 0)

asyncio.run(main())
