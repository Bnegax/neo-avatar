# Neo Avatares

Crea un avatar 3D en el navegador y haz que reaccione a los eventos de tu web. [Prueba la demo interactiva](https://placidovenegas.github.io/neo-avatar/demo.html).

![Neo de peluche, Dalia, Atlas, Perla y Luma](public/neo-avatares.webp)

**[Abrir Neo Avatares](https://placidovenegas.github.io/neo-avatar/)** · [Descargar ZIP](https://github.com/placidovenegas/neo-avatar/archive/refs/heads/main.zip) · [Licencia](LICENSE.txt) · [Créditos](THIRD_PARTY_NOTICES.md)

## Integración web

Personaliza a Neo, pulsa **Integrar** y copia el HTML. Este ejemplo mínimo celebra una tarea al pulsar un botón.

```html
<script src="https://placidovenegas.github.io/neo-avatar/public/neo-avatar.js"></script>
<neo-avatar id="neo" style="width: 220px"></neo-avatar>
<button id="done">Completar tarea</button>
<script>
  const neo = document.getElementById('neo')
  neo.saludar()
  document.getElementById('done').onclick = () => neo.celebrar()
</script>
```

El atributo `config` que genera el creador contiene el diseño. Mantén ese atributo al adaptar el ejemplo. Cada instancia funciona por separado y acepta órdenes desde que se crea. Emite `neo-listo` al conectar con el motor.

- Llama a `neo.pensar()` durante una petición y a `neo.reposo()` al terminar. Usa `neo.hablar()` durante la reproducción de voz de tu app. El componente solo anima al personaje.
- Prueba `neo.expresion('sorprendido')`, `neo.mover('voltereta')` y `neo.mirar(0.8, -0.5)`. Los ejes de la mirada van de −1 a 1. Consulta los identificadores de `faces` y `actions` en [el catálogo](public/catalog.js).
- Usa `neo.pausar()` y `neo.reproducir()` para detener y reanudar. Si el sistema prefiere reducir el movimiento, arranca en pausa.

Funciona en páginas y vistas web con JavaScript y WebGL. Para alojar el componente en tu servidor, sirve el proyecto público completo por HTTP o HTTPS, mantén las carpetas y apunta el script a tu copia. El componente carga `embed.html` en un iframe transparente. Si usas CSP, permite el origen del alojamiento en `script-src` y `frame-src`.

## Crea tu primer avatar

1. [Abre el creador](https://placidovenegas.github.io/neo-avatar/) en un navegador con WebGL. Para usarlo sin conexión, descomprime el ZIP y abre `index.html`.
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

© 2026 Plácido Venegas · [Neo Avatares](https://github.com/placidovenegas/neo-avatar)
