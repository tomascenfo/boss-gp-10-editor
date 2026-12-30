# Cómo está hecho

## Desarrollo con Claude Opus 5.6

El proyecto se hizo conversando con Claude Opus 5.6, de Anthropic, en diciembre de 2026:

1. **Investigación.** Claude revisó si era viable: protocolo MIDI publicado, soporte de los navegadores y proyectos existentes.
2. **Construcción.** Escribió el protocolo, la interfaz y un pedal virtual para el modo de demostración.
3. **Pruebas.** Claude comprobó los mensajes y recorrió la interfaz sin pedal. Tomás de Camino Beck lo probó con su GP-10.
4. **Diseño.** Tomás pidió el aspecto del equipo; los colores del visor salieron de una foto suya.

## Comunicación con el pedal

El editor usa la [Web MIDI API](https://developer.mozilla.org/docs/Web/API/Web_MIDI_API) con mensajes de sistema exclusivo (SysEx) de Roland:

| Mensaje | Uso | Formato |
| --- | --- | --- |
| RQ1 (`11`) | Pedir datos | `F0 41 10 00 00 00 05 11` dirección, tamaño, suma, `F7` |
| DT1 (`12`) | Escribir datos | `F0 41 10 00 00 00 05 12` dirección, datos, suma, `F7` |

La suma de verificación es `(128 − (suma de dirección y datos) mod 128) mod 128`. Las direcciones tienen cuatro bytes de 7 bits.

| Dirección | Contenido |
| --- | --- |
| `00 00 00 00` | Número de patch activo |
| `10 00 00 00` | Sistema |
| `20 00 00 00` | Patch en edición |
| `20 04 00 00` a `23 0C 00 00` | Patches 1 a 99 |

Los valores que no caben en 7 bits se envían en grupos de 4 bits, del más al menos significativo.

La opción «Reflejar aquí lo que mueva en el pedal» usa la dirección `7F 00 00 01`, que no figura en el documento de Roland. Viene apagada.

## Protección de los datos

- Se valida que cada valor esté en rango antes de escribir un patch completo.
- Antes de reemplazar un patch al guardar, copiar o intercambiar, se lee el anterior para poder restaurarlo.
- Después de escribir en memoria se vuelve a leer y se compara. Si no coincide, se avisa.

## Código

- `src/core.js`: protocolo, lectura y escritura, archivos `.syx`, plantillas y pedal virtual. No depende de la interfaz.
- `src/app.js`: interfaz, en JavaScript sin bibliotecas.
- `src/style.css`: aspecto.
- `src/data.json`: 701 parámetros con dirección, rango, texto y condición de visibilidad.
- `tools/construir.py`: une todo en `index.html`.
- `tools/generar_datos.py`: regenera `data.json` a partir del mapa de K-Zipo/gp10-web-editor, que no se incluye aquí.

## Pruebas

```bash
node tests/protocolo.test.js
pip install playwright && playwright install chromium
python3 tests/interfaz.py
```

Ambas usan el pedal virtual. No sustituyen una prueba con el equipo real.
