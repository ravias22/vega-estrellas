/* ============================================================
   MUNDO 3D
   Sustituye al dibujo plano de dibujo.js cuando el dispositivo
   puede con ello. Las reglas del juego no cambian: aquí solo se
   leen las posiciones que calcula game.js y se pintan con luz,
   sombras y profundidad. Si algo falla, el juego vuelve solo a
   los gráficos sencillos.
   Usa three.js (licencia MIT), copiada en lib/.
   ============================================================ */
import * as T from './lib/three.module.min.js';

/* ---------- Medidas: 50 unidades del juego = 1 unidad 3D ---------- */
const PX=1/50, X=x=>x*PX, Y=y=>(BASE-y)*PX;
const {sin,cos,floor,min,max,abs,PI,random}=Math;
const mezcla=(a,b,t)=>a+(b-a)*t, suave=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const col=c=>new T.Color(c);

/* ---------- Ruido para esculpir rocas y repartir cosas ---------- */
const az=(x,y=0,z=0)=>{const n=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-floor(n)};
function ruido(x,y,z=0){
  const i=floor(x),j=floor(y),k=floor(z),u=suave(x-i),v=suave(y-j),w=suave(z-k);
  const c=(a,b,d)=>az(i+a,j+b,k+d);
  return mezcla(mezcla(mezcla(c(0,0,0),c(1,0,0),u),mezcla(c(0,1,0),c(1,1,0),u),v),mezcla(mezcla(c(0,0,1),c(1,0,1),u),mezcla(c(0,1,1),c(1,1,1),u),v),w);
}
function celdas(x,y,s){ // celdas de Voronoi: cada una será una piedra
  const i=floor(x),j=floor(y);let f1=9,f2=9,id=0;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
    const p=i+a+az(i+a,j+b,s)*.8+.1,q=j+b+az(i+a,j+b,s+9)*.8+.1,d=Math.hypot(p-x,q-y);
    if(d<f1){f2=f1;f1=d;id=az(i+a,j+b,s+3)}else if(d<f2)f2=d;
  }
  return [f1,f2,id];
}

/* ---------- Texturas pintadas al vuelo ---------- */
function lienzoTex(w,h,f,{rep=false,color=true}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
const texHierba=lienzoTex(256,256,(x,w)=>{x.fillStyle='#e9e9e9';x.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const a=random()*w,b=random()*w,g=170+random()*85|0;x.strokeStyle=`rgba(${g},${g},${g},.5)`;x.lineWidth=1+random()*1.6;for(const dx of[0,-w])for(const dy of[0,-w]){x.beginPath();x.moveTo(a+dx,b+dy);x.lineTo(a+dx+random()*8-4,b+dy+6+random()*9);x.stroke()}}},{rep:true});
const texRoca=lienzoTex(256,256,(x,w)=>{x.fillStyle='#e4e4e4';x.fillRect(0,0,w,w);
  const en9=f=>{for(const dx of[0,-w,w])for(const dy of[0,-w,w])f(dx,dy)};
  for(let i=0;i<420;i++){const a=random()*w,b=random()*w,r=3+random()*13,g=165+random()*90|0,n=5+random()*3|0,o=random()*7;en9((dx,dy)=>{x.fillStyle=`rgba(${g},${g},${g},.34)`;x.beginPath();for(let k=0;k<n;k++){const q=o+k*2*PI/n;x.lineTo(a+dx+cos(q)*r,b+dy+sin(q)*r*.7)}x.fill()})}
  for(let i=0;i<34;i++){let a=random()*w,b=random()*w,q=random()*7;const l=[[a,b]];for(let k=0;k<6;k++){q+=random()*1.4-.7;a+=cos(q)*9;b+=sin(q)*9;l.push([a,b])}en9((dx,dy)=>{for(const[c,o]of[['#0000003a',0],['#ffffff40',1.6]]){x.strokeStyle=c;x.lineWidth=1.5;x.beginPath();for(const[u,v]of l)x.lineTo(u+dx,v+dy+o);x.stroke()}})}},{rep:true});
const texHojas=lienzoTex(256,256,(x,w)=>{
  for(let i=0;i<30;i++){const r=(.34*Math.sqrt(random()))*w,a=random()*7,g=min(244,196+i*2|0);x.save();x.translate(w/2+cos(a)*r,w/2+sin(a)*r);x.rotate(random()*7);x.fillStyle=`rgb(${g},${g},${g})`;x.beginPath();x.moveTo(-27,0);x.quadraticCurveTo(-4,-25,29,0);x.quadraticCurveTo(-4,25,-27,0);x.fill();x.restore()}});
/* Texturas blancas semitransparentes: se calculan con números y no en un lienzo. Safari altera un poco lo que se dibuja
   en los lienzos (para que no sirvan de huella) y en estas aparecían puntos de colores. */
