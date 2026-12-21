// Neo Avatares · Plácido Venegas. Imágenes SVG autocontenidas, sin red ni dependencias de interfaz.
import {shapes} from "./shapes.mjs";

import {english,internal} from "./names.mjs";
export const chatShapes = Object.freeze(Object.keys(shapes).map(key=>english("chat",key)));
const hex = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
function luminance(color) {
  const [r,g,b] = color.slice(1).match(/../g).map(channel => parseInt(channel,16));
  return .213*r+.715*g+.072*b;
}
const eyeColor = color => luminance(color)>205 ? "#181923" : "#ffffff";

// Tiempo (%), giro horizontal, mirada vertical y ladeo. El centro de los
// ojos sigue la superficie antes de que el cuerpo alcance la misma postura.
const gestures = {
  thinking: {
    seconds:5.8, blinks:[16,48,88],
    poses:[[0,0,0,0],[9,-14,17,5],[14,-14,17,5],[26,28,-30,-22],[45,28,-30,-22],
      [54,4,-33,-8],[64,-33,-18,14],[76,-33,-18,14],[90,1,1,-1],[100,0,0,0]]
  },
  working: {
    seconds:5.4, blinks:[16,41,83],
    poses:[[0,0,0,0],[6,-12,0,4],[12,-34,-10,13],[15,-34,-10,13],
      [22,8,28,-5],[29,8,28,-5],[37,28,-24,-17],[43,28,-24,-17]]
  },
  typing: {
    seconds:4.4, blinks:[49,77],
    poses:[[0,0,0,0],[10,-28,23,6],[16,-28,23,6],[28,-5,30,1],[32,-5,30,1],
      [42,29,25,-5],[48,29,25,-5],[56,-23,28,5],[60,-23,28,5],
      [70,18,24,-3],[81,26,-15,-16],[89,26,-15,-16],[100,0,0,0]]
  }
};
const round = value=>Math.round(value*100)/100;
// Inclinación (el signo elige el lado natural), impulso, duración relativa
// y altura de la mirada al salir del giro. Los cuerpos anchos se mecen y
// los ligeros se elevan más. El frente y la espalda usan un único relleno.
const movement = {
  neo:[1, 1, 1, 1], orbita:[.94, .68, 1.09, 1.16], bruma:[.84, 1.25, 1.12, .78],
  ficha:[-1.09, .69, .95, .74], destello:[1.24, 1.35, .89, .83], petalos:[-1.14, 1.15, 1.03, .86],
  pulso:[.91, 1.17, 1.06, .95], copo:[-1.17, 1.08, .96, .91], rocio:[.83, 1.1, 1.06, .86],
  pastilla:[-.62, .5, 1.1, .6], delta:[.76, .94, 1.04, 1.17], refugio:[-.83, .6, 1.08, .87],
  chispa:[-1.28, 1.38, .92, .74], panal:[.81, .75, .98, 1.07], gummy:[.94, 1.28, 1.1, .9],
  marshmallow:[-.85, 1.19, 1.13, 1.12], pentagon:[.77, .87, .94, .94], diamond:[-1.07, .89, .93, .8],
  bell:[1.25, .48, 1.12, .72], clover:[-1.02, 1.12, 1.01, .84]
};
const turnDurations={slow:2.55,normal:1.82,fast:1.12,faster:.78};
// Al coger impulso la mirada sube, cruza el perfil y vuelve baja.
// En la pirueta doble, la cara solo pasa por el frente un instante.
const singleTurn=[
  [46,36,-24,-17],[48,46,-24,-17],[50,60,-23,-16],[51.6,75,-22,-15],
  [52.6,90,-21,-14],[53.3,112,-20,-13],[54.5,-112,10,-10],
  [55.3,-90,10,-8],[56.5,-74,8,-6],[58,-57,7,-4],[60,-40,6,-2],[63,-21,5,-1]
];
const doubleTurn=[
  [45,34,-24,-17],[47,44,-24,-17],[49,59,-23,-16],[50.2,74,-22,-15],
  [51,90,-21,-14],[51.5,112,-20,-13],[52.1,-112,15,-12],
  [52.6,-85,15,-12],[53.3,-47,14,-11],[54.1,0,11,-10],
  [54.9,48,5,-8],[55.6,87,0,-6],[56,112,0,-5],[56.6,-112,8,-4],
  [57.1,-90,8,-3],[58.2,-72,7,-2],[59.6,-55,6,-1],[61.5,-37,5,0],[63.5,-20,4,0]
];
const settle=[[66,-7,3,0],[70,0,0,0],[81,0,0,0],[89,4,2,-2],[100,0,0,0]];
function motion({state,turnSpeed,turnDirection},key) {
  const {seconds:base,poses:opening,blinks}=gestures[state];
  const working=state==="working";
  const double=["neo","ficha","delta","rocio","destello","panal","chispa","clover"].includes(key);
  const poses=working ? [...opening,...(double?doubleTurn:singleTurn),...settle] : opening;
  const [lean,liftScale,pace,arc]=movement[key];
  const direction=turnDirection==="left"?-1:turnDirection==="right"?1:Math.sign(lean);
  // Solo cambia la duración del giro. Los parpadeos y las pausas conservan
  // sus tiempos, incluso en la variante más rápida.
  const duration=Object.hasOwn(turnDurations,turnSpeed)?turnDurations[turnSpeed]:turnDurations.normal;
  const extra=working?duration*pace-base*.23:0;
  const seconds=round(base+extra);
  const at=t=>round((base*t+extra*100*Math.min(1,Math.max(0,(t-43)/23)))/(base+extra));
  const square=key==="neo"||key==="ficha";
  const roundBody=key==="orbita"||key==="rocio"||key==="delta";
  const tile=["refugio","panal","marshmallow","pentagon"].includes(key);
  const radius=({orbita:36,delta:30,destello:35,chispa:29,bell:29,diamond:32,copo:32,rocio:35,pastilla:40})[key]??35;
  const narrow=["destello","diamond","chispa","pulso","petalos","copo","clover","bell"].includes(key);
  const depth=key==="neo" ? .72 : key==="ficha" ? .65 : roundBody ? 1 : tile ? .63 : .84;
  const faceOffset=34*depth-1.5;
  const vertical=key==="pastilla"?21:key==="destello"?18:narrow?23:key==="delta"?20:32;
  const gaze=[[],[]],body=[];
  const halfGap=8.6*shapes[key].eyes[2];
  const separation=Math.asin(halfGap/radius);
  for(const [time,horizontal,verticalAngle,bankAngle] of poses) {
    const yaw=horizontal*direction;
    const pitch=verticalAngle*(working ? arc : 1);
    const roll=round(bankAngle*Math.abs(lean)*direction);
    const a=yaw*Math.PI/180, b=pitch*Math.PI/180;
    const side=Math.sin(a), face=Math.max(0,Math.cos(a)), down=Math.sin(b);
    const transit=working && time>43 && time<66;
    const easing=transit?"linear":time===43?"cubic-bezier(.38,0,.71,.56)":null;
    const timing=easing?`animation-timing-function:${easing}`:"";
    const thickness=face===0?depth:round(Math.hypot(face,depth*side)+(square ? .24 : 0)*Math.abs(side)*face);
    const pitchScale=round(1-(roundBody?0:.18)*down*down);
    // Al girar un cuerpo cuadrado se ve más lateral y menos frente.
    // La mirada sigue el frente hasta el canto sin adelgazar el cuerpo.
    const skew=round(square?side*face*Math.max(-12,Math.min(26,-64*down)):tile?11*side*face:0);
    const reach=1-(narrow ? .49 : .12)*face*face;
    const x=radius*side*Math.cos(b)*reach;
    const y=square ? 3+down*12 : (key==="rocio"?6:3)+vertical*down;
    const slope=key==="delta"?32:key==="rocio"?5:key==="orbita"?17:10;
    const tilt=square?0:round(-side*slope*(key==="delta"?1.1:Math.abs(down)*1.8+.28));
    const bank=square?0:round(-side*down*(key==="delta"?14:8));
    const width=face*(1+.12*side*side);
    const blend=Math.min(1,Math.max(0,(Math.abs(yaw)-35)/34));
    const taper=key==="delta" ? 1+.29*down : roundBody ? .94 : 1;
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1;
      const longitude=a+sign*separation;
      const normal=Math.max(0,Math.cos(longitude));
      // Sobre una superficie curva cada ojo llega a su propio horizonte.
      // El meridiano de Delta se estrecha hacia la punta.
      const rim=radius*Math.sin(longitude)*Math.cos(b)*taper;
      const tangent=x+sign*halfGap*width;
      const cx=round(square ? (faceOffset*side+sign*halfGap*face)/thickness : tangent+(rim-tangent)*blend);
      const cy=round(y+(square?0:sign*halfGap*width*side*.17));
      const sx=round(square ? face/thickness : width*(1-blend)+normal**.72*blend);
      const sy=round(square ? 1 : Math.cos(b)*(key==="delta"?1-.2*Math.abs(side):1));
      gaze[i].push(`${at(time)}%{transform:translate(${cx}px,${cy}px) rotate(${tilt}deg) skewX(${bank}deg) scale(${sx},${sy});${timing}}`);
    }
    const lag=time===0||time===100||(working&&time>=43&&time<=66)?0:1.5;
    const rise=round((roundBody?1.5:3)*down*liftScale);
    body.push(`${at(time+lag)}%{transform:translateY(${rise}px) rotate(${roll}deg) skewY(${skew}deg) scale(${thickness},${pitchScale});${timing}}`);
  }
  // El cierre es breve y simultáneo. Al abrir recuperan algo de altura
  // antes de asentarse. El cuerpo toma impulso antes de cruzar el perfil.
  const lids=blinks.map(t=>`
    ${at(t-2)}%,${at(t+2.7)}%{transform:scaleY(1)}
    ${at(t-.4)}%,${at(t+.4)}%{transform:scaleY(.13)}
    ${at(t+2)}%{transform:scaleY(1.05)}`).join("");
  const lift=working?`
    ${at(38)}%,${at(71)}%{transform:none}
    ${at(43)}%{transform:translateY(${liftScale}px)}
    ${at(51)}%{transform:translateY(${round(-2*liftScale)}px)}
    ${at(59)}%{transform:translateY(${round(1.4*liftScale)}px)}
    ${at(66)}%{transform:translateY(-.5px)}`:`
    0%,100%{transform:none}
    33%{transform:translateY(-2px)}
    69%{transform:translateY(1px)}`;
  return `<style>
    .face,.body{transform-origin:50% 50%}
    .body{animation:lift ${seconds}s ease-in-out infinite}
    .face{animation:pose ${seconds}s ease-in-out infinite}
    .eyes{animation:lookLeft ${seconds}s ease-in-out infinite}
    .eyes+.eyes{animation-name:lookRight}
    .eyes>g{animation:blink ${seconds}s ease-in-out infinite}
    @keyframes pose{${body.join("")}}
    @keyframes lookLeft{${gaze[0].join("")}}
    @keyframes lookRight{${gaze[1].join("")}}
    @keyframes blink{${lids}}
    @keyframes lift{${lift}}
  </style>`;
}
// Las imágenes de grupo se usan como <img>. Solo se incrustan miniaturas
// locales, sin referencias externas ni marcado SVG proporcionado por el cliente.
export function validatePhoto(value){
  if(typeof value!=="string" || value.length>24576 || !/^data:image\/(?:png|jpeg|webp);base64,(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$/.test(value) || value.endsWith(",")){
    throw Error("Usa una miniatura PNG, JPEG o WebP en base64 de hasta 24 576 caracteres.")
  }
  return value
}
function portrait(options, moving=false, index=0, position="", behind="") {
  const {shape="neo",color,darkColor,ink,photo}=typeof options==="string"?{shape:options}:options;
  const requested=typeof shape==="string" ? internal("chat",shape.replace(/^chat-/,"")) : "neo";
  const key=Object.hasOwn(shapes,requested)?requested:"neo";
  const item=shapes[key];
  const fill=hex(color) ? color : item.color;
  const [x,y,k]=item.eyes;
  const tilt=key==="ficha" ? "rotate(-17) skewX(6)" : "rotate(-23)";
  const pose=moving||photo!=null ? "" : `translate(50 50) ${tilt} translate(-50 -50)`;
  const outline=photo!=null?"M15 50a35 35 0 1 0 70 0a35 35 0 1 0 -70 0Z":item.path;
  // Recortamos las capas anteriores. El espacio entre siluetas deja ver el fondo real.
  const layers=behind ? `<mask id="gap${index}">
    <rect x="-10%" y="-10%" width="120%" height="120%" fill="white"/>
    <g transform="${position}"><path transform="${pose}" d="${outline}" fill="black" stroke="black" stroke-width="11" stroke-linejoin="round"/></g>
  </mask><g mask="url(#gap${index})">${behind}</g>` : "";
  if(photo!=null)return `${layers}<g id="bot${index}" class="face" transform="${position}">
    <clipPath id="photo${index}"><path d="${outline}"/></clipPath>
    <image href="${validatePhoto(photo)}" x="15" y="15" width="70" height="70" preserveAspectRatio="xMidYMid slice" clip-path="url(#photo${index})"/>
  </g>`;
  // El SVG hereda el esquema de color del contenedor sin reiniciar la animación.
  const theme=hex(darkColor) ? `<style>@media (prefers-color-scheme:dark){
    #bot${index} .body{fill:${darkColor}}
    #bot${index} .ink{stroke:${hex(ink)?ink:eyeColor(darkColor)}}
  }</style>` : "";
  const css=moving ? motion(options,key) : "";
  const pill='<path d="M0 -6.3v12.6" stroke-width="7.8"/>';
  const eyes=moving
    ? `<g class="eyes"><g><g transform="scale(${k})">${pill}</g></g></g>`.repeat(2)
    : `<g transform="scale(${k})"><path d="M-8.6 -6.3v12.6 M8.6 -6.3v12.6" stroke-width="7.8"/></g>`;
  return `${css}${layers}${theme}<g id="bot${index}" class="face" transform="${position}"><g class="body" transform="${pose}" fill="${fill}">
    <path ${moving?'id="outline"':""} d="${item.path}"/>
    ${moving?'<clipPath id="silhouette"><use href="#outline"/></clipPath>':""}
    <g class="screen" ${moving?'clip-path="url(#silhouette)"':""}>
      <g class="ink" transform="translate(${moving?50:x} ${y})" stroke="${hex(ink)?ink:eyeColor(fill)}" stroke-linecap="round">
      ${eyes}
    </g></g></g></g>`;
}
const image=(content,box)=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${content}</svg>`);

// El documento interno de una imagen SVG puede tener preferencias distintas de la ventana.
const preference = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
export function watchChatMotion(refresh) {
  const media = preference();
  media?.addEventListener("change", refresh);
  return () => media?.removeEventListener("change", refresh);
}

export function chatAvatar(options={}) {
  return avatarImage(options);
}

function canMove(options, preview) {
  return options.motion !== "never" && (preview || !preference()?.matches);
}
function avatarImage(options, preview=false) {
  const animate = options.photo==null && options.state && options.state !== "idle" && canMove(options,preview);
  if(!animate || !Object.hasOwn(gestures,options.state))return image(portrait(options),"2 2 96 96");
  // La base de la campana necesita más margen al inclinarse.
  const box=options.shape==="bell" || options.shape==="chat-bell" ? "-7 -7 114 114" : "-4 -4 108 108";
  return image(portrait(options,true),box);
}

const labels = {thinking:"Pensando…", working:"Trabajando…", typing:"Escribiendo…"};

export const DEFAULT_ACTIVITY_SIZE = 29;

// Una sola línea por conversación. El cliente decide qué agente está activo y en qué fase.
export function mountChatActivity(line) {
  const icon = line.ownerDocument.createElement("img");
  icon.width = icon.height = DEFAULT_ACTIVITY_SIZE;
  icon.alt = "";
  const caption = line.ownerDocument.createElement("span");
  const row = line.ownerDocument.createElement("span");
  row.style.cssText = "display:flex;align-items:center;gap:.55em;min-width:0;line-height:1.45;font-size:14px;font-weight:500;letter-spacing:-.01em";
  caption.style.cssText = "min-width:0;overflow-wrap:anywhere";
  icon.style.cssText = "display:block;flex:none;object-fit:contain";
  row.append(icon,caption);
  line.setAttribute("role","status");
  line.hidden = true;
  line.replaceChildren(row);
  let current, arrival, shine, preview=false;
  const contrast=line.ownerDocument.defaultView?.matchMedia?.("(forced-colors: active)");
  const plainCaption=caption.style.cssText;
  function shimmer(on){
    if(!on || contrast?.matches){
      shine?.cancel();
      shine=undefined;
      caption.style.cssText=plainCaption;
      return;
    }
    if(shine || !caption.animate || !globalThis.CSS?.supports("background-clip","text") ||
       !CSS.supports("color","light-dark(black,white)") || !CSS.supports("-webkit-text-fill-color","transparent"))return;
    // El barrido solo ilumina las letras y mantiene el color heredado en los extremos.
    caption.style.cssText=plainCaption+";background-image:linear-gradient(105deg,currentColor 36%,light-dark(#171b36,#fff) 50%,currentColor 64%);background-size:230% 100%;background-clip:text;-webkit-text-fill-color:transparent";
    shine=caption.animate([{backgroundPosition:"100% 0",offset:0},{backgroundPosition:"0% 0",offset:.85},{backgroundPosition:"0% 0",offset:1}],
      {duration:2300,easing:"ease-in-out",iterations:Infinity,direction:"alternate"});
  }
  function refresh() {
    if (!current) return;
    const moving=canMove(current,preview);
    if(!moving)arrival?.cancel();
    shimmer(moving && current.shimmer!==false);
    const src = avatarImage(current,preview);
    if (icon.getAttribute("src") !== src) icon.src = src;
  }
  const unsubscribe = watchChatMotion(refresh);
  contrast?.addEventListener("change",refresh);
  function update(options) {
    if (!options || !Object.hasOwn(labels,options.state)) {
      arrival?.cancel();
      shimmer(false);
      current = undefined;
      line.hidden = true;
      icon.removeAttribute("src");
      caption.textContent = "";
      return;
    }
    const changed=current && (current.name!==options.name || current.shape!==options.shape || current.color!==options.color);
    current = {...options};
    const text = current.text ?? current.texts?.[current.state] ?? labels[current.state];
    if (caption.textContent !== text) caption.textContent = text;
    icon.width = icon.height = Number.isInteger(current.size) ? Math.min(64,Math.max(16,current.size)) : DEFAULT_ACTIVITY_SIZE;
    refresh();
    line.hidden = false;
    if(changed && canMove(current,preview)){
      arrival?.cancel();
      arrival=icon.animate?.([
        {transform:"translateY(1px) scale(1.02,.92)"},
        {transform:"translateY(-1px) scale(.99,1.02)",offset:.55},
        {transform:"none"}
      ],{duration:420,easing:"ease-in-out"});
    }
  }
  // La prueba se activa en esta instancia y nunca se importa del JSON del equipo.
  function previewMotion(enabled) {
    preview = enabled === true;
    refresh();
  }
  return {update, previewMotion, destroy() { unsubscribe(); contrast?.removeEventListener("change",refresh); update(); line.replaceChildren(); }};
}

export function chatGroup(members,layout="square") {
  if (!Array.isArray(members) || !members.length || members.length>4) throw new RangeError("Elige de uno a cuatro avatares.");
  if(layout!=="square" && layout!=="pill") throw new RangeError("Elige square o pill para el grupo.");
  if (members.length===1) return image(portrait(members[0]),"2 2 96 96");
  const pill=layout==="pill";
  const step=50;
  // La izquierda queda delante de su vecina para no tapar los ojos inclinados.
  const order=pill ? members.map((_,i)=>i).reverse() : [[1,0],[1,0,2],[1,0,3,2]][members.length-2];
  let layers="";
  for(const i of order){
    const x=members.length===3&&i===2?13.5:i%2*45-9;
    const y=members.length===2?13.5:i<2?-9:36;
    const position=pill ? `translate(${i*step} 0)` : `translate(${x} ${y}) scale(.73)`;
    layers=portrait(members[i],false,i,position,layers);
  }
  return image(layers,pill ? `0 0 ${100+step*(members.length-1)} 100` : "-11 -11 122 122");
}
