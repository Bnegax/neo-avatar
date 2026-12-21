export {chatAvatar, chatGroup, chatShapes, mountChatActivity, watchChatMotion} from "./avatars.mjs";
import {chatAvatar, chatGroup, chatShapes, mountChatActivity, validatePhoto, DEFAULT_ACTIVITY_SIZE} from "./avatars.mjs";
import {shapes} from "./shapes.mjs";

import {english,internal,fields} from "./names.mjs";
function read(input) {
  if(typeof input === "string"){
    if(input.length > 32768) throw Error("El JSON supera los 32 768 caracteres.");
    try { input = JSON.parse(input); } catch { throw Error("JSON incorrecto. Revisa las comillas y las comas."); }
  }
  if(!input || typeof input !== "object" || Array.isArray(input)) throw Error("Se esperaba un objeto JSON.");
  return input;
}
function string(value, label, max=40) {
  if(typeof value !== "string" || !value.trim() || value.length > max) throw Error(label+" debe tener entre 1 y "+max+" caracteres.");
  return value.trim();
}
function color(value) {
  if(typeof value !== "string" || !/^#[a-f0-9]{6}$/i.test(value)) throw Error("Usa un color hexadecimal como #ff2846.");
  return value;
}
function choice(value, options, label) {
  if(!options.includes(value)) throw Error(label+" debe ser uno de estos valores: "+options.join(", ")+".");
  return value;
}

export function createCharacter(input) {
  const data = read(input);
  const shape = choice(english("chat",data.shape ?? "neo"),chatShapes,"La forma");
  const character = {name:string(data.name,"El nombre",32),shape,color:color(data.color ?? shapes[internal("chat",shape)].color)};
  if(data.photo!=null)character.photo=validatePhoto(data.photo);
  if(data.darkColor != null) character.darkColor = color(data.darkColor);
  if(data.ink != null) character.ink = color(data.ink);
  if(data.design != null){
    const design = read(data.design);
    const keys = [...Object.keys(fields),...Object.values(fields)];
    character.design = {};
    for(const key of keys) {
      if(Object.hasOwn(design,key)){
        if(typeof design[key] !== "string" || design[key].length > 500) throw Error("Valor de diseño incorrecto en "+key+".");
        character.design[key] = design[key];
      }
    }
  }
  return character;
}

export function avatarConfig(input) {
  const {design,color} = createCharacter(input);
  return new URLSearchParams({...design,color}).toString();
}

function turnOptions(data){
  const options={};
  if(data.turnSpeed!==undefined)options.turnSpeed=choice(data.turnSpeed,["slow","normal","fast","faster"],"La velocidad de giro");
  if(data.turnDirection!==undefined)options.turnDirection=choice(data.turnDirection,["auto","left","right"],"El sentido del giro");
  return options;
}
export function parseChat(input) {
  return readChat(input,DEFAULT_ACTIVITY_SIZE);
}
function readChat(input,defaultSize) {
  const data = read(input);
  if(data.version != null && data.version !== 1) throw Error("Versión de personaje no compatible.");
  const source = data.members === undefined ? [data] : data.members;
  if(!Array.isArray(source) || source.length<1 || source.length>4) throw Error("Incluye de uno a cuatro personajes.");
  const members = source.map(createCharacter);
  const active = data.active ?? 0, size = data.size ?? defaultSize;
  if(!Number.isInteger(active) || !members[active]) throw Error("El bot activo no pertenece al grupo.");
  if(!Number.isInteger(size) || size<16 || size>64) throw Error("El tamaño debe ser un entero de 16 a 64 px.");
  const texts = {};
  const sequence = data.sequence === undefined ? [] : validateSteps(data.sequence,members.length);
  if(data.texts != null){
    const supplied = read(data.texts);
    for(const key of ["thinking","working","typing"]) {
      if(Object.hasOwn(supplied,key)) texts[key]=string(supplied[key],"El texto de actividad",180);
    }
  }
  if(data.shimmer!==undefined && typeof data.shimmer!=="boolean")throw Error("El brillo debe ser true o false.");
  return {version:1, title:string(data.title ?? (members.length===1 ? members[0].name : "Mi equipo"),"El título"),
    turnSpeed:"normal",turnDirection:"auto",...turnOptions(data),shimmer:data.shimmer??true,
    members, active, size, texts, sequence,
    layout:choice(data.layout ?? "pill",["pill","square","row"],"La cabecera"),
    motion:choice(data.motion ?? "auto",["auto","never"],"El movimiento"),
    state:choice(data.state ?? "working",["idle","thinking","working","typing"],"El estado")};
}

// La cabecera es estática y no necesita suscribirse a las preferencias de movimiento.
function headerRenderer(header) {
  const doc = header.ownerDocument;
  let previous;
  function render({layout,members,title,size}) {
    const key = JSON.stringify([layout,title,size,members]);
    if(previous !== key) {
      const group = doc.createElement("span");
      group.style.cssText="display:inline-flex;align-items:center;gap:7px;max-width:100%;font-size:13px;font-weight:600;line-height:1.35;vertical-align:middle";
      // La píldora es la cabecera. layout solo distribuye las imágenes en su interior.
      group.style.cssText+=";box-sizing:border-box;padding:3px 12px 3px 8px;border:1px solid var(--neo-border,#80869a35);background:var(--neo-surface,transparent);border-radius:999px;box-shadow:0 2px 6px #10162c0a";
      const photos = doc.createElement("span");
      photos.style.cssText="display:flex;align-items:center;flex:0 1 auto;min-width:0;max-width:68%";
      const square = layout==="square" && members.length>1;
      const height=Math.max(16,Math.round(size*.72));
      const frame=height+6;
      photos.style.cssText+=";height:"+frame+"px";
      const urls = layout==="row" ? members.map(m=>chatAvatar(m)) : [chatGroup(members,layout)];
      urls.forEach((url,i)=>{
        const img=doc.createElement("img");
        img.alt="";
        img.height=square?frame:height;
        img.src=url;
        img.style.cssText="display:block;flex:0 1 auto;min-width:0;width:auto;height:"+img.height+"px;object-fit:contain";
        if(i) img.style.marginInlineStart="2px";
        photos.append(img);
      });
      const label=doc.createElement("span");
      label.style.cssText="min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      label.title=title;
      label.textContent=title;
      group.append(photos,label);
      group.title=members.map(member=>member.name).join(", ");
      header.replaceChildren(group);
      previous = key;
    }
  }
  return render;
}

export function mountChatHeader(header,input) {
  const render=headerRenderer(header);
  const update=value=>render(readChat(value,28));
  update(input);
  return {update,destroy:()=>header.replaceChildren()};
}

export function mountChat({header,activity},input) {
  let config=parseChat(input);
  const renderHeader=header&&headerRenderer(header);
  const line=mountChatActivity(activity);
  function update(data,individual=false) {
    renderHeader?.(data);
    const {members,active,state,texts,motion,size,turnSpeed,turnDirection,shimmer}=data;
    const verbs = {thinking:"pensando",working:"trabajando",typing:"escribiendo"};
    const names = individual ? [members[active].name] : members.map(m=>m.name);
    const who = names.length===1 ? names[0]+" está" : names.slice(0,-1).join(", ")+" y "+names.at(-1)+" están";
    line.update({...members[active],state,motion,size,turnSpeed,turnDirection,shimmer,text:texts[state] ?? who+" "+verbs[state]+"…"});
  }
  try { update(config); } catch(e) { line.destroy(); throw e; }
  const queue=timeline();
  function show(next){
    const parsed=parseChat(next);
    queue.cancel();
    config=parsed;
    update(parsed);
  }
  function play(steps=config.sequence){
    const sequence=validateSteps(steps,config.members.length);
    if(!sequence.length)throw Error("Añade al menos un paso.");
    return queue.start(sequence,step=>{
      const {state,active=config.active,text}=step;
      update({...config,...turnOptions(step),state,active,texts:text?{...config.texts,[state]:text}:config.texts},step.active!==undefined);
    },()=>line.update());
  }
  return {update:show,play,previewMotion:line.previewMotion,stop:()=>{queue.cancel();line.update();},destroy(){queue.cancel();line.destroy();header?.replaceChildren();}};
}
// Tiempos de ejemplo elegidos para leer una frase breve. Cada paso admite su propia duración en ms.
function duration(ms=2200){
  if(!Number.isInteger(ms) || ms<100 || ms>120000)throw Error("Cada paso debe durar entre 100 y 120000 ms.");
  return ms;
}
function validateSteps(input,count){
  if(!Array.isArray(input) || input.length>64)throw Error("La secuencia admite hasta 64 pasos.");
  return input.map(value=>{
    const step=typeof value==="string"?{state:value}:read(value);
    const item={state:choice(step.state,["thinking","working","typing","idle"],"La acción"),duration:duration(step.duration),...turnOptions(step)};
    if(step.active!==undefined){
      if(!Number.isInteger(step.active)||step.active<0||step.active>=count)throw Error("Revisa el bot de cada paso.");
      item.active=step.active;
    }
    if(step.text!=null)item.text=string(step.text,"La frase de cada paso",180);
    return item;
  });
}
function timeline(){
  let cancel=()=>{};
  return {
    cancel(){cancel();},
    start(steps,draw,finish){
      cancel();
      return new Promise((resolve,reject)=>{
        let timer, i=0;
        cancel=()=>{clearTimeout(timer);cancel=()=>{};resolve(false);};
        function next(){
          try{
            if(i===steps.length){cancel=()=>{};finish();resolve(true);return;}
            const step=steps[i++];
            draw(step);
            timer=setTimeout(next,step.duration);
          }catch(error){clearTimeout(timer);reject(error);}
        }
        next();
      });
    }
  };
}

const queues=new WeakMap();
const actions={greet:"saludar",think:"pensar",speak:"hablar",celebrate:"celebrar",move:"mover",expression:"expresion",rest:"reposo"};
function perform(avatar,{action,value}){
  const method=actions[action];
  if(typeof avatar[action]==="function")avatar[action](english(method,value));
  else avatar[method](internal(method,value));
}
export function playSequence(avatar,steps){
  if(!Array.isArray(steps)||!steps.length||steps.length>64)throw Error("Indica de 1 a 64 acciones.");
  const validated=steps.map(raw=>{
    const step=typeof raw==="string"?{action:raw}:read(raw);
    const action=Object.keys(actions).find(id=>id===step.action || actions[id]===step.action);
    if(!action)throw Error("La acción no existe.");
    if(["move","expression"].includes(action))string(step.value,"El identificador");
    return {action,value:step.value,duration:duration(step.duration ?? (action==="greet"?3200:2200))};
  });
  const queue=queues.get(avatar) ?? timeline();
  queues.set(avatar,queue);
  const media=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  const stop=()=>stopSequence(avatar);
  if(media?.matches){stop();return Promise.resolve(false);}
  media?.addEventListener("change",stop);
  return queue.start(validated,step=>perform(avatar,step),()=>perform(avatar,{action:"rest"}))
    .finally(()=>media?.removeEventListener("change",stop));
}
export function stopSequence(avatar){
  queues.get(avatar)?.cancel();
  queues.delete(avatar);
  perform(avatar,{action:"rest"});
}

export function mountInput(container,{member,placeholder="Escribe un mensaje…",onSend}){
  if(typeof onSend!=="function")throw Error("Indica la función onSend del formulario.");
  const doc=container.ownerDocument,form=doc.createElement("form"),field=doc.createElement("input");
  const img=doc.createElement("img"),button=doc.createElement("button");
  form.style.cssText="display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border:1px solid var(--neo-border,#8886);background:var(--neo-surface,transparent);border-radius:26px";
  field.style.cssText="flex:1;min-width:0;font:inherit;background:transparent;color:inherit;border:0;padding:5px";
  field.placeholder=placeholder;field.setAttribute("aria-label",placeholder);
  button.type="submit";button.textContent="↑";button.setAttribute("aria-label","Enviar");
  button.style.cssText="width:34px;height:34px;border-radius:50%;border:0;background:var(--neo-accent,#292b35);color:white;cursor:pointer;font:22px system-ui";
  img.alt="";img.width=img.height=28;
  function update(data){img.src=chatAvatar(createCharacter(data));}
  update(member);
  form.onsubmit=event=>{
    event.preventDefault();
    const text=field.value.trim();
    if(text){onSend(text);field.value="";field.focus();}
  };
  form.append(img,field,button);
  container.replaceChildren(form);
  return {update,destroy(){form.onsubmit=null;form.remove();}};
}
