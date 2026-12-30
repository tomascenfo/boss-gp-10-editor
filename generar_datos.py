import json,re,sys
src=json.load(open(sys.argv[1]))
lin=lambda s:__import__('functools').reduce(lambda v,b:(v<<7)|int(b,16),s.split(),0)
KEY={'System Common':'sys','System Controller Function':'sctl','System Guitar to MIDI':'g2m','System GK Setting ( 1)':'gk1','System GK Setting ( 2)':'gk2','System GK Setting ( 3)':'gk3',
'Patch Name':'name','Patch Common':'common','Patch Modeling':'model','Patch E.GTR':'egtr','Patch AC':'ac','Patch E.BASS':'bass','Patch SYNTH':'synth','Patch Poly Fx':'poly','Patch TUNE':'tune','Patch Effects Chain':'chain','Patch Amp':'amp','Patch FX':'fx',
'Patch FX/Overdrive, Distortion':'fx_od','Patch FX/Phaser':'fx_ph','Patch FX/Flanger':'fx_fl','Patch FX/Tremolo':'fx_tr','Patch FX/Auto Pan':'fx_pan','Patch FX/Rotary':'fx_rot','Patch FX/Uni-V':'fx_uv','Patch FX/Compressor':'fx_cmp','Patch FX/Limiter':'fx_lim','Patch FX/Equalize':'fx_eq','Patch FX/Chorus':'fx_cho','Patch FX/Pitch Shifter':'fx_ps','Patch FX/Harmonist':'fx_har','Patch FX/Delay':'fx_dly','Patch FX/T.Wah':'fx_tw','Patch FX/Pedal Bend':'fx_pb',
'Patch Wah':'wah','Patch Chorus':'chorus','Patch Delay':'delay','Patch Reverb':'reverb','Patch Equalizer':'eq','Patch Foot Volume':'fv','Patch NS':'ns','Patch Controller Function':'ctl','Patch Controller Assign':'asg'}
PRE=r'^(GR-300|OSC Synth|Wave Synth|DIST|CRYSTAL|RICH MODULATION|SLOW PAD|TOUCH WAH|Poly Fx|SYNTH|Fretless|Sitar|Banjo|Resonator|Guitar to MIDI|Alternate Tuning|12-String Tuning|12-String|String Bend|Modeling|Normal Pickup|Mixer|Patch|Amp|Fx|OD/OS|OD/DS|Phaser|Flanger|Tremolo|Pan|Rotary|UNI-V|Comp|Limiter|EQ|Chorus|Pitch Shifter|Harmonist|Delay|T\.Wah|Pedal Bend|Wah|Reverb|Foot Volume|NS|JB) '
W={'Switch':'Encendido','Type':'Tipo','Volume':'Volumen','Tone':'Tono','Level':'Nivel','Sens':'Sensibilidad','Depth':'Profundidad','Attack':'Ataque','Resonance':'Resonancia','Resonace':'Resonancia','Direct Level':'Nivel directo','D Level':'Nivel directo','D.Level':'Nivel directo','E Level':'Nivel de efecto','E.Level':'Nivel de efecto','Effect Level':'Nivel de efecto','Direct Mix':'Mezcla directa','Tone Type':'Tipo de tono','Body':'Cuerpo','Color':'Color','Decay':'Caída','PU Select':'Pastilla','Rear Volume':'Volumen JB trasera','Front Volume':'Volumen JB delantera','Sustain':'Sustain','Release':'Liberación','Threshold':'Umbral','Rate':'Velocidad','Gain':'Ganancia','Drive':'Drive','Bass':'Graves','Middle':'Medios','Treble':'Agudos','Presence':'Presencia','Bright':'Brillo','Gain Switch':'Rango de ganancia','Solo Switch':'Solo','Solo Level':'Nivel de solo','Speaker Type':'Altavoz','Mic Type':'Micrófono','Mic Distance':'Distancia del mic','Mic Position':'Posición del mic','Mic Level':'Nivel del mic','T-Comp':'Compresión de válvulas (T-Comp)','Bottom':'Fondo','Select':'Selección','Time':'Tiempo','Feedback':'Retroalimentación','High Cut':'Corte de agudos','Low Cut':'Corte de graves','Low Gain':'Graves','High Gain':'Agudos','Low-Mid Gain':'Medios bajos','High-Mid Gain':'Medios altos','Low-Mid Freq':'Frecuencia medios bajos','High-Mid Freq':'Frecuencia medios altos','Low-Mid Q':'Q medios bajos','High-Mid Q':'Q medios altos','Pan Tap Time':'Tiempo entre lados','Pre Delay':'Preretardo','PreDelay':'Preretardo','Density':'Densidad','Spring Sens':'Sensibilidad del resorte','Mod Rate':'Velocidad de modulación','Mod Depth':'Profundidad de modulación','Pedal Position':'Posición del pedal','Pedal Min':'Mínimo del pedal','Pedal Max':'Máximo del pedal','Range Min':'Mínimo','Range Max':'Máximo','Curve':'Curva','Tempo':'Tempo','GK Set Select':'Ajuste GK','Cable Simulation':'Simulación de cable','Modeling Input Level':'Entrada de modelado','Normal PU Input Level':'Entrada de pastilla normal','Balance':'Balance modelado / normal','Tone Switch':'Modelado','NS Switch':'Supresor de ruido','NS Threshold':'Umbral del supresor','NS Release':'Liberación del supresor','String Level':'Nivel','String Pan':'Paneo','Shift':'Semitonos','Fine':'Ajuste fino','Bend Control':'Control','Control':'Control','Voice':'Voces','Master Key':'Tonalidad','Pitch Depth':'Intervalo','Position':'Posición','Mode':'Modo','Polar':'Dirección','Freq':'Frecuencia','Frequency':'Frecuencia','Peak':'Pico','Wave Shape':'Forma de onda','Manual Position':'Posición manual','Speed Select':'Velocidad activa','Rate Slow':'Velocidad lenta','Rate Fast':'Velocidad rápida','Rise Time':'Tiempo de subida','Fall Time':'Tiempo de bajada','Step Rate':'Velocidad por pasos','Separation':'Separación','Ration':'Relación','Output Select':'Salida conectada a','Tuner Pitch':'Referencia del afinador','Tuner Sound':'Sonido al afinar','Tuner Function':'Función del afinador','USB Audio In Level':'Nivel de entrada USB','USB Audio Out Level':'Nivel de salida USB','GK Connect':'Conexión GK','GK Setting Select':'Ajuste GK activo','Extent Switch':'Limitar rango de patches','Extent Start':'Primer patch','Extent End':'Último patch','Auto Off':'Apagado automático','Assign Hold Switch':'Mantener asignaciones entre patches','Pickup Type':'Tipo de pastilla','Scale':'Escala de la guitarra','Pickup Phase':'Fase','Pickup Direction':'Orientación','S1/S2 Position':'Posición S1/S2','Normal PU Gain':'Ganancia pastilla normal','Pickup Sens':'Sensibilidad','Pickup Distance':'Distancia al puente','Down Tune Shift':'Afinación baja','Piezo Tone Low':'Graves piezo','Piezo Tone High':'Agudos piezo','Chromatic':'Cromático','Hold Pedal':'Pedal de hold','Pedal Bend':'Pedal bend','Bend Range':'Rango de bend','Data Thin':'Reducir datos de bend','String CH':'Canal MIDI inicial','Dynamics':'Dinámica','Play Feel':'Respuesta','Low Velo Cut':'Ignorar notas suaves','Octave':'Octava','Comp Switch':'Compresor','Comp Sw':'Compresor','Comp Sustain':'Sustain del compresor','Comp Attack':'Ataque del compresor','Guitar Volume':'Volumen de guitarra','Gain Balance':'Balance de ganancia','Cutoff':'Corte (cutoff)'}
FAM=[('Encendido',)]
def lab(n):
    m=re.match(r'^(.*?)( ?)(\d)$',n); suf=''
    core=n
    if n in W: return W[n]
    s=re.sub(PRE,'',n)
    if s in W: return W[s]
    m=re.match(r'^(.*?) ?(\d)$',s)
    if m and m[1] in W: return W[m[1]]+' '+m[2]
    return s
