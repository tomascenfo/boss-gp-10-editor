"""Recorre el editor en modo de demostración (sin pedal).
Uso: pip install playwright && playwright install chromium && python3 tests/interfaz.py"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent
S=R/'tests'/'salida';S.mkdir(exist_ok=True);os.chdir(S)
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    g=b.new_page(viewport={'width':1440,'height':900});g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto((R/'index.html').as_uri());g.screenshot(path='s0.png')
    g.click('text=Probar sin pedal');g.wait_for_selector('#rig',timeout=8000);g.wait_for_timeout(2500)
    print(g.inner_text('.no'),g.input_value('#name'),g.inner_text('#plist')[:50].replace('\n',' '))
    g.click('#p_amp');r=g.locator('input[type=range][aria-label=Ganancia]');r.fill('33');g.wait_for_timeout(100)
    print(g.inner_text('.st'));g.screenshot(path='s1.png')
    g.click('#bUndo');print('deshacer',r.input_value());g.click('#bRedo');print('rehacer',r.input_value())
    g.click('#bCmp');g.wait_for_timeout(500);print('original',r.input_value());g.click('#bCmp');g.wait_for_timeout(500);print('mio',r.input_value())
    g.click('text=Mover antes');print('orden',g.locator('.chain .ped strong').all_inner_texts())
    g.fill('#name','PRUEBA');g.press('#name','Enter')
    g.click('#bSave');g.select_option('#dst','50');g.locator('dialog button.main').click();g.wait_for_selector('#toast:has-text("comprobado")',timeout=9000)
    print(g.inner_text('#toast'),g.inner_text('.no'),g.inner_text('.st'))
    g.click('#toast button');g.wait_for_selector('#toast:has-text("volvió")');print('restaurado',g.input_value('#name'))
    r.fill('77');g.locator('#plist button').nth(4).click();g.wait_for_selector('#toast:has-text("sin guardar")');g.click('#toast button');g.wait_for_timeout(700);print('recuperado',g.inner_text('.no'),r.input_value())
    g.click('#bMove');g.select_option('#ma','3');g.select_option('#mb','4');g.click('dialog >> text=Intercambiar');g.wait_for_selector('#toast:has-text("Intercambiados")');print(g.inner_text('#plist').split('\n')[4:8])
    g.click('#t_bank')
    with g.expect_download(timeout=60000) as d: g.click('text=Respaldar todo')
    d.value.save_as('bk.syx');print(d.value.suggested_filename,len(open('bk.syx','rb').read()))
    with g.expect_file_chooser() as f: g.click('text=Abrir archivo')
    f.value.set_files('bk.syx');g.wait_for_selector('.rlist');g.screenshot(path='s4.png');g.locator('.rlist input').nth(2).check();g.locator('dialog button.main').click();g.wait_for_selector('#toast:has-text("Escrito y")',timeout=9000);print(g.inner_text('#toast'))
    g.click('#t_sys');g.wait_for_timeout(100);g.screenshot(path='s5.png');g.click('#t_patch')
    for t in range(5):
        g.click('#p_model')
        g.locator('.sec select').first.select_option(str(t))
        k=g.locator('.sec select').nth(1)
        if k.count():
            for i in range(k.locator('option').count()): g.locator('.sec select').nth(1).select_option(index=i)
    g.click('#p_fx')
    for i in range(16): g.locator('.sec select').first.select_option(str(i))
    for k in ['mix','ctl','asg','normal','wah','eq','ns','fv','delay','reverb','chorus','tune']: g.click('#p_'+k)
    g.wait_for_timeout(100);g.screenshot(path='s6.png')
    g.click('#bNew');g.screenshot(path='s7.png');g.click('dialog >> text=Colchón lento');g.wait_for_timeout(600);g.click('#p_model');g.screenshot(path='s8.png');print(g.input_value('#name'))
    m=b.new_page(viewport={'width':390,'height':800});m.on('pageerror',lambda e:errs.append('movil '+str(e)));m.goto(g.url);m.click('text=Probar sin pedal');m.wait_for_selector('#rig');m.wait_for_timeout(600);m.screenshot(path='m.png');print('ancho',m.evaluate('document.documentElement.scrollWidth'))
    print('errores',errs)
    assert not errs
