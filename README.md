# Editor web para el BOSS GP-10

Editor de patches y de sistema para el **BOSS GP-10 Guitar Processor** que corre en el navegador. Es una sola página: no necesita BOSS Tone Studio ni instala programas.

**[Abrir el editor](https://tomascenfo.github.io/boss-gp-10-editor/)**

O simplemente descarga `index.html` y ábrelo en tu browser

![Pantalla principal del editor](editor.png)

*Unofficial web-based patch and system editor for the BOSS GP-10, using the Web MIDI API. The interface is in Spanish.*

## Por qué existe

BOSS Tone Studio para el GP-10 se congela en Windows 11 en el equipo del autor, y crear patches desde los menús del pedal es lento. Este editor cubre ese trabajo: editar, organizar y respaldar. No es una interfaz de audio.

## Qué hace

- Edita todos los bloques del patch: modelado, afinación, amplificador, FX, wah, chorus, delay, reverb, ecualizador, supresor de ruido, pedales y asignaciones.
- Reordena la cadena de efectos arrastrando los bloques.
- Crea patches desde 12 puntos de partida.
- Busca, renombra, copia e intercambia los 99 patches.
- Edita los ajustes del sistema, la pastilla GK y la conversión de guitarra a MIDI.
- Respalda los 99 patches y el sistema en un archivo `.syx`, y restaura solo lo que usted elija.
- Deshace cambios y permite comparar con el sonido original.
- Incluye un modo de demostración para probarlo sin pedal.

## Requisitos

- Un BOSS GP-10 conectado por USB.
- Google Chrome o Microsoft Edge en una computadora. Safari no incluye Web MIDI, y en iPhone y iPad no funciona.
- En Windows, el [controlador del GP-10](https://www.boss.info/global/support/by_product/gp-10/updates_drivers/) de BOSS. Es lo único que se instala.

## Cómo empezar

1. Conecte el GP-10 por USB y enciéndalo.
2. Cierre BOSS Tone Studio. Si está congelado, ciérrelo desde el Administrador de tareas.
3. Abra el [editor](https://tomascenfo.github.io/boss-gp-10-editor/), pulse **Conectar el GP-10** y acepte el permiso MIDI.
4. En **Respaldos**, pulse **Respaldar todo** antes de guardar por primera vez.

También puede descargar `index.html` y abrirlo sin conexión a internet. La [guía de uso](docs/guia-de-uso.md) explica cada función y qué hacer si algo falla.

## Privacidad

La página habla directamente con el pedal desde su navegador. No envía patches ni datos a ningún servidor.

## Estado y límites

- El autor lo usa con un GP-10 real en Windows 11. No se ha probado en otros sistemas.
- Después de guardar, el editor vuelve a leer el patch y avisa si no coincide. Aun así, haga un respaldo antes: guardar reemplaza lo que había.
- En Asignaciones, el destino aparece como número, porque no encontramos documentado a qué parámetro corresponde cada uno.
- No importa archivos `.tsl` de BOSS Tone Central.

## Cómo se desarrolló

El editor fue desarrollado con **Claude Opus 5.6**, el modelo de inteligencia artificial de Anthropic, a partir de una conversación en español. Tomás de Camino Beck planteó la necesidad, definió qué debía hacer, lo probó con su pedal y dirigió el diseño visual con una foto del equipo. Claude investigó el protocolo, escribió el código, las pruebas y esta documentación.

Más detalles en [Cómo está hecho](docs/como-esta-hecho.md).

## Estructura

| Ruta | Contenido |
| --- | --- |
| `index.html` | El editor completo, listo para usar. Se genera; no lo edite a mano |
| `src/` | Código fuente: protocolo, interfaz, estilos y tabla de parámetros |
| `tools/` | Scripts que generan la página y la tabla |
| `tests/` | Pruebas del protocolo y de la interfaz |
| `docs/` | Guía de uso y notas técnicas |

Para modificarlo, edite `src/` y ejecute:

```bash
python3 tools/construir.py
node tests/protocolo.test.js
```

## Créditos y licencia

- Protocolo: [GP-10 MIDI Implementation](https://static.roland.com/assets/media/pdf/GP-10_MIDI_Imple_e02_W.pdf), publicado por Roland.
- Tabla de parámetros (`src/data.json`): direcciones, rangos y valores tomados de la transcripción de ese documento hecha en [K-Zipo/gp10-web-editor](https://github.com/K-Zipo/gp10-web-editor), con nombres en español y agrupación propios. Ese proyecto no declara una licencia.
- El resto del código se escribió para este proyecto.

Este repositorio todavía no declara una licencia.

BOSS, Roland y GP-10 son marcas de Roland Corporation. Este proyecto es independiente: no está afiliado a Roland ni cuenta con su respaldo. Úselo bajo su propia responsabilidad.