disp=[];out=[]
def did(s):
    s=s.replace('‘','').strip().rstrip(',').strip()
    s=re.sub(r'\s*\[(SIGNED|ASCII|CC#)\]','',s)
    if s not in disp: disp.append(s)
    return disp.index(s)
rng=lambda a,b:range(a,b+1)
def meta(k,o,n):
    """grupo, condición de visibilidad [offset,[valores]]"""
    if k=='egtr':
        if 9<=o<=0x13: return '',[0,[o-9]]
        if 3<=o<=8: return 'Fretless',[0,[11]]
    if k=='ac':
        if 5<=o<=0xA: return 'Sitar',[0,[8]]
        if o==0xB: return 'Banjo',[0,[7]]
        if o>=0xC: return 'Resonador',[0,[6]]
    if k=='bass':
        if 3<=o<=8: return 'Fretless',[0,[2]]
        if o>=9: return '',[0,[0]]
    if k=='synth':
        if 1<=o<=0x18:
            r=n.replace('GR-300 ','')
            g='Envolvente' if r.startswith('Env') else 'Afinación' if r.startswith('Pitch') else 'Barrido' if r.startswith('Sweep') else 'Vibrato' if r.startswith('Vib') else 'GR-300'
            return g,[0,[0]]
        if 0x19<=o<=0x57:
            r=n.replace('OSC Synth ','')
            g={'OSC1':'Oscilador 1','OSC2':'Oscilador 2','Filter':'Filtro','Amp':'Amplitud','LFO1':'LFO 1','LFO2':'LFO 2'}.get(r.split()[0],'General')
            return g,[0,[1]]
        if o>=0x58: return '',[0,[2]]
    if k=='poly':
        for i,(a,b) in enumerate([(2,6),(7,9),(0xB,0xD),(0xF,0x11),(0x13,0x1D)]):
            if a<=o<=b: return '',[0,[i]]
    if k=='delay':
        if o in(2,5,6): return '',[1,[0,1,2,6,7,8,9]]
        if o==9: return '',[1,[1]]
        if o==7: return '',[1,[0,1,2,6,7,8,9]]
        if o in(0xA,0x10,0x12,0x14): return 'Delay 1',[1,[3,4,5]]
        if o in(0xD,0x11,0x13,0x15): return 'Delay 2',[1,[3,4,5]]
        if o>=0x16: return '',[1,[9]]
    if k=='fx_dly' and o==6: return '',[0,[1]]
    if k=='reverb' and o==9: return '',[1,[5]]
    if k in('fx_ps','fx_har') and re.search(r'2$',n): return '',[0,[1,2]]
    if k=='tune':
        if o<=0xD: return 'Afinación alterna',([1,[36]] if o>=2 else None)
        if o<=0x27: return '12 cuerdas',([0xF,[1]] if o>=0x10 else None)
        return 'Bend de cuerdas',None
    if k=='common': return ('Pastilla normal' if o in(4,5,6) else 'Mezcla' if o>=7 else 'General'),None
    if k=='model': return ('Supresor de ruido por cuerda' if o in(2,3,4) else 'Cuerdas' if o>=5 else ''),None
    if k=='sctl':
        g=lambda i:f'CTL{i+1}'
        if o<4: return g(o),None
        if o<8: return g(o-4),None
        for a,v in((8,2),(0xC,3),(0x10,4)):
            if a<=o<a+4: return g(o-a),[o-a,[v]]
        if o in(0x14,0x15): return f'Botón GK S{o-0x13}',None
        if o in(0x16,0x17): return f'Botón GK S{o-0x15}',None
        for a,v in((0x18,2),(0x1A,3),(0x1C,4)):
            if a<=o<a+2: return f'Botón GK S{o-a+1}',[0x14+o-a,[v]]
        if o in(0x1E,0x1F): return 'Interruptor EXP',None
        return 'Pedales y volumen',None
    if k=='ctl':
        if o<8: return f'CTL{o//2+1}',None
        if o<12: return f'Botón GK S{(o-8)//2+1}',None
        if o<14: return 'Interruptor EXP',None
        return ('Pedales y volumen' if o<18 else 'Luces al cargar el patch'),None
    if k=='asg': return 'Asignación '+n[-1],None
    if k.startswith('gk') : return ('Por cuerda' if 7<=o<=0x12 else 'Piezo' if o>=0x14 else ''),None
    if k=='sys': return ('Afinador' if 1<=o<=3 else 'Audio USB' if o in(4,5) else 'Rango de patches' if 8<=o<=10 else 'General'),([8,[1]] if o in(9,10) else None)
    if k=='amp': return ('Altavoz y micrófono' if o>=0xE else 'Solo' if o in(0xB,0xC) else ''),None
    return '',None
