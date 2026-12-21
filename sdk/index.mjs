export * from "./avatars.mjs";
import {chatAvatar, chatGroup, chatShapes, mountChatActivity} from "./avatars.mjs";
import {shapes} from "./shapes.mjs";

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
  const shape = choice(data.shape ?? "neo",chatShapes,"La forma");
  const character = {name:string(data.name,"El nombre",32),shape,color:color(data.color ?? shapes[shape].color)};
  if(data.ink != null) character.ink = color(data.ink);
  if(data.design != null){
    const design = read(data.design);
    const keys = ["forma","acabado","expresion","complementos","cara","pintura","filo","reflejo","apoyo","cielo"];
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

export function parseChat(input) {
  const data = read(input);
  if(data.version != null && data.version !== 1) throw Error("Versión de personaje no compatible.");
  const source = data.members === undefined ? [data] : data.members;
  if(!Array.isArray(source) || source.length<1 || source.length>4) throw Error("Incluye de uno a cuatro personajes.");
  const members = source.map(createCharacter);
  const active = data.active ?? 0, size = data.size ?? 28;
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
  return {version:1, title:string(data.title ?? (members.length===1 ? members[0].name : "Mi equipo"),"El título"),
    members, active, size, texts, sequence,
    layout:choice(data.layout ?? "pill",["pill","square","row"],"La cabecera"),
    motion:choice(data.motion ?? "auto",["auto","never"],"El movimiento"),
    state:choice(data.state ?? "working",["idle","thinking","working","typing"],"El estado")};
}

// Solo el indicador está suscrito a la preferencia del sistema. El historial y la cabecera son imágenes fijas.
export function mountChat({header,activity},input) {
  let config=parseChat(input);
  const line = mountChatActivity(activity);
  const doc = header.ownerDocument;
  let previous;
  function update(data) {
    const {layout,members,title,active,state,texts,motion,size} = data;
    const key = JSON.stringify([layout,title,size,members]);
    if(previous !== key) {
      const group = doc.createElement("span");
      group.style.cssText="display:inline-flex;align-items:center;gap:9px;max-width:100%;font-size:14px;font-weight:600;line-height:1.35;vertical-align:middle";
      if(layout==="pill") group.style.cssText+=";padding:6px 15px 6px 10px;border:1px solid var(--neo-border,#80869a35);background:var(--neo-surface,transparent);border-radius:999px;box-shadow:0 2px 6px #10162c0a";
      const photos = doc.createElement("span");
      photos.style.cssText="display:flex;align-items:center;flex:0 1 auto;min-width:0;max-width:76%";
      const square = layout==="square" && members.length>1;
      const urls = square ? [chatGroup(members)] : members.map(m=>chatAvatar(m));
      urls.forEach((url,i)=>{
        const img=doc.createElement("img");
        img.alt="";
        img.width=img.height=square ? Math.round(size*1.6) : size;
        img.src=url;
        img.style.cssText="display:block;flex:0 1 auto;min-width:0;height:auto;aspect-ratio:1";
        if(i && layout==="pill") img.style.marginInlineStart=-Math.round(size*.24)+"px";
        if(i && layout==="row") img.style.marginInlineStart="3px";
        photos.append(img);
      });
      const label=doc.createElement("span");
      label.style.cssText="overflow-wrap:anywhere;min-width:0";
      label.textContent=title;
      group.append(photos,label);
      group.title=members.map(member=>member.name).join(", ");
      header.replaceChildren(group);
      previous = key;
    }
    const verbs = {thinking:"pensando",working:"trabajando",typing:"escribiendo"};
    const names = members.map(m=>m.name);
    const who = names.length===1 ? names[0]+" está" : names.slice(0,-1).join(", ")+" y "+names.at(-1)+" están";
    line.update({...members[active],state,motion,size,text:texts[state] ?? who+" "+verbs[state]+"…"});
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
      update({...config,state,active,texts:text?{...config.texts,[state]:text}:config.texts});
    },()=>line.update());
  }
  return {update:show,play,stop:()=>{queue.cancel();line.update();},destroy(){queue.cancel();line.destroy();header.replaceChildren();}};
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
    const item={state:choice(step.state,["thinking","working","typing","idle"],"La acción"),duration:duration(step.duration)};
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
export function playSequence(avatar,steps){
  if(!Array.isArray(steps)||!steps.length||steps.length>64)throw Error("Indica de 1 a 64 acciones.");
  const validated=steps.map(raw=>{
    const step=typeof raw==="string"?{action:raw}:read(raw);
    const action=choice(step.action,["saludar","pensar","hablar","celebrar","mover","expresion","reposo"],"La acción");
    if(["mover","expresion"].includes(action))string(step.value,"El identificador");
    return {action,value:step.value,duration:duration(step.duration ?? (action==="saludar"?3200:2200))};
  });
  const queue=queues.get(avatar) ?? timeline();
  queues.set(avatar,queue);
  const media=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  const stop=()=>stopSequence(avatar);
  if(media?.matches){stop();return Promise.resolve(false);}
  media?.addEventListener("change",stop);
  return queue.start(validated,step=>avatar[step.action](step.value),()=>avatar.reposo())
    .finally(()=>media?.removeEventListener("change",stop));
}
export function stopSequence(avatar){
  queues.get(avatar)?.cancel();
  queues.delete(avatar);
  avatar.reposo();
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
