# Guía de uso

## La pantalla

- **Visor ámbar:** número y nombre del patch. Haga clic en el nombre para cambiarlo (12 caracteres, sin tildes). A la derecha indica si hay cambios sin guardar.
- **Lista de la izquierda:** los 99 patches. Un clic cambia de patch también en el pedal.
- **Cadena de efectos:** los bloques en el orden en que pasa la señal. Haga clic en un bloque para editarlo, use su interruptor para encenderlo y arrástrelo para moverlo.

## Editar

Cada cambio suena de inmediato, pero no queda en la memoria hasta que lo guarde. Puede mover el deslizador, usar los botones − y +, o escribir el valor. Solo se muestran los controles que aplican al tipo elegido.

- **Deshacer** y **Rehacer:** `Ctrl + Z` y `Ctrl + Y`.
- **Oír original:** alterna entre lo guardado y sus cambios.
- Si cambia de patch sin guardar, aparece un aviso con la opción de recuperar los cambios.

## Crear un patch

Pulse **Crear patch** y elija un punto de partida. Los sonidos se armaron por parámetros, no de oído, así que conviene ajustarlos con su guitarra. Nada se reemplaza hasta que guarde.

## Guardar

**Guardar** (`Ctrl + S`) le pregunta en qué número. El editor lee antes lo que había, escribe, vuelve a leer y compara. Desde el aviso final puede restaurar lo anterior.

Si el pedal no confirma la escritura, use su botón **WRITE**: lo que está oyendo ya está cargado.

## Organizar el banco

**Copiar o intercambiar** trabaja con lo guardado en el pedal, no con los cambios pendientes.

## Respaldos

- **Respaldar todo** crea un `.syx` con los 99 patches y el sistema. Si algo no se pudo leer, el nombre del archivo dice INCOMPLETO.
- **Abrir archivo .syx** muestra el contenido para que marque qué escribir. **Probar sin guardar** carga un solo patch para oírlo.
- **Exportar el patch actual** guarda solo el que está editando.

## Sistema

Estos ajustes valen para todo el pedal y se aplican al instante. Si un interruptor no obedece al patch, revise que en Sistema su función sea `PATCH SETTING`.

## Si algo falla

| Síntoma | Qué hacer |
| --- | --- |
| No se encontró el GP-10 | Revise el cable y que el pedal esté encendido. En Windows, instale el controlador de BOSS |
| Windows no dejó abrir el GP-10 | Otro programa lo ocupa. Cierre BOSS Tone Studio desde el Administrador de tareas y reinicie el pedal |
| Aparece, pero no responde | Cierre los programas de audio, apague y encienda el pedal, y conecte de nuevo |
| El navegador no dio permiso | Haga clic en el icono junto a la dirección y permita los dispositivos MIDI |

**Ver registro** muestra los detalles de la conexión. Cópielos al reportar un problema.