FIX={('sctl','Function'):'Función',}
for g in('systemBlocks','patchBlocks'):
    for b in src[g]:
        k=KEY[b['name']];ps=[]
        for p in b['params']:
            n=p['name'];o=lin(p['offset'])
            if re.match(r'\(reserved\)',n,re.I): continue
            l=lab(n)
            if k in('sctl','ctl'):
                l='Modo' if 'Mode' in n else 'Avanzar de a' if 'Up Interval' in n else 'Retroceder de a' if 'Down Interval' in n else 'Ir al patch' if 'Select Number' in n else W.get(n) or {'EXP PEDAL OFF Function':'Pedal EXP (interruptor apagado)','EXP PEDAL ON Function':'Pedal EXP (interruptor encendido)','EXP2 PEDAL Function':'Pedal EXP 2','GK VOL Function':'Perilla de volumen GK','EXP SW LED Status':'Luz EXP SW','CTL1 LED Status':'Luz CTL1','CTL2 LED Status':'Luz CTL2'}.get(n,'Función')
            if k=='asg':
                q=n[:-2]
                l={'Assign Switch':'Activa','Assign Target':'Destino (número)','Assign Target Min':'Mínimo','Assign Target Max':'Máximo','Assign Source':'Origen','Assign Source Mode':'Modo','Assign Source Range Low':'Origen desde','Assign Source Range High':'Origen hasta','INT PDL/Trig':'Pedal interno: disparo','INT PDL/Time':'Pedal interno: tiempo','INT PDL/Curve':'Pedal interno: curva','WAVE PDL/Rate':'Pedal de onda: velocidad','WAVE PDL/Wave Form':'Pedal de onda: forma'}[q]
            if k in('synth',): l=re.sub(r'^(Oscilador|OSC\d|Filter|Amp|LFO\d) ','',l); l=W.get(l,l) if l not in('Amp',) else l
            if k=='synth' and o>=0x19:
                r=n.replace('OSC Synth ','')
                r=re.sub(r'^(OSC\d|Filter|Amp|LFO\d) ','',r)
                l={'Waveform':'Forma de onda','Pitch':'Afinación','Pitch Fine':'Ajuste fino','PW Width':'Ancho de pulso','PW Mod Rate':'Modulación de pulso','Pitch Env Attack':'Env. tono: ataque','Pitch Env Decay':'Env. tono: caída','Pitch Env Depth':'Env. tono: profundidad','OSC Mode':'Modo de osciladores','Slope':'Pendiente','Cutoff':'Corte (cutoff)','Cutoff Pitch Follow':'Seguimiento de nota','Velocity Sens':'Sensibilidad al toque','Env Attack':'Ataque','Env Decay':'Caída','Env Sustain':'Sostenido','Env Release':'Liberación','Env Depth':'Profundidad de envolvente','Shape':'Forma','OSC1 Pitch Depth':'Al tono de osc. 1','OSC2 Pitch Depth':'Al tono de osc. 2','Filter Depth':'Al filtro','Amp Depth':'Al volumen','Delay Time':'Retardo','Fade Time':'Entrada gradual','Poly/Mono':'Poli / mono','Portament Switch':'Portamento','Portament Rate':'Velocidad portamento','Portament Mode':'Modo portamento','Hold Mode':'Modo hold','Wave Synth Type':'Onda'}.get(r,W.get(r,l))
            if k=='synth' and 1<=o<=0x18:
                r=n.replace('GR-300 ','')
                l={'Env Mod Switch':'Modulación por envolvente','Env Mod Sens':'Sensibilidad','Env Mod Attack':'Ataque','Pitch Switch':'Transposición activa','Pitch A':'Semitonos A','Pitch Fine A':'Fino A','Pitch B':'Semitonos B','Pitch Fine B':'Fino B','Pitch Duet':'Dúo','Sweep Switch':'Barrido','Sweep Rise':'Subida','Sweep Fall':'Bajada','Vibrato Switch':'Vibrato','Vibrato Rate':'Velocidad','Vibrato Depth':'Profundidad'}.get(r,l)
            if k=='egtr' and 9<=o<=0x13: l='Pastilla'
            if 'Delay High Cut' in n: l='Corte de agudos'
            if k=='delay' and o in(0xA,0xD): l='Tiempo'
            if k=='delay' and o in(0x10,0x11): l='Retroalimentación'
            if k=='delay' and o in(0x12,0x13): l='Corte de agudos'
            if k=='delay' and o in(0x14,0x15): l='Nivel de efecto'
            if n=='Phaser D.Level' : l='Nivel directo'
            if k=='tune' and n=='String Bend Control': l='Control'
            if k=='tune' and n=='Alternate Tuning Select': l='Afinación'
            if k=='common' and n=='Patch Level': l='Nivel del patch'
            if k in('wah','fx_tw') and n.endswith('Switch'): l='Encendido'
            if k in('fx_ps','fx_har'): l=l.replace('Pitch Fine','Ajuste fino ').replace('Pitch','Intervalo ')
            if k=='ns': l={0:'Encendido',1:'Umbral',2:'Liberación'}[o]
            gr,wh=meta(k,o,n)
            m=re.match(r'^(.*?) ?([1-6])$',n)
            fam=None
            if m and k in('model','tune','gk1','gk2','gk3'): fam=int(m[2]); l=re.sub(r' ?\d$','',l)
            d=p['display']
            if k=='asg' and 'Target' in n and p['size']==3: d='0 - 4095'
            q=[o,n,l,p['min'],p['max'],p['size'],did(d),gr,wh or 0,fam or 0]
            while len(q)>7 and q[-1] in(0,''): q.pop()
            ps.append(q)
        out.append({'k':k,'base':lin(b['addr']),'len':b['length'],'p':ps})
json.dump({'disp':disp,'blocks':out},open('data.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),sum(len(b['p']) for b in out),len(disp))
for b in out:
    print(b['k'],'; '.join(q[2] for q in b['p'][:60]))
