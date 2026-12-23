'use strict';
/* ============================================================
   DIBUJO SENCILLO: se usa solo si el dispositivo no puede con
   el 3D de mundo3d.js o si se elige en «Para familias».
   No decide nada sobre las reglas; eso está en game.js.
   ============================================================ */
const $=id=>document.getElementById(id);
const canvas=$('worldCanvas'),lienzo=canvas.getContext('2d',{alpha:false});
let ctx=lienzo;                    // cambia un momento cuando preparamos imágenes en memoria
let elevar=0; // en el móvil en horizontal el mundo sube un poco, para que los mandos no tapen a Nilo
let W=960,H=540,dpr=1,scale=1,bajar=0; // bajar: cuánto desciende el mundo en pantallas verticales
const ALTO=540;
const img=src=>{const a=new Image();a.src='assets/'+src+'.webp';return a};
const art={prado:img('prado'),luna:img('luna'),nilo:img('nilo')};
function resize(){
  const b={width:canvas.clientWidth,height:canvas.clientHeight};if(!b.width||!b.height)return;
  dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(b.width*dpr);canvas.height=Math.round(b.height*dpr);
  // En vertical alejamos la cámara: así siempre se ven al menos 600 unidades de camino.
  scale=Math.min(b.height/ALTO,b.width/600);
  W=b.width/scale;H=b.height/scale;elevar=pantalla.bajo?48:0;bajar=(H-ALTO)*.5-elevar;
  plataformas.clear();
  if(player)cam=clamp(player.x-W*.4,0,Math.max(0,nivel.meta+150-W));
}
function nuevoLienzo(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function rnd(seed){const n=Math.sin(seed*127.1+31.7)*43758.5453;return n-Math.floor(n)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Rectángulo redondeado a mano: roundRect no existe en iPad y iPhone antiguos.
function rounded(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function grad(x1,y1,x2,y2,stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(([p,c])=>g.addColorStop(p,c));return g}
function starPath(x,y,r,inner=.46,rot=-Math.PI/2){ctx.beginPath();for(let i=0;i<10;i++){let a=rot+i*Math.PI/5,k=i%2?r*inner:r;let px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
function drawStar(x,y,r,phase,ghost=false){const pulse=.86+Math.sin(phase)*.12;ctx.save();ctx.translate(x,y);ctx.scale(pulse,1);ctx.shadowColor='#fff6a3';ctx.shadowBlur=ghost?0:12;starPath(0,1.8,r);ctx.fillStyle='#b9812d';ctx.fill();ctx.shadowBlur=0;starPath(0,-1,r);ctx.fillStyle=grad(0,-r,0,r,[[0,'#fffdbd'],[.5,'#ffde57'],[1,'#ff9b30']]);ctx.fill();ctx.strokeStyle='#fff7c0';ctx.lineWidth=1.6;ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*.68);ctx.lineTo(r*.16,-r*.16);ctx.lineTo(-r*.36,-r*.03);ctx.closePath();ctx.fillStyle='#fffde6aa';ctx.fill();ctx.restore()}

/* Fondo. Safari no aplica ctx.filter, así que teñimos la imagen una sola vez
   (con las mismas fórmulas que hue-rotate y saturate de CSS) y la guardamos. */
const fondos=new Map();let fondoListo=null;
function fondoTenido(w){
  const im=art[w.image];if(!im.complete||!im.naturalWidth)return null;
  if(w.filter==='none')return im;
  if(fondos.has(w.name))return fondos.get(w.name);
  let salida=im;
  try{
    const c=nuevoLienzo(im.naturalWidth,im.naturalHeight),x=c.getContext('2d');x.drawImage(im,0,0);
    const datos=x.getImageData(0,0,c.width,c.height),d=datos.data;
    const grados=Number((w.filter.match(/hue-rotate\((-?[\d.]+)/)||[0,0])[1])*Math.PI/180,s=Number((w.filter.match(/saturate\(([\d.]+)/)||[0,1])[1]);
    const co=Math.cos(grados),se=Math.sin(grados);
    const m=[.213+co*.787-se*.213,.715-co*.715-se*.715,.072-co*.072+se*.928,.213-co*.213+se*.143,.715+co*.285+se*.14,.072-co*.072-se*.283,.213-co*.213-se*.787,.715-co*.715+se*.715,.072+co*.928+se*.072];
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2],R=m[0]*r+m[1]*g+m[2]*b,G=m[3]*r+m[4]*g+m[5]*b,B=m[6]*r+m[7]*g+m[8]*b,l=.213*R+.715*G+.072*B;
      d[i]=l+(R-l)*s;d[i+1]=l+(G-l)*s;d[i+2]=l+(B-l)*s;
    }
    x.putImageData(datos,0,0);salida=c;
  }catch{}
  fondos.set(w.name,salida);return salida;
}
function drawBg(w){
  ctx.fillStyle=w.sky;ctx.fillRect(0,0,W,H);
  const im=fondoTenido(w);
  if(im){
    const iw0=im.naturalWidth||im.width,ih0=im.naturalHeight||im.height;
    const k=Math.max(H*1.03/ih0,(W+60)/iw0),vw=iw0*k,vh=ih0*k,px=scale*dpr;
    // Guardamos el fondo ya ampliado: copiarlo cuesta mucho menos que ampliarlo en cada imagen.
    if(!fondoListo||fondoListo.im!==im||fondoListo.px!==px||fondoListo.w!==W||fondoListo.h!==H){const c=nuevoLienzo(vw*px,vh*px);c.getContext('2d').drawImage(im,0,0,c.width,c.height);fondoListo={im,px,w:W,h:H,c}}
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(fondoListo.c,Math.round(-(vw-W)*clamp(.1+cam/nivel.meta*.8,0,1)*px),Math.round((H-vh)*.37*px));ctx.restore();
  }
  ctx.fillStyle=grad(0,0,0,H,[[0,'#081d4024'],[.3,'#ffffff00'],[.62,'#f1ffff00'],[1,'#163d5a82']]);ctx.fillRect(0,0,W,H);
  for(let i=0;i<26;i++){const x=((rnd(i+100)*W+clock*(6+i%4)-cam*.06)%W+W)%W,y=80+rnd(i*3+44)*(H-120)+Math.sin(clock*.7+i)*8;ctx.fillStyle='rgba(255,255,225,'+(.18+.12*(1+Math.sin(clock*1.5+i)))+')';ctx.beginPath();ctx.arc(x,y,1+rnd(i)*2,0,Math.PI*2);ctx.fill()}
}
function estorba(x,p){return Math.abs(x-nivel.meta)<110||nivel.portales.some(g=>Math.abs(g.x-x)<76)||nivel.muelles.some(m=>Math.abs(m.x-x)<45)||nivel.pinchos.some(s=>Math.abs(s.x-x)<s.w/2+22)}
function drawPlatform(p,w){
 const x=p.x,y=p.y,ww=p.w;const h=p.main?132:49;
 ctx.save();
 // Sculpted island silhouette.
 ctx.beginPath();ctx.moveTo(x,y+3);ctx.quadraticCurveTo(x-7,y+16,x+3,y+38);
 if(p.main){for(let j=0;j<=Math.ceil(ww/73);j++){let rx=Math.min(ww,j*73);ctx.lineTo(x+rx,y+h+Math.sin(j*1.6+p.x)*12)}}else{ctx.quadraticCurveTo(x+ww*.15,y+h,x+ww*.36,y+h+7);ctx.lineTo(x+ww*.7,y+h+3)}
 ctx.quadraticCurveTo(x+ww+6,y+h*.7,x+ww,y+8);ctx.closePath();
 ctx.fillStyle=grad(x,y,x,y+h,[[0,w.earth[0]],[.38,w.earth[1]],[1,'#342b4c']]);ctx.fill();ctx.save();ctx.clip();
 // Rounded facets built into the cliff.
 for(let row=0;row<(p.main?4:2);row++){for(let j=0;j<Math.ceil(ww/42);j++){let k=j+row*100+p.x,rx=x+j*42+(row%2?12:0),ry=y+18+row*31+rnd(k)*4,sw=24+rnd(k+9)*18;ctx.fillStyle=rnd(k+1)>.55?'#ffffff13':'#18162c29';rounded(rx,ry,sw,24,7);ctx.fill();ctx.strokeStyle='#311f2732';ctx.lineWidth=.8;ctx.stroke();}}
 ctx.restore();
 // Thick cushion of grass, intentionally extending past the rock edge.
 ctx.beginPath();ctx.moveTo(x-4,y);ctx.quadraticCurveTo(x-8,y-10,x+12,y-11);ctx.lineTo(x+ww-10,y-11);ctx.quadraticCurveTo(x+ww+9,y-9,x+ww+4,y+1);ctx.lineTo(x+ww+1,y+12);for(let j=Math.ceil(ww/14);j>=0;j--){let rx=Math.min(ww,j*14);ctx.lineTo(x+rx,y+11+6*rnd(j+p.x))}ctx.quadraticCurveTo(x-8,y+12,x-4,y);ctx.closePath();ctx.fillStyle=grad(x,y-12,x,y+18,[[0,w.grass[0]],[.42,w.grass[1]],[1,'#275e58']]);ctx.fill();
 ctx.strokeStyle='#f0ffd28b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+9,y-9);ctx.lineTo(x+ww-9,y-9);ctx.stroke();
 for(let j=0;j<Math.floor(ww/18);j++){let rx=x+10+j*18+rnd(j+p.x)*7;ctx.strokeStyle=j%3===0?'#d8ffbba0':'#34764950';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(rx,y-5);ctx.lineTo(rx+2,y-9-rnd(j)*4);ctx.stroke()}
 if(p.main){for(let j=0;j<Math.floor(ww/105);j++){let xx=x+30+j*105+rnd(j+p.x)*31;if(estorba(xx,p))continue;drawPlant(xx,y-11,j+p.x,w)}}
 ctx.restore();
}
function drawPlant(x,y,seed,w){
 const c=level>=3?'#d0baff':w.grass[0],h=10+rnd(seed)*9;
 ctx.save();ctx.translate(x,y);ctx.strokeStyle=level>=3?'#8681c9':'#377c4d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,3);ctx.quadraticCurveTo(-3,-8,0,-h);ctx.stroke();
 for(const dir of [-1,1]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-5);ctx.quadraticCurveTo(dir*15,-14,dir*10,-3);ctx.quadraticCurveTo(dir*5,1,0,-5);ctx.fill()}
 const flower=rnd(seed+50)>.40;if(flower){const col=['#ffd16a','#ffaabd','#ffefcf','#a6f6fe'][Math.floor(rnd(seed+3)*4)];ctx.translate(0,-h);ctx.fillStyle=col;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;ctx.beginPath();ctx.ellipse(Math.cos(a)*3.2,Math.sin(a)*3.2,3.8,3.8,0,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#ed953f';ctx.beginPath();ctx.arc(0,0,2.4,0,Math.PI*2);ctx.fill()}
 ctx.restore()
}

/* Las plataformas tienen mucho detalle: se pintan una vez en memoria y luego solo se copian. */
const plataformas=new Map();
function pintarPlataforma(p,w){
  const M=30,k=Math.min(2,scale*dpr);let c=plataformas.get(p);
  if(!c){
    c=nuevoLienzo((p.w+M*2)*k,230*k);const antes=ctx;ctx=c.getContext('2d');
    ctx.scale(k,k);ctx.translate(M-p.x,M+10-p.y);drawPlatform(p,w);
    if(p.tipo==='fragil'){ctx.strokeStyle='#fff8';ctx.lineWidth=2;for(const f of [.25,.52,.78]){const x=p.x+p.w*f;ctx.beginPath();ctx.moveTo(x,p.y-9);ctx.lineTo(x-6,p.y+4);ctx.lineTo(x+5,p.y+14);ctx.lineTo(x-2,p.y+27);ctx.stroke()}}
    if(p.tipo==='movil'){ctx.fillStyle='#ffffffd0';const x=p.x+p.w/2,y=p.y+18;for(const s of [-1,1]){ctx.beginPath();if(Math.abs(p.ax)>Math.abs(p.ay)){ctx.moveTo(x+s*17,y);ctx.lineTo(x+s*7,y-7);ctx.lineTo(x+s*7,y+7)}else{ctx.moveTo(x+s*12,y+s*0-4);ctx.moveTo(x,y+s*13);ctx.lineTo(x-7,y+s*4);ctx.lineTo(x+7,y+s*4)}ctx.fill()}}
    ctx=antes;plataformas.set(p,c);
  }
  let dx=0,dy=0,alfa=1;
  if(p.tipo==='fragil'){const t=mundoT-p.roto;if(t<AGUANTE)dx=Math.sin(t*70)*2;else if(t<REGRESO){dy=(t-AGUANTE)**2*900;alfa=clamp(1-(t-AGUANTE)*1.8,0,1)}}
  if(alfa<=0)return;
  ctx.globalAlpha=alfa;ctx.drawImage(c,p.x-M+dx,p.y-M-10+dy,c.width/k,c.height/k);ctx.globalAlpha=1;
}
function drawGate(g,i,w){
 const x=g.x,y=g.y;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#193c4380';ctx.beginPath();ctx.ellipse(0,-1,43,9,0,0,Math.PI*2);ctx.fill();
 // Gateway stone pedestal and luminous ring.
 rounded(-37,-6,74,14,7);ctx.fillStyle=grad(0,-7,0,8,[[0,'#c9e6d5'],[1,w.earth[1]]]);ctx.fill();
 if(!g.open){
  ctx.save();ctx.shadowColor=w.accent;ctx.shadowBlur=19;ctx.fillStyle=grad(-33,-95,33,-7,[[0,'#c6fbff60'],[.45,'#6be8fbb5'],[1,'#9274ee90']]);ctx.beginPath();ctx.moveTo(-26,-6);ctx.lineTo(-26,-50);ctx.arc(0,-50,26,Math.PI,0);ctx.lineTo(26,-6);ctx.closePath();ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.moveTo(-24,-8);ctx.lineTo(-24,-49);ctx.arc(0,-49,24,Math.PI,0);ctx.lineTo(24,-8);ctx.closePath();ctx.clip();
  for(let j=0;j<8;j++){ctx.strokeStyle='#e3ffff72';ctx.lineWidth=1.4;ctx.beginPath();let dy=((clock*18+j*10)%78);ctx.moveTo(-28,-dy-4);ctx.bezierCurveTo(-7,-dy-18,8,-dy+12,26,-dy-4);ctx.stroke()}ctx.restore();
 }
 ctx.lineCap='round';ctx.lineWidth=14;ctx.strokeStyle='#497d7f';ctx.beginPath();ctx.moveTo(-31,-7);ctx.lineTo(-31,-48);ctx.arc(0,-48,31,Math.PI,0);ctx.lineTo(31,-7);ctx.stroke();ctx.lineWidth=9;ctx.strokeStyle=grad(-30,-75,30,-9,[[0,'#f1f8d9'],[.48,'#a8cbbb'],[1,'#517b85']]);ctx.stroke();ctx.lineWidth=2.2;ctx.strokeStyle=g.open?'#c3f6ac':w.accent;ctx.stroke();
 const cy=-83+Math.sin(clock*2+i)*3;ctx.shadowColor=w.accent;ctx.shadowBlur=12;ctx.fillStyle=grad(0,cy-12,0,cy+12,[[0,'#fffcdb'],[.5,w.accent],[1,'#35adbb']]);ctx.beginPath();ctx.moveTo(0,cy-13);ctx.lineTo(10,cy);ctx.lineTo(0,cy+13);ctx.lineTo(-10,cy);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffffffb0';ctx.lineWidth=1;ctx.stroke();
 if(!g.open){rounded(-29,-118,58,22,10);ctx.fillStyle='#123b52bb';ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 11px Trebuchet MS, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('RETO '+(i+1),0,-107)}
 else{ctx.fillStyle='#dcffcf';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText('✓',0,-43)}
 ctx.restore()
}
function drawGoal(w){
 const y=nivel.metaY,x=nivel.meta;
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();ctx.ellipse(0,-2,64,16,0,0,Math.PI*2);ctx.fillStyle='#183d4b80';ctx.fill();
 // A glowing astrolabe tower is the destination.
 const glow=ctx.createRadialGradient(0,-70,0,0,-70,85);glow.addColorStop(0,'#fff9b3a5');glow.addColorStop(1,'#fff6b300');ctx.fillStyle=glow;ctx.fillRect(-90,-160,180,180);
 rounded(-27,-60,54,60,8);ctx.fillStyle=grad(-25,-55,25,0,[[0,'#faf0ce'],[.5,'#acd5cb'],[1,'#50858e']]);ctx.fill();ctx.strokeStyle='#f9fff0';ctx.lineWidth=1.5;ctx.stroke();
 rounded(-38,-10,76,15,7);ctx.fillStyle='#b9ded0';ctx.fill();ctx.strokeStyle='#fff8c7';ctx.stroke();
 ctx.fillStyle='#6d9d9f';rounded(-16,-39,32,31,12);ctx.fill();
 ctx.strokeStyle='#ffe8a3';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,-78,33,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#bc8b47';ctx.lineWidth=1.5;ctx.stroke();
 ctx.save();ctx.translate(0,-78);ctx.rotate(clock*.25);drawStar(0,0,24,clock);ctx.restore();
 rounded(-24,-132,48,22,10);ctx.fillStyle='#15394eae';ctx.fill();ctx.fillStyle='white';ctx.font='bold 11px Trebuchet MS';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('META',0,-121);ctx.restore();
}

function drawMuelle(m,w){
  const t=mundoT-m.t,e=t<.5?1+Math.sin(t*26)*.32*(1-t*2):1;
  ctx.save();ctx.translate(m.x,m.y-9);ctx.scale(2-e,e);
  ctx.fillStyle='#fff3dc';rounded(-9,-18,18,20,7);ctx.fill();
  ctx.fillStyle=grad(0,-40,0,-12,[[0,'#ff9d86'],[1,'#d9485f']]);ctx.beginPath();ctx.moveTo(-29,-14);ctx.quadraticCurveTo(-27,-42,0,-42);ctx.quadraticCurveTo(27,-42,29,-14);ctx.quadraticCurveTo(0,-5,-29,-14);ctx.fill();
  ctx.fillStyle='#fffbe9';for(const [x,y,r] of [[-13,-24,5],[5,-32,5.5],[16,-20,3.8]]){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
  ctx.restore();
}
function drawPinchos(s){
  const cueva=level>=3,n=Math.round(s.w/13);
  ctx.save();ctx.translate(s.x-s.w/2,s.y-8);
  for(let i=0;i<n;i++){const x=(i+.5)*s.w/n,h=19+rnd(i+s.x)*9,l=(rnd(i*3+s.x)-.5)*9;ctx.fillStyle=cueva?grad(0,-h,0,0,[[0,'#ffe1f4'],[.5,'#e86bb5'],[1,'#7d2f78']]):grad(0,-h,0,0,[[0,'#f3c46a'],[.4,'#8a4a3c'],[1,'#4d2a33']]);ctx.beginPath();ctx.moveTo(x-8,3);ctx.lineTo(x+l,-h);ctx.lineTo(x+8,3);ctx.fill();ctx.strokeStyle='#2c172a66';ctx.lineWidth=1;ctx.stroke()}
  ctx.restore();
}
const COLOR_BICHO=[['#ffb3c7','#e0527e'],['#ffd08a','#e07a35'],['#b9b2ff','#6f5bd0'],['#8ff0dd','#259a92'],['#ffc4ee','#b656bd'],['#ffe08a','#cf8a2c']];
function drawBicho(e){
  if(e.muerto&&mundoT-e.muerto>.45)return;
  const [a,b]=COLOR_BICHO[level],paso=Math.sin(clock*9+e.fase),plano=e.muerto?.28:1+paso*.05;
  ctx.save();ctx.translate(e.x,e.y-(e.vuela?0:9));
  if(e.vuela&&!e.muerto)for(const s of [-1,1]){ctx.save();ctx.scale(s,1);ctx.rotate(-.35+Math.sin(clock*24)*.35);ctx.fillStyle='#ffffffa8';ctx.beginPath();ctx.ellipse(24,-25,17,8,-.2,0,7);ctx.fill();ctx.restore()}
  ctx.scale((e.dir||1)*(2-plano),plano);
  if(!e.vuela){ctx.fillStyle=b;for(const s of [-1,1]){ctx.beginPath();ctx.ellipse(s*9+paso*s*2.5,-1,7,4.5,0,0,7);ctx.fill()}}
  ctx.fillStyle=grad(0,-36,0,0,[[0,a],[1,b]]);ctx.beginPath();ctx.moveTo(-19,-8);
  for(let i=0;i<=8;i++){const an=Math.PI+i*Math.PI/8;ctx.lineTo(Math.cos(an)*19,-16+Math.sin(an)*19);if(i<8){const am=an+Math.PI/16;ctx.lineTo(Math.cos(am)*23,-16+Math.sin(am)*23)}}
  ctx.lineTo(19,-8);ctx.quadraticCurveTo(0,5,-19,-8);ctx.fill();
  for(const x of [0,12]){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,-19,5.2,6,0,0,7);ctx.fill();ctx.fillStyle='#2b2140';ctx.beginPath();ctx.arc(x+1.6,-18,2.7,0,7);ctx.fill()}
  ctx.strokeStyle='#2b2140';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-5,-28);ctx.lineTo(3,-25);ctx.moveTo(17,-28);ctx.lineTo(10,-25);ctx.stroke();
  ctx.beginPath();ctx.arc(6,-5,4,Math.PI*1.15,Math.PI*1.85);ctx.stroke();
  ctx.restore();
}
function drawLlave(k){
  if(k.cogida)return;const y=k.y+Math.sin(clock*3+k.x)*4;
  ctx.save();ctx.translate(k.x,y);
  const halo=ctx.createRadialGradient(0,0,2,0,0,30);halo.addColorStop(0,'#fff5b0c0');halo.addColorStop(1,'#fff5b000');ctx.fillStyle=halo;ctx.fillRect(-30,-30,60,60);
  ctx.rotate(-.5);ctx.lineCap='round';
  for(const [c,g] of [['#8a5a14',9],['#ffd24d',5.5]]){ctx.strokeStyle=c;ctx.lineWidth=g;ctx.beginPath();ctx.arc(-9,0,7.5,0,7);ctx.moveTo(-1,0);ctx.lineTo(17,0);ctx.moveTo(10,0);ctx.lineTo(10,7);ctx.moveTo(17,0);ctx.lineTo(17,8);ctx.stroke()}
  ctx.restore();
}
function drawGema(g){
  if(g.cogida)return;const y=g.y+Math.sin(clock*2.4+g.x)*4;
  ctx.save();ctx.translate(g.x,y);ctx.scale(.82+Math.sin(clock*2+g.x)*.14,1);
  ctx.fillStyle='#ff8fd02e';ctx.beginPath();ctx.arc(0,0,25,0,7);ctx.fill();
  const cara=(c,...p)=>{ctx.fillStyle=c;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()};
  cara('#c23a98',[-15,-5],[15,-5],[0,17]);cara('#ff9ede',[-15,-5],[-8,-14],[8,-14],[15,-5]);cara('#ffd9f3',[-8,-14],[8,-14],[5,-5],[-5,-5]);cara('#f067c1',[-5,-5],[5,-5],[0,17]);
  ctx.restore();
}
/* Nilo es una sola ilustración. La recortamos en cola, dos piernas y cuerpo,
   y giramos cada pieza por separado para que ande, salte y mueva la cola.
   Las coordenadas son píxeles de assets/nilo.webp (1199 × 1312). */
const PIEZAS={
  cola:[[0,650],[300,680],[308,790],[350,835],[412,850],[425,905],[500,915],[470,960],[455,1060],[438,1110],[300,1150],[0,1150]],
  izq:[[452,1022],[625,1050],[600,1120],[575,1312],[380,1312],[395,1190],[420,1120],[440,1095],[458,1060]],
  der:[[690,1055],[850,1040],[850,1110],[945,1200],[945,1300],[680,1300],[690,1180],[698,1110]]
};
let nilo=null;
function prepararNilo(){
  const im=art.nilo;if(nilo||!im.complete||!im.naturalWidth)return nilo;
  const k=.36,trazo=(x,p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
  const pieza=f=>{const c=nuevoLienzo(1199*k,1312*k),x=c.getContext('2d');x.imageSmoothingQuality='high';x.scale(k,k);f(x);return c};
  const solo=p=>pieza(x=>{trazo(x,p);x.clip();x.drawImage(im,0,0)});
  nilo={cola:solo(PIEZAS.cola),izq:solo(PIEZAS.izq),der:solo(PIEZAS.der),
    cuerpo:pieza(x=>{x.drawImage(im,0,0);x.globalCompositeOperation='destination-out';
      // El cuerpo conserva un pequeño margen junto a cada corte para que no se vean huecos.
      trazo(x,[[0,650],[300,680],[308,790],[350,845],[408,862],[415,912],[470,922],[455,975],[440,1030],[460,1075],[430,1150],[0,1150]]);x.fill();
      trazo(x,[[440,1042],[540,1062],[640,1078],[668,1080],[668,1312],[300,1312],[430,1110]]);x.fill();
      trazo(x,[[676,1074],[780,1068],[900,1046],[1000,1312],[660,1312]]);x.fill()})};
  return nilo;
}
function drawPlayer(){
  const p=player;if(!p)return;
  let pl=null;for(const t of nivel.terreno)if(!seHaRoto(t)&&p.x>=t.x&&p.x<=t.x+t.w&&t.y>=p.y-2&&(!pl||t.y<pl.y))pl=t;
  if(pl){const d=Math.max(0,pl.y-p.y);ctx.fillStyle='rgba(18,45,46,'+(.28-clamp(d/400,0,.24))+')';ctx.beginPath();ctx.ellipse(p.x,pl.y-6,21+d*.045,5+d*.012,0,0,7);ctx.fill()}
  if(p.inv>0&&gameState==='playing'&&Math.floor(p.inv*12)%2)return; // parpadea tras un golpe
  const v=Math.min(1,Math.abs(p.vx)/270),aire=!p.grounded;
  const zancada=Math.sin(p.walk),bote=aire?0:Math.abs(Math.cos(p.walk))*4.5*v,respira=v<.05&&!aire?Math.sin(clock*2.6)*.012:0;
  // Estirar al subir, aplastar al caer al suelo.
  const est=clamp(p.sq,-.28,.28)+respira,sx=1-est*.75,sy=1+est;
  ctx.save();ctx.translate(p.x,p.y+3-bote);ctx.scale(p.giroT>0?Math.cos(p.giroT*26):p.dir*p.giro,1);ctx.rotate(aire?clamp(p.vy/2600,-.16,.2):v*.1);ctx.scale(sx,sy);
  const n=prepararNilo();
  if(n){
    const h=96,k=h/1312;ctx.scale(k,k);ctx.translate(-660,-1296);
    const parte=(c,px,py,ang,ox=0,oy=0)=>{ctx.save();ctx.translate(px+ox,py+oy);ctx.rotate(ang);ctx.drawImage(c,-px,-py,1199,1312);ctx.restore()};
    const cadera=(x,y)=>{ctx.fillStyle='#c9571b';ctx.beginPath();ctx.ellipse(x,y,66,34,0,0,7);ctx.fill()};
    let a1=zancada*.62*v,a2=-zancada*.62*v,l1=Math.max(0,Math.cos(p.walk))*-62*v,l2=Math.max(0,-Math.cos(p.walk))*-62*v;
    if(aire){a1=p.vy<0?.5:.18;a2=p.vy<0?-.45:-.28;l1=p.vy<0?-75:-15;l2=-20}
    parte(n.cola,440,960,Math.sin(clock*(v>.1?9:2.4))*(.05+.05*v)+(aire?clamp(-p.vy/2400,-.28,.22):0));
    cadera(545,1035);cadera(775,1035);
    parte(n.der,772,1010,a2,0,l2);parte(n.izq,540,1010,a1,0,l1);
    ctx.drawImage(n.cuerpo,0,0,1199,1312);
  }else{ctx.fillStyle='#ee8d45';ctx.beginPath();ctx.ellipse(0,-40,26,38,0,0,7);ctx.fill()}
  ctx.restore();
}
// Dónde cae en pantalla un punto del mundo, en tantos por ciento.
function proyectar(x,y){return[(x-cam)/W*100,(y+bajar+camY)/H*100]}
function drawCaja(c){
  if(c.rota)return;const y=c.y+Math.sin(clock*2+c.x)*3;ctx.save();ctx.translate(c.x,y);rounded(-21,-21,42,42,9);ctx.fillStyle=grad(0,-21,0,21,[[0,'#b98cff'],[1,'#6a3fc4']]);ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#ffce54';ctx.stroke();ctx.restore();pintarEstrella(c.x,y,clock*2);
}
function drawJefe(j){
  const c=['cansado','herido'].includes(j.estado),v=['vencido','libre'].includes(j.estado),e=c?.72:j.estado==='prepara'?.85:1,s=v?.45:1;if(j.parpadea>0&&Math.floor(j.parpadea*16)%2)return;
  if(['prepara','aire'].includes(j.estado)){ctx.globalAlpha=.55+.35*Math.sin(clock*14);ctx.fillStyle='#ff2d4a';ctx.strokeStyle='#fff27a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(j.a,j.suelo+2,78,15,0,0,7);ctx.fill();ctx.stroke();ctx.globalAlpha=1}
  if(j.estado==='cansado'){const y=j.y-182-Math.abs(Math.sin(clock*5))*22;ctx.fillStyle='#ff3b5c';ctx.beginPath();ctx.moveTo(j.x-20,y);ctx.lineTo(j.x+20,y);ctx.lineTo(j.x,y+30);ctx.fill();ctx.fillRect(j.x-8,y-24,16,25)}
  const duerme=j.estado==='duerme';ctx.save();ctx.translate(j.x,j.y-6);ctx.scale(j.dir*s,s*e);ctx.fillStyle=grad(0,-130,0,0,[[0,'#a77bf0'],[1,'#4a2890']]);ctx.beginPath();ctx.ellipse(0,-62,76,62,0,0,7);ctx.fill();ctx.fillStyle='#ecdcff';ctx.beginPath();ctx.ellipse(6,-45,52,40,0,0,7);ctx.fill();
  for(const x of [-18,28]){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,-78,16,20,0,0,7);ctx.fill();ctx.fillStyle='#3a1040';if(duerme)ctx.fillRect(x-12,-76,24,4);else if(c){ctx.fillRect(x-11,-80,22,5);ctx.fillRect(x-2.5,-89,5,22)}else{ctx.beginPath();ctx.arc(x+4,-76,8,0,7);ctx.fill();ctx.fillRect(x-14,-102,30,7)}}
  if(!v){ctx.fillStyle='#ffce54';ctx.beginPath();ctx.moveTo(-34,-118);ctx.lineTo(-38,-150);ctx.lineTo(-16,-132);ctx.lineTo(0,-158);ctx.lineTo(16,-132);ctx.lineTo(38,-150);ctx.lineTo(34,-118);ctx.fill()}ctx.restore();
  if(c)for(let i=0;i<3;i++)pintarEstrella(j.x+Math.cos(clock*4+i*2.1)*48,j.y-135+Math.sin(clock*4+i*2.1)*10,i);
  for(const w of nivel.ondas){ctx.fillStyle='#ffb347';ctx.beginPath();ctx.moveTo(w.x-20,w.y-6);ctx.lineTo(w.x,w.y-42);ctx.lineTo(w.x+20,w.y-6);ctx.fill()}
}
function burst(x,y,n,color){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,spd=40+Math.random()*160;particles.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-30,life:.5+Math.random()*.55,max:1.04,color,r:1.8+Math.random()*4})}}
function polvo(x,y,n,dir=0){for(let i=0;i<n;i++)particles.push({x:x+(Math.random()-.5)*18,y:y-6,vx:-dir*40+(Math.random()-.5)*70,vy:-20-Math.random()*45,life:.25+Math.random()*.25,max:.6,color:'#fffbe8',r:2+Math.random()*3.5})}
function drawParticles(){for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}ctx.globalAlpha=1}
// Las estrellas brillan con sombra, que es lenta: usamos una copia ya pintada.
let estrella=null;
function pintarEstrella(x,y,fase){
  if(!estrella){estrella=nuevoLienzo(120,120);const antes=ctx;ctx=estrella.getContext('2d');ctx.scale(2,2);drawStar(30,30,12.5,1.3);ctx=antes}
  const s=.86+Math.sin(fase)*.14;ctx.drawImage(estrella,x-30*s,y-30,60*s,60);
}
function render(){
  if(scene!=='game'||!player)return;
  const w=worlds[level],ve=(x,m=90)=>x>cam-m&&x<cam+W+m;
  ctx.setTransform(scale*dpr,0,0,scale*dpr,0,0);drawBg(w);
  ctx.save();ctx.translate(-cam,bajar+camY);
  for(const p of nivel.terreno)if(p.x+p.w>cam-40&&p.x<cam+W+40)pintarPlataforma(p,w);
  for(const s of nivel.pinchos)if(ve(s.x))drawPinchos(s);
  for(const m of nivel.muelles)if(ve(m.x))drawMuelle(m,w);
  for(const s of nivel.estrellas)if(!s.taken&&ve(s.x,30))pintarEstrella(s.x,s.y+Math.sin(clock*2.7+s.phase)*3,clock*2+s.phase);
  nivel.portales.forEach((g,i)=>{if(ve(g.x))drawGate(g,i,w)});
  if(ve(nivel.meta,120))drawGoal(w);
  for(const c of nivel.cajas)if(ve(c.x))drawCaja(c);
  for(const g of nivel.gemas)if(ve(g.x))drawGema(g);
  for(const k of nivel.llaves)if(ve(k.x))drawLlave(k);
  for(const e of nivel.enemigos)if(ve(e.x))drawBicho(e);
  if(nivel.jefe&&ve(nivel.jefe.x,200))drawJefe(nivel.jefe);
  drawPlayer();const p=player;if(p.escudo>0||p.superT>0||p.imanT>0){ctx.strokeStyle=p.superT>0?'hsl('+clock*400%360+' 100% 70%)':p.escudo>0?'#8ff5e6':'#7ab8ff';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(p.x,p.y-46,46,58,0,0,7);ctx.stroke()}
  drawParticles();ctx.restore();
  ctx.fillStyle=grad(0,H-80,0,H,[[0,'#092c4600'],[1,'#092c4655']]);ctx.fillRect(0,H-80,W,80);
}
