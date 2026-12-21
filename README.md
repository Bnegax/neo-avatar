# Neo Components

Crea personajes desde JSON, agrúpalos y conecta su actividad con tu aplicación. [Guía y ejemplos interactivos](https://bnegax.github.io/neo-avatar/) · [Editor de chat](https://bnegax.github.io/neo-avatar/creator.html?chat=1) · [Creador 3D](https://bnegax.github.io/neo-avatar/creator.html).

![Neo de peluche, Dalia, Atlas, Perla y Luma](public/neo-avatares.webp)

**[Abrir Neo Avatares](https://bnegax.github.io/neo-avatar/)** · [Descargar ZIP](https://github.com/Bnegax/neo-avatar/archive/refs/heads/main.zip) · [Licencia](LICENSE.txt) · [Créditos](THIRD_PARTY_NOTICES.md)

## Instalar desde GitHub

Necesitas Node.js 18 o posterior, npm y Git. El paquete se llama `@bnegax/neo-components`. Su repositorio conserva la dirección de Neo Avatares.

```sh
npm i github:Bnegax/neo-avatar
npx neo-components
```

El segundo comando sirve la guía y el creador en una dirección local. Detén el servidor con Ctrl+C. El módulo de chat se importa directamente desde tu aplicación y no necesita ese servidor.

## Conversación y personajes

La guía está disponible en español e inglés. El código de los ejemplos usa siempre identificadores ingleses. En [Chat de equipo](chat.html) puedes probar los mensajes y configurar la píldora en pestañas separadas. [Globos](globos.html) muestra cada tipo de mensaje. En [Actividad](actividad.html) puedes probar el estado de un bot o reproducir los turnos del equipo en la pestaña Secuencias.

Para mostrar solo la cabecera usa `mountChatHeader(header, config)`. Para mostrar solo el estado usa `mountChat({ activity }, config)`. La integración conjunta con `mountChat({ header, activity }, config)` sigue disponible.

Reserva elementos vacíos con los identificadores `grupo` y `actividad`. En el módulo de tu aplicación puedes importar el [ejemplo de equipo](sdk/example.json) o pegar la configuración que exporta el editor.

```js
import { parseChat, mountChat } from '@bnegax/neo-components'

const equipo = parseChat({
  title: 'Equipo', layout: 'pill', state: 'idle',
  members: [
    { name: 'Nora', shape: 'tile', color: '#ff2846' },
    { name: 'Hugo', shape: 'honeycomb', color: '#00b99e' }
  ],
  sequence: [
    { active: 0, state: 'thinking', text: 'Nora revisa la agenda…', duration: 2000 },
    { active: 1, state: 'typing', text: 'Hugo prepara la respuesta…', duration: 2400 }
  ]
})
const chat = mountChat({
  header: document.getElementById('grupo'),
  activity: document.getElementById('actividad')
}, equipo)
await chat.play()
```

El ejemplo reproduce una secuencia local. Usa `chat.update({...equipo, active: 1, state: 'working'})` para reflejar el progreso real, `chat.stop()` para detenerlo y `chat.destroy()` al desmontar la vista.

- La cabecera de `mountChat` siempre es una píldora con el título. `layout` distribuye de uno a cuatro avatares dentro de ella, solapados (`pill`), en cuadrado (`square`) o en fila (`row`). En `active`, el primer miembro es el 0.
- `chatAvatar(personaje)` devuelve una URL SVG para el atributo `src`. La política de imágenes debe admitir `data:`. Los estados son `idle`, `thinking`, `working` y `typing`. Solo se anima el indicador, respetando el movimiento reducido del sistema.
- Cada paso de `chat.play(pasos)` admite `active`, `state`, `duration` en milisegundos y `text`. Si indicas `active` y no hay un texto personalizado, la línea nombra a ese miembro. La lista admite hasta 64 pasos y se reproduce una vez. La promesa indica si la cola terminó. Otra reproducción o actualización la cancela.
- En el chat, `darkColor` sustituye a `color` cuando el contenedor usa `color-scheme: dark`. Por ejemplo, Neo usa `"darkColor": "#ffffff"` en la guía. Si omites `ink`, los ojos cambian de color para mantener el contraste.
- Para un personaje individual usa `createCharacter(json)`. `avatarConfig(personaje)` genera la configuración del avatar 3D a partir del campo `design` y el color. El chat usa siempre la silueta plana de `shape`.

## Integración web

En **Avatar 3D**, combina forma, color, material y gesto en **General**. La vista previa conserva el diseño al abrir los catálogos completos, como `avatar-formas.html`, `avatar-expresiones.html`, `avatar-disfraces.html` y `avatar-animaciones.html`. Para usarlo en tu aplicación, copia el HTML o convierte el JSON con `avatarConfig`. Sirve la distribución completa en la misma ruta relativa que el ejemplo.

```js
import { avatarConfig } from '@bnegax/neo-components'

const neo = document.querySelector('neo-avatar')
neo.configure(avatarConfig({
  name: 'Neo', color: '#ffc338',
  design: { shape: 'soft-cube', material: 'smooth', eyes: 'pill', outfit: 'musician' }
}))
neo.speed(1)
neo.repeat(true)
neo.move('robotbeat')
```

Para obtener las opciones disponibles, escucha `neo-catalog` y llama a `neo.getCatalog()`. El objeto `event.detail` incluye `shapes`, `colors`, `materials`, `eyes` (visores), `faces`, `faceGroups`, `outfits`, `moves` y `geometry`. La velocidad de los movimientos de cuerpo y los recorridos admite valores de 0,5 a 1,5. El modo de movimiento reducido comienza en pausa. Conecta `neo.play()` a una acción del usuario para activarlo.

En **Crear personaje** (`personajes.html`) puedes guardar los parámetros editables o el contorno compatible con el estudio. Las antenas requieren el formato de parámetros. Para aplicar cualquiera de los dos JSON usa `neo.setGeometry(shape)` con el objeto ya leído. El evento `neo-geometry` devuelve el contorno en `detail.outline` o un mensaje en `detail.error`.

```js
neo.setGeometry({
  version: 1, name: "Nova", color: "#8065ff", material: "smooth",
  parameters: { body: "round", width: 1.04, height: 0.92, ears: "cat", earSize: 0.85 }
})
```

Personaliza a Neo, pulsa **Integrar** y copia el HTML. Este ejemplo mínimo celebra una tarea al pulsar un botón.

```html
<script src="https://bnegax.github.io/neo-avatar/public/neo-avatar.js"></script>
<neo-avatar id="neo" style="width: 220px"></neo-avatar>
<button id="done">Completar tarea</button>
<script>
  const neo = document.getElementById('neo')
  neo.greet()
  document.getElementById('done').onclick = () => neo.celebrate()
</script>
```

El atributo `config` que genera el creador contiene el diseño. Mantén ese atributo al adaptar el ejemplo. Cada instancia funciona por separado y acepta órdenes desde que se crea. Emite `neo-ready` al conectar con el motor.

En ese evento puedes ejecutar `playSequence(neo, ['greet', {action:'move', value:'jump', duration:2300}, 'celebrate'])` y cancelar con `stopSequence(neo)`. Ambas funciones se importan de `@bnegax/neo-components`. Las acciones se encadenan por duración, sin esperar a una respuesta de red.

- Llama a `neo.think()` durante una petición y a `neo.rest()` al terminar. Usa `neo.speak()` durante la reproducción de voz de tu app. El componente solo anima al personaje.
- Usa `neo.previewExpression('happy')` para seleccionar o repetir un gesto con una transición breve de los ojos, incluso en pausa. Resérvalo para una selección explícita del usuario.
- Prueba `neo.expression('surprised')`, `neo.move('flip')` y `neo.look(0.8, -0.5)`. Los ejes de la mirada van de −1 a 1. Consulta los identificadores de `faces` y `moves` en el evento `neo-catalog`.
- Usa `neo.pause()` y `neo.play()` para detener y reanudar. Si el sistema prefiere reducir el movimiento, arranca en pausa.

Funciona en páginas y vistas web con JavaScript y WebGL. Para alojar el componente en tu servidor, sirve el proyecto público completo por HTTP o HTTPS, mantén las carpetas y apunta el script a tu copia. El componente carga `embed.html` en un iframe transparente. Si usas CSP, permite el origen del alojamiento en `script-src` y `frame-src`.

## Crea tu primer avatar

1. [Abre el creador](https://bnegax.github.io/neo-avatar/creator.html) en un navegador con WebGL. Para usarlo sin conexión, descomprime el ZIP y abre `creator.html`.
2. Elige un diseño. Bajo el avatar encontrarás las formas, los materiales y los colores. Arrástralo para ver cómo queda de perfil.
3. Prueba **Ojos**, **Gestos** y **Equipo**. En **Animar** puedes elegir un movimiento o un baile con música.
4. Usa **Guardar** para conservar el diseño en este navegador o **Descargar** para llevarte un PNG o un GIF.

Los diseños guardados se conservan en el navegador de este dispositivo. Si borras sus datos, puedes perderlos. El GIF se exporta sin sonido.

## Permisos

| Uso | Condiciones |
| --- | --- |
| Crear y compartir avatares en perfiles personales, chats o trabajos escolares sin fines comerciales | Gratis |
| Estudiar el código o modificar una copia local para uso privado no comercial | Permitido conservando los avisos de licencia |
| Usar contenido original en publicidad, encargos pagados, productos o publicaciones monetizadas | Requiere autorización previa y por escrito |
| Redistribuir el editor o alojar otra instancia | Requiere permiso fuera de los derechos de la plataforma |

Consulta la [licencia completa](LICENSE.txt). Para solicitar permiso, contacta con [Plácido Venegas](https://github.com/placidovenegas) e indica el uso previsto, el medio y la duración. Los [componentes de terceros](THIRD_PARTY_NOTICES.md) conservan sus licencias.

© 2026 Plácido Venegas · [Neo Avatares](https://github.com/Bnegax/neo-avatar)
