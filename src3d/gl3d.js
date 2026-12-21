(function(NA){"use strict";const VS=`
attribute vec3 aPos, aNrm, aBase, aBN, aC; attribute float aT, aM; attribute vec4 aF;
uniform vec2 uAletas; uniform float uArrastre; uniform vec4 uApoyo; uniform vec3 uHuella;
uniform vec4 uObjeto;
uniform vec3 uGorro;
uniform mat4 uMVP; uniform mat3 uNM; uniform float uShell, uKind, uFurLen, uStrandW, uBodyScale, uMarkTurn, uClay, uVisorMat; uniform vec2 uPeluche;
uniform vec3 uGrav, uPivot, uExtent, uVdir, uMarkS; uniform vec4 uMark, uVisor, uWell; uniform float uBend; uniform vec3 uFlexLin, uFlexRot, uFlexWig, uSpine, uOla; uniform float uPanza;
varying vec3 vN, vBase, vBN, vT, vP, vC; varying float vM, vH, vSeed, vContacto;
void main() {
  vC = aC;
  vec3 p = aPos; vec3 n = aNrm; vec3 T = aC; vH = 0.0; vSeed = 0.0; vM = aM;
  if (uKind > 3.5 && uKind < 4.5) {
    /* capas de pelo: cada capa sube por la normal, se peina hacia aC y cae un poco con la gravedad */
    // Las manoplas (aT negativo) reservan aC para la tecla o el pivote del asa.
    vec3 peine = aT < 0. ? vec3(0.,-.23,.08) : aC;
    float h = uShell, L = uFurLen * abs(aT);
    p = aPos + aBN * (L * h) + peine * (L * 0.85 * h * h) + uGrav * (L * h * h * 1.2);
    n = aBN; vH = h; T = normalize(aBN * 0.55 + peine * (0.5 + 1.4 * h) + vec3(1e-5));
  } else if (uKind > 4.5 && uKind < 5.5) {
    /* hebra: cinta que siempre mira a la cámara; aPos = punto de la hebra, aNrm = dirección, aT = 0 raíz → 1 punta, aM = lado·(1+semilla) */
    float side = aM < 0.0 ? -1.0 : 1.0, seed = abs(aM) - 1.0;
    vec3 across = cross(aNrm, uVdir); float al = length(across); across = al > 1e-4 ? across / al : vec3(1.0, 0.0, 0.0);
    float w = uStrandW * (1.0 - 0.82 * aT) * (0.75 + 0.5 * seed);
    p = aPos + across * (side * w) + uGrav * (aT * aT * uFurLen * 0.35);
    n = aBN; vH = aT; vSeed = seed; vM = side; T = aNrm;
  } else if (uKind > 6.5) {
    /* v8 · destello/confeti: aPos = centro, aC.xy = esquina (-1..1), aC.z = giro, aT = tamaño; mira a la cámara */
    float ca = cos(aC.z), sa = sin(aC.z);
    vec2 o = vec2(ca * aC.x - sa * aC.y, sa * aC.x + ca * aC.y) * aT;
    vec3 across = cross(uVdir, vec3(0.0, 1.0, 0.0)); float al = length(across);
    across = al > 1e-4 ? across / al : vec3(1.0, 0.0, 0.0);
    vec3 up = normalize(cross(across, uVdir));
    p = aPos + across * o.x + up * o.y;
    n = uVdir; vC = vec3(aC.xy, 0.0);
  }
  if(uKind>3.5 && uKind<5.5){
     // La raíz queda fija. La punta se curva siguiendo la superficie al girar.
     vec3 aire=vec3(.69*uPeluche.x,.74*uPeluche.y,0.);
     aire-=aBN*dot(aBN,aire)*.78;
     float peso=vH*vH*(.86+.14*sin(dot(aBase,vec3(.43,.29,.12))));
     p+=aire*(uFurLen*peso);
     T+=aire*(1.15*vH);
    // Recortar desde la raíz según el contorno real del visor, también al girar.
     if(uVisor.z>.5 && uWell.w>1.5 && aBase.z>0.){
       vec2 q=max(abs((aBase.xy-uVisor.xy)/uVisor.zw),vec2(.0001));
       float k=pow(pow(q.x,uWell.w)+pow(q.y,uWell.w),1./uWell.w);
       float d=(k-1.)*.5*(uVisor.z+uVisor.w);
       p=mix(aBase,p,smoothstep(.4,4.6,d));
     }
     vC=p; // Posición de la fibra ya curvada, antes de deformar el cuerpo.
   }
  // Recoger solo la coronilla bajo la prenda. Evita que una punta salga por arriba o por el costado.
  if(uGorro.z>0. && p.y>uGorro.y-uGorro.z && uMark.w<.5 && (uKind<.5 || (uKind>3.5 && uKind<5.5))){
    float h=(p.y-uGorro.y)/uGorro.z;
    vec2 eje=vec2(uGorro.x,0.);
    float margen=smoothstep(-1.,.32,h);
    p.xz=eje+(p.xz-eje)*(1.-.18*margen)/(1.+.42*pow(max(0.,h),2.));
    if(h>0.)p.y=uGorro.y+uGorro.z*h/(1.+h);
  }
   /* v7 · marca de estado (esfera/cápsula del «!» o de los puntos) y escala del cuerpo al ceder */
  if (uMark.w > 0.5) {
    vec3 q = p * uMarkS;
    float cs = cos(uMarkTurn), sn = sin(uMarkTurn);
    p = vec3(cs * q.x - sn * q.y, sn * q.x + cs * q.y, q.z) + uMark.xyz;
    n = normalize(vec3(cs * n.x - sn * n.y, sn * n.x + cs * n.y, n.z));
  } else if (uBodyScale < 0.999 && uKind < 6.5) {
    p = uPivot + (p - uPivot) * uBodyScale;
  }
  /* v6 · flexión de apéndices (orejas, cola, cuernos, antenas, punta del gorro): muelle-amortiguador común + balanceo propio.
     aF = raíz (x, y) · peso (0 raíz → 1 punta) · fase. Desplazamiento perpendicular al apéndice, creciente con w² (viga en voladizo). */
  if (aF.z > 0.0) {
    vec2 rt = aF.xy; vec2 d0 = aBase.xy - rt; float dl = length(d0);
    vec3 u = dl > 1e-3 ? vec3(d0 / dl, 0.0) : vec3(0.0, 1.0, 0.0);
    float ph = aF.w * 6.2832, wg = uFlexWig.y;
    vec3 rv = uFlexRot + vec3(wg * 0.55 * sin(uFlexWig.x * 1.7 + ph * 3.0), 0.0, wg * (sin(uFlexWig.x * 2.1 + ph) + 0.45 * sin(uFlexWig.x * 3.9 + ph * 2.0)));
    vec3 disp = uFlexLin + cross(rv, vec3(p.xy - rt, p.z));
    disp -= u * dot(u, disp);
    float s = aF.z * aF.z;
    p += disp * s;
    n = normalize(n + cross(rv, n) * (2.0 * aF.z));
  }
  /* 12/12/2026 · cuerpo blando (usuario): el cuerpo se dobla desde la base. uSpine = giro pequeño (radianes, espacio de modelo) de la parte de arriba respecto
     a la de abajo; pesa la altura al cuadrado (0 en la base, 1 arriba). uOla = (amplitud, hasta qué altura, tiempo): los bajos ondulan (el fantasma).
     Va a todo lo que va pegado al cuerpo (piel, pelo, complementos); no a las marcas de estado, las cintas ni las partículas */
  if (uKind < 5.5 && uMark.w < 0.5 && (dot(uSpine, uSpine) > 1e-10 || uOla.x > 0.0 || uPanza != 0.0)) {
    vec3 sb = vec3(uPivot.x, uPivot.y - uExtent.y, uPivot.z); float hy = clamp((aBase.y - sb.y) / (2.0 * uExtent.y), 0.0, 1.0);
    if (uPanza != 0.0) { float bp = 1.0 - hy; p.xz = sb.xz + (p.xz - sb.xz) * (1.0 + uPanza * bp * bp); }   /* peso: aplastado, la parte de abajo se ensancha; estirado, adelgaza */
    p += cross(uSpine, p - sb) * (hy * hy); n = normalize(n + cross(uSpine, n) * (2.0 * hy));
    if (uOla.x > 0.0) { float b = 1.0 - smoothstep(0.0, uOla.y, hy); b *= b; p.x += uOla.x * b * sin(uOla.z * 2.3 + aBase.x * 0.22); p.z += uOla.x * 0.5 * b * sin(uOla.z * 1.7 + aBase.x * 0.18 + 1.3); }
  }
  // El mismo pliegue mueve la superficie y las fibras de las aletas.
  if (uKind < 5.5 && uKind != 2. && uMark.w < .5 && dot(uAletas,uAletas)>0.) {
    float d=max(0.,abs(aBase.x)-.61*aBase.z-38.54);
    float w=d/(d+3.12);
    float k=.405*(uAletas.x+sign(aBase.x)*uAletas.y);
    p.y+=k*d*w;
    n.xz-=n.y*k*w*(2.-w)*vec2(sign(aBase.x),-.61);
  }
  if(uObjeto.w<0.){
    vec3 q=(aPos-uPivot)/uExtent;
    float abrir=uObjeto.x, retraso=uObjeto.y, lado=uObjeto.z;
    if(uObjeto.w> -1.5){
      float bajo=1.-smoothstep(-1.,.28,q.y);
      float cola=bajo*bajo;
      p.x+=uExtent.x*cola*.53*lado;
      p.z-=uExtent.z*bajo*(abrir*(.64+.055*cos(q.x*9.))+.18*abs(lado)+.11*lado*q.x);
      p.y+=uExtent.y*cola*(.13*lado*q.x+.09*abs(lado));
      p.x+=uExtent.x*bajo*(q.x*.16*abrir+.048*retraso);
      p.y+=uExtent.y*bajo*bajo*(.41*abrir+.095*retraso);
    }else if(uObjeto.w> -2.5){
      float punta=1.-smoothstep(-.92,.59,q.y);
      float cresta=smoothstep(.86,1.52,q.y);
      p.x+=uExtent.x*(punta*(q.x*.088*abrir+.046*retraso+.19*lado)+cresta*.105*lado);
      p.z-=uExtent.z*(punta*.12*abs(lado)+.08*cresta*abrir);
      p.y+=uExtent.y*(punta*(.093*retraso+.073*abrir)+max(q.y-.94,0.)*.065*retraso);
      p.z-=uExtent.z*punta*.12*abrir;
    }else{
      if(uObjeto.w< -3.5){
        float punta=smoothstep(.57,1.56,q.x);
        p.y+=uExtent.y*punta*(.18*retraso+.14*abrir+.12*lado);
        p.z+=uExtent.z*punta*.26*lado;
      }else{
      float caida=1.-smoothstep(-.59,-.18,q.y);
      p.x+=uExtent.x*caida*(sign(q.x)*.063*abrir+.038*retraso+.115*lado);
      p.y+=uExtent.y*caida*.052*retraso;
      }
    }
  }else if(uObjeto.w>9.5){
    // aC.yz es el desplazamiento al centro de la muñeca, también en el pulgar.
    float c=cos(uObjeto.z),s=sin(uObjeto.z);
    mat2 giro=mat2(c,s,-s,c);
    p.xy+=giro*aC.yz-aC.yz+uObjeto.xy*aC.x;
    p.z+=(uObjeto.w-10.)*aC.x;
    n.xy=giro*n.xy;
  }else if(uObjeto.w>8.5){
    float a=uObjeto.z*sign(aC.z), c=cos(a),s=sin(a);
    mat2 giro=mat2(c,s,-s,c);
    p.xy=aC.xy+giro*(p.xy-aC.xy)+vec2(aC.z*uObjeto.x,uExtent.y*uObjeto.y);
    n.xy=giro*n.xy;
  }else if(uObjeto.w>7.5){
    // El mando pivota en el centro y cada pulgar tiene un recorrido propio.
    vec2 centro=uPivot.xy-vec2(0.,.66*uExtent.y);
    float c=cos(uObjeto.x),s=sin(uObjeto.x);
    mat2 giro=mat2(c,s,-s,c);
    float unidad=min(uExtent.y/34.,uExtent.x/30.);
    p.xy=centro+giro*(p.xy-centro+unidad*uObjeto.z*vec2(2.15,-1.7));
    p.y+=uObjeto.y*unidad;
    n.xy=giro*n.xy;
  }else if(uObjeto.w>5.5){
    float tecla=uObjeto.x, pulso=uObjeto.y, unidad=aC.y;
    if(uObjeto.w>6.5){
      p.x+=3.*unidad*(tecla-aC.x);
      p.y+=unidad*(1.4-2.45*pulso);
    }else{
      p.y-=unidad*.88*pulso*(1.-step(.5,abs(aC.x-tecla)));
    }
  }else if(uObjeto.w>4.5){
    // Una mano busca la siguiente tecla mientras la otra baja.
    float lado=sign(aPos.x-uPivot.x), t=uObjeto.z;
    float pulso=sin(t*14.+lado*1.57+.32*sin(4.*t));
    float presion=smoothstep(-.65,.98,pulso);
    float unidad=min(uExtent.y/34.,uExtent.x/30.);
    float ritmo=uObjeto.x;
    p.x+=unidad*ritmo*1.5*sin(t*3.6+lado*1.4);
    p.y+=unidad*ritmo*(3.25-4.1*presion);
    p.z+=unidad*ritmo*(1.-1.4*presion);
  }else if(uObjeto.w>1.5){
    float tecla=sin(uObjeto.z*14.+aC.x);
    if(uObjeto.w>3.5) p.y-=.53*max(0.,tecla);
    else if(uObjeto.w>2.5) p.y+=.74*tecla;
  } else if (uObjeto.w>0.) {
    float espejo=aC.x<0.?-1.:1.;
    if(uObjeto.w>1.1) p.z-=.62*pow(max(0.,sin(uObjeto.y*170.+abs(aC.x+.5)-.5)),9.);
    vec2 centro=aC.yz;
    float c=cos(uObjeto.z),s=espejo*sin(uObjeto.z);
    mat2 giro=mat2(c,s,-s,c);
    p.xy=centro+giro*(p.xy-centro)+vec2(espejo,1.)*uObjeto.xy*uExtent.xy;
    n.xy=giro*n.xy;
  }
  // Deformación lateral en el eje horizontal de la cámara. No altera la altura
  // del apoyo. Piel, pelo y accesorios siguen la misma curva, plana en la cima.
  if(uArrastre!=0. && uKind<5.5 && uMark.w<.5){
    vec3 eje=vec3(1.,0.,0.)*uNM;
    float alto=max(.001,2.*uExtent.y);
    // La mayor parte de la flexión queda bajo la mirada. La cresta sigue
    // el movimiento sin estirar los ojos ni separar los accesorios.
    float h=(p.y-uPivot.y)/alto+.5;
    vec2 tramos=vec2(.48,.62);
    vec2 t=clamp((h-vec2(.025,.38))/tramos,0.,1.);
    vec2 peso=uArrastre*vec2(.63,.37);
    float pendiente=dot(peso,6.*t*(1.-t)/tramos);
    p+=eje*(alto*dot(peso,t*t*(3.-2.*t)));
    n.y-=pendiente*dot(n,eje)/(1.+pendiente*eje.y);
    n=normalize(n);
    T+=eje*(pendiente*T.y);
  }
  vec3 rounded = (aBase - uPivot) / uExtent;
  vN = uNM * normalize(n + uBend * rounded);
  vT = uNM * T;
  vBase = (uMark.w > 0.5) ? p : (uBodyScale < 0.999 ? uPivot + (aBase - uPivot) * uBodyScale : aBase); vBN = aBN; vP = p;
  gl_Position = uMVP * vec4(p, 1.0);
  // uApoyo contiene la cota, la compresión, el radio proyectado y el contacto.
  vContacto=0.;
  if(uApoyo.y>0. && uKind<5.5 && uMark.w<.5){
    float h=gl_Position.y/gl_Position.w-uApoyo.x;
    float b=max(.00001,uApoyo.y*.76);
    if(h<b) {
      // La curva se hace tangente y permanece en el plano bajo la zona de carga.
      float suelo=max(0.,h+b);
      float dy=suelo*suelo/(4.*b)-h;
      gl_Position.y+=dy*gl_Position.w;
      if(uKind<3.5) vN=mix(vec3(0.,-1.,0.),vN,clamp(suelo/(2.*b),0.,1.));
      h+=dy;
    }
    if(uHuella.z>0. && h<uApoyo.z*.32){
      float dx=(gl_Position.x/gl_Position.w-uHuella.x)/uHuella.y;
      float borde=max(0.,1.-dx*dx);
      gl_Position.y-=gl_Position.w*uHuella.z*borde*(1.-smoothstep(0.,uApoyo.z*.32,h));
    }
    // Al cerrarse el hueco deja de entrar luz entre el suelo y el cuerpo.
    float altura=max(0.,h)/max(.0001,uApoyo.z);
    vContacto=uApoyo.w*(1.-smoothstep(0.,.16,altura));
  }
}`;const FS=(deriv,v2)=>`${deriv?"#extension GL_OES_standard_derivatives : enable\n":""}#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uEyeTex, uNoise, uFiber, uClump; uniform vec4 uEyeRect; uniform vec3 uColor, uColor2, uInk, uRimCol, uKey;
uniform float uRim, uKind, uMaskCut, uNoiseScale, uSpec, uAmb, uDim, uMat, uPass, uFiberScale, uDens, uHairFx, uEyeFur; uniform vec4 uHF1, uHF2;
uniform sampler2D uEyeH, uScrTex, uCuerpo; uniform vec4 uCuerpoB; uniform float uTintLow, uFurLen; uniform vec2 uTinRel, uTinB; uniform float uOjosAc, uInterior; uniform vec2 uLumbre; uniform vec4 uTin; uniform float uTinZ; uniform bool uTintaPlana; uniform float uTinC[16]; uniform vec4 uRejV[12]; uniform float uScrOn, uEyeStyle, uEyeTexel, uEyeBump, uFlat, uEyeMode, uClay, uVisorMat, uVisorIn, uVisorR; uniform vec4 uVisor, uWell, uAlertBg, uAlertGl; uniform mat3 uNMf;
varying vec3 vN, vBase, vBN, vT, vP, vC; varying float vM, vH, vSeed, vContacto;
uniform vec4 uOrbe;
uniform float uAlturaOrbe;
uniform vec3 uSol, uCielo, uHorizonte;
${v2?v2.shader:""}
/* Estudio de luz para el cristal: degradado cielo/suelo, una caja de luz principal y una tira lateral (reflejos y «refracción»). */
vec3 env(vec3 d) {
  if(uSol.z>0.){
    vec3 aire=mix(.16*uHorizonte,.85*uCielo,smoothstep(-.36,.95,d.y));
    float horizonte=1.-smoothstep(.0,.32,abs(d.y+.09));
    float fuente=smoothstep(.87,.982,dot(d,normalize(uSol)));
    return aire+.54*uHorizonte*horizonte+1.6*mix(uCielo,vec3(1.),.65)*fuente;
  }
  float t = d.y * 0.5 + 0.5; vec3 c = mix(vec3(0.06, 0.07, 0.1), vec3(0.62, 0.66, 0.76), smoothstep(0.25, 1.0, t)); c += vec3(1.7) * smoothstep(0.9, 0.975, dot(d, normalize(vec3(-0.5, 0.62, 0.6)))); c += vec3(0.75) * smoothstep(0.45, 0.62, d.x) * smoothstep(-0.25, -0.05, d.y) * (1.0 - smoothstep(0.25, 0.45, d.y)); return c; }
float ss(float a, float b, float x) { return smoothstep(a, b, x); }
/* Máscara del peinado por píxel (misma fórmula que hair.js): borde del pelo limpio aunque la malla sea gruesa. */
float hairMask(vec3 P) {
  float st = uHF2.w; if (st < 0.5) return 1.0;
  float u = (P.x - uHF1.x) / uHF1.z, v = (P.y - uHF1.y) / uHF1.w, w = (P.z - uHF2.y) / uHF2.x;
  vec3 d = normalize(vec3(u, v, w) + vec3(0.0, 0.0, 1e-4));
  float az = atan(d.x, d.z), ca = max(0.0, cos(az)), et = uHF2.z, line;
  if (st < 1.5) { float sc = pow(abs(sin(u * 7.2257 + 0.4)), 0.8); line = mix(-0.42, et + 0.1 + 0.08 * sc, pow(ca, 1.4)); return ss(line - 0.02, line + 0.07, v); }
  if (st < 2.5) { line = mix(-0.25, max(et + 0.2, 0.5) - 0.06 * cos(u * 3.0), pow(ca, 1.2)); return ss(line - 0.02, line + 0.08, v); }
  if (st < 3.5) { return 0.0; }
  if (st < 4.5) { float part = et + 0.11 + 0.2 * ss(-0.7, 0.7, u), fr = ss(0.66, 0.8, abs(u)); line = mix(-0.64, mix(part, -0.6, fr), pow(ca, 1.2)); return ss(line - 0.02, line + 0.07, v); }
  if (st < 5.5) { line = mix(-0.42, max(et + 0.2, 0.5), pow(ca, 1.2)); return ss(line - 0.02, line + 0.07, v); }
  if (st < 6.5) { line = mix(-0.45, max(et + 0.16, 0.42) + 0.05 * sin(u * 9.0), pow(ca, 1.3)); return ss(line - 0.02, line + 0.08, v); }
  if (st < 8.5) { line = mix(-0.3, max(et + 0.2, 0.5), pow(ca, 1.2)); return ss(line - 0.02, line + 0.07, v); }
  return 1.0;
}
vec2 triUV(vec3 P, vec3 n) { vec3 an = abs(n); return an.z >= max(an.x, an.y) ? P.xy : (an.x >= an.y ? P.zy : P.xz); }
/* 12/12/2026 · ruido suave (uNoise es de puntos sueltos, sin filtrar): interpolado entre cuatro celdas de la textura, y su mezcla en tres planos. p en celdas */
float vnz(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  float a = texture2D(uNoise, (i + 0.5) / 64.0).g, b = texture2D(uNoise, (i + vec2(1.5, 0.5)) / 64.0).g, c = texture2D(uNoise, (i + vec2(0.5, 1.5)) / 64.0).g, d = texture2D(uNoise, (i + 1.5) / 64.0).g;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float vtri(vec3 P, vec3 nb, float k, vec2 o) { vec3 w = pow(abs(nb), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4); return vnz(P.yz * k + o) * w.x + vnz(P.xz * k + o) * w.y + vnz(P.xy * k + o) * w.z; }
/* Kajiya-Kay: brillo de una fibra con tangente T (espacio de vista; la cámara mira por +Z) */
float kk(vec3 T, vec3 H, float e) { float th = dot(T, H); return pow(sqrt(max(0.0, 1.0 - th * th)), e); }
/* 10/12/2026 · desenrollado del cuerpo: en el canto el camino real por la superficie es más largo que su sombra plana; lo que sobra a cada profundidad lo trae la tabla
   uTinC (de z = 0 a z = uTinZ) y se suma hacia donde cae la superficie. En lo plano no cambia nada. Lo usan la tinta, el pelo (se abre donde hay tinta) y la malla tejida */
float sobraArco(float z) { float zq = clamp(abs(z) / uTinZ, 0.0, 1.0) * 15.0, cq = uTinC[15];
  for (int i = 0; i < 15; i++) { float f = float(i); if (zq >= f && zq <= f + 1.0) cq = mix(uTinC[i], uTinC[i + 1], zq - f); }
  return cq; }
vec2 desenrolla(vec3 P, vec3 nb) { return P.xy + nb.xy / max(length(nb.xy), 1e-4) * sobraArco(P.z); }
// Los discos de Pesas sobresalen del mango. Proyectar solo los ojos en plano mantiene la trama del cuerpo.
 vec2 tintaUV(vec3 P, vec3 nb) { vec2 p = uTintaPlana ? P.xy : desenrolla(P, nb); p.x -= uTin.x; float s = nb.z >= 0.0 ? p.x : (p.x >= 0.0 ? 2.0 * uTin.z - p.x : -2.0 * uTin.z - p.x); return vec2(s / (4.0 * uTin.z) + 0.5, (uTin.y - p.y) * uTin.w); }
float tintaA(vec2 uv) { return uv.y > 0.0 && uv.y < 1.0 ? texture2D(uScrTex, uv).a : 0.0; }
/* 11/12/2026 · dónde puede haber tinta: el cuerpo de verdad, sin rabos, orejas ni colas (máscara por forma, uCuerpoB = x0, y0, 1/ancho, 1/alto; z = 0: sin máscara) */
uniform float uPintura,uMaquillaje,uClasica;
uniform vec3 uPivot,uExtent;
float ovalo(vec2 p,vec2 c,vec2 r){
  return 1.-smoothstep(.97,1.03,length((p-c)/r));
}
vec3 maquillar(vec3 base, vec3 q){
  vec2 p=vec2(abs(q.x),q.y)-vec2(.679,-.213);
  vec3 rosa=vec3(1.,.18,.37);
  float rubor=1.-smoothstep(.15,1.,length(p/vec2(.238,.124)));
  vec3 c=mix(base,rosa,.40*rubor);
  if(uMaquillaje<1.5){
    float pecas=max(ovalo(p,vec2(-.076,.012),vec2(.021)),ovalo(p,vec2(.011,-.038),vec2(.024)));
    pecas=max(pecas,ovalo(p,vec2(.082,.043),vec2(.022)));
    c=mix(c,vec3(.48,.196,.12),pecas);
  }else if(uMaquillaje<2.5){
    c=mix(c,rosa,.64*rubor);
    for(int i=-1;i<=1;i++){
      vec2 s=p-vec2(float(i)*.068,0.);
      c=mix(c,vec3(1.,.77,.68),ovalo(vec2(s.x-.42*s.y,s.y),vec2(0.),vec2(.011,.033)));
    }
  }else if(uMaquillaje<3.5){
    vec2 h=p*9.5;
    h.y-=.53*sqrt(abs(h.x));
    c=mix(c,vec3(.94,.044,.23),1.-smoothstep(.74,.79,length(h)));
  }else if(uMaquillaje<4.5){
    vec2 a=abs(p),b=abs(p-vec2(.113,.094));
    if(sqrt(a.x)+sqrt(a.y)<.372 || sqrt(b.x)+sqrt(b.y)<.22)c=vec3(1.,.99,.86);
  }else{
    float r=p.y-p.x*.43;
    if(abs(p.x)<.133 && abs(r)<.038)c=vec3(.16,.105,.23);
    if(abs(p.x)<.117 && abs(r+.108)<.031)c=vec3(.97,.15,.21);
  }
  return mix(base,c,smoothstep(.15,.43,q.z));
}
vec3 pintarNeo(vec3 q){
  vec2 p=q.xy, a=vec2(abs(p.x),p.y);
  float frente=smoothstep(.15,.42,q.z);
  vec3 negro=vec3(.093,.096,.16), crema=vec3(1.,.96,.88), rojo=vec3(.96,.105,.19);
  vec3 c=crema;
  if(uPintura>8.5){
    c=mix(vec3(.12,.78,.51),vec3(.69,.92,.24),.5+.5*p.y);
    float banda=abs(fract((a.x+.24*a.y)*3.2)-.5);
    if((a.x>.58||a.y>.52||q.z<0.) && banda<.21 && a.y>.08-.33*a.x)c=vec3(.15,.69,.38);
    c=mix(c,vec3(.86,1.,.51),frente*ovalo(p,vec2(0.,-.99),vec2(.78,.57)));
    for(int i=0;i<3;i++){
      float k=float(i);
      c=mix(c,vec3(.97,.98,.46),frente*ovalo(a,vec2(.57+.106*k,-.23+.085*k),vec2(.046-.006*k)));
    }
  }else if(uPintura>7.5){
    c=vec3(.96,.43,.115);
    float mejilla=-.43+.47*smoothstep(.15,.96,a.x);
    c=mix(c,crema,frente*max(1.-smoothstep(mejilla-.008,mejilla+.008,a.y),ovalo(p,vec2(0.,-.49),vec2(.28,.29))));
    if(frente>.5 && a.x<.102 && abs(a.y+.406)<.062 && a.y>-.47+a.x*.59)c=negro;
  }else if(uPintura>6.5){
    c=vec3(.064,.63,.64);
    if(a.y>.49 && a.x+.51*abs(a.y-.685)<.112)c=vec3(.94,.77,.27);
    if(a.x>.58 && abs(a.y+.16-.36*a.x)<.36*(a.x-.55))c=vec3(.035,.41,.49);
    float vientre=frente*ovalo(p,vec2(0.,-1.),vec2(.67,.565));
    c=mix(c,mix(vec3(1.,.84,.42),vec3(.93,.62,.22),smoothstep(.42,.49,abs(fract(5.*p.y-.56*p.x*p.x)-.5))),vientre);
    c=mix(c,vec3(.05,.34,.36),frente*ovalo(a,vec2(.078,-.358),vec2(.027,.039)));
  }else if(uPintura>5.5){
    c=vec3(1.,.795,.68);
    float ola=sin(9.*p.x)*.04;
    if(p.y<-.416+ola){
      vec2 uv=vec2(3.6*p.x,5.8*p.y);
      float x=fract(uv.x+.5*mod(floor(uv.y),2.))-.5;
      float arco=abs(fract(uv.y)-.23-1.6*x*x);
      c=mix(vec3(.08,.72,.72),vec3(.36,.95,.82),1.-smoothstep(.045,.1,arco));
    }
    if(abs(p.y+.416-ola)<.03)c=vec3(1.,.82,.38);
    c=mix(c,vec3(1.,.48,.5),frente*ovalo(a,vec2(.65,-.224),vec2(.104,.052)));
  }else if(uPintura<1.5){
    vec2 v=p+.045*sin(p.yx*12.+q.z*3.)+.026*cos(p*17.);
    float manchas=max(ovalo(v,vec2(-.61,.78),vec2(.47,.35)),ovalo(v,vec2(.91,.03),vec2(.23,.44)));
    manchas=max(manchas,ovalo(v,vec2(-.87,-.58),vec2(.37,.33)));
    manchas=max(manchas,(1.-smoothstep(-.42,-.15,q.z))*ovalo(v,vec2(.16,-.6),vec2(.49,.43)));
    c=mix(c,negro,manchas);
    c=mix(c,vec3(1.,.61,.63),frente*ovalo(p,vec2(0.,-.43),vec2(.347,.187)));
    c=mix(c,vec3(.52,.22,.29),frente*ovalo(a,vec2(.13,-.42),vec2(.04,.06)));
  }else if(uPintura<2.5){
    c=vec3(.3,.84,.37);
    float linea=a.y-.58*a.x;
    if(a.x>.55 && abs(linea+.6)<.27*(a.x-.55)) c=vec3(.07,.55,.31);
    if(a.y<-.65+.09*abs(fract(a.x*4.)-.5)) c=vec3(.23,.16,.41);
    if(abs(a.y+.64)<.055) c=negro;
    if(frente>.5 && a.x+abs(a.y+.64)<.145) c=vec3(1.,.79,.23);
  }else if(uPintura<3.5){
    c=mix(c,vec3(1.,.52,.52),frente*ovalo(a,vec2(.59,-.31),vec2(.133,.095)));
    if(frente>.5 && abs(a.x-.31)+.63*abs(a.y-.46)<.094) c=vec3(.09,.61,.92);
    float sonrisa=abs(a.y+.547-1.27*a.x*a.x);
    c=mix(c,rojo,frente*(1.-smoothstep(.033,.045,sonrisa))*(1.-smoothstep(.25,.275,a.x)));
    c=mix(c,rojo,frente*ovalo(p,vec2(0.,-.268),vec2(.112)));
    c=mix(c,crema,.73*frente*ovalo(p,vec2(-.038,-.224),vec2(.03)));
  }else if(uPintura<4.5){
    c=vec3(1.,.54,.105);
    if(abs(a.y+.03-.22*a.x)<.27*(a.x-.57) || abs(a.y+.48-.31*a.x)<.24*(a.x-.55) || a.x<.245*(a.y-.43)) c=negro;
    c=mix(c,crema,frente*ovalo(a,vec2(.13,-.38),vec2(.21,.158)));
    if(frente>.5 && a.x+abs(a.y+.27)<.114) c=negro;
  }else{
    c=mix(vec3(.32,.18,.61),vec3(.055,.085,.24),.5+.5*p.y);
    vec2 d=abs(fract(p*3.+.075*sin(p.yx*6.))-.5);
    if(d.x*d.y<.004 && max(d.x,d.y)<.167 && (a.x>.48||a.y<-.35||a.y>.55)) c=vec3(.49,.94,1.);
    c=mix(c,vec3(1.,.84,.44),frente*ovalo(p,vec2(0.,.59),vec2(.155))*(1.-ovalo(p,vec2(.063,.636),vec2(.135))));
  }
  return c;
}
float cuerpoA(vec2 p) { return uCuerpoB.z > 0.0 ? texture2D(uCuerpo, (p - uCuerpoB.xy) * uCuerpoB.zw).a : 1.0; }
void main() {
  if (uKind > 6.5) {
    /* 10/12/2026 · partículas nítidas (usuario: «se ven borrosos»): destello = estrella de cuatro puntas de lados cóncavos con núcleo blanco; confeti = tira
       de papel con esquinas redondeadas. Borde de un píxel (fwidth) en vez del degradado de antes (color en vBN) */
    vec2 uv = vC.xy, q = abs(uv); float r = length(uv), a = 0.0, d = 0.0; vec3 col = vBN;
    if (uMat < 0.5) d = sqrt(q.x) + sqrt(q.y) - 0.92;
    else if (uMat < 1.5) { vec2 e = q - vec2(0.8, 0.36); d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.12; }
    else d = r - 0.8;   /* 11/12/2026 · punto redondo: la estela del remolino */
    float aa = ${deriv?"max(fwidth(d), 1e-3)":"0.05"};
    a = 1.0 - smoothstep(-aa, aa, d);
    if (uMat < 0.5) col = mix(vBN, vec3(1.0), 0.85 * (1.0 - smoothstep(0.04, 0.32, r)));
    else if (uMat > 1.5) col = mix(vBN, vec3(1.0), 0.35 * (1.0 - smoothstep(0.0, 0.5, r)));
    if (a < 0.03) discard;
    gl_FragColor = vec4(col * (uDim * a), a);
    return;
  }
  if (uKind > 5.5) { gl_FragColor = vec4(uColor * uDim, 1.0); return; }
  bool fur = uKind > 3.5 && uKind < 5.5;
  if (!fur && (uHF2.w > 0.5 ? hairMask(vBase) : vM) < uMaskCut) discard;
  if (fur && uHF2.w > 0.5 && hairMask(vBase) * vM < uMaskCut) discard;
  vec3 eP = fur ? vP : vBase;
  /* v15 · paralaje: los ojos viven en una pantalla DEBAJO del cristal. Dirección de la cámara en espacio de modelo (traspuesta de uNMf) */
  vec3 Vm = vec3(uNMf[0][2], uNMf[1][2], uNMf[2][2]);
  vec2 par = vec2(0.0);
  /* v16 · sin paralaje: el panel de la referencia es plano y mate, los ojos van pintados en él */
  vec2 euv = vec2((eP.x + par.x - uEyeRect.x) * uEyeRect.z, (uEyeRect.y - (eP.y + par.y)) * uEyeRect.z);
  float front = smoothstep(0.06, 0.3, vBN.z);
  vec4 et = vec4(0.0);
  if (uEyeRect.w > 0.5 && front > 0.0 && euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0) et = texture2D(uEyeTex, euv);
  float press = et.b * front * uEyeFur;     // 1 junto a los ojos: el pelo se aplasta alrededor de la cuenca
  /* v11 · visor píldora: SDF de estadio horizontal en XY de modelo (uVisor = cx, cy, hw, hh) */
  float visorD = 1e5;
  vec2 wellG = vec2(0.0);   /* v14 · pendiente analítica del pozo (espacio de modelo) */
#ifndef NEO_BASE
  if (uVisor.z > 0.5 && uVisorIn > 0.5 && uWell.w > 1.5) {
    /* v14 · visor squircle analítico: k = ((|x|/hw)^p + (|y|/hh)^p)^(1/p); pseudo-distancia s = (k-1)·R. Sin derivadas ni malla. */
    vec2 rel = eP.xy - uVisor.xy, a = max(abs(rel) / uVisor.zw, vec2(0.05));
    float pw = uWell.w, kk = pow(pow(a.x, pw) + pow(a.y, pw), 1.0 / pw), Rm = 0.5 * (uVisor.z + uVisor.w);
    visorD = (kk - 1.0) * Rm;
    vec2 dk = pow(kk, 1.0 - pw) * pow(a, vec2(pw - 1.0)) * sign(rel) / uVisor.zw;
    float dDk = 0.0;
    if (visorD < uWell.y && visorD >= 0.0) { float u = 1.0 - visorD / uWell.y; dDk = -uWell.x * 6.0 * u * (1.0 - u) * Rm / uWell.y; }
    else if (visorD < 0.0) dDk = 2.0 * uWell.z * kk;
    wellG = dDk * dk * smoothstep(0.42, 0.72, vBN.z) * step(0.0, eP.z);
  } else if (uVisor.z > 0.5) {
    float vr = uVisorR > 0.5 ? uVisorR : uVisor.w;
    vec2 qb = abs(eP.xy - uVisor.xy) - uVisor.zw + vr;
    visorD = min(max(qb.x, qb.y), 0.0) + length(max(qb, 0.0)) - vr;
  }
#endif
  /* v14 · borde del panel: smoothstep de ancho fijo en unidades de la cara (igual en cualquier GPU) */
  float visorAA = ${deriv?"clamp(.65*fwidth(visorD),.10,.85)":".22"};
   float vinAA = 1.0 - smoothstep(-visorAA, visorAA, visorD);
  if (uVisor.z > 0.5 && front > 0.12 && visorD < 0.85) {
    if (fur && visorD < (uWell.w > 1.5 ? .48 : .85)) discard;
    if (uVisorIn < 0.5 && uVisorMat < 0.5 && uKind < 0.5) discard;   /* v11: el cuerpo cede el frente a la malla del visor */
  }

  vec3 colorPintado=uColor;
  if((uPintura>.5||uMaquillaje>.5) && (uKind<.5||fur) && uVisorMat<.5){
    vec3 local=(vBase-uPivot)/max(uExtent,vec3(.001));
    if(uPintura>.5)colorPintado=pintarNeo(local);
    if(uMaquillaje>.5)colorPintado=maquillar(colorPintado,local);
  }
  vec3 albedo = colorPintado; float ao = 1.0; float spec = uSpec;
  vec3 N = normalize(vN);
  if (!gl_FrontFacing && !fur) N = -N;
  if (uKind < 0.5 && !fur && (wellG.x != 0.0 || wellG.y != 0.0)) N = normalize(N + uNMf * vec3(vBN.z * wellG, 0.0));   /* v14 · labio y panel con normales analíticas: sin escalones */
  bool paisaje=uSol.z>0. && uFlat<.5 && (uKind<.5 || fur) && uVisorMat<.5;
  vec3 L = normalize(paisaje ? uSol : vec3(-0.45, 0.65, 0.62)), V = vec3(0.0, 0.0, 1.0), Hv = normalize(L + V);
  float kd = max(0.0, (dot(N, L) + 0.4) / 1.4);
  vec3 hemi = mix(vec3(0.34, 0.34, 0.38), vec3(0.66, 0.68, 0.74), 0.5 + 0.5 * N.y);
  float fill = max(0.0, dot(N, vec3(0.596, -0.099, 0.795))) * 0.22;
  float rim = pow(1.0 - max(N.z, 0.0), 3.0);
  vec3 lit; float alpha = 1.0; float rejHueco = -1.0, rejBrillo = 0.0; vec3 rejLuz = vec3(0.0);   /* Malla: cuánto de este punto es hueco de la rejilla y la luz del cordón (los ojos de malla negra) */
#ifndef NEO_BASE
  if (fur) {
    /* ---- pelo de verdad: capas (uKind 4) y hebras sueltas (uKind 5) ---- */
    /* v7 · cuenca OBA: campo de distancia (uEyeH.r, 0,5 = borde). El pelo se acorta al acercarse, sin calva. */
    float sd=8.0, tinC=0.0;
     if (uScrOn > 1.5) {
       if (uTin.z > 0.0) {
         // Mantener la tinta lisa incluso al parpadear o al inclinarse las puntas.
         vec3 normalRaiz=normalize(vBN);
         vec2 tuvF=tintaUV(vBase,normalRaiz), rT=vec2(0.25/uTin.z,uTin.w)*uFurLen*.6;
         if(tintaA(tuvF)*cuerpoA(vBase.xy)>.08 || tintaA(tintaUV(vC,normalRaiz))*cuerpoA(vC.xy)>.08)discard;
         for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854, r = mod(float(i), 2.0) < 0.5 ? 1.0 : 2.0; tinC += tintaA(tuvF + rT * r * vec2(cos(a), sin(a))) * (r < 1.5 ? 0.25 : 0.125); }
      } else if (front > 0.0 && euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0 && texture2D(uScrTex, euv).a * front > 0.3) discard;
    } else {
      if (uEyeFur > 0.5 && front > 0.0 && euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0)
        sd = (texture2D(uEyeH, euv).r - 0.5) * 7.6;
      if (et.r * front > 0.2 || sd < 0.10) discard;          // nunca encima de la cuenta del ojo
      if (uEyeMode < 1.5 && et.g * front > 0.5 && vH > 0.12) discard;  /* estilo 3d v6: hueco ancho */
    }
    /* fibras en una rejilla 3D con punto aleatorio por celda (sin costuras de proyección); mechones con ruido suave mezclado en 3 planos */
    vec3 Q = vBase * uFiberScale, cid = floor(Q);
    vec4 f = fract(sin(vec4(dot(cid, vec3(12.9898, 78.233, 37.719)), dot(cid, vec3(39.3468, 11.135, 83.155)), dot(cid, vec3(73.156, 52.235, 9.151)), dot(cid, vec3(27.17, 64.19, 45.71)))) * 43758.5453);
    vec3 wv = pow(abs(normalize(vBN)), vec3(4.0)); wv /= (wv.x + wv.y + wv.z + 1e-4);
    vec3 Pc = vBase * uFiberScale * (0.5 / 128.0);
    float clump = texture2D(uClump, Pc.zy).r * wv.x + texture2D(uClump, Pc.xz).r * wv.y + texture2D(uClump, Pc.xy).r * wv.z;
    clump = clamp((clump - 0.5) * 1.6 + 0.5, 0.0, 1.0);
    float h = vH, shade, tipT;
    if (uKind < 4.5) {
      float Hf = (0.3 + 0.7 * sqrt(f.r)) * (0.68 + 0.42 * clump);
      if (f.a > uDens) Hf *= 0.4;                           // menos densidad: más fibras cortas de fondo
      if (uEyeMode > 1.5) Hf *= mix(0.07, 1.0, smoothstep(0.75, 3.7, sd));
      else Hf *= mix(1.0, 0.18, press);
      Hf *= mix(1.,.27,smoothstep(.04,.55,tinC));
       if (h > Hf) discard;
      vec3 dq = Q - (cid + 0.2 + 0.6 * f.gba); vec3 nb = normalize(vBN); dq -= nb * dot(dq, nb);
      float r = 0.59 * pow(1.0 - h / max(Hf, 0.01), 0.48) + 0.085;
      if (length(dq) > r) discard;
      tipT = h / max(Hf, 0.01); shade = f.a;
      ao = mix(mix(0.74, 0.9, press), 1.0, pow(h, 0.6)) * (0.84 + 0.16 * clump);   // v5: sin «suciedad» oscura alrededor de los ojos
    } else {
      if (uEyeMode > 1.5) { if (sd < 0.10 - 0.08 * vSeed) discard; }
      else if (press > 0.6 && h > 0.3) discard;
      if(h>mix(1.,.17,smoothstep(.045,.35,tinC)))discard;
      tipT = h; shade = vSeed;
      ao = mix(0.74, 1.0, h) * (0.86 + 0.14 * clump);
    }
    vec3 T = normalize(vT);
    float tl = dot(T, L), kdiff = sqrt(max(0.0, 1.0 - tl * tl));
    float wrap = clamp((dot(N, L) + 0.65) / 1.65, 0.0, 1.0);
    float dif = wrap * mix(1.0, 0.55 + 0.45 * kdiff, 0.6);
    vec3 col = colorPintado * (.968 + .064 * shade) * mix(.96,1.04,tipT);
     col=mix(col,vec3(1.),(.085+.08*(1.-abs(N.z)))*tipT)*(.95+.075*clump);
    float s1 = kk(normalize(T + N * 0.18), Hv, 110.0), s2 = kk(normalize(T - N * 0.22), Hv, 28.0);
    float grazing = 1.0 - smoothstep(0.08, 0.85, abs(N.z));
    float back = smoothstep(-0.3, 0.8, dot(N.xy, vec2(0.66, -0.55)));
    lit = col * (hemi * uAmb * 0.85 + dif * uKey * 0.95 + fill) * ao;
    lit += (vec3(s1) * 0.055 + mix(col,vec3(1.),.24) * s2 * 0.15) * ao * (0.6 + 0.4 * wrap);
    lit += mix(col, vec3(1.0), 0.48) * grazing * (0.28 + 0.24 * back) * (0.4 + 0.6 * tipT);
    lit += uRimCol * rim * uRim * 0.7;
  } else {
    if (uKind > 0.5 && uKind < 1.5) {
      if (et.g * front > 0.5) discard;
      if (uHairFx > 0.5) {
        /* superficie del pelo con fibras: rayas finas a lo largo del peinado, oclusión en los surcos y brillo anisótropo */
        /* coordenadas a lo largo y a través del peinado: rayas largas y finas = mechones y hebras */
        vec3 nb = normalize(vBN), cm = normalize(vC - nb * dot(vC, nb) + vec3(1e-4)), bt = cross(nb, cm);
        float ac = dot(vBase, bt), al = dot(vBase, cm);
        float s1n = texture2D(uClump, vec2(ac * 0.21, al * 0.018)).r, s2n = texture2D(uClump, vec2(ac * 0.55, al * 0.045) + 0.37).g, s3n = texture2D(uClump, vec2(ac * 1.3, al * 0.1) + 0.71).r;
        float strand = clamp(0.25 * s1n + 0.35 * s2n + 0.4 * s3n, 0.0, 1.0), lock = s1n;
        vec4 f = vec4(strand, s3n, 0.0, 0.0);
        albedo *= (0.55 + 0.7 * strand) * (0.85 + 0.25 * lock);
        ao = 0.7 + 0.3 * strand;
        vec3 T = normalize(vT);
        float s1 = kk(normalize(T + N * (0.12 + 0.25 * (f.g - 0.5))), Hv, 90.0), s2 = kk(normalize(T - N * 0.2), Hv, 24.0);
        lit = albedo * (hemi * uAmb + kd * uKey + fill) * ao + (vec3(s1) * 0.3 * (0.4 + 0.8 * strand) + albedo * s2 * 0.45) * ao;
        float grazing = 1.0 - smoothstep(0.08, 0.85, abs(N.z));
        lit += mix(albedo, vec3(1.0), 0.3) * grazing * 0.16;
        lit += uRimCol * rim * uRim;
        spec = 0.0;
      } else {
        float g = 0.6 * sin((vBase.x * 1.1 + vBase.z * 0.8) * 1.7 + sin(vBase.y * 0.21) * 2.0) + 0.4 * sin((vBase.x * 2.9 - vBase.z * 2.3) * 1.3 + vBase.y * 0.4);
        albedo *= 0.955 + 0.045 * g;
      }
    }
#else
  {
#endif
    if (!(uKind > 0.5 && uKind < 1.5 && uHairFx > 0.5)) {
      lit = albedo * (hemi * uAmb + kd * uKey + fill) * ao;
      lit += vec3(pow(max(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * spec);
      lit += uRimCol * rim * uRim + vec3(0.05 * rim);
    }
#ifndef NEO_BASE
    if ((uKind < 0.5 || (uKind < 1.5 && uHairFx < 0.5)) && uMat > 0.5 && uMat < 1.5) {
      /* terciopelo (y el pelo esculpido, con el cuerpo de terciopelo): difuso apagado de frente, brillo de borde (sheen) del propio color y grano fino de pelo corto */
      vec2 tuv = triUV(vBase, vBN) * uNoiseScale * 2.0;
      float g = texture2D(uNoise, tuv).r, nz = clamp(dot(N,V),0.,1.), sheen = pow(1.0 - nz, 1.65);
      vec3 base = albedo * (0.74 + 0.075 * g);
      lit = base * (hemi * uAmb * 0.9 + kd * uKey * 0.85) * (0.82 + 0.18 * nz) + mix(base,vec3(1.),.22) * sheen * (.72+.36*kd) + mix(base,vec3(1.),.5)*.11*pow(max(dot(N,Hv),0.),5.) + uRimCol * rim * uRim * 0.6;
    } else if (uKind < 0.5 && uMat > 1.5 && uMat < 2.5) {
      /* cristal: transparente con tinte, fresnel, reflejo del estudio, refracción simulada, brillo especular y canto luminoso */
      float ndv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
      vec3 refl = env(reflect(-V, N)), refr = env(refract(-V, N, 0.68));
      vec3 tint = albedo, body = tint * (0.5 + 0.55 * refr * mix(tint, vec3(1.0), 0.4)) * mix(1.0, 0.8, 1.0 - ndv) + tint * 0.3 * pow(ndv, 1.5) * (0.6 + 0.4 * kd);
      float sp = pow(max(dot(N, Hv), 0.0), 160.0) * 2.2 + pow(max(dot(N, Hv), 0.0), 18.0) * 0.18;
      float edge = smoothstep(0.62, 0.97, 1.0 - ndv);
      float arco=pow(max(0.,1.-abs(ndv-.36)),16.);
       vec3 bordeCristal=mix(tint,vec3(.85,.96,1.),.68);
       lit = body + refl * (.06+F*1.17) + vec3(sp*.84) + bordeCristal*(edge*.76+.23*arco) + uRimCol * rim * uRim * 0.7;
      alpha = clamp(0.5 + 0.3 * (1.0 - ndv) + F * 0.4 + sp * 0.5 + edge * 0.3, 0.0, 1.0);
      if (uPass < 0.5) { lit *= 0.55; alpha *= 0.45; }   // pasada de caras interiores (reflejo interno)
    } else if (uKind < 0.5 && uMat > 2.5 && uMat < 3.5) {
      /* pelo (cuerpo bajo las capas): la raíz del pelaje, más oscura, con la misma trama de fibras */
      vec3 Q = vBase * uFiberScale, cid = floor(Q); float fr = fract(sin(dot(cid, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vec3 wv = pow(abs(normalize(vBN)), vec3(4.0)); wv /= (wv.x + wv.y + wv.z + 1e-4); vec3 Pc = Q * (0.5 / 128.0);
      float cl = texture2D(uClump, Pc.zy).r * wv.x + texture2D(uClump, Pc.xz).r * wv.y + texture2D(uClump, Pc.xy).r * wv.z;
      float wrap = clamp((dot(N, L) + 0.65) / 1.65, 0.0, 1.0);
      vec3 col = albedo * (0.795 + 0.065 * fr) * (0.88 + 0.21 * cl);
      col = mix(col, albedo * 0.92, press);                 // v5: la piel junto al ojo, del mismo tono que el pelo (sin anillo oscuro)
      lit = col * (hemi * uAmb * 0.9 + wrap * uKey * 0.9 + fill) + uRimCol * rim * uRim * 0.5;
    } else if (uKind < 0.5 && uMat > 3.5 && uMat < 4.5) {
      /* 10/12/2026 · malla tejida (referencia de usuario: la rejilla de un altavoz): cordones del color del cuerpo que dejan huecos en rombo, y por los huecos se ve
         un fondo más oscuro y azulado. Todas las medidas son a ojo: rombos de 1,6 unidades de ancho (el cuerpo mide unas 60), hueco de medio lado 0,25 y esquina 0,11 de celda.
         Dónde cae la trama: sobre el cuerpo desenrollado, como la tinta. A la posición de frente se le suma, hacia donde cae la superficie, lo que sobra de arco a esa
         profundidad (sobraArco): los rombos miden lo mismo delante y en el canto. Donde la superficie mira casi de frente (seno de la inclinación de 0,05 a 0,4, a ojo)
         el empuje se apaga, porque ahí no hay un «hacia dónde cae» que valga.
         La cara de detrás es simétrica y repite la trama de delante: se juntan en el canto como dos telas cosidas.
         Las muescas (uRejV: punto, hacia dónde mira y, en el largo de ese vector, hasta dónde llega de lado; hasta 12, medidas en avatar3d.js): en el valle entre dos
         lóbulos de un blob los empujes de un lado y del otro se cruzaban y la trama se plegaba. Cerca de una muesca (hasta uTinC[0] hacia dentro y de 1 a 1,5 veces su
         alcance de lado) se quita del empuje la parte que va hacia la línea del valle, y a menos de 1 a 3 unidades de esa línea (a ojo) todo lo que va de lado: cada
         flanco se desenrolla recto, como una pared. Sin muescas no cambia nada.
         Medido el 10/12/2026, triángulo a triángulo en la malla de calidad alta (mitad de delante) de los 14 blobs: sin la regla la trama se plegaba en el 1,9 % de la
         superficie del trébol y en el 7,8 % de ondas; con ella, 0 % en los 14. Trama estirada o encogida más de 2,5 veces: del 8,1 % al 0 % en el trébol y del 1,3 %
         al 0 % en Neo; en ondas queda un 11 %, por sus crestas.
         Descartado el mismo día: limitar el empuje por la inclinación (apretaba los rombos junto al canto de los lóbulos, hasta 5 veces), empujar solo según la
         inclinación (rombos estirados en el lateral de Neo, que es alto y casi recto), dar la vuelta al cuerpo por el eje vertical (rombos estirados detrás) y cerrar
         los huecos junto al canto (usuario: «se ve raro», media figura lisa) */
      vec3 nbM = normalize(vBN); float azM = min(abs(nbM.z), 0.9995), sM = sqrt(1.0 - azM * azM); vec2 dir0 = nbM.xy / max(sM, 1e-4), dirM = dir0;
      for (int i = 0; i < 12; i++) { vec4 mu = uRejV[i]; float anM = length(mu.zw); vec2 pm = vBase.xy - mu.xy, haciaM = mu.zw / max(anM, 1e-4), alLado = vec2(-haciaM.y, haciaM.x); float crM = dot(pm, alLado), npM = dot(dir0, alLado);
        dirM -= alLado * npM * max(crM * npM < 0.0 ? 1.0 : 0.0, 1.0 - smoothstep(1.0, 3.0, abs(crM))) * (1.0 - smoothstep(0.5, 1.0, -dot(pm, haciaM) / max(uTinC[0], 1e-3))) * (1.0 - smoothstep(anM, 1.5 * anM + 1e-3, abs(crM))); }
      vec2 rejQ = (vBase.xy + dirM * sobraArco(vBase.z) * smoothstep(0.05, 0.4, sM)) * 0.62, rejC = vec2(rejQ.x + rejQ.y, rejQ.x - rejQ.y), rejU = fract(rejC) - 0.5, rejA = abs(rejU);
      float dH = length(max(rejA - 0.14, 0.0)) + min(max(rejA.x, rejA.y) - 0.14, 0.0) - 0.11;   /* distancia al borde del hueco, en celdas: negativa dentro */
      float tH = clamp(dH / 0.25, 0.0, 1.0), pxH = ${deriv?"fwidth(rejC.x) + fwidth(rejC.y)":"0.5"}, aaH = clamp(pxH * 0.21, 0.01, 0.5);   /* pxH: celdas por píxel */
      vec2 gH = max(rejA - 0.14, 0.0); gH = gH / max(length(gH), 1e-4) * sign(rejU);
      /* el cordón es redondo: su normal se inclina hacia el hueco, más cuanto más cerca del borde */
      vec3 Nh = normalize(N - uNMf * vec3(vec2(gH.x + gH.y, gH.x - gH.y) * (0.46 * cos(tH * 1.5708)), 0.0));
      float kdH = max(0.0, (dot(Nh, L) + 0.4) / 1.4), grano = texture2D(uNoise, rejC * 0.05).r;
      vec3 cordon = albedo * (0.84 + 0.22 * grano) * (0.76 + 0.24 * sin(tH * 1.5708)) * (hemi * uAmb + kdH * uKey + fill) + vec3(pow(max(dot(Nh, Hv), 0.0), 24.0) * 0.08) + uRimCol * rim * uRim * 0.6;
      vec3 fondo = mix(albedo * 0.62, vec3(0.10, 0.14, 0.21), 0.12) * (hemi * uAmb + kd * uKey + fill) * (0.87 + 0.13 * smoothstep(0.0, 0.25, -dH));
      lit = mix(fondo, cordon, smoothstep(-aaH, aaH, dH));
      /* donde los cordones quedan a menos de unos 3 px (de lejos, o donde las líneas se juntan arriba y abajo) la trama se funde en su color medio en vez de hacer aguas */
      lit = mix(lit, (albedo * 0.80 + vec3(.005,.007,.01)) * (hemi * uAmb + kd * uKey + fill) + uRimCol * rim * uRim * 0.6, .38+.62*smoothstep(0.85, 1.45, pxH));
      rejHueco = mix(1.0 - smoothstep(-aaH, aaH, dH), 0.24, smoothstep(0.85, 1.45, pxH)); rejLuz = (0.84 + 0.22 * grano) * (0.76 + 0.24 * sin(tH * 1.5708)) * (hemi * uAmb + kdH * uKey + fill); rejBrillo = pow(max(dot(Nh, Hv), 0.0), 24.0);
    } else if (uKind < 0.5 && uMat > 4.5 && uMat < 5.5) {
      /* 12/12/2026 · plastilina (usuario): mate, abollada a mano (bultos de unas 7 unidades; el cuerpo mide unas 60), grano fino y, en algunas zonas, huellas
         dactilares (curvas de nivel de un ruido, que se apagan cuando ya no caben en los píxeles). Medidas a ojo */
      float b1 = vtri(vBase, vBN, 0.14, vec2(0.0)), b2 = vtri(vBase, vBN, 0.14, vec2(17.3, 5.1)), fi = vtri(vBase, vBN, 1.6, vec2(3.7, 9.2));
      float zona = smoothstep(0.62, 0.8, vtri(vBase, vBN, 0.045, vec2(8.1, 2.9))), hu = vtri(vBase, vBN, 0.22, vec2(4.4, 1.7)) * 46.0, hp = ${deriv?"fwidth(hu)":"1.0"}, huella = sin(hu) * zona * (1.0 - smoothstep(0.8, 2.0, hp));
      vec3 Nc = normalize(N + uNMf * vec3((b1 - 0.5) * 0.55 + (fi - 0.5) * 0.12 + huella * 0.06, (b2 - 0.5) * 0.55 + huella * 0.06, 0.0));
      float wr = clamp((dot(Nc, L) + 0.55) / 1.55, 0.0, 1.0); vec3 base = albedo * (0.93 + 0.08 * fi) * (1.0 - 0.05 * huella * huella);
      lit = base * (hemi * uAmb * 0.8 + wr * uKey + fill) + vec3(1.0, 0.97, 0.9) * pow(max(dot(Nc, Hv), 0.0), 12.0) * 0.07 + base * pow(1.0 - max(N.z, 0.0), 2.0) * 0.1 + uRimCol * rim * uRim * 0.35;
    } else if (uKind < 0.5 && uMat > 5.5 && uMat < 6.5) {
      /* 12/12/2026 · punto de lana (usuario): puntos en V de unas 1,75 unidades de ancho, sobre el cuerpo desenrollado como la malla (miden lo mismo en el canto);
         grano de lana y brillo de borde. De lejos, cuando un punto ya no cabe en unos 3 píxeles, se funde en su color medio. Medidas a ojo */
      vec2 kq = desenrolla(vBase, normalize(vBN)) * vec2(0.57, 0.71); float cu = fract(kq.x), rib = abs(cu - 0.5) * 2.0, v = fract(kq.y + rib * 0.45), stc = smoothstep(0.0, 0.3, v) * (1.0-smoothstep(0.62,1.0,v));
      float pk = ${deriv?"fwidth(kq.x) + fwidth(kq.y)":"0.2"}, lejos = smoothstep(0.35, 0.7, pk), g = texture2D(uNoise, triUV(vBase, vBN) * uNoiseScale * 2.0).r;
      vec3 Nk = normalize(N + uNMf * vec3((cu - 0.5) * 0.52, (v - 0.5) * 0.29, 0.0) * (1.0 - lejos)); float kdK = clamp((dot(Nk, L) + 0.5) / 1.5, 0.0, 1.0);
      vec3 base = albedo * mix((0.79 + 0.18 * stc * (1.0 - 0.32 * rib * rib)) * (0.95 + 0.08 * g), 0.86, lejos); float amK = mix(0.86 + 0.14 * (1.0 - rib * rib), 0.9, lejos);
      lit = base * (hemi * uAmb + kdK * uKey * 0.9 + fill) * amK + mix(base, vec3(1.0), 0.3) * pow(1.0 - max(N.z, 0.0), 2.4) * 0.3 + uRimCol * rim * uRim * 0.5;
    } else if (uKind < 0.5 && uMat > 6.5 && uMat < 7.5) {
      /* 12/12/2026 · cerámica esmaltada (usuario): el color algo más hondo, reflejo del estudio con fresnel y un brillo nítido de vidriado. A ojo */
      float ndv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0), dif = clamp((dot(N, L) + 0.25) / 1.25, 0.0, 1.0), nh = max(dot(N, Hv), 0.0); vec3 base = pow(albedo, vec3(1.18));
      lit = base * (hemi * uAmb * 0.75 + dif * uKey * 0.95 + fill) + env(reflect(-V, N)) * (0.05 + 0.85 * F) + vec3(pow(nh, 240.0) * 1.5 + pow(nh, 36.0) * 0.1) + uRimCol * rim * uRim * 0.35;
    } else if (uKind < 0.5 && uMat > 7.5 && uMat < 8.5) {
      /* 12/12/2026 · gominola (usuario: «añade más texturas»): goma de caramelo. Opaca, pero en los cantos y donde la luz entra de lado el color se aviva como si
         la luz saliera de dentro; brillo húmedo nítido y otro ancho. A ojo */
      float ndv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0), wr = clamp((dot(N, L) + 0.7) / 1.7, 0.0, 1.0), nh = max(dot(N, Hv), 0.0);
      vec3 vivo = min(albedo * 1.3 + 0.03, vec3(1.0)), base = mix(pow(albedo, vec3(1.5)) * 0.7, vivo, pow(1.0 - ndv, 1.1));   /* el centro, hondo y saturado; los cantos, vivos */
      lit = base * (hemi * uAmb * 0.5 + wr * uKey * 0.6 + 0.12) + vivo * pow(1.0 - ndv, 2.0) * 0.35 + env(reflect(-V, N)) * F * 0.9 + vec3(pow(nh, 160.0) * 0.8 + pow(nh, 30.0) * 0.06);
    } else if (uKind < 0.5 && uMat > 8.5 && uMat < 9.5) {
      /* 12/12/2026 · madera pintada: la veta (anillos estirados en vertical y deformados con ruido suave, unas 3 unidades entre vetas) se ve a través de la
         pintura del color del cuerpo; barniz con un brillo ancho. De lejos, si la veta no cabe en los píxeles, se apaga. A ojo */
      float vq = vBase.x * 0.3 + 2.2 * vtri(vBase, vBN, 0.06, vec2(2.1, 7.3)) + 0.4 * vtri(vBase, vBN, 0.4, vec2(5.5, 1.1)), vp = ${deriv?"fwidth(vq)":"0.2"};
      float veta = mix(smoothstep(0.55, 0.95, abs(sin(vq * 3.14159))), 0.35, smoothstep(0.4, 0.9, vp)), poro = vtri(vBase, vBN, 2.4, vec2(9.1, 3.3)), nh = max(dot(N, Hv), 0.0);
      vec3 base = albedo * (0.9 - 0.09 * veta) * (0.96 + 0.06 * poro);   /* con 0,16 y vetas cada 2 unidades parecía pelo */
      lit = base * (hemi * uAmb * 0.85 + kd * uKey * 0.95 + fill) + vec3(1.0, 0.96, 0.88) * (pow(nh, 22.0) * 0.12 + pow(nh, 6.0) * 0.04) + uRimCol * rim * uRim * 0.4;
    } else if (uKind < 0.5 && uMat > 11.5) {
       // Nácar: la capa exterior refleja el entorno y la interior vira con la incidencia.
       float nv=clamp(dot(N,V),0.,1.), nh=clamp(dot(N,Hv),0.,1.);
       float fase=8.6*(1.-nv)+.85*N.x-.65*N.y+.28*sin(dot(vBase,vec3(.18,.22,.07)));
       vec3 iris=.5+.5*cos(fase+vec3(.3,2.4,4.4));
       vec3 perla=mix(albedo,vec3(.94,.94,1.),.24);
       vec3 capa=mix(perla,vec3(.44)+.56*iris,.22+.38*(1.-nv));
       lit=capa*(.48+.48*kd+.14*nv)+.11*env(reflect(-V,N));
       lit+=vec3(.32*pow(nh,18.)+.46*pow(nh,115.)+.18*pow(1.-nv,3.));
     } else if (uKind < 0.5 && uMat > 10.5) {
#else
    if (uKind < 0.5 && uMat > 10.5) {
#endif
       // Gel coloreado: dispersión simulada en el borde y dos reflejos de estudio.
       vec2 uvGel=(vBase.xy-uPivot.xy)/max(uExtent.xy,vec2(1.0));
       vec3 nGel=normalize(N);
       float fres=pow(1.0-clamp(dot(nGel,V),0.0,1.0),1.6);
       float w=sin(uvGel.x*4.6+nGel.y*1.6+uvGel.y*2.7);
       float band=uvGel.y+0.12*w+0.19*nGel.x;
       vec3 tint=albedo;
      vec3 frio,calido;
       if(tint.b>tint.r && tint.g>tint.r && tint.r>.55){
         frio=vec3(.92,.97,1.);calido=vec3(.16,1.,.73);
       }else if(tint.b>tint.r && tint.b>tint.g){
         frio=vec3(.025,.61,1.);calido=vec3(1.,.08,.94);
       }else if(tint.g>tint.r){frio=vec3(.01,.46,.99);calido=vec3(.0,1.,.62);}
       else if(tint.g<.55){frio=vec3(1.,.07,.32);calido=vec3(1.,.67,.01);}
       else{frio=vec3(.98,.45,.0);calido=vec3(1.,.91,.05);}
       float blend=smoothstep(-.86,.87,band-.67*uvGel.x);
       vec3 bodyGel=mix(pow(tint,vec3(1.65)),mix(calido,frio,blend),.55);
       float wave=band+.50+.08*sin(uvGel.x*6.-nGel.y*2.);
       float caustic=exp(-abs(wave)*35.)+.62*exp(-abs(band+.74-.06*w)*56.);
       float edge=pow(fres,2.4);
       float lens=exp(-abs(wave+.11)*12.)*(.5+.5*sin(6.*uvGel.x-3.*uvGel.y));
       caustic+=.52*lens+.44*exp(-abs(wave+.14+.12*w)*53.);
       bodyGel*=.82+.18*smoothstep(.15,.83,length(uvGel));
       vec2 refl=nGel.xy-(paisaje ? L.xy : vec2(-.46,.63));
       vec2 axis=vec2(.73,.68);
       float streak=exp(-pow(abs(dot(refl,axis))*4.,2.)-pow(abs(dot(refl,vec2(-axis.y,axis.x)))*17.,2.));
       float glint=pow(max(0.,dot(nGel,normalize(vec3(L.x>0.?-.64:.64,.42,.64)))),180.);
       lit=bodyGel*(.78+.17*nGel.z+.10*w+.37*fres);
       lit=mix(lit,calido,.28*exp(-abs(wave)*6.));
       lit+=.18*bodyGel*pow(abs(nGel.y),3.);
       streak+=.72*exp(-pow(abs(dot(refl,axis)-.29)*24.,2.)-pow(abs(dot(refl,vec2(-axis.y,axis.x))+.055)*29.,2.));
       lit=mix(lit,vec3(1.),min(.95,.48*caustic+.68*edge+.09*fres));
       lit=mix(lit,vec3(1.),min(1.,1.4*streak+.95*glint+.16*pow(max(0.,nGel.y),6.)));
#ifndef NEO_BASE
      } else if (uKind < 0.5 && uMat > 9.5) {
      /* 12/12/2026 · metal: aluminio anodizado del color del cuerpo, cepillado en horizontal (rayas finas de ruido estirado), con el estudio reflejado y teñido.
         Como un altavoz o un mando de aluminio de color. A ojo */
      float cep = vnz(vec2(vBase.x * 0.06, vBase.y * 5.0)) * 0.6 + vnz(vec2(vBase.x * 0.15, vBase.y * 11.0) + 9.0) * 0.4, cp = ${deriv?"fwidth(vBase.y * 11.0)":"0.2"};
      cep = mix(cep, 0.5, smoothstep(0.5, 1.0, cp)); vec3 R = reflect(-V, N), Nm = normalize(N + uNMf * vec3(0.0, (cep - 0.5) * 0.12, 0.0)); float nh = max(dot(Nm, Hv), 0.0), ndv = max(dot(N, V), 0.0);
      lit = albedo * (0.2 + 0.32 * kd) * (0.92 + 0.16 * cep) + albedo * env(R) * (0.55 + 0.3 * cep) + mix(albedo, vec3(1.0), 0.6) * (pow(nh, 70.0) * 0.7 + pow(nh, 12.0) * 0.08) + vec3(0.08) * pow(1.0 - ndv, 3.0) + uRimCol * rim * uRim * 0.3;
#endif
    } else if (uKind > 1.5 && uKind < 2.5) {
      // Equipo siempre en dos tonos. Únicamente las lentes conservan transparencia.
      float kd2 = max(0.0, (dot(N, L) + 0.3) / 1.3);
      lit = colorPintado * mix(0.8, 1.0, smoothstep(0.45, 0.52, kd2));
      if (uMat > 2.5 && uMat < 3.5) {
        lit += vec3(0.35) * smoothstep(0.93, 0.95, dot(N, Hv));
      } else if (uMat > 3.5 && uMat < 4.5) {
        float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        alpha = clamp(uSpec + 0.35 * fresnel, 0.0, 1.0);
        if (uPass < 0.5) alpha = max(alpha * 0.5, uSpec);
        lit = colorPintado * 0.55 + vec3(0.6) * smoothstep(0.9, 0.92, dot(N, Hv));
      } else if (uMat > 4.5 && uMat < 5.5) {
        lit = colorPintado;
      }
    }
  }
  /* v5 · liso = acabado plano: un único color plano, sin luz, brillos, borde ni oclusión. La forma 3D se lee en la silueta al girar. */
  if (uKind < 0.5 && uMat < 0.5) {
    if (uClay > 0.5) {
      /* v13 · vinilo gomoso mate: luz envuelta, AO suave, casi sin especular */
      float wrap = clamp((dot(N, L) + 1.1) / 2.1, 0.0, 1.0);   /* v17 · difusa muy envolvente */
      float ao = mix(0.96, 1.0, clamp(0.55 + 0.45 * N.y, 0.0, 1.0));
      ao *= 0.97 + 0.03 * clamp(N.z + 0.2, 0.0, 1.0);
      float lipM = 1.0;
      if (uVisor.z > 0.5 && eP.z > 1.0 && uWell.x > 0.01) {   /* v25 · en Plano (sin pozo) no hay labio ni oclusión */
        /* v23 · el labio se hunde hacia el visor con una sombra de oclusión limpia y nítida (sin halo amarillo) */
        float cavity = (1.0 - smoothstep(0.0, 0.72, visorD)) * step(-0.3, visorD);   /* v25 · aún más fina */
        ao *= 1.0 - 0.86 * pow(cavity, 1.4) - 0.08 * cavity;   /* v24 · línea de oclusión fina, oscura y nítida */
        lipM = smoothstep(0.8, 4.2, visorD) + (1.0 - step(-0.3, visorD));
        lipM = clamp(lipM, 0.0, 1.0);
      }
      /* v18 · velo difuso muy suave arriba: amarillo claro pálido, no anaranjado, sin especular */
      /* v23 · mostaza uniforme: sin hotspot claro arriba/detrás; abajo oscurece suave hacia ámbar (#E09A10) */
      float sky = clamp(0.5 + 0.5 * N.y, 0.0, 1.0);
      float high = sky * sky * (0.55 + 0.45 * clamp(N.z * 0.5 + 0.5, 0.0, 1.0));
      vec3 clay = mix(colorPintado, vec3(1.0, 0.84, 0.30), 0.06 * high);
      float lowS = clamp(0.5 - 0.5 * N.y, 0.0, 1.0);
      clay *= mix(vec3(1.0), mix(vec3(0.84), vec3(1.15, 1.07, 0.64), uTintLow), smoothstep(0.30, 1.0, lowS));   /* v33 · los blobs oscurecen abajo sin el tinte ámbar de Neo */
      /* v23 · plástico soft-touch casi liso: poro muy fino y sutil (apenas perceptible de cerca, invisible a distancia) */
      vec3 pw = pow(abs(normalize(vBN)), vec3(8.0)); pw /= (pw.x + pw.y + pw.z);
      #define TRI(k, o) (texture2D(uNoise, vBase.yz * (k) + (o)).r * pw.x + texture2D(uNoise, vBase.xz * (k) + (o)).r * pw.y + texture2D(uNoise, vBase.xy * (k) + (o)).r * pw.z)
      float pn1 = TRI(9.5, vec2(0.0)), pn2 = TRI(9.5, vec2(0.37, 0.61));
      float pore = smoothstep(0.70, 0.95, pn1);                                       /* poros finos: motas diminutas */
      clay *= 1.0 - 0.022 * pore;
      vec3 Np = normalize(N + 0.035 * vec3(pn1 - 0.5, pn2 - 0.5, 0.0));             /* microrrelieve mínimo: solo matiza el satinado */
      /* v23 · satinado plástico suave más marcado: brillo ancho y difuso, sin puntos especulares */
      float ndh = max(dot(Np, Hv), 0.0);
      float sat = pow(ndh, 4.0) * 0.26;
      float satB = pow(ndh, 2.0) * 0.07;
      lit = clay * (hemi * 0.18 + wrap * uKey * 0.30 + fill * 0.12 + 0.53) * ao;
      lit += vec3(1.0, 0.94, 0.78) * (sat + satB) * 0.72 * lipM * (0.6 + 0.4 * ao);   /* satinado cálido, apagado sobre el labio */
      alpha = 1.0;
    } else { lit = colorPintado; alpha = 1.0; }
  }
#ifndef NEO_BASE
  if (uVisorMat > 0.5) {
    /* v11 · visor negro brillante (píldora): opaco, fresnel, highlight especular */
    vec3 base = uColor;
    float ndv = max(dot(N, V), 0.0);
    float F = 0.06 + 0.94 * pow(1.0 - ndv, 4.0);
    float hl = pow(max(dot(N, Hv), 0.0), 90.0);
    float hl2 = pow(max(dot(N, Hv), 0.0), 20.0);
    lit = base * (0.18 + 0.45 * kd + hemi * 0.2);
    lit += vec3(1.0) * hl * 0.95;
    lit += vec3(0.65, 0.75, 0.95) * hl2 * 0.22;
    lit += vec3(0.55, 0.65, 0.85) * F * 0.45;
    lit += uRimCol * rim * 0.25;
    alpha = 1.0;
  }
#endif
  // Luz en espacio de cámara antes de componer la pantalla y la tinta de los ojos.
  if(paisaje){
    float borde=1.-clamp(N.z,0.,1.);
    float arriba=smoothstep(-.48,.64,N.y);
    vec3 entorno=mix(uHorizonte,uCielo,arriba);
    float contraluz=max(0.,dot(N.xy,L.xy));
    float brillo=contraluz*contraluz;
    float rebote=1.-smoothstep(0.,.32,abs(N.y+.23));
    lit*=mix(vec3(1.),uCielo,.23-.13*kd);
    lit+=entorno*(.21*borde+.29*brillo+.13*rebote*borde)*(fur ? .56 : 1.);
    if(uMat>10.5 && !fur){
      vec3 r=reflect(-V,N);
      float franja=1.-smoothstep(.0,.19,abs(r.y+.1));
      lit+=.19*uHorizonte*franja*(.24+borde)+.12*uCielo*max(r.y,0.);
    }
  }
  /* v24 · ojos como luz emitida DENTRO del cristal: máscara suavizada (borde con caída), bloom de poco radio y atenuación del visor */
  float eyeB1 = 0.0, eyeB2 = 0.0, visAtt = 1.0; vec3 vlitS = vec3(0.0);
#ifndef NEO_BASE
  if (uClay > 0.5 && uVisorIn > 0.5 && uVisor.z > 0.5 && uEyeRect.w > 0.5 && front > 0.0 && euv.x > -0.2 && euv.x < 1.2 && euv.y > -0.2 && euv.y < 1.2) {
    float tx = uEyeTexel * 0.625;
    vec2 o1 = vec2(tx * 3.2, 0.0), o2 = vec2(0.0, tx * 3.2), o3 = vec2(tx * 2.3, tx * 2.3), o4 = vec2(tx * 2.3, -tx * 2.3);
    eyeB1 = (et.r * 2.0 + texture2D(uEyeTex, euv + o1).r + texture2D(uEyeTex, euv - o1).r + texture2D(uEyeTex, euv + o2).r + texture2D(uEyeTex, euv - o2).r
           + texture2D(uEyeTex, euv + o3).r + texture2D(uEyeTex, euv - o3).r + texture2D(uEyeTex, euv + o4).r + texture2D(uEyeTex, euv - o4).r) / 10.0;
    vec2 q1 = vec2(tx * 9.0, 0.0), q2 = vec2(0.0, tx * 9.0), q3 = vec2(tx * 6.4, tx * 6.4), q4 = vec2(tx * 6.4, -tx * 6.4);
    eyeB2 = (texture2D(uEyeTex, euv + q1).r + texture2D(uEyeTex, euv - q1).r + texture2D(uEyeTex, euv + q2).r + texture2D(uEyeTex, euv - q2).r
           + texture2D(uEyeTex, euv + q3).r + texture2D(uEyeTex, euv - q3).r + texture2D(uEyeTex, euv + q4).r + texture2D(uEyeTex, euv - q4).r) / 8.0;
    eyeB1 *= front; eyeB2 *= front;
  }
  if (uOrbe.w < .5 && uVisorIn > 0.5 && uVisorMat < 0.5 && uKind < 0.5 && uVisor.z > 0.5 && eP.z > 1.0 && front > 0.04) {
    /* v13 · panel satinado en la cavidad. El corte usa vinAA (fwidth / fallback) para no serrarse en 3/4. */
    float borde=visorD/max(.5*(uVisor.z+uVisor.w),1.);
     if(uClasica<.5 && borde>0. && borde<.3){
       lit=pow(pow(max(lit,vec3(0.)),vec3(2.2))*(1.-.66*exp(-borde*32.))+.16*exp(-abs(borde-.067)*42.),vec3(1./2.2));
     }
     float vin = vinAA;
    if (vin > 0.001) {
      // Cristal de Neo V2. La distancia al borde sirve para el óvalo y el cuadrado.
       vec2 panel=(eP.xy-uVisor.xy)/uVisor.zw;
       float radio=clamp(1.0+visorD/(.5*(uVisor.z+uVisor.w)),0.,1.);
       float brillo=exp(-abs(radio-.949)*63.)*smoothstep(.12,.308,panel.y*.295-.106*panel.x);
       vec3 cristal=vec3(.0012,.0012,.0016)+vec3(.011,.009,.009)*pow(radio,6.);
       vec3 vlit=pow(cristal+vec3(.14,.14,.17)*brillo,vec3(1./2.2));
       float crease=1.-smoothstep(0.,1.,-visorD);
       if(uClasica>.5){
          float tono=.146+(.062*smoothstep(-.15,1.,panel.y)-.022*smoothstep(.1,1.,-panel.y)-.016*panel.x)*smoothstep(0.,3.5,-visorD);
          vlit=vec3(tono,tono,tono*1.015)*(1.-.62*crease*step(.01,uWell.x))*(.94+.06*smoothstep(0.,7.,-visorD));
        }
        visAtt=1.;
       vlitS=vlit;
       if (uAlertBg.a > 0.001) {
        /* v25 · alerta: la pantalla se tiñe (error rojo, advertencia ámbar, info azul) con resplandor suave que respira; conserva degradado y viñeta */
        float rr = length(panel*vec2(1.,1.15));
        float shade = 1.+.25*panel.y-.09*panel.x;
        vec3 abg = uAlertBg.rgb * shade * (0.80 + 0.22 * uAlertGl.a);
        float edgeG = 1.0 - smoothstep(0.0, 4.5, -visorD);
        vec3 aglow = uAlertGl.rgb * (0.10 * (1.0 - smoothstep(0.0, 1.05, rr)) + 0.09 * edgeG) * (0.55 + 0.45 * uAlertGl.a);
        aglow += uAlertGl.rgb * eyeB2 * 0.10;
        vec3 va = (abg + aglow) * (1.0 - crease * step(0.01, uWell.x) * 0.8);
        vlit = mix(vlit, va, uAlertBg.a);
      }
      if (uScrOn > 0.5 && euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0) {   /* v26 · tele en color: dibujos y fondos de color sobre el panel, los ojos encima */
        vec4 scr = texture2D(uScrTex, euv);
         if(uInterior>1.5 && uInterior<2.5){
           vec2 offset=vec2(0.,.005);
           float perfil=texture2D(uScrTex,euv-offset).a-texture2D(uScrTex,euv+offset).a;
           vlit+=vec3(.17,.14,.12)*max(0.,perfil);
           scr.rgb*=1.-.12*max(0.,-perfil);
         }
         vlit = mix(vlit,scr.rgb,scr.a);
         vlitS = mix(vlitS,scr.rgb,scr.a*.6);
      }
      lit = mix(lit, vlit, vin);
       // El panel frontal es opaco incluso si la carcasa es de cristal.
       if(uMat>1.5 && uMat<2.5 && uPass>.5)alpha=mix(alpha,1.,vin);
    }
  }
#endif
  if (uScrOn > 1.5 && uKind < 0.5 && uTin.z > 0.0) {   /* 10/12/2026 · Tinta viva: la tinta envuelve el cuerpo. El cuerpo es una silueta inflada (cara de delante y de detrás),
       así que la textura es un panorama de 4 medios anchos DESENROLLADOS: el centro es la cara de delante, a los lados el canto y en los dos extremos la de detrás
       (la costura queda en mitad de la espalda). uTin = (centro x, borde de arriba, medio ancho desenrollado, 1 / alto desenrollado). Lo que sale por un lado
       sigue por el canto, pasa por detrás y vuelve por el otro. Solo da la vuelta en horizontal: por arriba y por abajo la tinta se acaba en el borde */
    /* desenrollado: en el canto el camino real por la superficie es más largo que su sombra plana. Cuánto sobra a cada altura (profundidad) lo trae
       la tabla uTinC, medida en la malla (de z = 0 a z = uTinZ); se suma a la posición plana hacia donde cae la superficie. En lo plano no cambia nada */
    vec2 tuv = tintaUV(eP, normalize(vBN));
    if (tuv.y > 0.0 && tuv.y < 1.0) { vec4 scrT = texture2D(uScrTex, tuv); scrT.a *= cuerpoA(eP.xy); vec3 tc = scrT.rgb * (0.88 + 0.12 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
#ifndef SOLO_INTERNO2
      if (uTinRel.x > 0.0 && scrT.a > 0.01) {   /* 11/12/2026 · ojos «Píldora» en 3D: cúpula de vinilo. Altura = tinta promediada en anillos de 1/3, 2/3 y 1 medio ancho
           de la píldora (uTinRel, en la textura): su pendiente inclina la normal. En la textura y crece hacia abajo, en pantalla hacia arriba */
        vec2 gr = vec2(0.0); float m = 0.0;
        for (int j = 1; j <= 3; j++) { float r = float(j) / 3.0; for (int i = 0; i < 8; i++) { float an = float(i) * 0.7853982 + float(j) * 0.39; vec2 d = vec2(cos(an), sin(an));
          float a = texture2D(uScrTex, tuv + d * uTinRel * r).a; gr += d * a; m += a; } }
        gr /= 7.5; m /= 24.0;   /* gr: hacia donde hay más tinta (0 en el centro, ~1 en el canto); m: 1 dentro, ~0,5 en el canto */
        vec3 Nr = normalize(N + vec3(-gr.x, gr.y, 0.0) * 1.7); float kr = max(0.0, (dot(Nr, L) + 0.35) / 1.35), hr = max(dot(Nr, Hv), 0.0), fr = pow(1.0 - max(Nr.z, 0.0), 2.0);
        tc = tc * (0.42 + 0.7 * kr) + lit * 0.32 * fr * smoothstep(0.2, -0.6, Nr.y)   /* abajo, el canto refleja el color del cuerpo */
           + vec3(smoothstep(0.86, 0.97, pow(hr, 18.0)) * 0.85 + pow(hr, 10.0) * 0.1);   /* vinilo: un brillo blanco nítido arriba a la izquierda y otro ancho y suave; números a ojo */
      }
      else if (uTinB.x > 0.0 && scrT.a > 0.01) {   /* 12/12/2026 · Tinta y Pastilla toman el acabado del cuerpo (usuario). Relieve: la pendiente de la tinta en dos anillos de uTinB
           (0,04 del radio del ojo) inclina la normal. Ningún acabado pone un punto blanco: los reflejos van en banda, en el bisel. Todo a ojo */
        vec2 gb = vec2(0.0); float mb = 0.0;
        for (int j = 1; j <= 2; j++) { float r = float(j) / 2.0; for (int i = 0; i < 8; i++) { float an = float(i) * 0.7853982 + float(j) * 0.39; vec2 d = vec2(cos(an), sin(an));
          float a = texture2D(uScrTex, tuv + d * uTinB * r).a; gb += d * a; mb += a; } }
        gb /= 5.0; mb /= 16.0;   /* gb: hacia donde hay más tinta (0 en el centro, ~1 en el borde); mb: 1 dentro, ~0,5 en el borde */
        vec3 ink = scrT.rgb, Nb = normalize(N + vec3(-gb.x, gb.y, 0.0) * 1.3); float kb = max(0.0, (dot(Nb, L) + 0.35) / 1.35), hb = max(dot(Nb, Hv), 0.0), gz = 1.0 - max(Nb.z, 0.0);
        if (uMat < 0.5) tc = ink * (0.5 + 0.55 * kb) + vec3(1.0, 0.95, 0.85) * pow(hb, 28.0) * 0.12;   /* 3D: pintura algo levantada del vinilo, con satinado ancho */
        else if (uMat < 1.5) { float g = texture2D(uNoise, triUV(vBase, vBN) * uNoiseScale * 2.0).r; tc = ink * (0.78 + 0.28 * g) * (0.85 + 0.15 * kb) + vec3(0.025 + 0.05 * g) * (0.6 + 0.4 * kb) + mix(ink, vec3(1.0), 0.45) * pow(gz, 2.2) * 0.2; scrT.a *= smoothstep(0.3, 0.5, mb + (g - 0.5) * 0.5); }   /* terciopelo: fieltro con grano y el borde con pelusa */
        else if (uMat > 2.5 && uMat < 3.5) tc = ink * (0.35 + 0.3 * kb);   /* peluche: ojos mates sobre la base lisa */
        else if (uMat > 6.5 && uMat < 7.5) { vec3 rf = env(reflect(-V, Nb)); rf = rf / (1.0 + 1.2 * rf); tc = ink * (0.32 + 0.5 * kb) + rf * (0.06 + 0.75 * pow(gz, 1.4)) * (uMat > 6.5 ? 1.25 : 1.0); }   /* cerámica: esmalte negro */
        else if (uMat > 4.5 && uMat < 5.5) { float f = vtri(vBase, vBN, 1.6, vec2(3.7, 9.2)); tc = ink * (0.55 + 0.45 * kb) * (0.93 + 0.1 * f) + vec3(pow(hb, 8.0) * 0.05); }   /* plastilina: mate, con relieve y grano */
        else if (uMat > 5.5 && uMat < 6.5) { float s = dot(desenrolla(vBase, normalize(vBN)), vec2(0.55, 0.85)) * 1.65, sp = ${deriv?"fwidth(s)":"0.3"}, th = mix(sin(fract(s) * 3.14159), 0.64, smoothstep(0.3, 0.6, sp));
          tc = ink * (0.45 + 0.55 * th) * (0.8 + 0.25 * kb) + vec3(0.06) * th * (0.5 + 0.5 * kb) + mix(ink, vec3(1.0), 0.5) * pow(th, 10.0) * 0.12; }   /* punto: bordado, hilos en diagonal de unas 0,9 unidades (con 0,4 no se veían) */
        else if (uMat > 7.5 && uMat < 8.5) { float ndv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0), nh = max(dot(N, Hv), 0.0);
          tc = mix(ink, albedo * 0.3, 0.22) * (0.75 + 0.35 * kb) + env(reflect(-V, N)) * F * 0.9 + vec3(pow(nh, 160.0) * 0.8 + pow(nh, 30.0) * 0.06); }   /* gominola: la tinta, dentro de la goma; el brillo húmedo le pasa por encima */
        else if (uMat > 8.5 && uMat < 9.5) { float vq = vBase.x * 0.3 + 2.2 * vtri(vBase, vBN, 0.06, vec2(2.1, 7.3)) + 0.4 * vtri(vBase, vBN, 0.4, vec2(5.5, 1.1)), veta = smoothstep(0.55, 0.95, abs(sin(vq * 3.14159)));
          tc = ink * (0.7 + 0.35 * kb) + vec3(0.035) * (1.0 - veta) + vec3(1.0, 0.96, 0.88) * pow(hb, 22.0) * 0.1; }   /* madera: pintura negra; la veta se nota debajo */
        else if (uMat > 10.5) { tc=ink*(.38+.36*kb)+vec3(.14*pow(gz,3.)); } else if (uMat > 9.5) { vec3 rf = env(reflect(-V, Nb)); rf = rf / (1.0 + 1.2 * rf); tc = ink * (0.3 + 0.4 * kb) + rf * (0.1 + 0.6 * pow(gz, 1.2)); }   /* metal: esmalte negro incrustado */
      }
      if (uOjosAc > 0.5 && scrT.a > 0.01 && uMat > 1.5 && uMat < 2.5) {   /* cristal: la tinta va dentro y los reflejos del cristal le pasan por encima (antes los borraba) */
        float ndv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0), sp = pow(max(dot(N, Hv), 0.0), 160.0) * 2.2 + pow(max(dot(N, Hv), 0.0), 18.0) * 0.18;
        tc = mix(tc, albedo * 0.35, 0.06) + env(reflect(-V, N)) * F * 1.3 + vec3(sp) + mix(albedo, vec3(1.0), 0.55) * smoothstep(0.62, 0.97, 1.0 - ndv) * 0.75; if (uPass < 0.5) tc *= 0.55; }
      if (uOjosAc > 0.5 && scrT.a > 0.01 && uMat > 3.5 && uMat < 4.5 && rejHueco >= 0.0) {   /* malla: los ojos son la misma rejilla en negro (usuario): cordones del color de la tinta, con su luz y un brillo suave, y huecos más oscuros */
        tc = mix(scrT.rgb * rejLuz + vec3(0.05) * rejLuz + vec3(0.12 * rejBrillo), scrT.rgb * 0.25, rejHueco); }
#endif
      if(uInterior > 2.5) {
        tc = scrT.rgb;
      } else if(uInterior > 1.5) {
        // Interno 2. Borde suave con la luz del material. El rubor queda fuera de la máscara.
        vec2 d = vec2(.0013,.0055);
        float arriba = texture2D(uScrTex,tuv-d).a;
        float abajo = texture2D(uScrTex,tuv+d).a;
        float perfil = (arriba-abajo)*smoothstep(.43,.88,max(arriba,abajo));
        lit *= 1.0 + .29*min(0.0,perfil);
        lit += (1.0-lit)*.24*max(0.0,perfil);
        tc = scrT.rgb * (1.0 - .18*max(0.0,-perfil));
#ifndef SOLO_INTERNO2
      } else if(uInterior > 0.5) {
        // Sombra arriba y reflejo del tono del cuerpo abajo (a ojo, 18/12/2026).
        vec2 d = vec2(0.0,0.008);
        vec2 o = vec2(0.0017,0.0);
        float sup = texture2D(uScrTex,tuv-d).a;
        float inf = texture2D(uScrTex,tuv+d).a;
        float lado = texture2D(uScrTex,tuv-o).a - texture2D(uScrTex,tuv+o).a;
        // El rubor llega al 42 % de opacidad. Solo la tinta densa del ojo y
        // sus bordes reciben relieve, incluida la parte exterior del bisel.
        float ojo=smoothstep(.43,.75,max(scrT.a,max(sup,inf)));
        float labio=clamp(sup-inf+0.32*lado,-1.0,1.0)*ojo;
        float bisel = max(labio,0.0);
        lit*=1.0+min(labio,0.0)*.26;
        lit=mix(lit,vec3(1.0),.28*bisel);
        if(ojo>0.0 && max(max(scrT.r,scrT.g),scrT.b)<.37){
          float luz=smoothstep(.31,.67,tuv.y);
          float techo=.28*sup+.32*texture2D(uScrTex,tuv-2.0*d).a
                     +.24*texture2D(uScrTex,tuv-3.0*d).a+.16*texture2D(uScrTex,tuv-4.0*d).a;
          vec3 fondo=mix(vec3(.045,.074,.115),vec3(.125,.206,.268),luz);
          fondo*=.58+.42*techo;
          tc=mix(tc,fondo+vec3(.043,.061,.079)*bisel,ojo);
        }
#endif
      }
      lit = mix(lit, tc, scrT.a); if (uOjosAc > 0.5 && uMat > 1.5 && uMat < 2.5 && uPass > 0.5) alpha = mix(alpha, 0.9, scrT.a); }
  } else
  if (uScrOn > 1.5 && uKind < 0.5 && front > 0.0 && euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0) {   /* v33 · ojitos: la capa de color va sobre el cuerpo (sin visor) */
    vec4 scrO = texture2D(uScrTex, euv); lit = mix(lit, scrO.rgb * (0.88 + 0.12 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0)), scrO.a * front);
  }
  if (uFlat > 0.5 && uKind > 0.5 && uKind < 1.5) { lit = uColor * mix(0.82, 1.0, smoothstep(0.45, 0.52, kd)); alpha = 1.0; }   /* 11/12/2026 · con el cuerpo en plano, el pelo también: dos tonos sin brillos, como los complementos (0,82 a ojo) */
  if (uKind > 5.5) { /* v7 · cintas de color (done): color plano con un leve borde */ lit = uColor; alpha = 1.0; }
  lit *= uDim;
  if (uKind < 0.5) {
    float e = et.r * front;
    if (uVisorIn > 0.5 && uVisor.z > 0.5) e *= 1.0 - smoothstep(-2.2, -1.3, visorD);   /* v14 · los ojos nunca salen del panel */
    ${deriv?"float w = max(fwidth(e) * 1.15, 0.035); float k = smoothstep(0.5 - w, 0.5 + w, e);":"float k = smoothstep(0.28, 0.72, e);"}
    bool eyeIn = uClay > 0.5 && uVisorIn > 0.5 && uVisor.z > 0.5 && visAtt < 1.5 && vlitS.r > 0.0;
    if (eyeIn) { k = smoothstep(0.18, 0.86, mix(eyeB1 * (1.0 - smoothstep(-2.2, -1.3, visorD)), e, 0.35)); }   /* v24 · borde con caída suave (antialias ancho) */
    vec3 ink = uInk;
    if (uClay > 0.5) {
      float glint = 0.0;   /* v16 · ojos mate: sin brillo */
      ink = mix(ink, vec3(1.0), glint);
    }
    if (eyeIn) {
      /* v24 · blanco cálido apagado (~#ECE8DF), degradado hacia el borde, viñeteado y velo del cristal mate por encima */
      ink *= vec3(0.985, 0.972, 0.950);   /* v25 · algo más brillante (~#EDE9E3) */
      ink *= mix(0.93, 1.0, smoothstep(0.50, 0.98, eyeB1));
      ink *= mix(1.0, visAtt, 0.28);
      ink = mix(ink, vlitS, 0.07);
      if (uAlertBg.a > 0.001) ink = mix(ink, ink * mix(vec3(1.0), normalize(uAlertGl.rgb + 1.2) * 1.62, 0.40), uAlertBg.a);   /* v25 · los ojos toman un tinte leve del color de la alerta */
    }
#ifndef NEO_BASE
    float sdE = (texture2D(uEyeH, euv).r - 0.5) * 7.6;
    if (uEyeMode > 1.5 && uEyeFur > 0.5) {
      /* v7 · cuenta OBA fluffy: cúpula local por el gradiente del SDF (cada ojo por separado), no el centro de la textura */
      vec2 txe = vec2(max(uEyeTexel, 1.0 / 512.0), 0.0);
      float sdx = (texture2D(uEyeH, euv + txe.xy).r - texture2D(uEyeH, euv - txe.xy).r);
      float sdy = (texture2D(uEyeH, euv + txe.yx).r - texture2D(uEyeH, euv - txe.yx).r);
      vec2 grad = vec2(sdx, -sdy); float gl = length(grad); grad = gl > 1e-5 ? grad / gl : vec2(0.0);
      float inside = clamp(-sdE / 2.2, 0.0, 1.0);
      float rho = 1.0 - pow(inside, 0.7);
      float cap = sqrt(max(0.02, 1.0 - rho * rho));
      vec3 dome = normalize(vec3(grad * rho * 0.85, cap));
      vec3 Ne = normalize(mix(N, dome, 0.85));
      vec2 key = Ne.xy - vec2(0.59, 0.22);
      key = vec2(key.x - 0.76 * key.y, key.y) / vec2(0.55, 0.70);
      vec2 fill = Ne.xy - vec2(0.61, 0.12);
      fill = vec2(fill.x - 0.37 * fill.y, fill.y) / vec2(0.47, 1.01);
      float stripLight = 0.28 * exp(-dot(key, key));
      float sideLight = 0.10 * exp(-dot(fill, fill));
      float inkValue = max(uInk.r, max(uInk.g, uInk.b));
      vec3 bead = uInk * sqrt(max(inkValue, 0.15)) * (0.55 + 0.28 * Ne.z + 0.12 * inkValue);
      vec3 reflection = mix(vec3(1.0), uColor, 0.28) * stripLight + mix(vec3(1.0), uColor, 0.72) * sideLight;
      bead += reflection * smoothstep(-0.12, 0.55, -sdE);
      ink = bead * uDim;
      /* pliegue de la cuenca en el pelo alrededor (sin aro claro): se aplica sobre lit del cuerpo, fuera de la tinta */
      float crease = (1.0 - k) * (1.0 - smoothstep(-0.12, 1.8, sdE)) * 0.22;
      lit *= 1.0 - crease;
    } else if (uEyeMode > 0.5 && uEyeMode < 1.5 && uEyeStyle > 0.5 && e > 0.002) {
      /* v6 · bisel (opción no por defecto) */
      vec2 tx = vec2(uEyeTexel, 0.0);
      float h0 = texture2D(uEyeH, euv).r;
      float hx = texture2D(uEyeH, euv + tx.xy).r - texture2D(uEyeH, euv - tx.xy).r, hy = texture2D(uEyeH, euv + tx.yx).r - texture2D(uEyeH, euv - tx.yx).r;
      vec2 g = vec2(hx, -hy) / (2.0 * uEyeTexel) * uEyeRect.z * uEyeBump;
      vec3 Ne = normalize(N - uNMf * vec3(g, 0.0));
      float nh = max(dot(Ne, Hv), 0.0);
      if (uFlat > 0.5) {
        float gl2 = length(g); vec2 dn = gl2 > 1e-4 ? -g / gl2 : vec2(0.0);
        float hl = smoothstep(0.32, 0.45, gl2) * smoothstep(0.55, 0.75, dot(dn, vec2(-0.6, 0.8))) * smoothstep(0.08, 0.25, h0);
        ink = mix(uInk, vec3(1.0), 0.9 * hl * front);
      } else {
        float kde = max(0.0, (dot(Ne, L) + 0.35) / 1.35), ndv = max(Ne.z, 0.0);
        ink = uInk * (0.7 + 0.42 * kde) + vec3(pow(nh, 70.0) * 1.1 + pow(nh, 9.0) * 0.06) + env(reflect(-V, Ne)) * 0.1 * (0.3 + 0.7 * pow(1.0 - ndv, 2.0));
        ink *= uDim;
      }
    }
    if (uEyeMode > 0.5 && uEyeMode < 1.5 && uEyeStyle > 0.5 && uFlat < 0.5 && uEyeFur < 0.5) { float ring = texture2D(uEyeH, euv).g * front * (1.0 - k); lit *= 1.0 - 0.2 * ring; }
#endif
    lit = mix(lit, ink, k); alpha = mix(alpha, 1.0, k);
  }
  ${v2?`if (uOrbe.w >= 0. && (uKind<.5 || fur)) {
    vec3 bounce=vec3(0.);
    if(uAlturaOrbe>0.){
      vec3 d=uNMf*(vec3(0.,uAlturaOrbe,0.)-vP)/60.;
      float strength=1.5*(.3+.7*max(0.,dot(N,normalize(d))))/(1.+18.*dot(d,d));
      bounce=(.06+1.23*uOrbe.rgb)*strength;
      if(uFlat<.5) lit=mix(lit,normalize(.055+uOrbe.rgb)*1.3,clamp(strength*.67,0.,.75));
    }
    if(uOrbe.w>.5 && uKind<.5 && vBase.z>1. && front>.04 && visorD<4.) {
      lit=caraNeoV2(lit,bounce);
      alpha=mix(alpha,1.,vinAA);
    }
  }`:""}
  if (uLumbre.x > 0.0) {
    // Luz de la gruta sobre el cuerpo y el equipo. La tinta y los negros conservan el contraste.
    float caraLuz = max(0.0, dot(N, normalize(vec3(uLumbre.y, 0.64, 0.27))));
    float bordeLuz = pow(1.0 - clamp(N.z, 0.0, 1.0), 1.55);
    float rebote = smoothstep(0.22, 0.98, -N.y);
    lit *= mix(vec3(0.72, 0.76, 0.85), vec3(0.92, 0.94, 1.0), caraLuz);
    lit *= vec3(1.0) - rebote * vec3(0.32, 0.26, 0.08);
    lit += uRimCol * uLumbre.x * (0.25 * caraLuz * caraLuz + 0.82 * bordeLuz + 0.25 * rebote)
         * smoothstep(0.06, 0.45, max(lit.r, max(lit.g, lit.b)));
  }
  if(uFlat<.5) lit*=1.-vContacto*vContacto*vec3(.39,.36,.28);
  lit += (texture2D(uNoise, gl_FragCoord.xy / 64.0).g - 0.5) / 255.0;   // tramado de ±½ nivel: sin bandas en degradados suaves
  gl_FragColor = vec4(lit * alpha, alpha);
}`;function hexRgb(c){c=String(c||"#ffffff").trim();if(/^#[0-9a-f]{3}$/i.test(c))c="#"+c.slice(1).split("").map(x=>x+x).join("");const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return[1,1,1];const n=parseInt(m[1],16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]}function prepare(canvas,opts={}){const attrs={alpha:true,antialias:opts.antialias!==false,premultipliedAlpha:true,depth:true,stencil:false,preserveDrawingBuffer:!!opts.preserve,powerPreference:"low-power",failIfMajorPerformanceCaveat:false};const gl=canvas.getContext("webgl",attrs)||canvas.getContext("experimental-webgl",attrs);if(!gl)return null;const deriv=!!gl.getExtension("OES_standard_derivatives");function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s}const A={aPos:0,aNrm:1,aBase:2,aBN:3,aT:4,aM:5,aC:6,aF:7};const v2=deriv&&opts.visorV2&&NA.neoV2;const parallel=gl.getExtension("KHR_parallel_shader_compile");const prefix=opts.soloInterno2?"#define SOLO_INTERNO2\n":"";const base=!!opts.base&&!!opts.soloInterno2;const source=prefix+FS(deriv,v2);const pending=link(VS,(base?"#define NEO_BASE\n":"")+source,A);let extended;function ampliar(){if(!extended&&base){extended=link(VS,source,A);gl.flush()}return extended}gl.flush();return{gl,deriv,pending,program,A,base,ampliar};function link(vertex,fragment,attributes={}){const p=gl.createProgram(),shaders=[];for(const[type,source2]of[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const shader=sh(type,source2);gl.attachShader(p,shader);shaders.push(shader);gl.deleteShader(shader)}for(const k in attributes)gl.bindAttribLocation(p,attributes[k],k);gl.linkProgram(p);if(parallel)gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR);return()=>validate(p,shaders)}function program(...args){return link(...args)()}function validate(p,shaders){if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const log=shaders.filter(s=>!gl.getShaderParameter(s,gl.COMPILE_STATUS)).map(s=>gl.getShaderInfoLog(s)).join(" ");const reason=log?"shader: "+log:"material: "+gl.getProgramInfoLog(p);gl.deleteProgram(p);throw new Error(reason)}return p}}function create(canvas,opts={}){const{gl,deriv,pending,program,A,base,ampliar}=opts.prepared||prepare(canvas,opts);let prog=pending(),completo=!base;let renderer="desconocido";try{const dbg=gl.getExtension("WEBGL_debug_renderer_info");renderer=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}catch(e){}const U={},gestos=["blink","gaze","miradaY","ola","faceTime","faceAmount","drowsy"];function activar(){gl.useProgram(prog);for(const n of["uClasica","uMaquillaje","uPintura","uObjeto","uCuerpo","uCuerpoB","uTin","uTinRel","uTinB","uInterior","uLumbre","uOjosAc","uTinZ","uTintaPlana","uTinC","uRejV","uTintLow","uScrTex","uScrOn","uAlertBg","uAlertGl","uMVP","uNM","uShell","uPeluche","uGrav","uPivot","uExtent","uBend","uEyeTex","uNoise","uEyeRect","uColor","uColor2","uInk","uRimCol","uKey","uRim","uKind","uMaskCut","uNoiseScale","uSpec","uAmb","uDim","uHF1","uHF2","uMat","uPass","uFiber","uClump","uFurLen","uStrandW","uVdir","uFiberScale","uDens","uHairFx","uEyeFur","uFlexLin","uSpine","uOla","uPanza","uFlexRot","uFlexWig","uEyeH","uEyeStyle","uEyeTexel","uEyeBump","uFlat","uEyeMode","uNMf","uBodyScale","uMark","uMarkS","uMarkTurn","uClay","uVisor","uVisorMat","uVisorIn","uVisorR","uWell"])U[n]=gl.getUniformLocation(prog,n);gl.uniform1i(U.uEyeTex,0);gl.uniform1i(U.uNoise,1);gl.uniform1i(U.uFiber,2);gl.uniform1i(U.uClump,3);gl.uniform1i(U.uEyeH,4);gl.uniform1i(U.uScrTex,5);gl.uniform1i(U.uCuerpo,6);for(const n of["uSol","uCielo","uHorizonte","uGorro","uApoyo","uArrastre","uHuella","uAletas","uOrbe","uAlturaOrbe","expression",...gestos])U[n]=gl.getUniformLocation(prog,n)}activar();const noise=gl.createTexture();{const S=64,d=new Uint8Array(S*S*4);let s=1234567;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};for(let i=0;i<S*S;i++){d[i*4]=r()<.86?Math.round(255*(.4+.6*Math.sqrt(r()))):0;d[i*4+1]=Math.round(255*r());d[i*4+2]=Math.round(255*r());d[i*4+3]=255}gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)}function makeTex(unit,S,data,linear){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,data);const fl=linear?gl.LINEAR:gl.NEAREST;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);return t}const fiberTex=(()=>{const S=128,d=new Uint8Array(S*S*4);let s=987654321;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};for(let i=0;i<S*S;i++){d[i*4]=Math.round(255*Math.sqrt(r()));d[i*4+1]=Math.round(255*r());d[i*4+2]=Math.round(255*r());d[i*4+3]=Math.round(255*r())}return makeTex(2,S,d,false)})();const clumpTex=(()=>{const S=64,d=new Uint8Array(S*S*4);let s=24681357;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};const ch=[0,1].map(()=>{let a=Float32Array.from({length:S*S},r);for(let p=0;p<3;p++){const b=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let m=0;for(let k=-2;k<=2;k++)m+=a[y*S+(x+k+S)%S];b[y*S+x]=m/5}a=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let m=0;for(let k=-2;k<=2;k++)m+=b[(y+k+S)%S*S+x];a[y*S+x]=m/5}}let lo=1,hi=0;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)}return a.map(v=>(v-lo)/(hi-lo||1))});for(let i=0;i<S*S;i++){d[i*4]=Math.round(255*ch[0][i]);d[i*4+1]=Math.round(255*ch[1][i]);d[i*4+2]=128;d[i*4+3]=255}return makeTex(3,S,d,true)})();const eyeHTex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,eyeHTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,0,0,255]));const cuerpoTex=gl.createTexture();let cuerpoAct=null;gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,cuerpoTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));const scrTex=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,scrTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));let scrSize=0;const eyeTex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,eyeTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);let items=[];const bufs=[];function buf(data,target=gl.ARRAY_BUFFER){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);bufs.push(b);return b}function mesh(m){const pos=buf(m.pos),nrm=buf(m.nrm);return{pos,nrm,base:m.base?buf(m.base):pos,bn:m.bn?buf(m.bn):nrm,C:m.C?buf(m.C):null,T:m.T?buf(m.T):null,M:m.M?buf(m.M):null,F:m.F?buf(m.F):null,idx:buf(m.idx,gl.ELEMENT_ARRAY_BUFFER),count:m.idx.length}}function dynMesh(m){const mk=d=>{const bb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);return bb};const g={pos:mk(m.pos),nrm:mk(m.nrm),C:null,T:null,M:null,F:null,idx:(()=>{const bb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.idx,gl.DYNAMIC_DRAW);return bb})(),count:m.idx.length,dyn:true};g.base=g.pos;g.bn=g.nrm;if(m.T)g.T=mk(m.T);g.update=(pos,nrm)=>{gl.bindBuffer(gl.ARRAY_BUFFER,g.pos);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos);gl.bindBuffer(gl.ARRAY_BUFFER,g.nrm);gl.bufferSubData(gl.ARRAY_BUFFER,0,nrm)};g.setIdx=(idx,count)=>{gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.idx);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,idx.subarray(0,count));g.count=count};g.free=()=>{for(const k of["pos","nrm","idx","T"])if(g[k])gl.deleteBuffer(g[k])};return g}function tempMesh(m){const mk=(d,target=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,d,gl.STREAM_DRAW);return b};const g={pos:mk(m.pos),nrm:mk(m.nrm),base:m.base?mk(m.base):null,bn:m.bn?mk(m.bn):null,C:m.C?mk(m.C):null,T:m.T?mk(m.T):null,M:m.M?mk(m.M):null,F:m.F?mk(m.F):null,idx:mk(m.idx,gl.ELEMENT_ARRAY_BUFFER),count:m.idx.length,temp:true};if(!g.base)g.base=g.pos;if(!g.bn)g.bn=g.nrm;g.free=()=>{const seen=new Set;for(const k of["pos","nrm","base","bn","C","T","M","F","idx"]){const b=g[k];if(b&&!seen.has(b)){seen.add(b);gl.deleteBuffer(b)}}};return g}function clear(){for(const loc of Object.values(A))gl.disableVertexAttribArray(loc);for(const b of bufs)gl.deleteBuffer(b);bufs.length=0;items=[]}function setItems(list){items=list}function bind(g){const v3=(loc,b)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)};const v1=(loc,b,def)=>{if(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,1,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(loc);gl.vertexAttrib1f(loc,def)}};v3(0,g.pos);v3(1,g.nrm);v3(2,g.base);v3(3,g.bn);v1(4,g.T,0);v1(5,g.M,1);if(g.C){gl.bindBuffer(gl.ARRAY_BUFFER,g.C);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,3,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(6);gl.vertexAttrib3f(6,0,1,0)}if(g.F){gl.bindBuffer(gl.ARRAY_BUFFER,g.F);gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,4,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(7);gl.vertexAttrib4f(7,0,0,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.idx)}let eyeSize=0,eyeHSize=0;function uploadEyeH(cv){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,eyeHTex);if(cv.width!==eyeHSize){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);eyeHSize=cv.width}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.activeTexture(gl.TEXTURE0)}function uploadScr(cv){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,scrTex);if(cv.width+"x"+cv.height!==scrSize){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);scrSize=cv.width+"x"+cv.height}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.activeTexture(gl.TEXTURE0)}function uploadEyes(cv){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,eyeTex);if(cv.width!==eyeSize){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);eyeSize=cv.width}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv)}let drawCalls=0,tris=0;const flexible={espalda:-1,peluca:-2,pendientes:-3,cola:-4};function usarObjeto(it,t){let x=0,y=0,a=0;const s=Math.sin,paso=t%4.6;const k=Math.min(1,Math.max(0,(3.8-paso)/.6))+Math.max(0,(paso-4.2)/.4);switch(it.uso){case"teclear":return[k,0,t,5];case"agudos":case"graves":case"pianoI":case"pianoD":{const partitura=NeoHands.sample("sintetizador",t);const mano=it.uso==="graves"||it.uso==="pianoI"?partitura.left:partitura.right;return[mano.key,mano.down,0,it.uso.startsWith("piano")?7:6]}case"pesa":{const fuerza=.5-.5*Math.cos(t*3.1);x=-.09*fuerza;y=.49*fuerza;a=.24*fuerza;break}case"sarten":{const impulso=Math.max(0,s(t*3.1))**4;y=.16*impulso-.035*s(t*6.2);a=-.19*impulso+.045*s(t*3.1);break}case"guitarra":return[0,0,0,0];case"rasgueo":case"acorde":{const{sweep,lift,fret,release,hit}=NeoHands.sample("guitarra",t);const[c,sn]=NA.accessories3d.ejeGuitarra,toca=it.uso==="rasgueo";const largo=toca?.86*lift-.31*hit:2.7*fret;const alto=toca?sweep:1.04*release-.34*hit;const giro=toca?.077*sweep-.09*lift:.12*release-.045*fret;return[c*largo-sn*alto,sn*largo+c*alto,giro,10+(toca?1.18*lift:.93*release)]}case"microfono":x=.045+.025*s(t*4);y=.035+.06*s(t*6);a=-.16+.1*s(t*4);break;case"mando":case"botones":case"cruceta":{const{steer,push,jump}=NeoHands.sample("mando",t);return[.135*steer,1.8*jump-.75*push,it.uso==="botones"?push:it.uso==="cruceta"?-.68*steer:0,8]}case"brujula":x=.015+.03*s(2*t);y=.07+.06*s(t*2);a=.28*s(2*t);break;case"broteverde":y=.038*s(t*2);a=.038*s(t*2);break;case"elixir":x=.062*s(3*t);y=.08+.065*s(6*t);a=.21*s(3*t);break;case"sintetizador":return[0,0,0,0];case"portatil":return[0,0,t,it.mat===7?4:it.mat===5?3:2];case"lapiz":case"pluma":case"pincel":x=.12*s(2.7*t);y=.047*s(10*t)+.028*s(4.3*t);a=.145*s(5.4*t);break;case"lupa":x=.17+.19*s(1.7*t);y=.23+.17*s(3.4*t);a=-.16*s(t*1.7);break;case"camara":y=.31*(1-s(1.6*t))*.5;a=.04*s(t*3.2);break;case"taza":{const{sip,tip}=NeoHands.sample("taza",t);return[sip,.115*sip+.018*tip,-.22*tip,9]}case"mezclar":x=.07*s(2*t);a=.18*s(2*t);y=.09*s(4*t);break;case"paleta":a=.055*s(2*t);y=.035*s(2*t);break;case"sobre":a=.2*s(4*t);y=.08*s(t*2);break;case"calculadora":case"pulsar":case"tableta":case"grafica0":case"grafica1":case"grafica2":y=.025*Math.abs(s(8*t));a=.06*s(3*t);if(it.uso.startsWith("grafica"))y+=.046*s(3*t+Number(it.uso.slice(-1))*2);break;default:y=.046*s(2*t);a=.09*s(2*t)}return[x*k,y*k,a*k,it.uso==="pulsar"?1.25:1]}function draw(f){if(!completo&&(f.visor?.[2]>.5||f.eyeMode||f.v2||items.some(it=>it.visor||it.kind===1||it.kind===4||it.kind===5||it.kind===0&&it.mat&&it.mat!==11))){const anterior=prog;prog=ampliar()();activar();completo=true;gl.deleteProgram(anterior)}if(f.cielo&&!f.flat){gl.uniform3fv(U.uSol,f.cielo[0]);gl.uniform3fv(U.uCielo,f.cielo[1]);gl.uniform3fv(U.uHorizonte,f.cielo[2])}else gl.uniform3f(U.uSol,0,0,0);gl.uniform3fv(U.uGorro,!f.shapeOnly&&f.copaGorro||[0,0,0]);gl.uniform1f(U.uArrastre,f.arrastre||0);const huella=f.apoyo?.huella;gl.uniform3f(U.uHuella,huella?.[0]??0,huella?.[1]??1,huella?.[2]??0);gl.uniform4f(U.uApoyo,f.apoyo?.y||0,f.apoyo?.peso||0,f.apoyo?.radio||0,f.apoyo?.contacto||0);const j=f.v2;gl.uniform2f(U.uAletas,j?.orbe?j.fins:0,j?.orbe?j.wave:0);if(j){gl.uniform4f(U.uOrbe,...j.luz,j.propio?1:0);gl.uniform1f(U.uAlturaOrbe,j.orbe?j.centro[1]:0);if(j.propio){gl.uniform1i(U.expression,j.expression);for(const n of gestos)gl.uniform1f(U[n],j[n])}}else gl.uniform4f(U.uOrbe,0,0,0,-1);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U.uMVP,false,f.mvp);gl.uniformMatrix3fv(U.uNM,false,f.nm);gl.uniform1f(U.uClasica,f.clasica?1:0);gl.uniform1f(U.uPintura,f.pintura||0);gl.uniform1f(U.uMaquillaje,f.maquillaje||0);gl.uniform3fv(U.uPivot,f.pivot);gl.uniform3fv(U.uExtent,f.extent);gl.uniform3fv(U.uGrav,f.grav);if(f.peluche)gl.uniform2f(U.uPeluche,f.peluche.x,f.peluche.y);else gl.uniform2f(U.uPeluche,0,0);gl.uniform4fv(U.uEyeRect,f.eyeRect);gl.uniform3fv(U.uInk,f.ink);gl.uniform3fv(U.uRimCol,f.rimCol);gl.uniform1f(U.uRim,f.rim);gl.uniform3fv(U.uKey,f.key);gl.uniform1f(U.uAmb,f.amb);gl.uniform1f(U.uDim,f.dim);gl.uniform1f(U.uNoiseScale,f.noiseScale);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,fiberTex);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,clumpTex);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,eyeHTex);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,scrTex);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,cuerpoTex);if(f.cuerpo&&f.cuerpo!==cuerpoAct)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,f.cuerpo.n,f.cuerpo.n,0,gl.RGBA,gl.UNSIGNED_BYTE,f.cuerpo.data);cuerpoAct=f.cuerpo||cuerpoAct;gl.uniform4fv(U.uCuerpoB,f.cuerpo?f.cuerpo.b:[0,0,0,0]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,eyeTex);gl.uniform3fv(U.uVdir,f.vdir||[0,0,1]);gl.uniformMatrix3fv(U.uNMf,false,f.nm);gl.uniform3fv(U.uFlexLin,f.flexLin||[0,0,0]);gl.uniform3fv(U.uFlexRot,f.flexRot||[0,0,0]);gl.uniform3fv(U.uFlexWig,f.flexWig||[0,0,0]);gl.uniform3fv(U.uSpine,f.spine||[0,0,0]);gl.uniform3fv(U.uOla,f.ola||[0,0,0]);gl.uniform1f(U.uPanza,f.panza||0);gl.uniform1f(U.uEyeStyle,f.eyeStyle||0);gl.uniform1f(U.uEyeTexel,f.eyeTexel||1/256);gl.uniform1f(U.uEyeBump,f.eyeBump||1);gl.uniform1f(U.uFlat,f.flat?1:0);gl.uniform1f(U.uScrOn,f.scrOn===2?2:f.scrOn?1:0);gl.uniform1f(U.uTintLow,f.tintLow==null?1:f.tintLow);gl.uniform4fv(U.uTin,f.tinta||[0,0,0,0]);gl.uniform2fv(U.uTinRel,f.tinRel||[0,0]);gl.uniform2fv(U.uTinB,f.tinB||[0,0]);gl.uniform1f(U.uInterior,f.interior||0);gl.uniform2f(U.uLumbre,f.lumbre?.potencia||0,f.lumbre?.lado||0);gl.uniform1f(U.uOjosAc,f.ojosAc?1:0);if(f.tintaPerfil){gl.uniform1i(U.uTintaPlana,f.tintaPlana?1:0);gl.uniform1f(U.uTinZ,f.tintaPerfil.z);gl.uniform1fv(U.uTinC,f.tintaPerfil.tabla);if(f.tintaPerfil.muescas)gl.uniform4fv(U.uRejV,f.tintaPerfil.muescas)}gl.uniform1f(U.uEyeMode,f.eyeMode||0);gl.uniform1f(U.uBodyScale,f.bodyScale!=null?f.bodyScale:1);gl.uniform1f(U.uClay,f.clay?1:0);gl.uniform4fv(U.uVisor,f.shapeOnly?[0,0,0,0]:f.visor||[0,0,0,0]);gl.uniform1f(U.uVisorIn,f.visorIn&&!f.shapeOnly?1:0);gl.uniform1f(U.uVisorR,f.visorR!=null?f.visorR:0);gl.uniform4fv(U.uWell,f.shapeOnly?[0,0,0,0]:f.well||[0,0,0,0]);drawCalls=0;tris=0;let marco=f;gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.uniform1f(U.uPass,1);const glass=it=>it.kind===0&&it.mat===2||it.kind===2&&it.mat===4;let agarre;if(f.apoyo?.subirManos>0){const mvp=f.mvp.slice();for(let i=0;i<16;i+=4)mvp[i+1]+=f.apoyo.subirManos*mvp[i+3];agarre={mvp,nm:f.nm,vdir:f.vdir}}const one=it=>{if(f.manosOcupadas&&it.uso&&!flexible[it.uso])return;if(it.draw){try{tris+=it.draw(f);drawCalls++}finally{gl.useProgram(prog)}return}const m=it.fxM&&f.fx?f.fx:agarre&&it.uso&&!flexible[it.uso]?agarre:f;if(m!==marco){marco=m;gl.uniformMatrix4fv(U.uMVP,false,m.mvp);gl.uniformMatrix3fv(U.uNM,false,m.nm);gl.uniformMatrix3fv(U.uNMf,false,m.nm);gl.uniform3fv(U.uVdir,m.vdir||[0,0,1])}bind(it.g);gl.uniform4fv(U.uVisor,f.shapeOnly||it.mark||it.mano?[0,0,0,0]:f.visor||[0,0,0,0]);gl.uniform1f(U.uVisorIn,f.visorIn&&!f.shapeOnly&&!it.mark?1:0);gl.uniform4fv(U.uAlertBg,f.shapeOnly||it.mark||!f.alertBg?[0,0,0,0]:f.alertBg);gl.uniform4fv(U.uAlertGl,f.alertGl||[0,0,0,0]);if(f.tela&&flexible[it.uso]){const v=f.tela,onda=Math.sin(f.tiempoObjeto*8)*v.viento;gl.uniform4f(U.uObjeto,Math.min(1.16,v.apertura+.71*v.viento+.09*onda),v.retraso+v.deriva*.74,v.lateral+.065*onda,flexible[it.uso])}else if(it.uso&&f.tiempoObjeto)gl.uniform4fv(U.uObjeto,usarObjeto(it,f.tiempoObjeto));else gl.uniform4f(U.uObjeto,0,0,0,0);gl.uniform3fv(U.uColor,it.color);gl.uniform3fv(U.uColor2,it.color2||it.color);gl.uniform1f(U.uKind,it.kind);gl.uniform1f(U.uBend,it.bend!=null?it.bend:.3);gl.uniform1f(U.uMat,it.kind<=2||it.kind>6.5?it.mat||0:0);gl.uniform1f(U.uVisorMat,it.visor?1:0);gl.uniform1f(U.uMaskCut,it.maskCut||0);gl.uniform4fv(U.uHF1,it.hf1||[0,0,1,1]);gl.uniform4fv(U.uHF2,it.hf2||[1,0,0,0]);gl.uniform1f(U.uSpec,it.spec!=null?it.spec:.1);const eyeOn=it.face?1:0;gl.uniform4f(U.uEyeRect,f.eyeRect[0],f.eyeRect[1],f.eyeRect[2],f.shapeOnly||it.mano||it.kind===2||it.kind===0&&!it.face?0:f.eyeRect[3]*(it.face||it.kind>0?1:eyeOn));gl.uniform1f(U.uFurLen,it.furLen||0);gl.uniform1f(U.uStrandW,(it.strandW||1)*(f.strandPx||.1));gl.uniform1f(U.uFiberScale,it.fiberScale||3);gl.uniform1f(U.uDens,it.dens!=null?it.dens:1);gl.uniform1f(U.uHairFx,it.hairFx?1:0);gl.uniform1f(U.uEyeFur,f.eyeFur&&!it.mark?1:0);if(it.mark){gl.uniform4f(U.uMark,it.mark.x,it.mark.y,it.mark.z,1);gl.uniform3fv(U.uMarkS,[it.mark.sx,it.mark.sy,it.mark.sz]);gl.uniform1f(U.uMarkTurn,it.mark.turn||0)}else{gl.uniform4f(U.uMark,0,0,0,0);gl.uniform3f(U.uMarkS,1,1,1);gl.uniform1f(U.uMarkTurn,0)}const dr=()=>{gl.drawElements(gl.TRIANGLES,it.g.count,gl.UNSIGNED_SHORT,0);drawCalls++;tris+=it.g.count/3};if(it.kind===4){const n=it.shells||f.shells;for(let k=1;k<=n;k++){gl.uniform1f(U.uShell,k/n);dr()}}else{gl.uniform1f(U.uShell,-1);dr()}};for(const it of items)if(!glass(it)&&!(it.kind>6.5))one(it);const gls=items.filter(glass);if(gls.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.CULL_FACE);if(opts.quality!=="baja"){gl.cullFace(gl.FRONT);gl.uniform1f(U.uPass,0);for(const it of gls)one(it)}gl.cullFace(gl.BACK);gl.uniform1f(U.uPass,1);for(const it of gls)one(it);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true)}const sparks=items.filter(it=>it.kind>6.5);if(sparks.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const it of sparks)one(it);gl.depthMask(true);gl.disable(gl.BLEND)}}const lost=e=>{e.preventDefault()};canvas.addEventListener("webglcontextlost",lost);return{gl,renderer,deriv,program,ampliar,mesh,dynMesh,tempMesh,getItems:()=>items,clear,setItems,uploadEyes,uploadEyeH,uploadScr,draw,stats:()=>({drawCalls,tris:Math.round(tris)}),destroy(){clear();canvas.removeEventListener("webglcontextlost",lost);const l=gl.getExtension("WEBGL_lose_context");if(l)l.loseContext()}}}NA.gl3d={create,prepare,hexRgb}})(window.NeoAvatar=window.NeoAvatar||{});
