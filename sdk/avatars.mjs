// Neo Avatares · Plácido Venegas. Imágenes SVG autocontenidas, sin red ni dependencias de interfaz.
import {shapes} from "./shapes.mjs";

export const chatShapes = Object.freeze(Object.keys(shapes));
const hex = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
function eyeColor(color) {
  const [r,g,b] = color.slice(1).match(/../g).map(channel => parseInt(channel,16));
  return .213*r+.715*g+.072*b > 205 ? "#181923" : "#ffffff";
}

// Ritmo visual a ojo. Solo el indicador activo mueve el cuerpo y los ojos.
function motion(state) {
  if (!["thinking","working","typing"].includes(state)) return "";
  const period = {thinking:2.45, working:1.4, typing:.76}[state];
  const spin = state === "working" ? "animation:spin 6.8s ease-in-out infinite;" : "";
  return `<style>
    .face,.body{transform-origin:50px 50px}
    .face{animation:nod ${period}s ease-in-out infinite}
    .body{${spin}}
    .eyes{transform-origin:0 0;animation:look ${period*2}s ease-in-out infinite}
    @keyframes nod{25%{transform:translateY(-6px) rotate(12deg)}68%{transform:rotate(-8deg)}}
    @keyframes spin{0%,12%,31%,100%{transform:scaleX(1)}16%,26%{transform:scaleX(.4)}21%{transform:scaleX(1)}}
    ${state==="working" ? ".screen{animation:turn 6.8s ease-in-out infinite}@keyframes turn{0%,12%,31%,100%{transform:translateX(0);opacity:1}16%{transform:translateX(16px);opacity:0}17%,25%{opacity:0}26%{transform:translateX(-22px);opacity:0}}" : ""}
    @keyframes look{0%,100%{transform:translate(0)}30%{transform:translate(-17px,-5px)}53%{transform:translate(-10px,4px)}77%,83%{transform:scaleY(1)}80%{transform:scaleY(.08)}}
  </style>`;
}
function portrait(options, grouped=false) {
  const {shape="neo",color,ink}=typeof options==="string"?{shape:options}:options;
  const key=typeof shape==="string" ? shape.replace(/^chat-/,"") : "neo";
  const item=Object.hasOwn(shapes,key) ? shapes[key] : shapes.neo;
  const fill=hex(color) ? color : item.color;
  const [x,y,k]=item.eyes;
  const tilt=key==="ficha" ? "rotate(-17) skewX(6)" : "rotate(-23)";
  const edge=grouped ? 'stroke="white" stroke-width="9" stroke-linejoin="round" paint-order="stroke fill"' : "";
  return `<g transform="translate(50 50) ${tilt} translate(-50 -50)"><g class="face"><g class="body">
    <path d="${item.path}" fill="${fill}" ${edge}/>
    <g class="screen"><g transform="translate(${x} ${y}) scale(${k})" stroke="${hex(ink)?ink:eyeColor(fill)}" stroke-linecap="round">
      <g class="eyes"><path d="M-7 -5.4v10.8" stroke-width="7"/><path d="M7 -3.8v10.6" stroke-width="5.6"/></g>
    </g></g></g></g></g>`;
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
  const animate = options.state && options.state !== "idle" && options.motion !== "never" && !preference()?.matches;
  const css = animate ? motion(options.state) : "";
  return image(css+portrait(options),css?"-4 -4 108 108":"2 2 96 96");
}

const labels = {thinking:"Pensando…", working:"Trabajando…", typing:"Escribiendo…"};

// Una sola línea por conversación. El cliente decide qué agente está activo y en qué fase.
export function mountChatActivity(line) {
  const icon = line.ownerDocument.createElement("img");
  icon.width = icon.height = 20;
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
  let current;
  function refresh() {
    if (!current) return;
    const src = chatAvatar(current);
    if (icon.getAttribute("src") !== src) icon.src = src;
  }
  const unsubscribe = watchChatMotion(refresh);
  function update(options) {
    if (!options || !Object.hasOwn(labels,options.state)) {
      current = undefined;
      line.hidden = true;
      icon.removeAttribute("src");
      caption.textContent = "";
      return;
    }
    current = {...options};
    const text = current.text ?? current.texts?.[current.state] ?? labels[current.state];
    if (caption.textContent !== text) caption.textContent = text;
    icon.width = icon.height = Number.isInteger(current.size) ? Math.min(64,Math.max(16,current.size)) : 28;
    refresh();
    line.hidden = false;
  }
  return {update, destroy() { unsubscribe(); update(); line.replaceChildren(); }};
}

export function chatGroup(members) {
  if (!Array.isArray(members) || !members.length || members.length>4) throw new RangeError("Elige de uno a cuatro avatares.");
  if (members.length===1) return image(portrait(members[0]),"2 2 96 96");
  return image(members.map((item,i)=>{
    const x=members.length===3&&i===2?13.5:i%2*45-9;
    const y=members.length===2?13.5:i<2?-9:36;
    return `<g transform="translate(${x} ${y}) scale(.73)">${portrait(item,true)}</g>`;
  }).join(""),"-11 -11 122 122");
}
