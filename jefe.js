'use strict';
/* ============================================================
   EL REY GRUÑÓN: jefe final del Palacio.
   Salta tres veces, se marea y entonces se le puede pisar.
   Cada golpe se remata con un reto; al tercero, se rinde.
   ============================================================ */
const J_ANCHO=82,J_ALTO=138,J_CANSADO=94;
const jefeActivo=j=>j&&!['duerme','vencido','libre'].includes(j.estado);
function nuevoJefe(x,y){return{x,y,x0:x,suelo:y,izq:x-470,der:x+300,vida:3,saltos:0,serie:2,estado:'duerme',t:0,dir:-1,aplasta:0,parpadea:0,de:0,a:0,fin:0}}
function jefeA(e){const j=nivel.jefe;j.estado=e;j.t=0}
function pintarVidaJefe(){const j=nivel.jefe,v=!!j&&jefeActivo(j);$('jefe').classList.toggle('hidden',!v);if(v)$('jefeVida').innerHTML=[0,1,2].map(i=>'<i class="'+(i<j.vida?'on':'')+'"></i>').join('')}
// Si Nilo vuelve al portal, el rey se echa a dormir pero no recupera vida.
function calmarJefe(){const j=nivel.jefe;if(!jefeActivo(j))return;nivel.ondas=[];Object.assign(j,{x:j.x0,y:j.suelo,saltos:0});jefeA('duerme');musica.poner(level);pintarVidaJefe()}
function actualizarJefe(dt){
  const j=nivel.jefe;if(!j)return;
  const p=player,facil=saved.modo==='facil',r=modo().ritmo;
  j.t+=dt;j.parpadea=Math.max(0,j.parpadea-dt);j.aplasta=Math.max(0,j.aplasta-dt*1.6);
  if(jefeActivo(j))p.x=clamp(p.x,j.izq+14,j.der-14);else if(j.estado!=='libre')p.x=Math.min(p.x,j.der-14);
  const mira=()=>{j.dir=p.x>j.x?1:-1};
  switch(j.estado){
    case 'duerme':if(p.x>j.izq+90&&p.grounded){jefeA('despierta');musica.poner('jefe');sound('rugido');sacudir(1.2);pintarVidaJefe();toast('¡El Rey Gruñón!',2000);speak('¡El Rey Gruñón ha despertado! Esquívalo. Cuando se maree, ¡salta sobre su cabeza!')}break;
    case 'despierta':mira();p.golpe=Math.max(p.golpe,.04);p.vx=0;if(j.t>1.7)jefeA('prepara');break;
    case 'prepara':mira();if(j.t>.62/r){j.de=j.x;j.a=clamp(p.x,j.izq+155,j.der-155);jefeA('aire');sound('muelle')}break;
    case 'aire':{const T=.9/r,q=Math.min(1,j.t/T);j.x=j.de+(j.a-j.de)*q;j.y=j.suelo-4*q*(1-q)*185;
      if(q>=1){j.y=j.suelo;j.aplasta=.3;j.saltos++;sacudir(1.6);sound('terremoto');polvo(j.x-50,j.suelo,10,1);polvo(j.x+50,j.suelo,10,-1);for(const d of[-1,1])nivel.ondas.push({x:j.x+d*60,y:j.suelo,dir:d,v:2.1});jefeA('posa')}break}
    case 'posa':if(j.t>.75/r)if(j.saltos>=j.serie){jefeA('cansado');sound('mareo');if(j.vida===3)speak('¡Está mareado! ¡Salta encima!')}else jefeA('prepara');break;
    case 'cansado':if(j.t>(facil?8:4.6)){j.saltos=0;jefeA('prepara')}break;
    case 'herido':if(j.t>.8){j.t=-99;lanzarReto('Golpe '+(4-j.vida)+' de 3',true,jefeRespondido)}break;
    case 'vencido':if(j.t>j.fin){j.fin+=.22;burst(j.x+(Math.random()-.5)*150,j.suelo-40-Math.random()*130,16,['#ffd76a','#ff9ede','#8ffcff'][Math.floor(Math.random()*3)]);sound('star',Math.floor(j.t*5))}
      if(j.t>2.7){jefeA('libre');score+=10;updateHUD();flotar(j.x,j.suelo-120,'+10 ✦','grande');speak('¡Perdón, Vega! Solo quería un poco de luz. Te devuelvo las estrellas.');toast('¡Las estrellas son libres!',2600);musica.poner(level)}break;
    case 'libre':mira();
  }
  // Ondas que recorren el suelo: hay que saltarlas
  for(const w of nivel.ondas){w.x+=w.dir*235*r*dt;w.v-=dt;if(!facil&&Math.abs(w.x-p.x)<22&&p.y>w.y-32)golpear(w.x)}
  nivel.ondas=nivel.ondas.filter(w=>w.v>0&&w.x>j.izq&&w.x<j.der);
  // Contacto. En las esquinas nunca cae encima: son un sitio seguro si se saltan las ondas.
  if(!jefeActivo(j)||['despierta','herido'].includes(j.estado))return;
  const dx=Math.abs(p.x-j.x),cans=j.estado==='cansado',alto=cans?J_CANSADO:J_ALTO;if(dx>J_ANCHO||p.y<j.y-alto-8||p.y-60>j.y)return;
  if(cans&&(p.giroT>0||p.superT>0||facil||p.vy>30&&p.y<j.y-alto+46)){
    saltar(p,540);p.doble=false;p.inv=1.6;p.vx=(p.x<j.x?-1:1)*230;j.parpadea=.8;jefeA('herido');sound('golpeJefe');congelar=.13;sacudir(2);destello('#ffffff',.5);burst(j.x,j.y-110,36,'#ffd76a');
  }else if(cans)p.x=p.x<j.x?j.x-J_ANCHO:j.x+J_ANCHO;
  else golpear(j.x);
}
function jefeRespondido(){
  const j=nivel.jefe;j.vida--;player.inv=1.8;gameState='playing';sacudir(1.2);
  if(j.vida<=0){nivel.ondas=[];j.fin=0;jefeA('vencido');sound('win');musica.parar();destello('#fff3b0',.8)}else{j.saltos=0;j.serie++;jefeA('prepara');sound('rugido')}
  pintarVidaJefe();
}
