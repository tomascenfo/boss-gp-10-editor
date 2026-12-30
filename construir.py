"""Une src/ en un solo index.html. Uso: python3 tools/construir.py"""
from pathlib import Path
R=Path(__file__).resolve().parent.parent
r=lambda f:(R/'src'/f).read_text(encoding='utf-8')
core=r('core.js').replace('/*DATA*/null',r('data.json')).replace("if(typeof module!=='undefined')module.exports=GP;\n",'')
(R/'index.html').write_text(f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Editor GP-10</title>
<meta name="description" content="Editor web no oficial de patches y sistema para el BOSS GP-10">
<!-- Generado desde src/ con tools/construir.py. Desarrollado con Claude Opus 5.6 de Anthropic.
     Editor no oficial para el BOSS GP-10. BOSS y Roland son marcas de Roland Corporation. -->
<style>{r('style.css')}</style></head><body>
<header><div class="lcd"><span class="no" aria-label="Número de patch">--</span><input id="name" maxlength="12" aria-label="Nombre del patch" spellcheck="false" autocomplete="off"><div class="st" role="status"></div></div>
<div class="acts"><button class="btn" id="bNew">Crear patch</button><button class="btn" id="bUndo">Deshacer</button><button class="btn" id="bRedo">Rehacer</button><button class="btn" id="bCmp">Oír original</button><button class="btn main" id="bSave">Guardar</button></div></header>
<aside><div class="top"><input id="q" type="search" placeholder="Buscar patch" aria-label="Buscar patch"><button class="btn" id="bMove">Copiar o intercambiar</button></div><ul id="plist"></ul></aside>
<main></main><dialog id="dlg"></dialog><div id="toast" role="alert" popover="manual" hidden></div>
<script>{core}</script><script>{r('app.js')}</script></body></html>
''',encoding='utf-8')
print('index.html listo')
