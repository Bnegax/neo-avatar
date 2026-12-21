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

Reserva elementos vacíos con los identificadores `grupo`, `actividad` y `entrada`. En el módulo de tu aplicación puedes importar el [ejemplo de equipo](sdk/example.json) o pegar la configuración que exporta el editor.

```js
import { parseChat, mountChat, mountInput } from '@bnegax/neo-components'

const equipo = parseChat({
  title: 'Equipo', layout: 'pill', state: 'idle',
  members: [
    { name: 'Nora', shape: 'ficha', color: '#ff2846' },
    { name: 'Hugo', shape: 'panal', color: '#00b99e' }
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
const input = mountInput(document.getElementById('entrada'), {
  member: equipo.members[0],
  onSend: texto => chat.play()
})
```

El ejemplo reproduce una secuencia local al enviar. En tu aplicación conecta `onSend` a tu propio servicio. Usa `chat.update({...equipo, active: 1, state: 'working'})` para reflejar el progreso real, `chat.stop()` para detenerlo y `chat.destroy()` e `input.destroy()` al desmontar la vista.

- Cabeceras de uno a cuatro miembros con `pill`, `square` o `row`. En `active`, el primer miembro es el 0.
- `chatAvatar(personaje)` devuelve una URL SVG para el atributo `src`. La política de imágenes debe admitir `data:`. Los estados son `idle`, `thinking`, `working` y `typing`. Solo se anima el indicador, respetando el movimiento reducido del sistema.
- Cada paso de `chat.play(pasos)` admite `active`, `state`, `duration` en milisegundos y `text`. Admite hasta 64 pasos. Devuelve una promesa que indica si la cola terminó. Otra reproducción o actualización la cancela.
- Para un personaje individual usa `createCharacter(json)`. `avatarConfig(personaje)` genera la configuración del avatar 3D a partir del campo `design` y el color. El chat usa siempre la silueta plana de `shape`.

## Integración web

Personaliza a Neo, pulsa **Integrar** y copia el HTML. Este ejemplo mínimo celebra una tarea al pulsar un botón.

```html
<script src="https://bnegax.github.io/neo-avatar/public/neo-avatar.js"></script>
<neo-avatar id="neo" style="width: 220px"></neo-avatar>
<button id="done">Completar tarea</button>
<script>
  const neo = document.getElementById('neo')
  neo.saludar()
  document.getElementById('done').onclick = () => neo.celebrar()
</script>
```

El atributo `config` que genera el creador contiene el diseño. Mantén ese atributo al adaptar el ejemplo. Cada instancia funciona por separado y acepta órdenes desde que se crea. Emite `neo-listo` al conectar con el motor.

En ese evento puedes ejecutar `playSequence(neo, ['saludar', {action:'mover', value:'saltar', duration:2300}, 'celebrar'])` y cancelar con `stopSequence(neo)`. Ambas funciones se importan de `@bnegax/neo-components`. Las acciones se encadenan por duración, sin esperar a una respuesta de red.

- Llama a `neo.pensar()` durante una petición y a `neo.reposo()` al terminar. Usa `neo.hablar()` durante la reproducción de voz de tu app. El componente solo anima al personaje.
- Prueba `neo.expresion('sorprendido')`, `neo.mover('voltereta')` y `neo.mirar(0.8, -0.5)`. Los ejes de la mirada van de −1 a 1. Consulta los identificadores de `faces` y `actions` en [el catálogo](public/catalog.js).
- Usa `neo.pausar()` y `neo.reproducir()` para detener y reanudar. Si el sistema prefiere reducir el movimiento, arranca en pausa.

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