function brumaTex(w,h,f){
  const d=new Uint8Array(w*h*4).fill(255);for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[((h-1-y)*w+x)*4+3]=Math.round(clamp(f(x+.5,y+.5),0,1)*255);
  const t=new T.DataTexture(d,w,h);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
const rampa=(k,l)=>{for(let i=1;i<l.length;i++)if(k<=l[i][0])return l[i-1][1]+(l[i][1]-l[i-1][1])*(k-l[i-1][0])/(l[i][0]-l[i-1][0]);return l[l.length-1][1]};
const texNube=(()=>{const w=256,h=128,l=[];for(let i=0;i<30;i++){const u=random(),a=w*(.2+.6*u),b=h*(.62-.26*sin(u*PI)*random()),r=h*(.14+.26*random()*sin(u*PI)+.05);l.push([a,b,r])}
  return brumaTex(w,h,(x,y)=>{let q=1;for(const[a,b,r]of l){const k=Math.hypot(x-a,y-b)/r;if(k<1)q*=1-rampa(k,[[0,.55],[.5,.26],[1,0]])}return 1-q})})();
const texHalo=brumaTex(128,128,(x,y)=>rampa(Math.hypot(x-64,y-64)/64,[[0,1],[.25,.45],[.6,.1],[1,0]]));
const texRayo=brumaTex(128,256,(x,y)=>rampa(x/128,[[0,0],[.3,.6],[.55,.333],[.7,.533],[1,0]])*rampa(y/256,[[0,0],[.2,1],[1,0]]));
// Las hojas en primer plano se reducen y se vuelven a ampliar: quedan desenfocadas, como en una cámara.
const texFrente=lienzoTex(256,160,(x,w,h)=>{
  const g=document.createElement('canvas');g.width=w*2;g.height=h*2;const q=g.getContext('2d');q.scale(2,2);
  for(let i=0;i<30;i++){const u=random(),a=w*(.16+.68*u),c=80+random()*150|0,l=h*(.34+.4*random())*(1-abs(u-.5)*.7);q.save();q.translate(a,h+4);q.rotate((u-.5)*1.5+random()*.4-.2);q.fillStyle=`rgb(${c},${c},${c})`;q.beginPath();q.moveTo(0,0);q.quadraticCurveTo(-15,-l*.6,0,-l);q.quadraticCurveTo(15,-l*.6,0,0);q.fill();q.restore()}
  let a=g;for(const e of[256,128,64,40]){const n=document.createElement('canvas');n.width=e;n.height=e*h/w;const k=n.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(a,0,0,n.width,n.height);a=n}
  x.imageSmoothingQuality='high';for(const e of[96,256]){const n=document.createElement('canvas');n.width=e;n.height=e*h/w;const k=n.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(a,0,0,n.width,n.height);a=n}x.drawImage(a,0,0,w,h)});
const texto=(t,fondo,color='#fff')=>lienzoTex(256,80,(x,w,h)=>{x.fillStyle=fondo;x.beginPath();x.moveTo(36,8);x.arcTo(w-6,8,w-6,h-8,30);x.arcTo(w-6,h-8,6,h-8,30);x.arcTo(6,h-8,6,8,30);x.arcTo(6,8,w-6,8,30);x.fill();x.strokeStyle='#ffffffb0';x.lineWidth=4;x.stroke();x.fillStyle=color;x.font='42px "Lilita One",Trebuchet MS,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+3)});

/* ---------- Materiales ---------- */
const U={t:{value:0},borde:{value:col('#fff')}}; // valores comunes a todos los sombreadores
function mejorar(m,{viento=false,borde=0,brillo=0}={}){
  m.onBeforeCompile=s=>{
    s.uniforms.uT=U.t;s.uniforms.uBorde=U.borde;
    if(viento)s.vertexShader='uniform float uT;attribute float aV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 mp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      mp=instanceMatrix*mp;
      #endif
      mp=modelMatrix*mp;float vv=sin(uT*1.7+mp.x*.7+mp.z*.9)+.5*sin(uT*3.1+mp.x*1.9);transformed.x+=vv*aV*.055;transformed.z+=vv*aV*.02;`);
    if(borde||brillo)s.fragmentShader='uniform vec3 uBorde;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float fr=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      ${borde?`outgoingLight+=uBorde*pow(fr,3.)*${borde.toFixed(2)}*(.45+.55*normal.y);`:''}
      ${brillo?`outgoingLight+=diffuseColor.rgb*(${(brillo*.35).toFixed(2)}+${brillo.toFixed(2)}*pow(fr,1.6));`:''}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>[viento,borde,brillo].join();return m;
}
const std=o=>new T.MeshStandardMaterial({roughness:.8,vertexColors:true,...o});
const M={
  hierba:mejorar(std({map:texHierba,roughness:.95}),{borde:.25}),
  roca:mejorar(std({map:texRoca,bumpMap:texRoca,bumpScale:2.6,roughness:.88}),{borde:.18}),
  marmol:mejorar(std({roughness:.4}),{borde:.15}),
  deco:mejorar(std({roughness:.72}),{viento:true,borde:.35}),
  brizna:mejorar(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),{viento:true}),
  hoja:mejorar(new T.MeshLambertMaterial({vertexColors:true,map:texHojas,alphaTest:.45}),{viento:true}),
  luz:mejorar(std({roughness:.18,metalness:.1}),{brillo:1.25,borde:.6}),
  ser:mejorar(std({roughness:.38}),{borde:.75}),
  oro:mejorar(std({roughness:.28,metalness:.45}),{borde:.6,brillo:.5}),
  estrella:mejorar(new T.MeshStandardMaterial({color:'#ffb60a',roughness:.3,metalness:.2}),{borde:.8,brillo:.5}),
  gema:mejorar(new T.MeshStandardMaterial({color:'#ff4fb4',roughness:.06,metalness:.25,flatShading:true}),{brillo:.8,borde:1}),
  hielo:mejorar(std({roughness:.12,metalness:.05,flatShading:true,transparent:true,opacity:.9}),{brillo:.18,borde:.9})
};

/* ---------- Lote: junta muchas piezas quietas en una sola malla ---------- */
const v3=new T.Vector3(),m4=new T.Matrix4(),nm=new T.Matrix3(),qt=new T.Quaternion(),eu=new T.Euler(),esc=new T.Vector3();
const mat=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>m4.compose(v3.set(x,y,z),qt.setFromEuler(eu.set(rx,ry,rz)),esc.set(sx,sy,sz)).clone();
class Lote{
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.v=[];this.i=[]}
  // c1 abajo y c2 arriba: un degradado que hace de luz ambiental. viento: cuánto se mece por arriba.
  add(g,m,c1,c2=c1,viento=0){
    const P=g.attributes.position,N=g.attributes.normal,b=this.p.length/3,A=col(c1),B=col(c2);
    if(!g.boundingBox)g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0||1;nm.getNormalMatrix(m);
    for(let k=0;k<P.count;k++){
      const t=(P.getY(k)-y0)/yh;v3.fromBufferAttribute(P,k).applyMatrix4(m);this.p.push(v3.x,v3.y,v3.z);
      v3.fromBufferAttribute(N,k).applyMatrix3(nm).normalize();this.n.push(v3.x,v3.y,v3.z);
      this.c.push(mezcla(A.r,B.r,t),mezcla(A.g,B.g,t),mezcla(A.b,B.b,t));this.u.push(0,0);this.v.push(viento*t*t);
    }
    if(g.index)for(const k of g.index.array)this.i.push(b+k);else for(let k=0;k<P.count;k++)this.i.push(b+k);
    return this;
  }
  // Tarjeta con hojas que mira a la cámara, iluminada como si fuera parte de una esfera.
  hoja(x,y,z,r,giro,nx,ny,nz,c,viento){
    const b=this.p.length/3,A=c.isColor?c:col(c);
    for(const [a,e] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=cos(giro)*a-sin(giro)*e,w=sin(giro)*a+cos(giro)*e;this.p.push(x+q*r,y+w*r,z);this.n.push(nx,ny,nz);this.c.push(A.r,A.g,A.b);this.u.push(a*.5+.5,e*.5+.5);this.v.push(viento)}
    this.i.push(b,b+1,b+2,b,b+2,b+3);
  }
  geo(){
    const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));
    f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);f('aV',this.v,1);g.setIndex(this.i);return g;
  }
  malla(m,sombra=true){if(!this.i.length)return null;const o=new T.Mesh(this.geo(),m);o.castShadow=sombra;o.receiveShadow=true;return o}
}

/* ---------- Piezas básicas reutilizables ---------- */
const G={
  bola:new T.IcosahedronGeometry(1,3),bolita:new T.IcosahedronGeometry(1,1),cubo:new T.BoxGeometry(1,1,1),cil:new T.CylinderGeometry(1,1,1,14),cono:new T.ConeGeometry(1,1,10),toro:new T.TorusGeometry(1,.16,10,28)
};
function deformar(g,f){g=g.index?g.clone():g.clone();const P=g.attributes.position;for(let k=0;k<P.count;k++){v3.fromBufferAttribute(P,k);f(v3);P.setXYZ(k,v3.x,v3.y,v3.z)}g.computeVertexNormals();g.boundingBox=null;return g}
// La esfera de three no comparte vértices: usamos una soldada para que el relieve no se abra.
const soldada=(()=>{const g=new T.SphereGeometry(1,18,12);return g})();
G.piedra=[0,1,2].map(s=>deformar(soldada,v=>{const r=.78+.42*ruido(v.x*1.5+s*9,v.y*1.5+5,v.z*1.5+3);v.multiplyScalar(r);v.y=max(v.y,-.45)}));
G.tronco=deformar(new T.CylinderGeometry(.55,1,1,9,6),v=>{const t=v.y+.5;v.x+=sin(t*2.6)*.9*t;v.x*=1+.12*sin(v.y*9);v.y=t});
G.sombrero=new T.LatheGeometry([[0,.62],[.3,.6],[.62,.47],[.86,.26],[1,.02],[.97,-.07],[.8,-.05],[.5,.02],[.2,.03]].map(([a,b])=>new T.Vector2(a,b)),24);
G.pie=new T.LatheGeometry([[.34,0],[.27,.2],[.22,.55],[.24,1]].map(([a,b])=>new T.Vector2(a,b)),14);
G.cristal=(()=>{const g=new T.CylinderGeometry(.62,.8,1,6,1).toNonIndexed(),t=new T.ConeGeometry(.62,.55,6).toNonIndexed();t.translate(0,.775,0);g.translate(0,0,0);const l=new Lote();l.add(g,mat(0,.5,0),'#fff');l.add(t,mat(0,.5,0),'#fff');const r=l.geo().toNonIndexed();r.computeVertexNormals();return r})();
G.bloque=(()=>{const g=new T.BoxGeometry(1,1,1,4,4,4),P=g.attributes.position;for(let k=0;k<P.count;k++){v3.fromBufferAttribute(P,k);const q=v3.clone().multiplyScalar(2),r=Math.pow(q.x**6+q.y**6+q.z**6,1/6);v3.divideScalar(r).multiplyScalar(1+.05*(ruido(v3.x*5,v3.y*5,v3.z*5)-.5));P.setXYZ(k,v3.x,v3.y,v3.z)}g.computeVertexNormals();return g})();
G.estal=deformar(new T.CylinderGeometry(1,.03,1,12,12),v=>{const r=1+.45*(ruido(v.x*2.5+3,v.y*5,v.z*2.5)-.4);v.y-=.5;v.x*=r*(1+v.y)*.6+.4*r;v.z*=r*(1+v.y)*.6+.4*r});
G.petalo=deformar(new T.SphereGeometry(1,8,6),v=>{v.y*=.35});
G.brizna=(()=>{ // mata de hierba: siete hojas curvas
  const l={p:[],c:[],v:[],i:[]};
  for(let k=0;k<7;k++){const a=az(k,1)*7,r=az(k,2)*.13,h=.62+az(k,3)*.42,w=.034+az(k,4)*.016,dx=cos(a),dz=sin(a),b=l.p.length/3,cx=dx*r,cz=dz*r,lx=dx*.22*az(k,5),lz=dz*.16*az(k,5);
    for(const [t,s] of [[0,1],[.5,.8],[1,0]]){const e=t*t,x=cx+lx*e*1.6,z=cz+lz*e;for(const d of t<1?[-1,1]:[0]){l.p.push(x+d*w*s,h*t,z);const g=.42+.58*t;l.c.push(g,g,g);l.v.push(t*t*1.6)}}
    l.i.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(l.p.map((_,k)=>k%3===1?.93:k%3===2?.36:0),3));g.setAttribute('color',new T.Float32BufferAttribute(l.c,3));g.setAttribute('aV',new T.Float32BufferAttribute(l.v,1));g.setIndex(l.i);return g})();
function estrella2D(r=1,k=.52){const s=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,q=i%2?r*k:r;i?s.lineTo(cos(a)*q,sin(a)*q):s.moveTo(cos(a)*q,sin(a)*q)}s.closePath();return s}
G.estrella=new T.ExtrudeGeometry(estrella2D(.2),{depth:.05,bevelEnabled:true,bevelThickness:.06,bevelSize:.055,bevelSegments:3});G.estrella.center();
G.gema=(()=>{const g=new T.CylinderGeometry(.2,.36,.16,8,1),b=new T.ConeGeometry(.36,.42,8);b.rotateX(PI);b.translate(0,-.29,0);const l=new Lote();l.add(g,mat(0,0,0),'#fff');l.add(b,mat(0,0,0),'#fff');const r=l.geo().toNonIndexed();r.computeVertexNormals();return r})();

/* ---------- Islas: césped mullido por arriba, roca esculpida por debajo ---------- */
function contorno(hw,hd,paso,atras){
  const r=min(hw*.92,hd*.92,.95),o=[];let s=0,ant=null;
  const punto=(m,off)=>{
    const R=max(r,off),q=R-off,cx=max(hw-R,0),cz=max(hd-R,0),[l,t]=m;
    if(l===0)return[-cx-q,mezcla(-cz,cz,t),-1,0];if(l===2)return[mezcla(-cx,cx,t),cz+q,0,1];if(l===4)return[cx+q,mezcla(cz,-cz,t),1,0];if(l===6)return[mezcla(cx,-cx,t),-cz-q,0,-1];
    const a=t*PI/2,S=sin(a),C=cos(a);
    if(l===1)return[-cx-q*C,cz+q*S,-C,S];if(l===3)return[cx+q*S,cz+q*C,S,C];if(l===5)return[cx+q*C,-cz-q*S,C,-S];return[-cx-q*S,-cz-q*C,-S,-C];
  };
  const seg=(l,n)=>{for(let i=0;i<n;i++)o.push([l,i/n])},nl=max(1,Math.ceil(2*(hd-r)/paso)),nf=max(2,Math.ceil(2*(hw-r)/paso)),nc=max(3,Math.ceil(r*1.57/paso));
  seg(0,nl);seg(1,nc);seg(2,nf);seg(3,nc);seg(4,nl);seg(5,3);seg(6,max(2,Math.ceil(2*(hw-r)/atras)));seg(7,3);o.push([7,1]);
  const largo=o.map(m=>{const p=punto(m,0);if(ant)s+=Math.hypot(p[0]-ant[0],p[1]-ant[1]);ant=p;return s});
  return{o,punto,largo};
}
function tejer(anillos,n,datos){
  const p=[],c=[],u=[],i=[];anillos.forEach((a,j)=>{for(let k=0;k<n;k++){const d=datos(a,j,k);p.push(d[0],d[1],d[2]);c.push(d[3],d[4],d[5]);u.push(d[6],d[7]);if(j&&k){const q=j*n+k,w=q-n;i.push(w-1,q-1,w,w,q-1,q)}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeVertexNormals();return g;
}
/* w ancho, h alto, d fondo, zc centro en profundidad. pico: 0 = acantilado recto, 1 = islote que acaba en punta. */
function geoIsla(tema,w,h,d,zc,semilla,{pico=0,paso=.17,atras=.8,lejos=false}={}){
  const hw=w/2,hd=d/2,{o,punto,largo}=contorno(hw,hd,paso,atras),n=o.length,marmol=tema.estilo==='marmol';
  const [h1,h2]=tema.hierba.map(col),[ra,rb,rc]=tema.roca.map(col),oro=col('#ffb81f'),k=new T.Color();
  const arriba=[[hd,0],[hd*.66,0],[hd*.36,0],[.34,0],[.17,-.012],[.05,-.055],[-.035,-.13],[-.06,-.22],[-.03,-.32]];
  const hierba=tejer(arriba,n,([off,y],j,i)=>{
    const [x,z]=punto(o[i],off),wx=x+semilla;let yy=y,b=ruido(wx*.8,z*.8+7,2);
    if(!marmol){if(j<4)yy+=(ruido(wx*1.3,z*1.3)-.5)*.05*(abs(z+zc)<.5?.3:1);if(j===8)yy-=.02+.24*Math.pow(abs(sin(largo[i]*2.7+semilla)),1.6)*(.5+ruido(largo[i]*1.7,semilla));if(j>5)yy-=.05*ruido(largo[i]*2,3)}
    k.copy(h2).lerp(h1,clamp(.35+b*.75,0,1));
    if(j===5||j===6)k.lerp(h1,.55).multiplyScalar(1.12);if(j===7)k.lerp(h2,.4);if(j===8)k.copy(h2).multiplyScalar(.62);
    if(marmol){if(j>2){k.copy(oro);if(j===5||j===6)k.lerp(col('#fff0a8'),.65);if(j>=7)k.multiplyScalar(.6)}else k.copy(h1).lerp(h2,abs(z+zc)>1.05||sin(wx*3.2)*sin(z*3.2)>.55?.75:.1)}
    return[x,yy,z+zc,k.r,k.g,k.b,wx*.3,(z+(j>5?-y*2:0))*.3];
  });
  const filas=max(4,Math.ceil(h/(paso*.95))),lado=min(hd,hw),abajo=[];
  for(let j=0;j<=filas;j++){const t=j/filas;abajo.push([t,-.16-(h-.16)*t])}abajo.push([1.01,-h*(pico?1.12:1)]);
  const roca=tejer(abajo,n,([t,y],j,i)=>{
    const s=largo[i],irregular=1+(pico?.22:.38)*(ruido(s*.55+semilla,3)-.4)*t;let yy=y*irregular;
    let off=.11+(pico?(1-Math.pow(1-t,1.7))*lado*.96*pico:Math.pow(t,2.4)*lado*.34);if(j===filas+1)off=lado*.985;
    let g,b,id;
    if(marmol){const f=yy/.52,fila=floor(f),u=s/1.15+(fila&1)*.5,a=u-floor(u),e=f-fila;id=az(floor(u),fila,semilla);g=suave(min(min(a,1-a)*1.15,min(e,1-e)*.52)/.13);b=g*.07}
    else{const [f1,f2,q]=celdas(s/.95+semilla,yy/.66,semilla);id=q;g=suave((f2-f1)/.24);b=g*.25+(ruido(s*2.4,yy*2.4,semilla)-.5)*.12}
    if(j===0||j>filas)b=0;let [x,z,nx,nz]=punto(o[i],off);if(pico)x*=1-.86*Math.pow(min(t,1),1.35);
    k.copy(ra).lerp(id>.5?rc:rb,abs(id-.5)*(marmol?1.1:.95));k.multiplyScalar(mezcla(marmol?.62:.3,1.12,g));
    k.lerp(rb,t*.45).multiplyScalar(1-.42*t);if(j<2)k.multiplyScalar(.55);
    if(!marmol&&yy>-.95){const mus=clamp((ruido(s*1.3+semilla,yy*1.6,4)-.42)*3,0,1)*(1+yy/.95);k.lerp(h2,mus*.75)}
    return[x+nx*b,yy,z+nz*b+zc,k.r,k.g,k.b,s*.42,yy*.42];
  });
  return{hierba,roca,frente:zc+hd,atras:zc-hd};
}

/* ---------- Decoración ---------- */
const VAR=(a,s)=>a[floor(az(s,77)*a.length)%a.length];
const D={
  copa(L,x,y,z,r,cs,s,n=46){ // copa de árbol: núcleo oscuro y muchas hojas alrededor
    L.deco.add(G.bola,mat(x,y,z-.08*r,r*.84),col(cs[2]).multiplyScalar(.6),cs[0],.35);
    const k=new T.Color(),c=cs.map(col);
    for(let i=0;i<n;i++){const u=az(s,i,1)*2-1,a=az(s,i,2)*2*PI,q=Math.sqrt(1-u*u);let nx=q*cos(a),ny=u,nz=q*sin(a);if(nz<-.25)nz=-nz;const luz=.5+.5*ny+.25*nx*-1;k.copy(c[2]).lerp(c[0],clamp(luz*1.7,0,1));if(luz>.62)k.lerp(c[1],(luz-.62)*2.5);k.multiplyScalar(.94+.16*az(s,i,3));
      L.hoja.hoja(x+nx*r*.9,y+ny*r*.86,z+nz*r*.9,r*(.42+.2*az(s,i,4)),az(s,i,5)*7,nx*.8,ny*.8+.35,nz*.8+.3,k,.5+ny*.4)}
  },
  arbol(L,x,y,z,e,t,s){
    const h=1.5*e*(1+.35*az(s,1)),d=az(s,2)<.5?-1:1;L.deco.add(G.tronco,mat(x,y-.1,z,.19*e*d,h,.19*e),col(t.tronco).multiplyScalar(.55),t.tronco);
    const cx=x+d*.17*e;D.copa(L,cx,y+h+.35*e,z,.85*e,t.hojas,s+1,54);D.copa(L,cx-.72*e,y+h-.05*e,z+.12,.56*e,t.hojas,s+2,30);D.copa(L,cx+.75*e,y+h+.02*e,z+.05,.6*e,t.hojas,s+3,32);
  },
  pino(L,x,y,z,e,t,s){const h=2.7*e*(1+.4*az(s,1));L.deco.add(G.tronco,mat(x,y-.1,z,.12*e,h*.5,.12*e),col(t.tronco).multiplyScalar(.5),t.tronco);for(let i=0;i<4;i++){const f=i/3;D.copa(L,x+(az(s,i,8)-.5)*.1,y+h*(.34+.2*i),z,e*mezcla(.95,.36,f)*.82,t.hojas,s+i,mezcla(38,16,f)|0)}},
  arbusto(L,x,y,z,e,t,s){const c=[t.arbusto[0],t.hojas[1],t.arbusto[1]];D.copa(L,x,y+.2*e,z,.42*e,c,s,24);D.copa(L,x+.42*e,y+.1*e,z+.08,.3*e,c,s+1,16)},
  topiario(L,x,y,z,e,t,s){const c=[t.arbusto[0],'#c9f7b0',t.arbusto[1]];L.deco.add(G.cil,mat(x,y+.2,z,.26,.42,.26),'#c98a3a','#ffd977');L.deco.add(G.cil,mat(x,y+.42,z,.31,.08,.31),'#ffe7a0');L.deco.add(G.cil,mat(x,y+.8,z,.05,.8,.05),'#6b4a3a');D.copa(L,x,y+.95,z,.4,c,s,26);D.copa(L,x,y+1.65,z,.29,c,s+1,18)},
  roca(L,x,y,z,e,t,s){L.deco.add(G.piedra[s%3|0],mat(x,y+.12*e,z,.42*e,.36*e,.36*e,0,az(s)*6,0),t.roca[1],t.roca[2]);L.deco.add(G.piedra[(s+1)%3|0],mat(x+.42*e,y+.04,z+.15,.2*e,.18*e,.2*e,0,s,0),t.roca[1],t.roca[0])},
  flores(L,x,y,z,e,t,s){for(let i=0;i<4;i++)D.flor(L,x+(az(s,i)-.5)*.9,y,z+(az(s,i,1)-.5)*.4,.8+az(s,i,2)*.5,t,s+i)},
  flor(L,x,y,z,e,t,s){const h=.32*e,c=VAR(t.flores,s);L.deco.add(G.cil,mat(x,y+h/2,z,.012,h,.012),t.hierba[1],t.hierba[0],.6);for(let i=0;i<5;i++){const a=i*2*PI/5+s;L.deco.add(G.petalo,mat(x+cos(a)*.062*e,y+h+sin(a)*.062*e,z,.062*e,.062*e,.05*e,PI/2,0,0),c,c,.6)}L.deco.add(G.bolita,mat(x,y+h,z+.02,.036*e),'#ffb320','#ffe06a',.6)},
  helecho(L,x,y,z,e,t,s){for(let i=0;i<9;i++){const a=-1.25+i*.31,c=col(t.arbusto[1]).lerp(col(t.arbusto[0]),az(s,i));for(let j=1;j<6;j++){const q=j*.15*e;L.hoja.hoja(x+sin(a)*q,y+cos(a*.8)*q*1.05-.02*j*j*abs(a)*.4,z+i*.01,.15*e*(1.1-j*.13),a+j,sin(a)*.4,.8,.5,c,.2*j*.4)}}},
  seta(L,x,y,z,e,t,s){const h=(1.3+az(s,1)*1.5)*e,r=(.75+az(s,2)*.45)*e,c=VAR(['#ef5350','#ff8f3c','#f4b23a','#e9669b'],s),i=(az(s,3)-.5)*.3;L.deco.add(G.pie,mat(x,y-.05,z,r*.75,h,r*.75,0,0,i),'#d9b48a','#fff2d8');const cx=x-sin(i)*h,cy=y+cos(i)*h-.1;L.deco.add(G.sombrero,mat(cx,cy,z,r,r*1.05,r,0,0,i),col(c).multiplyScalar(.6),c);for(let k=0;k<8;k++){const a=k*2.4+s,q=.25+.5*az(s,k,6),yy=.6-q*q*.62;L.deco.add(G.bolita,mat(cx+cos(a)*q*r,cy+yy*r,z+abs(sin(a))*q*r,r*.1*(1.2-q*.5),r*.06,r*.1),'#fffbe8')}},
  setita(L,x,y,z,e,t,s){for(let i=0;i<3;i++){const h=.22+az(s,i)*.25,q=x+i*.24-.2,b=t.brillo>.7;L.deco.add(G.pie,mat(q,y,z+i*.06,.16,h,.16),'#e9d3b5','#fff');(b?L.luz:L.deco).add(G.sombrero,mat(q,y+h-.03,z+i*.06,.15,.17,.15),b?'#2bb8c9':VAR(['#ef5350','#ffb03a'],s),b?'#8ffcff':VAR(['#ff7a6b','#ffd06a'],s))}},
  cristal(L,x,y,z,e,t,s){const c=VAR([['#1fa7d8','#a4fbff'],['#c23ad0','#ffb5fb'],['#5b49e8','#c4bdff']],s);for(let i=0;i<5;i++){const a=(i-2)*.32+(az(s,i)-.5)*.2,h=(1.5-abs(i-2)*.42)*e*(.75+az(s,i,1)*.6);L.luz.add(G.cristal,mat(x+(i-2)*.17*e,y-.1,z+(az(s,i,2)-.5)*.3,.15*e,h,.15*e,0,i,-a),c[0],c[1])}},
  bulbo(L,x,y,z,e,t,s){for(let i=0;i<3;i++){const h=(.6+az(s,i)*.9)*e,q=x+(i-1)*.42*e;L.deco.add(G.tronco,mat(q,y-.05,z,.05*(i%2?1:-1),h,.05),'#4a63b8','#8fb2ff',.4);L.luz.add(G.bola,mat(q+.05*(i%2?1:-1),y+h+.08,z,.17*e,.21*e,.17*e),VAR(['#3fc7ff','#ff8fe6','#ffe27a'],s+i),'#fff',.0)}},
  crater(L,x,y,z,e,t,s){L.deco.add(G.toro,mat(x,y+.01,z,.5*e,.34*e,.5*e,PI/2,0,0),t.hierba[1],t.hierba[0])},
  columna(L,x,y,z,e,t,s){const h=2.2+az(s)*1.1;for(const [q,r,hh] of [[.1,.44,.2],[.26,.36,.14]])L.deco.add(G.cil,mat(x,y+q,z,r,hh,r),'#d9a8a0','#fff4e4');L.deco.add(G.cil,mat(x,y+h/2+.3,z,.25,h,.25),'#e3b3ae','#fffaf0');for(let i=0;i<9;i++){const a=i*PI/8;L.deco.add(G.cil,mat(x-cos(a)*.245,y+h/2+.3,z+sin(a)*.245,.03,h,.03),'#e9c0b6','#fff')}L.oro.add(G.toro,mat(x,y+.36,z,.27,.27,.3,PI/2,0,0),'#ffc94a');L.oro.add(G.toro,mat(x,y+h+.26,z,.28,.28,.3,PI/2,0,0),'#ffc94a');L.deco.add(G.cubo,mat(x,y+h+.42,z,.78,.2,.7),'#e9c0b6','#fff8ea');L.oro.add(G.bola,mat(x,y+h+.72,z,.2),'#ffb52e','#ffe58a')},
  estandarte(L,x,y,z,e,t,s){L.oro.add(G.cil,mat(x,y+1.5,z,.045,3,.045),'#d9962e','#ffe08a');L.oro.add(G.cil,mat(x+.42,y+2.8,z,.035,.95,.035,0,0,PI/2),'#ffc94a');L.oro.add(G.bola,mat(x,y+3.05,z,.11),'#ffd76a');const c=VAR(['#8e3bd0','#e0457b','#3c7be0'],s);for(let i=0;i<6;i++)L.deco.add(G.cubo,mat(x+.42,y+2.6-i*.24,z+.03,.72-(i===5?.24:0),.245,.03),col(c).multiplyScalar(1-i*.07),c,.35);L.oro.add(G.bolita,mat(x+.42,y+2.1,z+.06,.17,.17,.03),'#ffe58a')},
  farol(L,x,y,z,e,t,s){L.oro.add(G.cil,mat(x,y+.75,z,.05,1.5,.05),'#c98a2e','#ffd76a');L.oro.add(G.cil,mat(x,y+.06,z,.2,.12,.2),'#ffc94a');L.luz.add(G.bola,mat(x,y+1.68,z,.22),'#ffc04a','#fff3b8');L.oro.add(G.cono,mat(x,y+1.98,z,.24,.2,.24),'#ffc94a')},
  enredadera(L,x,y,z,t,s){const n=4+az(s)*7|0,a=col(t.arbusto[1]),b=col(t.arbusto[0]);for(let i=0;i<n;i++){const q=x+sin(i*.9+s)*.09;L.hoja.hoja(q,y-.1-i*.15,z+.05,.13,i*2.1+s,0,.3,.9,a.clone().lerp(b,az(s,i)),.12*i/n*2);if(az(s,i,4)>.72)L.deco.add(G.bolita,mat(q,y-.1-i*.15,z+.12,.05),VAR(t.flores,s+i))}}
};
const nuevoL=()=>({roca:new Lote(),deco:new Lote(),hoja:new Lote(),luz:new Lote(),oro:new Lote()});
function cerrarL(L,g,sombra=true){for(const k in L){const m=L[k].malla(M[k],sombra&&k!=='luz');if(m){if(k==='hoja')m.receiveShadow=false;g.add(m)}}}

/* ---------- Seres y objetos ---------- */
const COLB=[['#ff6f91','#c42a5a','#ffe3ea'],['#ff9b3d','#c4501f','#fff0d6'],['#6fd35c','#1f7a4a','#eaffd6'],['#57d8e8','#1a6fa8','#e0fbff'],['#c79bff','#6a3fc4','#f3e8ff'],['#ffd24a','#b8741c','#fff8d6']];
function ojos(L,e,dx=0){ // ojos grandes con brillo y ceño
  for(const s of[-1,1]){const x=dx+s*.15*e;L.add(G.bola,mat(x,.46*e,.36*e,.115*e,.15*e,.07*e),'#fff');L.add(G.bola,mat(x+.03*e,.45*e,.42*e,.058*e,.082*e,.035*e),'#231536');L.add(G.bolita,mat(x+.05*e,.485*e,.452*e,.022*e),'#fff')}
}
function crearBicho(e,n){
  const g=new T.Group(),L=new Lote(),B=new Lote(),[a,b,c]=COLB[n];
  L.add(G.bola,mat(0,.36,0,.44,.37,.4),b,a);L.add(G.bola,mat(.02,.28,.09,.33,.25,.33),c,c);
  ojos(L,1,.06);for(const s of[-1,1])L.add(G.cubo,mat(.06+s*.14,.6,.41,.19,.055,.07,0,0,s*.42),'#3a1630');
  L.add(G.bola,mat(.08,.2,.41,.09,.035,.03),'#4a1a30');for(const s of[-1,1])L.add(G.cono,mat(.08+s*.05,.185,.43,.018,.05,.018),'#fff');
  if(n===1){L.add(G.sombrero,mat(0,.58,0,.55,.55,.52),'#8f2a20','#ef4d3f');for(let i=0;i<6;i++)L.add(G.bolita,mat(cos(i*1.1+.4)*.34,.77-.03*(i%2),.1+abs(sin(i*1.1+.4))*.32,.07),'#fff')}
  else if(n===3){for(const [x,h,r] of [[-.2,.42,.35],[0,.55,0],[.2,.4,-.35]])B.add(G.cristal,mat(x,.6,-.06,.1,h,.1,0,0,r),'#24b4e0','#b8ffff')}
  else if(n===5){L.add(G.cil,mat(0,.74,0,.22,.12,.22),'#ffb52e','#ffe58a');for(let i=0;i<5;i++)L.add(G.cono,mat(cos(i*1.257)*.19,.86,sin(i*1.257)*.19,.06,.16,.06),'#ffc94a')}
  else{for(const s of[-1,1]){L.add(G.tronco,mat(s*.12,.68,0,.022*s,.24,.022),b,a);B.add(G.bola,mat(s*.145,.95,0,.06),n===4?'#5fe6ff':'#ffd24a','#fff')}if(n===0)for(const [x,y] of [[-.24,.5],[-.33,.33],[-.12,.63]])L.add(G.bola,mat(x,y,.2,.075,.075,.06),'#7a1538');if(n===2)for(const s of[-1,1])L.add(G.petalo,mat(-.28,.5,s*.16,.3,.12,.16,0,s*.5,.7),'#1f7a4a','#a5ee7a')}
  const cuerpo=new T.Group();cuerpo.add(L.malla(M.ser));const lz=B.malla(M.luz);if(lz)cuerpo.add(lz);g.add(cuerpo);g.cuerpo=cuerpo;g.pies=[];
  if(e.vuela){g.alas=[-1,1].map(s=>{const w=new T.Group(),l=new Lote();l.add(G.petalo,mat(s*.42,.05,0,.42,.5,.22),'#d8f4ff','#ffffff');const m=l.malla(MALA,false);w.add(m);w.position.set(s*.2,.55,-.15);g.add(w);return w})}
  else for(const s of[-1,1]){const l=new Lote();l.add(G.bola,mat(0,.07,.05,.13,.085,.18),b,a);const m=l.malla(M.ser);m.position.x=s*.18;g.add(m);g.pies.push(m)}
  return g;
}
const MALA=mejorar(new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.62,roughness:.15,depthWrite:false}),{brillo:.3,borde:.8});
function crearLlave(){const g=new T.Group(),L=new Lote();L.add(G.toro,mat(0,.24,0,.17,.17,.3),'#ffc02e','#fff0a0');L.add(G.cil,mat(0,-.1,0,.045,.42,.045),'#e89a1e','#ffd45a');for(const [y,w] of [[-.28,.15],[-.17,.11]])L.add(G.cubo,mat(w/2+.02,y,0,w,.06,.07),'#ffc02e');L.add(G.bola,mat(0,.24,0,.07),'#ff5fa8','#ffc0e0');const k=L.malla(M.oro);k.scale.setScalar(1.45);g.add(k);g.halo=halo('#ffd76a',2.3);g.add(g.halo);return g}
function crearGema(){const g=new T.Group(),m=new T.Mesh(G.gema,M.gema);m.castShadow=true;m.scale.setScalar(1.3);g.add(m);g.halo=halo('#ff7fd0',2.2);g.add(g.halo);return g}
function halo(c,r,o=.55){const m=new T.Mesh(new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({map:texHalo,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.position.z=-.2;m.renderOrder=4;return m}
const PREMIO3D={iman:'#4aa8ff',escudo:'#5fe0c0',super:'#ffb52e',corazon:'#ff6f8f',est:'#b07bff'};
function crearCaja(c){
  const g=new T.Group(),L=new Lote(),O=new Lote(),a=PREMIO3D[c.premio];
  L.add(G.cubo,mat(0,0,0,.78,.78,.78),col(a).multiplyScalar(.62),a);
  for(const x of[-1,1])for(const y of[-1,1]){O.add(G.cubo,mat(x*.38,0,y*.38,.12,.9,.12),'#e39a24','#ffe08a');O.add(G.cubo,mat(0,x*.38,y*.38,.9,.12,.12),'#ffc94a');O.add(G.cubo,mat(x*.38,y*.38,0,.12,.12,.9),'#ffc94a')}
  g.add(L.malla(M.ser),O.malla(M.oro));const e=new T.Mesh(G.estrella,M.estrella);e.position.z=.45;e.scale.setScalar(.95);g.add(e);g.add(halo(a,1.9,.35));return g;
}
function crearMuelle(n){const g=new T.Group(),L=new Lote();L.add(G.pie,mat(0,-.05,0,.75,.55,.75),'#d8b48a','#fff6e2');g.add(L.malla(M.ser));const S=new Lote();S.add(G.sombrero,mat(0,0,0,.72,.8,.66),'#a81f3f','#ff5a6e');for(const [x,y,z,r] of [[0,.42,.2,.11],[-.34,.26,.32,.09],[.36,.24,.3,.095],[-.08,.2,.5,.075],[.2,.44,-.1,.08]])S.add(G.bola,mat(x,y,z,r,r*.6,r),'#fff');const s=S.malla(M.ser);s.position.y=.42;g.add(s);g.gorro=s;return g}
function crearPinchos(s,n){const L=new Lote(),luz=n>=3,k=max(3,Math.round(s.w/11));for(let i=0;i<k;i++)for(const f of[0,1]){const x=((i+.5+f*.5)/(k+.5)-.5)*s.w*PX,h=.42+az(i,f,s.x)*.22-f*.06;(L).add(luz?G.cristal:G.cono,luz?mat(x,-.05,f*-.22+.1,.075,h*.8,.075,0,i,(az(i,2)-.5)*.4):mat(x,h/2-.05,f*-.22+.1,.095,h,.095,0,0,(az(i,2)-.5)*.35),luz?'#b0186a':'#5c2f3c',luz?'#ff9ad8':'#ffe2b0')}return L.malla(luz?M.luz:M.ser)}

const remolino=(c1,c2)=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,a:{value:col(c1)},b:{value:col(c2)},f:{value:1},ab:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float uT,f,ab;uniform vec3 a,b;void main(){vec2 p=(v-.5)*2.;float r=length(p),g=atan(p.y,p.x);
   float s=.5+.5*sin(g*3.+r*9.-uT*3.2);float s2=.5+.5*sin(g*5.-r*13.+uT*2.1);vec3 c=mix(a,b,s)*(.7+.7*s2)+vec3(1.)*pow(max(0.,1.-r),3.)*1.4;
   float al=mix(.92,.16,ab);gl_FragColor=vec4(c*f*mix(1.25,1.5,ab),al*smoothstep(1.35,.9,r));}`});
function crearPortal(i,t){
  const g=new T.Group(),L=nuevoL(),marmol=t.estilo==='marmol',s=L.deco,cl=col(level===3||level===4?'#d9d4ff':'#fff3dc'),r1=col(t.roca[1]).lerp(cl,.28),r2=col(t.roca[2]).lerp(cl,.6),A=.98,H0=1.5;
  for(const [w,h,y] of [[3.0,.2,.08],[2.6,.2,.26]])s.add(G.cubo,mat(0,y,0,w,h,1.15-y),r1,r2);
  for(const lado of[-1,1])for(let k=0;k<4;k++)s.add(G.bloque,mat(lado*A,.55+k*.37,0,.46+az(k,i)*.1,.35,.62,0,(az(k,lado)-.5)*.2,(az(k,i,lado)-.5)*.1),marmol?'#d9a8a0':r1,marmol?'#fff6e8':r2);
  for(let k=0;k<=8;k++){const a=PI*k/8;s.add(G.bloque,mat(cos(a)*A,H0+.4+sin(a)*A,0,.5,.37,.62+(k===4?.12:0),0,0,a),marmol?'#d9a8a0':r1,marmol?'#fff6e8':r2)}
  for(let k=0;k<7;k++){const a=PI*(k+.5)/7;L.luz.add(G.bolita,mat(cos(a)*A,H0+.35+sin(a)*A,.38,.075),worlds[level].accent,'#fff')}
  if(!marmol)for(const lado of[-1,1])for(let k=0;k<7;k++)L.hoja.hoja(lado*(A+.1+az(k,lado)*.25),.35+k*.26,.38,.2,k*2,lado*.3,.6,.6,col(t.arbusto[k%2]),.15);
  cerrarL(L,g);
  const sh=new T.Shape();sh.moveTo(-.82,.3);sh.lineTo(-.82,H0+.35);sh.absarc(0,H0+.35,.82,PI,0,true);sh.lineTo(.82,.3);const pg=new T.ShapeGeometry(sh,20),uv=pg.attributes.uv,pp=pg.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,pp.getX(k)/2.2+.5,(pp.getY(k)-1.5)/2.7+.5);
  g.luz=new T.Mesh(pg,remolino('#38a9ff','#a55bff'));g.luz.position.z=-.05;g.luz.renderOrder=2;g.add(g.luz);
  const c=new Lote();c.add(G.cristal,mat(0,0,0,.2,.42,.2),t.brillo>.7?'#19b5e6':'#ffb52e',worlds[level].accent);c.add(G.cristal,mat(0,.02,0,.2,-.3,.2),t.brillo>.7?'#19b5e6':'#ffb52e','#fff');g.gema=c.malla(M.luz);g.gema.position.y=3.3;g.add(g.gema);
  g.halo=halo(worlds[level].accent,4.6,.4);g.halo.position.set(0,1.7,-.5);g.add(g.halo);
  const ro=new T.Mesh(new T.PlaneGeometry(1.5,.47),new T.MeshBasicMaterial({map:texto('RETO '+(i+1),'#1c3f66e8'),transparent:true,fog:false}));ro.position.set(0,2.72,.55);ro.renderOrder=6;g.add(ro);g.rotulo=ro;return g;
}
function crearMeta(t){
  const g=new T.Group(),L=nuevoL();for(const [w,h,y] of [[3.6,.22,.1],[2.9,.22,.32],[2.2,.22,.54]])L.deco.add(G.cil,mat(0,y,0,w/2,h,w/2*.62),t.roca[1],t.roca[2]);
  L.deco.add(G.cil,mat(0,1.25,0,.3,1.2,.3),'#e8d2b0','#fffaf0');L.oro.add(G.cil,mat(0,1.9,0,.5,.14,.5),'#ffc94a');L.oro.add(G.cil,mat(0,.74,0,.46,.14,.46),'#ffc94a');
  for(const s of[-1,1]){L.oro.add(G.cil,mat(s*1.35,1.5,-.2,.04,2.6,.04),'#ffc94a');for(let i=0;i<4;i++)L.deco.add(G.cubo,mat(s*(1.35-.17-.27*i*.8),2.6-i*.03,-.2,.24,.62-i*.13,.03),['#ff6f91','#ffd24a','#57d8e8','#8f7bff'][i],['#ff9bb4','#ffe88a','#a5f3ff','#c4b8ff'][i],.6)}
  cerrarL(L,g);g.aro=new T.Mesh(new T.TorusGeometry(.95,.1,12,44),new T.MeshStandardMaterial({color:'#ffc22e',roughness:.2,metalness:.8,emissive:'#6a3a00'}));g.aro.position.y=2.95;g.aro.castShadow=true;g.add(g.aro);
  g.est=new T.Mesh(G.estrella,M.estrella);g.est.scale.setScalar(2.9);g.est.position.y=2.95;g.est.castShadow=true;g.add(g.est);
  g.haz=new T.Mesh(new T.PlaneGeometry(3.2,16),new T.MeshBasicMaterial({map:texRayo,color:'#ffe08a',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false,fog:false}));g.haz.position.set(0,9,-.6);g.haz.renderOrder=1;g.add(g.haz);
  g.halo=halo('#ffdf7a',6,.55);g.halo.position.set(0,2.95,-.5);g.add(g.halo);return g;
}
function crearJefe(){
  const g=new T.Group(),L=new Lote(),B=new Lote(),E=2.6;g.cuerpo=new T.Group();g.add(g.cuerpo);
  L.add(G.bola,mat(0,1.25,0,1.5,1.25,1.25),'#2a1166','#7b3cf0');L.add(G.bola,mat(.04,.62,.3,1.0,.6,1.03),'#e8963a','#ffd98a');for(let i=0;i<3;i++)L.add(G.toro,mat(.04,.36+i*.2,.42,.9-abs(i-1)*.08,.02,.9,PI/2,0,0),'#c9762a');
  for(let i=0;i<9;i++){const a=-.5+i*.5;L.add(G.cono,mat(-cos(a)*1.25,1.35+sin(a)*1.05,-.35,.2,.5,.2,0,0,PI/2+a*-1+PI),'#ffb52e','#fff0b0')}
  for(const s of[-1,1]){L.add(G.tronco,mat(s*.75,2.15,0,.16*s,.75,.16),'#5a2fa8','#ffb52e');L.add(G.bola,mat(s*1.45,.95,.35,.36,.44,.36),'#4a2890','#8f5be8')}
  L.add(G.bola,mat(.08,1.02,1.16,.66,.2,.16),'#2a0828','#5a1038');for(let i=0;i<6;i++){const x=-.4+i*.19;L.add(G.cono,mat(x,1.09-abs(i-2.5)*.012,1.31,.085,-.19,.05),'#fffbe8')}for(const s of[-1,1])L.add(G.cono,mat(.08+s*.34,.98,1.32,.09,.24,.05),'#fffbe8');for(const s of[-1,1])L.add(G.bola,mat(.08+s*.95,1.15,.78,.2,.15,.12),'#ff5a9e');
  g.cuerpo.add(L.malla(M.ser));
  const ojo=(abierto)=>{const l=new Lote();for(const s of[-1,1]){const x=.1+s*.45;if(abierto){l.add(G.bola,mat(x,1.5,1.08,.32,.4,.18),'#fff');l.add(G.bola,mat(x+.05,1.46,1.24,.15,.2,.08),'#d8281e','#ff7a2e');l.add(G.bola,mat(x+.06,1.45,1.31,.07,.1,.04),'#1a0a20');l.add(G.bolita,mat(x+.12,1.55,1.34,.045),'#fff');l.add(G.cubo,mat(x-s*.03,1.86,1.2,.66,.17,.2,0,0,s*.42),'#24104a')}
    else{l.add(G.bola,mat(x,1.5,1.08,.32,.36,.18),'#5a2fc0','#7b3cf0');for(let k=0;k<2;k++)l.add(G.cubo,mat(x,1.5,1.28,.34,.06,.05,0,0,k?.75:-.75),'#24104a')}}return l.malla(M.ser)};
  g.abiertos=ojo(true);g.cerrados=ojo(false);
  // Dormido: párpados bajados y una pestaña curva, para no confundirlo con el mareo
  const D=new Lote();for(const s of[-1,1]){const x=.1+s*.45;D.add(G.bola,mat(x,1.5,1.08,.32,.36,.18),'#5a2fc0','#7b3cf0');for(let k=-2;k<=2;k++)D.add(G.cubo,mat(x+k*.105,1.4+k*k*.022,1.29,.13,.05,.05,0,0,k*.4),'#24104a')}g.dormidos=D.malla(M.ser);
  g.cuerpo.add(g.abiertos,g.cerrados,g.dormidos);
  const F=new Lote();F.add(G.cono,mat(0,.35,0,.55,-.9,.55),'#ff0a34','#ff2a48');F.add(G.cil,mat(0,1.15,0,.22,.85,.22),'#ff2a48','#ff2a48');g.flecha=new T.Group();g.flecha.add(F.malla(new T.MeshBasicMaterial({vertexColors:true,fog:false})));g.add(g.flecha);
  const C=new Lote();C.add(G.cil,mat(0,0,0,.62,.3,.62),'#e39a24','#ffe08a');for(let i=0;i<7;i++){const a=i*2*PI/7;C.add(G.cono,mat(cos(a)*.55,.36,sin(a)*.55,.16,.5,.16),'#ffc22e','#fff0a0');B.add(G.bola,mat(cos(a)*.62,.02,sin(a)*.62,.09),['#ff5fa8','#5fe0ff'][i%2],'#fff')}
  g.corona=new T.Group();g.corona.add(C.malla(M.oro),B.malla(M.luz));g.corona.position.y=2.55;g.cuerpo.add(g.corona);
  g.pies=[-1,1].map(s=>{const l=new Lote();l.add(G.bola,mat(0,.16,.25,.46,.24,.6),'#ffb52e','#ffe08a');const m=l.malla(M.ser);m.position.x=s*.7;g.add(m);return m});
  g.mareo=new T.Group();for(let i=0;i<4;i++){const m=new T.Mesh(G.estrella,M.estrella);m.scale.setScalar(1.1);g.mareo.add(m)}g.mareo.position.y=3.5;g.add(g.mareo);
  g.halo=halo('#a55bff',7,.35);g.halo.position.set(0,1.4,-1.2);g.add(g.halo);return g;
}

/* ---------- Nilo: recortes de su ilustración, articulados como una marioneta ---------- */
const PZ={salto:{a:[2,2,458,565],b:[55,11,458,565]},cuerpo:{a:[464,2,309,328],b:[324,422,618,655]},cabeza:{a:[2,571,346,252],b:[290,13,693,505]},cola:{a:[352,571,230,228],b:[24,683,459,455]},brazoI:{a:[586,571,102,180],b:[400,568,203,360]},brazoD:{a:[692,571,68,170],b:[858,596,137,339]},piernaI:{a:[764,571,123,142],b:[397,1013,246,285]},piernaD:{a:[891,571,124,126],b:[688,1033,249,251]},ojos:{a:[2,827,152,73],b:[577,221,303,146]}}; // recortes en assets/nilo-piezas.webp (a) y su sitio en la ilustración (b)
const uN={map:{value:null},uT:U.t,tinte:{value:new T.Color(1,1,1)},borde:{value:col('#fff')},golpe:{value:0},arco:{value:0},alfa:{value:1}};
function crearNilo(tex){
  uN.map.value=tex;const g=new T.Group(),k=2.2/1296,raiz=new T.Group();raiz.scale.set(k,k,1);g.add(raiz);g.raiz=raiz;g.p={};
  const capa=(n,px,py,orden,rim,padre,conv=v=>v)=>{
    const {a,b}=PZ[n],e=n==='salto'?2.5:1,ox=n==='salto'?670-280*2.5:0,oy=n==='salto'?920-385*2.5:0,x0=b[0]*e+ox,y0=b[1]*e+oy,w=b[2]*e,h=b[3]*e;
    const geo=new T.PlaneGeometry(w,h,n==='cola'?14:1,n==='cola'?4:1);geo.translate(x0+w/2-px,-(y0+h/2-py),0);
    const uv=geo.attributes.uv,q=1024,r=[a[0]/q,1-(a[1]+a[3])/q,a[2]/q,a[3]/q];for(let i=0;i<uv.count;i++)uv.setXY(i,r[0]+uv.getX(i)*r[2],r[1]+uv.getY(i)*r[3]);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...uN,rect:{value:new T.Vector4(r[0],r[1],r[0]+r[2],r[1]+r[3])},rim:{value:rim},cola:{value:0}},
      vertexShader:`varying vec2 v;varying float vy;uniform float cola;void main(){v=uv;vec3 p=position;${n==='cola'?'float t=clamp(-p.x/420.,0.,1.);float g=cola*t*t*1.5;p.xy=mat2(cos(g),sin(g),-sin(g),cos(g))*p.xy;':''}vec4 w=modelMatrix*vec4(p,1.);vy=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec2 v;varying float vy;uniform sampler2D map;uniform vec4 rect;uniform vec3 tinte,borde;uniform float rim,golpe,arco,uT,alfa;
        float A(vec2 p){return(p.x<rect.x||p.y<rect.y||p.x>rect.z||p.y>rect.w)?0.:texture2D(map,p).a;}
        void main(){vec4 c=texture2D(map,v);if(c.a<.03)discard;vec3 k=c.rgb*tinte;
        float r=c.a*(1.-A(v+vec2(.0045,.0065)))*rim;k+=borde*r*(.35+c.rgb*.9);
        vec3 ai=.55+.45*cos(6.283*(vy*.45-uT*1.3+vec3(0.,.33,.67)));k=mix(k,k*.5+ai*ai*(.35+c.rgb*1.1),arco*.8);
        k=mix(k,vec3(1.6),golpe);gl_FragColor=vec4(k,c.a*alfa);}`});
    const o=new T.Mesh(geo,m),c=new T.Group();c.position.set(px,-py,0);c.add(o);o.renderOrder=10+orden;padre.add(c);c.malla=o;g.p[n]=c;return c;
  };
  const cad=new T.Group();cad.position.set(-660,1296,0);raiz.add(cad);g.cad=cad;g.rig=new T.Group();cad.add(g.rig);
  capa('cola',440,960,0,.9,g.rig);capa('brazoD',872,650,1,.7,g.rig);capa('piernaD',772,1010,2,.4,g.rig);capa('piernaI',540,1010,3,.4,g.rig);capa('cuerpo',670,900,4,.35,g.rig);
  g.cab=new T.Group();g.cab.position.set(670,-480,0);g.rig.add(g.cab);const off=new T.Group();off.position.set(-670,480,0);g.cab.add(off);
  capa('cabeza',670,480,5,1,off);capa('ojos',670,480,6,0,off);capa('brazoI',553,630,7,.5,g.rig);
  capa('salto',670,920,8,.9,cad);return g;
}

/* ---------- Escena ---------- */
let R,escena,camara,sol,hemi,relleno,fondo,nivel3d=null,visto=null,nilo3,sombraN,mancha,burbuja,imanR,listo=false,calidad=3;
let puntos,aire,nubes,rt=null,rtA,rtB,rtC,rtD,post={},ancho=0,alto=0,texFondo={},trozos=[],mTrozos,tick3=0;
const cvs=document.createElement('canvas');cvs.id='mundo3d';cvs.setAttribute('role','img');cvs.setAttribute('aria-label','Mundo de plataformas de Nilo');

function iniciar(){
  R=new T.WebGLRenderer({canvas:cvs,antialias:false,alpha:false,powerPreference:'high-performance'});
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.autoClear=false;R.info.autoReset=false;
  escena=new T.Scene();camara=new T.PerspectiveCamera(30,1,1,220);
  hemi=new T.HemisphereLight('#fff','#888',1.3);sol=new T.DirectionalLight('#fff',3);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.bias=-.0006;sol.shadow.normalBias=.035;sol.shadow.radius=4;
  relleno=new T.DirectionalLight('#fff',.9);relleno.position.set(5,3,12);escena.add(hemi,sol,sol.target,relleno);
  // Fondo pintado: se dibuja lo primero, desplazándose despacio.
  fondo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{map:{value:null},r:{value:new T.Vector4()},m:{value:new T.Matrix3()},tinte:{value:new T.Vector3(1,1,1)},nieb:{value:col('#fff')},hor:{value:.3},uT:U.t},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D map;uniform vec4 r;uniform mat3 m;uniform vec3 tinte,nieb;uniform float hor,uT;void main(){
      vec3 c=texture2D(map,r.xy+v*r.zw,.35).rgb;c=max(m*c,0.)*tinte;float f=smoothstep(hor,-.02,v.y);c=mix(c,nieb,f*.96);c=mix(c,nieb,.1);gl_FragColor=vec4(c,1.);}`}));
  fondo.frustumCulled=false;fondo.renderOrder=-100;escena.add(fondo);
  // Partículas del juego
  const N=700,pg=new T.BufferGeometry();for(const [n,k] of [['position',3],['cc',3],['dd',4]])pg.setAttribute(n,new T.BufferAttribute(new Float32Array(N*k),k).setUsage(T.DynamicDrawUsage));
  puntos=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{esc:{value:1}},
    vertexShader:'attribute vec3 cc;attribute vec4 dd;varying vec3 c;varying vec4 d;uniform float esc;void main(){c=cc;d=dd;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=dd.x*esc/-p.z;}',
    fragmentShader:`varying vec3 c;varying vec4 d;void main(){vec2 p=(gl_PointCoord-.5)*2.;float s=sin(d.w),k=cos(d.w);p=mat2(k,s,-s,k)*p;float r=length(p),a;
      if(d.z<.5)a=smoothstep(1.,.0,r);else if(d.z<1.5){vec2 q=abs(p);a=clamp(.05/(q.x*q.y*9.+.02)*.32,0.,1.)*smoothstep(1.,.35,r)+smoothstep(.42,.0,r);}else a=smoothstep(1.,.8,length(p*vec2(1.,2.1)));
      a*=d.y;gl_FragColor=vec4(c*a,d.z<1.5&&d.z>.5?0.:a*.8);}`}));
  puntos.frustumCulled=false;puntos.renderOrder=20;escena.add(puntos);
  // Lo que flota en el aire
  const ag=new T.BufferGeometry(),A=130,ap=new Float32Array(A*3),as=new Float32Array(A*4);for(let i=0;i<A;i++){ap[i*3]=random();ap[i*3+1]=random();ap[i*3+2]=random()*14-9;as[i*4]=random();as[i*4+1]=random();as[i*4+2]=random();as[i*4+3]=random()}
  ag.setAttribute('position',new T.BufferAttribute(ap,3));ag.setAttribute('s',new T.BufferAttribute(as,4));
  aire=new T.Points(ag,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uT:U.t,esc:puntos.material.uniforms.esc,cx:{value:0},cy:{value:0},caja:{value:new T.Vector2(30,16)},vel:{value:new T.Vector3()},tam:{value:.1},c1:{value:col('#fff')},c2:{value:col('#fff')},hoja:{value:0}},
    vertexShader:`attribute vec4 s;varying vec4 q;varying vec3 c;uniform float uT,esc,cx,cy,tam;uniform vec2 caja;uniform vec3 vel,c1,c2;void main(){q=s;c=mix(c1,c2,s.y);
      vec3 p=position;p.x=p.x*caja.x+vel.x*uT*(.6+s.x)+sin(uT*.7+s.z*40.)*vel.z;p.y=p.y*caja.y+vel.y*uT*(.6+s.y)+cos(uT*.9+s.w*40.)*vel.z;
      p.x=cx+mod(p.x-cx,caja.x)-caja.x*.5;p.y=cy+mod(p.y-cy,caja.y)-caja.y*.5;vec4 w=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*w;gl_PointSize=tam*(.6+s.x*.8)*esc/-w.z;}`,
    fragmentShader:`varying vec4 q;varying vec3 c;uniform float uT,hoja;void main(){vec2 p=(gl_PointCoord-.5)*2.;if(hoja>.5){float g=uT*(1.+q.x*2.)+q.z*7.;p=mat2(cos(g),sin(g),-sin(g),cos(g))*p;float a=smoothstep(1.,.78,length(p*vec2(1.,1.7+sin(g*1.3))));gl_FragColor=vec4(c*(.75+.35*p.y)*a,a);}
      else{float a=smoothstep(1.,.0,length(p));a=a*a*(.35+.65*sin(uT*(1.+q.y*2.)+q.w*30.)*.5+.3);gl_FragColor=vec4(c*a*1.6,a*.15);}}`}));
  aire.frustumCulled=false;aire.renderOrder=18;escena.add(aire);
  // Mar de nubes
  nubes=new T.InstancedMesh(new T.PlaneGeometry(1,.5),new T.MeshBasicMaterial({map:texNube,transparent:true,depthWrite:false,fog:false}),84);nubes.frustumCulled=false;nubes.renderOrder=-20;nubes.d=[];
  const filas=[[-40,-14.5,17,17],[-30,-11,15,15],[-21,-7.8,12,14],[-13,-5.2,10,13],[-7,-3.9,8.5,13],[-3.4,-3.4,8,12]];for(const [z,y,w,n] of filas)for(let i=0;i<n;i++)nubes.d.push({z,y:y+random()*1.6,w:w*(.75+random()*.6),x:random(),v:.12+random()*.25,z0:z});
  escena.add(nubes);
  sombraN=new T.Mesh(new T.CapsuleGeometry(.42,1,4,10),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));sombraN.castShadow=true;escena.add(sombraN);
  mancha=new T.Mesh(new T.PlaneGeometry(1.5,.9),new T.MeshBasicMaterial({map:texHalo,color:'#0a1a24',transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4}));mancha.rotation.x=-PI/2;mancha.renderOrder=1;escena.add(mancha);
  burbuja=new T.Mesh(new T.SphereGeometry(1.28,32,20),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,c:{value:col('#7ff5e0')},f:{value:1}},vertexShader:'varying vec3 n,e;varying float y;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);y=position.y;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 n,e;varying float y;uniform vec3 c;uniform float uT,f;void main(){float r=pow(1.-max(0.,dot(n,e)),2.6);float b=smoothstep(.965,.985,dot(n,normalize(vec3(-.5,.65,.6))));vec3 k=c*(r*1.7+.06)+vec3(1.)*b+c*.25*pow(.5+.5*sin(y*7.-uT*4.),6.);gl_FragColor=vec4(k*f,(r*.75+.1+b)*f);}'}));burbuja.renderOrder=19;escena.add(burbuja);
  imanR=[0,1,2].map(i=>{const m=halo('#6ab8ff',1,.5);m.material=m.material.clone();m.geometry=new T.RingGeometry(.44,.5,40);m.material.map=null;m.position.z=-.1;escena.add(m);return m});
  mTrozos=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),M.ser.clone(),60);mejorar(mTrozos.material,{borde:.5});mTrozos.material.vertexColors=false;mTrozos.castShadow=true;mTrozos.frustumCulled=false;for(let i=0;i<60;i++){mTrozos.setMatrixAt(i,mat(0,-99,0,0));mTrozos.setColorAt(i,col('#fff'))}escena.add(mTrozos);
  // Resplandor, viñeta y color final
  const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const paso=(u,f)=>{const m=new T.Mesh(tri,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n'+f}));m.frustumCulled=false;const s=new T.Scene();s.add(m);s.u=u;return s};
  post.cam=new T.OrthographicCamera();
  post.claro=paso({a:{value:null},t:{value:new T.Vector2()}},'uniform sampler2D a;uniform vec2 t;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(a,v+o*t).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.92,1.7,l),1.);}');
  post.borra=paso({a:{value:null},d:{value:new T.Vector2()}},'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.3162;c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  post.final=paso({a:{value:null},b:{value:null},c:{value:null},k:{value:.5},des:{value:0},dc:{value:col('#fff')}},`uniform sampler2D a,b,c;uniform float k,des;uniform vec3 dc;
    vec3 tono(vec3 x){float p=max(x.r,max(x.g,x.b));if(p<.78)return x;float n=1.-(.22*.22)/(p+.22-.78);x*=n/p;float g=1.-1./(.14*(p-n)+1.);return mix(x,vec3(n),g);}
    void main(){vec3 x=texture2D(a,v).rgb+(texture2D(b,v).rgb*.6+texture2D(c,v).rgb*.75)*k;
    float l=dot(x,vec3(.21,.72,.07));x=mix(vec3(l),x,1.1);vec2 q=v-.5;x*=1.-dot(q,q)*.42;x=mix(x,dc,des);x=tono(x);
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));gl_FragColor=vec4(x,1.);}`);
  cvs.addEventListener('webglcontextlost',e=>{e.preventDefault();apagar('se perdió el contexto gráfico')});
}
function objetivos(){
  for(const r of [rt,rtA,rtB,rtC,rtD])if(r)r.dispose();
  const f=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType,o={type:f,depthBuffer:false};
  const w=cvs.width,h=cvs.height;rt=new T.WebGLRenderTarget(w,h,{type:f,samples:calidad>=2?4:0});
  const a=[w>>2,h>>2].map(v=>max(2,v)),b=[w>>3,h>>3].map(v=>max(2,v));rtA=new T.WebGLRenderTarget(...a,o);rtB=new T.WebGLRenderTarget(...a,o);rtC=new T.WebGLRenderTarget(...b,o);rtD=new T.WebGLRenderTarget(...b,o);
}
function medir(){
  const b={width:$('game').clientWidth,height:$('game').clientHeight};if(!b.width||!b.height)return;
  // Mismas cuentas que en el dibujo plano: la cámara del juego depende de W y H.
  scale=min(b.height/ALTO,b.width/600);W=b.width/scale;H=b.height/scale;elevar=pantalla.bajo?48:0;bajar=(H-ALTO)*.5-elevar;
  if(player)cam=clamp(player.x-W*.4,0,max(0,nivel.meta+150-W));
  const q=min(window.devicePixelRatio||1,[1,1.25,1.5,2][calidad]),px=min(q,Math.sqrt([.9e6,1.4e6,2.3e6,3.6e6][calidad]/(b.width*b.height)));
  R.setPixelRatio(1);R.setSize(Math.round(b.width*px),Math.round(b.height*px),false);ancho=cvs.width;alto=cvs.height;
  camara.aspect=b.width/b.height;camara.updateProjectionMatrix();puntos.material.uniforms.esc.value=alto/(2*Math.tan(15*PI/180))*1;objetivos();
}

/* ---------- Construir una isla ---------- */
function vaciar(g){g.traverse(o=>{if(o.geometry&&!Object.values(G).flat().includes(o.geometry))o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(o.material&&o.material.isShaderMaterial)o.material.dispose()})}
function giroColor(g,s){const a=g*PI/180,c=cos(a),n=sin(a),h=new T.Matrix3().set(.213+c*.787-n*.213,.715-c*.715-n*.715,.072-c*.072+n*.928,.213-c*.213+n*.143,.715+c*.285+n*.14,.072-c*.072-n*.283,.213-c*.213-n*.787,.715-c*.715+n*.715,.072+c*.928+n*.072),q=new T.Matrix3().set(.213+.787*s,.715-.715*s,.072-.072*s,.213-.213*s,.715+.285*s,.072-.072*s,.213-.213*s,.715-.715*s,.072+.928*s);return q.multiply(h)}
const AIRE={petalos:['#ffb3d1','#fff0f6',.17,[-.5,-.55,.5],1],hojas:['#ff9d3a','#ffd45e',.2,[-.7,-.6,.6],1],luciernagas:['#d9ff6a','#fff3a0',.24,[.12,.1,.7],0],chispas:['#7deaff','#ff9bf5',.2,[.05,.28,.35],0],polvo:['#cfe6ff','#fff',.15,[-.12,.06,.3],0],brillos:['#ffe08a','#fff',.19,[-.1,-.2,.35],0]};
function construir(){
  visto=nivel;if(nivel3d){const v=nivel3d.g;escena.remove(v);if(calor)calor.then(()=>vaciar(v));else vaciar(v)}
  const t=TEMAS[level],g=new T.Group(),N={g,t,terr:[],muelles:[],portales:[],llaves:[],gemas:[],cajas:[],bichos:[],cascadas:[],ondas:[]};nivel3d=N;escena.add(g);trozos=[];
  // Luz y ambiente
  escena.fog=new T.Fog(t.niebla,30,95);sol.color.set(t.sol[0]);sol.intensity=t.sol[1];hemi.color.set(t.cielo[0]);hemi.groundColor.set(t.cielo[1]);hemi.intensity=t.cielo[2];relleno.color.set(t.cielo[0]);relleno.intensity=level===3?.7:1.15;U.borde.value.set(t.borde);
  const f=fondo.material.uniforms,F=t.fondo;f.map.value=texFondo[F.img];f.m.value.copy(giroColor(F.giro,F.sat));f.tinte.value.set(...F.tinte);f.nieb.value.set(t.niebla);
  escena.environment=texFondo[F.img].entorno||null;escena.environmentIntensity=t.estilo==='marmol'?.26:.55;
  const [a1,a2,tam,vel,hoja]=AIRE[t.aire],au=aire.material.uniforms;au.c1.value.set(a1);au.c2.value.set(a2);au.tam.value=tam;au.vel.value.set(...vel);au.hoja.value=hoja;
  uN.tinte.value.setRGB(...(level===3?[.86,.82,1.04]:level===4?[.95,.96,1.06]:level===2?[.95,1,.95]:[1.03,1.01,.98]));uN.borde.value.set(t.borde).multiplyScalar(level>=3?1.1:.85);
  const nc=col(t.niebla).lerp(col('#fff'),level===3?.12:.5);nubes.d.forEach((d,i)=>nubes.setColorAt(i,nc.clone().lerp(col(t.niebla),d.z<-25?.5:.1)));nubes.instanceColor.needsUpdate=true;nubes.material.opacity=level===3?.5:.9;

  const libre=(x,m=0)=>!estorba(x)&&!nivel.portales.some(q=>abs(q.x-x)<105+m)&&!(nivel.jefe&&abs(nivel.jefe.x-x)<60);
  // Terreno
  nivel.terreno.forEach((p,ti)=>{
    const w=p.w*PX,o=new T.Group(),s=ti*7.3+level*31,cx=X(p.x+p.w/2);let I,frente=.95;
    if(p.tipo==='fragil')o.add(crearCristal(w,s));
    else{
      const prof=p.main?4.1:2.3,zc=p.main?-.95:-.2,h=p.main?4.4:1.15+w*.16;I=geoIsla(t,w,h,prof,zc,s,{pico:p.main?0:1,paso:t.estilo==='marmol'?.12:calidad?.17:.24});frente=I.frente;
      const a=new T.Mesh(I.hierba,t.estilo==='marmol'?M.marmol:M.hierba),b=new T.Mesh(I.roca,t.estilo==='marmol'?M.marmol:M.roca);a.receiveShadow=b.receiveShadow=true;a.castShadow=true;b.castShadow=!p.main;o.add(a,b);
      const L=nuevoL();
      if(p.tipo==='movil'){for(const k of[-1,0,1])L.luz.add(G.cristal,mat(k*w*.2,-h*.55-.1+abs(k)*.2,.1,.13,-(.75-abs(k)*.25),.13,0,k,k*.25),'#19a8e6','#b0ffff');const ha=halo('#5fd8ff',w*1.6,.5);ha.position.set(0,-h*.8,-.3);o.add(ha);o.halo=ha}
      if(p.main){
        // Detrás de Nilo: árboles, setas, columnas… Delante: flores bajas que no molestan.
        for(let x=.75,k=0;x<w-.5;k++){const q=s+k*3.1,gx=p.x+x/PX,z=-1.55-az(q,1)*1.05,tipo=t.deco[floor(az(q,2)*t.deco.length)],alto_=['arbol','pino','seta','columna','estandarte'].includes(tipo);
          if(libre(gx,alto_?25:-40))D[tipo](L,x-w/2,0,z,alto_?.8+az(q,3)*.45:.8+az(q,3)*.5,t,floor(q*10));x+=alto_?1.5+az(q,4)*1.1:.8+az(q,4)*.7}
        if(t.estilo!=='marmol')for(let k=0;k<w*.9;k++){const x=az(s,k,5)*(w-.8)+.4;if(libre(p.x+x/PX))D.flor(L,x-w/2,0,.55+az(s,k,6)*.4,.55+az(s,k,7)*.3,t,s+k)}
        if(level===3)for(let k=0;k<w*.5;k++){const x=az(s,k,8)*(w-1)+.5;D.cristal(L,x-w/2,-.7-az(s,k,9)*1.1,I.frente-.12,.42,t,floor(s*3+k))}
      }
      if(t.estilo!=='marmol'&&level!==3&&level!==4)for(let k=0;k<w*.62;k++){const x=az(s,k,11)*(w-.7)+.35;D.enredadera(L,x-w/2,-.14,I.frente+.02,t,s+k*1.7)}
      cerrarL(L,o);
      if(t.estilo!=='marmol'){
        const n=floor(w*(p.main?(calidad>1?27:14):16)),im=new T.InstancedMesh(G.brizna,M.brizna,n),c=new T.Color(),[c1,c2]=t.hierba.map(col);
        for(let k=0;k<n;k++){const u=az(s,k,21),v=az(s,k,22),borde=k%3===0,x=(u-.5)*(w-.35),z=borde?I.frente-.05-v*.12:mezcla(I.atras+.4,I.frente-.15,v),ce=abs(z)<.45?.5:1,e=(.34+.3*az(s,k,23))*(borde?.95:1)*ce;
          const gx=p.x+p.w/2+x/PX,mal=nivel.pinchos.some(q=>abs(q.x-gx)<q.w/2+14&&abs(q.y-p.y)<9)&&z>-.6;im.setMatrixAt(k,mat(x,borde?-.05:-.01,z,mal?0:e*1.15,mal?0:e,e,borde?.55:0,az(s,k,24)*.9-.45,0));im.setColorAt(k,c.copy(c2).lerp(c1,.45+.55*az(s,k,25)).multiplyScalar(borde?1.05:.98))}
        im.receiveShadow=true;o.add(im);
      }
    }
    o.position.set(cx,Y(p.y),0);g.add(o);N.terr.push({o,p});
  });
  for(const m of nivel.muelles){const o=crearMuelle(level);o.position.set(X(m.x),Y(m.y),0);g.add(o);N.muelles.push({o,m})}
  for(const s of nivel.pinchos){const o=crearPinchos(s,level);o.position.set(X(s.x),Y(s.y),0);g.add(o)}
  nivel.portales.forEach((q,i)=>{const o=crearPortal(i,t);o.position.set(X(q.x),Y(q.y),-.62);g.add(o);N.portales.push({o,q})});
  N.meta=crearMeta(t);N.meta.position.set(X(nivel.meta),Y(nivel.metaY),-.75);g.add(N.meta);
  for(const k of nivel.llaves){const o=crearLlave();g.add(o);N.llaves.push({o,k})}
  for(const k of nivel.gemas){const o=crearGema();g.add(o);N.gemas.push({o,k})}
  for(const k of nivel.cajas||[]){const o=crearCaja(k);g.add(o);N.cajas.push({o,k})}
  for(const e of nivel.enemigos){const o=crearBicho(e,level);g.add(o);N.bichos.push({o,e})}
  N.est=new T.InstancedMesh(G.estrella,M.estrella,nivel.estrellas.length);N.est.castShadow=true;N.est.frustumCulled=false;g.add(N.est);
  if(nivel.jefe){ // círculo que enseña dónde va a caer
    const a=N.aviso=new T.Group(),mt=c=>new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,fog:false,toneMapped:false}),d=new T.Mesh(new T.CircleGeometry(1.5,40),mt('#ff2d4a')),o=new T.Mesh(new T.RingGeometry(1.36,1.62,48),mt('#fff27a'));
    for(const q of[d,o]){q.rotation.x=-PI/2;q.renderOrder=4;a.add(q)}a.visible=false;g.add(a)}
  if(nivel.jefe){N.jefe=crearJefe();g.add(N.jefe);for(let i=0;i<6;i++){const L=new Lote();for(let k=0;k<5;k++)L.add(G.cristal,mat((k-2)*.13,-.05,0,.09,.62-abs(k-2)*.16,.09,0,k,-(k-2)*.22),'#c2320f','#ffd76a');const m=L.malla(M.luz);m.visible=false;g.add(m);N.ondas.push(m)}}
  paisaje(N,t);
  // Primer plano desenfocado, rayos de sol y techo de la cueva
  const finX=X(nivel.meta)+8,cf=col(level===5?'#6a2a7c':level===4?'#4a5ab8':t.arbusto[1]).multiplyScalar(level===3?.6:.75);
  N.frente=[];for(let x=-6,i=0;x<finX;i++){const m=new T.Mesh(new T.PlaneGeometry(5.4,3.4),new T.MeshBasicMaterial({map:texFrente,color:cf,transparent:true,depthWrite:false,fog:false}));m.position.set(x,-.25-az(i,3)*.6,4.4+az(i,1)*1.3);m.scale.x=az(i,2)<.5?-1:1;m.renderOrder=25;g.add(m);N.frente.push(m);x+=6+az(i,4)*7}
  if(t.rayos)for(let x=0,i=0;x<finX+10;i++){const m=new T.Mesh(new T.PlaneGeometry(3+az(i,1)*3.5,19),new T.MeshBasicMaterial({map:texRayo,color:t.sol[0],transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.position.set(x,6,-3.4-az(i,2)*5);m.rotation.z=-.5;m.renderOrder=3;m.k=i;m.f=t.rayos;g.add(m);(N.rayos=N.rayos||[]).push(m);x+=5+az(i,3)*6}
  if(t.techo){const L=nuevoL();for(let x=-6,i=0;x<finX+8;i++){const h=1.4+az(i,1)*2.6,z=-3-az(i,2)*3.5;L.roca.add(G.estal,mat(x,11.2,z,.75+az(i,3)*.55,h*1.35,.7,0,i*2,0),col(t.roca[0]).multiplyScalar(.75),t.roca[1]);if(i%3===0)L.luz.add(G.cristal,mat(x+.7,9.4,z+.3,.17,-1.5,.17,0,i,.15),'#c23ad0','#8ff7ff');x+=.9+az(i,4)*1.3}cerrarL(L,g,false)}
  ultimo=performance.now();ms=0;tiempos=[];
}
function crearCristal(w,s){ // plataforma que se rompe: losa de cristal agrietada
  const g=new T.Group(),L=new Lote(),n=max(3,Math.round(w/.42));for(let i=0;i<n;i++)for(let j=0;j<3;j++){const x=(i+.5)/n*w-w/2,h=.34+az(i,j,s)*.5*(j===1?1.3:.7);L.add(G.cubo,mat(x,-h/2,.52-j*.55,w/n*.94,h,.52,0,(az(i,j,1)-.5)*.12,(az(i,j,2)-.5)*.05),level>=3?'#3f58d8':'#3aa0c8',az(i,j,3)>.5?'#e2fbff':'#a9e8ff')}
  for(let i=0;i<n;i++)L.add(G.cristal,mat((i+.5)/n*w-w/2,-.3,0,.1,-(.35+az(i,s)*.5),.1,0,i,0),'#5fd8ff','#3b58d0');
  const m=L.malla(M.hielo);m.renderOrder=0;g.add(m);return g;
}
/* Islas lejanas con árboles y cascadas: dan profundidad real al avanzar */
function paisaje(N,t){
  const L=nuevoL(),fin=X(nivel.meta)+12,gh=[],gr=[];
  for(const [z,cada,y0] of [[-10,17,-2.2],[-18,18,-3.6],[-30,20,-5]])for(let x=-8+az(z)*5,i=0;x<fin+abs(z)*.5;i++){
    const s=i*5.7+abs(z),w=2.4+az(s,1)*4.2,y=y0+az(s,2)*(z<-20?8:z<-15?5:2.6),q=geoIsla(t,w,1.6+w*.42,w*.5,0,s,{pico:1,paso:.42,atras:1.2});
    for(const [a,l] of [[q.hierba,gh],[q.roca,gr]]){a.translate(x,y,z);l.push(a)}
    const n=1+az(s,3)*3|0;for(let k=0;k<n;k++){const tp=VAR(t.deco.filter(d=>['arbol','pino','seta','columna','cristal','bulbo'].includes(d)),s+k);D[tp](L,x+((k+.5)/n-.5)*w*.7,y,z-.2,.75+az(s,k,4)*.6,t,floor(s*3+k))}
    if(level!==3&&az(s,5)>.42){const cw=.4+az(s,6)*.4,ch=7,m=new T.Mesh(new T.PlaneGeometry(cw,ch),cascada(level>=3?'#bfe0ff':'#dff6ff'));m.position.set(x+w*(az(s,7)-.5)*.5,y-ch/2-.05,z+w*.25+.12);m.renderOrder=-10;N.g.add(m)}
    x+=cada*(.7+az(s,8)*.8);
  }
  const unir=(l,m)=>{const o=new T.Mesh(juntar(l),m);o.receiveShadow=false;N.g.add(o)};unir(gh,t.estilo==='marmol'?M.marmol:M.hierba);unir(gr,t.estilo==='marmol'?M.marmol:M.roca);
  const gg=new T.Group();cerrarL(L,gg,false);gg.traverse(o=>{o.receiveShadow=false});N.g.add(gg);
}
function juntar(l){const g=new T.BufferGeometry(),ix=[];let b=0;for(const n of['position','normal','color','uv']){const k=n==='uv'?2:3,a=new Float32Array(l.reduce((s,q)=>s+q.attributes[n].array.length,0));let o=0;for(const q of l){a.set(q.attributes[n].array,o);o+=q.attributes[n].array.length}g.setAttribute(n,new T.BufferAttribute(a,k))}for(const q of l){for(const i of q.index.array)ix.push(i+b);b+=q.attributes.position.count;q.dispose()}g.setIndex(ix);return g}
const cascada=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,c:{value:col(c)}},vertexShader:'varying vec2 v;void main(){v=uv;vec3 p=position;p.x*=1.+(1.-uv.y)*.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:'varying vec2 v;uniform float uT;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float a=n(vec2(v.x*9.,v.y*5.+uT*1.7))*.6+n(vec2(v.x*22.,v.y*11.+uT*2.9))*.5;float e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x);gl_FragColor=vec4(c*(.65+a*.6),e*(.35+a*.55)*smoothstep(0.,.55,v.y)*smoothstep(1.,.985,v.y));}'});

/* ---------- Cada imagen ---------- */
let giroT=0,parpadeo=2,camX=0,camYs=0,zoomS=1,aterriza=0;
function moverNilo3(dt){
  const p=player,g=nilo3,P=g.p,v=min(1.25,abs(p.vx)/270),aire_=!p.grounded,z=sin(p.walk),c=cos(p.walk),t=U.t.value,gira=p.giroT>0,fiesta=p.fiesta;
  let y=Y(p.y),x=X(p.x);if(fiesta)y+=abs(sin(t*6))*.55;
  const bote=aire_?0:abs(c)*.1*min(1,v),resp=v<.05&&!aire_?sin(t*2.6)*.012:0,es=clamp(p.sq,-.3,.3)+resp;
  g.position.set(x,y+bote-.02,.02);let sx=p.dir*p.giro;if(gira){giroT+=dt*26;sx=cos(giroT)*p.dir}else giroT=0;
  g.scale.set(sx*(1-es*.75),1+es,1);g.rotation.z=-p.dir*(aire_?clamp(p.vy/2600,-.14,.2):min(1,v)*.12);
  const salto=fiesta||gira||aire_&&p.vy<160;g.rig.visible=!salto;P.salto.visible=salto;P.salto.rotation.z=salto&&!fiesta?sin(t*9)*.04:sin(t*12)*.08;
  if(!salto){
    const A=.8*min(1,v);P.piernaI.rotation.z=aire_?-.35:z*A;P.piernaD.rotation.z=aire_?.3:-z*A;P.piernaI.position.y=-1010+(aire_?30:max(0,c)*75*min(1,v));P.piernaD.position.y=-1010+(aire_?55:max(0,-c)*75*min(1,v));
    P.brazoI.rotation.z=aire_?-1.5+sin(t*22)*.2:-z*A*1.05-.12*v+sin(t*2.6)*.03;P.brazoD.rotation.z=aire_?1.5-sin(t*22)*.2:z*A*.9+.1*v-sin(t*2.6)*.03;
    g.cab.rotation.z=(aire_?.05:sin(p.walk*2)*.035*v+sin(t*1.3)*.02)*1;g.cab.position.y=-480+(aire_?10:abs(c)*9*v+sin(t*2.6)*4);
    P.cola.malla.material.uniforms.cola.value=(aire_?clamp(p.vy/900,-.6,.5):0)+sin(t*(v>.1?11:2.6))*(.13+.12*v);
    parpadeo-=dt;if(parpadeo<-.13)parpadeo=1.6+random()*3;P.ojos.visible=parpadeo<0||p.golpe>0;
  }
  uN.alfa.value=p.inv>0&&gameState==='playing'&&!p.superT&&floor(p.inv*11)%2?.35:1;uN.golpe.value=p.golpe>.15?.6:0;uN.arco.value=mezcla(uN.arco.value,p.superT>0?(p.superT<1.5&&floor(p.superT*8)%2?.2:1):0,.2);
  sombraN.position.set(x,y+1.0,0);
  let pie=null;for(const q of nivel.terreno)if(!seHaRoto(q)&&p.x>=q.x-6&&p.x<=q.x+q.w+6&&q.y>=p.y-3&&(!pie||q.y<pie.y))pie=q;
  mancha.visible=!!pie;if(pie){const d=(pie.y-p.y)*PX;mancha.position.set(x,Y(pie.y)+.03,.05);mancha.scale.setScalar(1+d*.12);mancha.material.opacity=clamp(.62-d*.1,.16,.62)}
  burbuja.visible=p.escudo>0;if(burbuja.visible){burbuja.position.set(x,y+1,0);const q=1+sin(t*3)*.03;burbuja.scale.set(q,2-q,q);burbuja.material.uniforms.c.value.set('#6ff0dc');burbuja.material.uniforms.f.value=1}
  imanR.forEach((m,i)=>{m.visible=p.imanT>0;if(m.visible){const f=1-((t*.9+i/3)%1);m.position.set(x,y+1,-.15);m.scale.setScalar(.8+f*6.5);m.material.opacity=(1-f)*.7*min(1,p.imanT)}});
}
function actualizar(dt){
  const N=nivel3d,t=U.t.value,cx=(cam+W/2)*PX;
  for(const {o,p} of N.terr){
    if(p.tipo==='movil'){o.position.x=X(p.x+p.w/2);o.position.y=Y(p.y);o.halo.material.opacity=.4+.15*sin(t*4)}
    else if(p.tipo==='fragil'){const q=mundoT-p.roto;let dx=0,dy=0;o.visible=true;if(q<AGUANTE){dx=sin(q*70)*.035}else if(q<REGRESO){dy=-((q-AGUANTE)**2)*16;o.rotation.z=(q-AGUANTE)*.5;if(q>1.5)o.visible=false}else o.rotation.z=0;const n=clamp((q-REGRESO)*3,0,1);o.scale.setScalar(q<REGRESO?1:max(.01,n));o.position.set(X(p.x+p.w/2)+dx,Y(p.y)+dy,0);
      if(q>=AGUANTE&&!p.cayo&&q<1){p.cayo=true;romper(p.x+p.w/2,p.y+12,'#a9e8ff',8,p.w)}if(q<AGUANTE)p.cayo=false}
  }
  for(const {o,m} of N.muelles){const q=mundoT-m.t,e=q<.6?1+sin(q*28)*.45*(1-q/.6):1+sin(t*2.2+m.x)*.02;o.gorro.scale.set(1/Math.sqrt(max(.4,e)),e,1/Math.sqrt(max(.4,e)))}
  for(const {o,q} of N.portales){const u=o.luz.material.uniforms;u.ab.value=mezcla(u.ab.value,q.open?1:0,.08);if(q.open){u.a.value.lerp(col('#7dffb0'),.06);u.b.value.lerp(col('#e6ffb0'),.06)}o.gema.position.y=3.35+sin(t*2+q.x)*.09;o.gema.rotation.y=t*1.2;o.rotulo.visible=!q.open;o.halo.material.opacity=q.open?.16:.34+.1*sin(t*2.4)}
  const me=N.meta,abierta=opened>=nivel.portales.length&&(!nivel.jefe||nivel.jefe.estado==='libre');me.aro.rotation.y=t*.7;me.est.rotation.y=t*1.3;me.est.position.y=2.95+sin(t*2)*.05;me.haz.material.opacity=abierta?.5+.12*sin(t*2):.1;me.halo.material.opacity=abierta?.65:.25;
  let i=0;for(const s of nivel.estrellas){const d=abs(X(s.x)-cx);N.est.setMatrixAt(i++,s.taken||d>W*PX*.9?mat(0,-99,0,0):mat(X(s.x),Y(s.y)+sin(t*2.7+s.phase)*.05,.05,1.38,1.38,1.38,0,sin(t*2.1+s.phase)*.85,sin(t*1.6+s.phase)*.1))}N.est.instanceMatrix.needsUpdate=true;
  for(const {o,k} of N.llaves){o.visible=!k.cogida;if(o.visible){o.position.set(X(k.x),Y(k.y)+sin(t*3+k.x)*.09,.1);o.children[0].rotation.set(0,sin(t*1.6)*.9,-.5);o.halo.material.opacity=.5+.2*sin(t*4)}}
  for(const {o,k} of N.gemas){o.visible=!k.cogida;if(o.visible){o.position.set(X(k.x),Y(k.y)+sin(t*2.4+k.x)*.09,.1);o.children[0].rotation.y=t*1.5}}
  for(const {o,k} of N.cajas){if(k.rota&&!k.vista){k.vista=true;romper(k.x,k.y,PREMIO3D[k.premio],14,44);romper(k.x,k.y,'#ffc94a',8,44)}o.visible=!k.rota;if(o.visible){o.position.set(X(k.x),Y(k.y)+sin(t*2+k.x)*.06,0);o.rotation.set(.06,sin(t*.9+k.x)*.35,0)}}
  for(const {o,e} of N.bichos){
    const m=e.muerto?mundoT-e.muerto:0;o.visible=!e.muerto||m<.55;if(!o.visible)continue;const pa=sin(t*11+e.fase*3);
    o.position.set(X(e.x),Y(e.y)+(e.vuela?.1:0),.05);const dir=e.dir||1;o.rotation.y=mezcla(o.rotation.y,dir*.62,.15);
    if(e.muerto){if(e.lanzado){o.position.y+=m*7-m*m*16;o.position.x+=e.lanzado*m*6;o.rotation.z=-e.lanzado*m*13}else o.cuerpo.scale.set(1.35,max(.12,.35-m*.5),1.35);if(m>.4)o.scale.setScalar(max(.01,1-(m-.4)*6))}
    else{o.cuerpo.scale.set(1-pa*.03,1+pa*.05,1);o.cuerpo.rotation.z=pa*.07;o.pies.forEach((q,j)=>{q.position.y=max(0,sin(t*11+e.fase*3+j*PI))*.1;q.position.z=cos(t*11+e.fase*3+j*PI)*.12});if(o.alas)o.alas.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.25+sin(t*30)*.65))}
  }
  const apaisado=H<=700;for(const q of N.frente)q.visible=apaisado;
  if(N.jefe)moverJefe(N,t,dt);
  if(N.rayos)for(const m of N.rayos)m.material.opacity=m.f*(.22+.12*sin(t*.5+m.k*1.7));
  // Nubes que siguen a la cámara y se reciclan
  nubes.d.forEach((d,j)=>{const L=W*PX*(1+abs(d.z)/18)+d.w*1.6,x=cx+((d.x*L+t*d.v-cx*1)%L+L)%L-L/2;nubes.setMatrixAt(j,mat(x,d.y+sin(t*.3+j)*.12+(H>700?-(H-700)*PX*.22:0),d.z,d.w,d.w*.95,1))});nubes.instanceMatrix.needsUpdate=true;
  // Trozos que saltan al romper algo
  trozos=trozos.filter(q=>(q.v-=dt)>0);for(let j=0;j<60;j++){const q=trozos[j];if(q){q.vy-=15*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.r+=dt*q.g;mTrozos.setMatrixAt(j,mat(q.x,q.y,q.z,q.e*min(1,q.v*2.5),undefined,undefined,q.r,q.r*.7,q.r*1.3));mTrozos.setColorAt(j,q.c)}else mTrozos.setMatrixAt(j,mat(0,-99,0,0))}mTrozos.instanceMatrix.needsUpdate=true;mTrozos.instanceColor.needsUpdate=true;
  // Partículas del juego
  const P=puntos.geometry.attributes,n=min(700,particles.length);for(let j=0;j<n;j++){const q=particles[j],c=colorDe(q.color),a=clamp(q.life/q.max,0,1),es=q.forma??(q.color==='#fffbe8'?0:1);P.position.setXYZ(j,X(q.x),Y(q.y),q.z??.25);const f=es===1?1.7:1;P.cc.setXYZ(j,c.r*f,c.g*f,c.b*f);P.dd.setXYZW(j,q.r*PX*(es===1?7.5:es===2?4:6.5),a*(es?1:.55),es,q.life*4+j)}
  puntos.geometry.setDrawRange(0,n);for(const k of['position','cc','dd'])P[k].needsUpdate=true;
}
function moverJefe(N,t,dt){
  const j=nivel.jefe,o=N.jefe,q=j.estado;o.visible=q!=='fuera';o.position.set(X(j.x),Y(j.y),-.15);const c=q==='cansado'||q==='herido',v=q==='vencido'||q==='libre';
  let e=1+sin(t*3)*.02;if(q==='prepara')e=.8-.06*sin(j.t*30);if(q==='aire')e=1.1;if(j.aplasta>0)e=1-j.aplasta*1.1;if(c)e=.72+sin(t*5)*.02;if(q==='duerme')e=.86+sin(t*1.6)*.05;
  o.cuerpo.scale.set(1/Math.sqrt(e),e,1/Math.sqrt(e));o.rotation.y=mezcla(o.rotation.y,j.dir*.38,.1);o.cuerpo.rotation.z=c?sin(t*4)*.09:0;
  const s=v?mezcla(o.scale.x,.4,.05):1;o.scale.setScalar(s);o.abiertos.visible=!c&&q!=='duerme'&&!v||q==='libre';o.dormidos.visible=q==='duerme';o.cerrados.visible=!o.abiertos.visible&&!o.dormidos.visible;o.flecha.visible=q==='cansado';o.flecha.position.y=3.55+abs(sin(t*5))*.45;o.flecha.rotation.y=-o.rotation.y;
  const avisa=q==='prepara'||q==='aire',m0=N.aviso;m0.visible=avisa;if(avisa){const k=q==='aire'?1:min(1,j.t*4),b=.5+.5*sin(t*(q==='aire'?22:11));m0.position.set(X(j.a),Y(j.suelo)+.05,0);m0.scale.setScalar(k*(1+.05*b));m0.children[0].material.opacity=.3+.25*b;m0.children[1].material.opacity=.75+.25*b}
  o.mareo.visible=c;o.mareo.rotation.y=t*4;o.mareo.position.y=2.9;o.mareo.children.forEach((m,i)=>m.position.set(cos(i*1.57)*1.1,sin(t*5+i)*.1,sin(i*1.57)*1.1));
  o.corona.visible=!v;o.corona.rotation.z=c?.3:0;o.pies.forEach((m,i)=>m.position.y=q==='aire'?-.15:0);if(j.parpadea>0)o.cuerpo.visible=floor(j.parpadea*16)%2===0;else o.cuerpo.visible=true;o.halo.material.opacity=v?0:.3;
  N.ondas.forEach((m,i)=>{const w=nivel.ondas[i];m.visible=!!w;if(w){m.position.set(X(w.x),Y(w.y),.05);const f=min(1,w.v*3)*(.9+.2*sin(t*22+i));m.scale.set(1.5,f*1.75,1.5);m.rotation.y=t*6}});
}
const colores=new Map(),colorDe=c=>{let k=colores.get(c);if(!k)colores.set(c,k=col(c.slice(0,7)));return k};
function romper(x,y,c,n,w){for(let i=0;i<n&&trozos.length<60;i++)trozos.push({x:X(x+(random()-.5)*w),y:Y(y)+random()*.3,z:random()*.6-.2,vx:(random()-.5)*7,vy:2+random()*5,vz:random()*3-.5,r:random()*6,g:(random()-.5)*16,e:.6+random()*1.1,v:.9+random()*.5,c:col(c).multiplyScalar(.8+random()*.4)})}
function camara3(dt){
  const z=vista.zoom,D0=H*PX/2/Math.tan(15*PI/180),d=D0*z,tb=vista.temblor,t=U.t.value,cy=Y(ALTO/2)+(camY-elevar)*PX+(z-1)*1.6+vista.sube*PX,cx=(cam+W/2)*PX+vista.dx*PX;
  const qx=(sin(t*61)+sin(t*47))*tb*.09,qy=(sin(t*53)+cos(t*71))*tb*.09,lado=player?clamp(player.vx/270,-1.2,1.2)*.55:0;camX=mezcla(camX,lado,min(1,dt*2.5));
  camara.position.set(cx+qx-camX,cy+d*.165+qy,d*.985);camara.lookAt(cx+qx+camX*.25,cy+qy,0);
  escena.fog.near=d+7;escena.fog.far=d+(level===3?44:66);
  sol.target.position.set(cx,cy-2,0);sol.position.set(cx-6.5,cy+13,11);const s=sol.shadow.camera,r=W*PX/2*max(1,z)+3.5,h=min(12,H*PX/2+2);if(s.right!==r||s.top!==h){s.left=-r;s.right=r;s.top=h;s.bottom=-h;s.near=1;s.far=42;s.updateProjectionMatrix()}
  const au=aire.material.uniforms;au.cx.value=cx;au.cy.value=cy;au.caja.value.set(W*PX*1.7,H*PX*1.5);
  // Encuadre de la ilustración del fondo
  const f=fondo.material.uniforms,F=nivel3d.t.fondo,as=W/H,im=as*941*F.alto/1672,hh=im>1?F.alto/im:F.alto,ww=min(1,im),av=clamp(cam/max(1,nivel.meta),0,1);f.r.value.set((1-ww)*(.04+.92*av),1-hh-(F.alto-hh)*.5+camY*.00012,ww,hh*.998);f.hor.value=H>700?.42:.24;
}
function pintar(){
  const r=R,b=calidad>=1;
  if(!b){r.setRenderTarget(rt)}else r.setRenderTarget(rt);
  r.info.reset();r.clear();r.render(escena,camara);
  const f=post.final.u;
  if(b){
    const q=post.claro.u;q.a.value=rt.texture;q.t.value.set(1/rt.width,1/rt.height);r.setRenderTarget(rtA);r.render(post.claro,post.cam);
    const bo=post.borra.u,ir=(a,c,x,y)=>{bo.a.value=a.texture;bo.d.value.set(x/a.width,y/a.height);r.setRenderTarget(c);r.render(post.borra,post.cam)};
    ir(rtA,rtB,1,0);ir(rtB,rtA,0,1);ir(rtA,rtC,1,0);ir(rtC,rtD,0,1.4);ir(rtD,rtC,1.8,0);ir(rtC,rtD,0,1.8);
    f.b.value=rtA.texture;f.c.value=rtD.texture;f.k.value=nivel3d.t.brillo;
  }else f.k.value=0;
  f.a.value=rt.texture;f.des.value=vista.destello;f.dc.value.set(vista.color);r.setRenderTarget(null);r.render(post.final,post.cam);
}
/* Calidad adaptable: si el dispositivo no llega, se quitan efectos poco a poco. */
let ms=0,tiempos=[],ultimo=0;
function vigilar(){
  const a=performance.now(),d=a-ultimo;ultimo=a;if(d>1500||gameState!=='playing')return;ms+=d;tiempos.push(d);if(tiempos.length<75&&(ms<2600||tiempos.length<9))return;
  const m=tiempos.sort((x,y)=>x-y)[tiempos.length>>1];ms=0;tiempos=[]; // la mediana: un parón suelto no cuenta
  if(window.PRUEBA===1)return;
  // Con el ahorro de batería, el iPhone fija 30 imágenes por segundo: quitar efectos no sirve de nada y se vería peor.
  if(ahorro&&m<30)recordar('vega-ahorro',ahorro=false);
  if(m<=(ahorro?40:25))return;
  if(calidad>0){if(inicio===null)inicio=calidad;ponerCalidad(max(0,calidad-(m>60?2:1)));recordar('vega-calidad',calidad)}
  else if(!ahorro&&m<36){recordar('vega-ahorro',ahorro=true);ponerCalidad(inicio??3);recordar('vega-calidad',calidad)}
  else if(m>48){recordar('vega-calidad',-1);apagar('el dispositivo va justo')}
}
let ahorro=false,inicio=null;try{ahorro=localStorage.getItem('vega-ahorro')==='true'}catch{}
function recordar(k,v){try{localStorage.setItem(k,v)}catch{}}
function ponerCalidad(c){
  calidad=c;const n=c<=1?1024:2048;if(sol.shadow.mapSize.x!==n){sol.shadow.mapSize.set(n,n);if(sol.shadow.map){sol.shadow.map.dispose();sol.shadow.map=null}}
  sol.castShadow=R.shadowMap.enabled=c>0;medir();
}
function render3(dt=1/60){
  if(scene!=='game'||!player||!listo)return;
  if(gameState!=='playing'&&gameState!=='complete'&&gameState!=='escena'&&tick3++%3)return; // con un reto abierto basta con menos imágenes
  try{
    if(visto!==nivel)construir();
    const a=clock,p=clamp(a-(U.t.value||0),0,.1)||dt;U.t.value=a;
    actualizar(p);moverNilo3(p);camara3(p);pintar();vigilar();
  }catch(e){apagar(e)}
}
function apagar(m){ // vuelta a los gráficos sencillos
  if(!listo)return;listo=false;console.warn('Gráficos 3D desactivados:',m);cvs.remove();$('worldCanvas').style.display='';globalThis.render=render2D;globalThis.resize=resize2D;globalThis.proyectar=proyectar2D;window.GRAFICOS='sencillos';resize2D();
}
const render2D=globalThis.render,resize2D=globalThis.resize,proyectar2D=globalThis.proyectar;
const vp=new T.Vector3();
function proyectar3(x,y){vp.set(X(x),Y(y),0).project(camara);return[(vp.x*.5+.5)*100,(.5-vp.y*.5)*100]}

/* Mientras se ve la portada se preparan los materiales en la gráfica. Sin esto, la primera isla empezaba con un parón. */
let calor=null,previa=null;
async function calentar(){
  if(!listo||scene==='game'||nivel3d)return;
  const n0=nivel,l0=level;let g;
  try{level=clamp(saved.unlocked,0,5);nivel=construirNivel(level);construir();g=nivel3d.g;previa={i:level,modo:saved.modo,nivel}}finally{nivel=n0;level=l0;visto=null}
  const fija=new T.Mesh(new T.PlaneGeometry(1,1),cascada('#fff'));fija.visible=false;escena.add(fija); // así su programa no se borra al cambiar de isla
  objetivos();const todo=[];g.traverse(o=>{if(o.frustumCulled){o.frustumCulled=false;todo.push(o)}});
  R.setRenderTarget(rt);const esperas=[R.compileAsync(escena,camara),R.compileAsync(post.claro,post.cam),R.compileAsync(post.borra,post.cam)];
  R.setRenderTarget(null);esperas.push(R.compileAsync(post.final,post.cam));
  await Promise.all(esperas);
  if(listo&&scene!=='game'&&nivel3d.g===g)pintar(); // sube texturas y prepara las sombras
  todo.forEach(o=>{o.frustumCulled=true});
}

// La isla ya preparada se usa tal cual si es la que se va a jugar (una sola vez: después cambia al jugar).
function tomarPrevia(i){const v=previa;previa=null;if(!v||!listo||v.i!==i||v.modo!==saved.modo)return null;visto=v.nivel;ultimo=performance.now();ms=0;tiempos=[];return v.nivel}

/* ---------- Arranque ---------- */
async function arrancar(){
  let pref='alta';try{pref=localStorage.getItem('vega-graficos')||'alta';const s=localStorage.getItem('vega-calidad');if(s==='-1')return;if(s!==null&&s>=0&&s<3)calidad=Number(s)+1}catch{} // cada vez que se abre, prueba un punto más
  if(pref==='sencilla')return;
  try{
    iniciar();
    const cargar=u=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;ok(t)},undefined,no));
    const [a,b,c]=await Promise.all(['assets/prado.webp','assets/luna.webp','assets/nilo-piezas.webp'].map(cargar));texFondo={prado:a,luna:b};
    const pm=new T.PMREMGenerator(R);for(const t of[a,b]){t.mapping=T.EquirectangularReflectionMapping;t.entorno=pm.fromEquirectangular(t).texture;t.mapping=T.UVMapping}pm.dispose();
    nilo3=crearNilo(c);escena.add(nilo3);
    if(calidad<=1)sol.shadow.mapSize.set(1024,1024);if(calidad===0){sol.castShadow=false;R.shadowMap.enabled=false}
    const w=$('worldCanvas');w.before(cvs);w.style.display='none';listo=true;window.GRAFICOS='3d';
    globalThis.render=render3;globalThis.resize=medir;globalThis.proyectar=proyectar3;if(scene==='game')medir();
    if(document.fonts)document.fonts.load('42px "Lilita One"').catch(()=>{});
    setTimeout(()=>{calor=calentar().catch(e=>console.warn('Preparación 3D:',e)).then(()=>{calor=null})},250);
  }catch(e){console.warn('Este dispositivo usará los gráficos sencillos:',e);cvs.remove();$('worldCanvas').style.display=''}
}
window.mundo3={tomarPrevia,get calor(){return calor},get info(){return R&&R.info},get calidad(){return calidad},set calidad(v){calidad=v;medir()}};
window.mundoListo=arrancar();
