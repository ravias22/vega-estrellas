'use strict';
/* ============================================================
   EL REY GRUÑÓN: jefe final del Palacio.
   Un círculo avisa de dónde va a caer. Después de saltar se marea
   y entonces basta con saltar contra él para darle.
   Cada golpe se remata con un reto; al tercero, se rinde.
   Si Vega pierde, el rey conserva el daño y se vuelve más fácil.
   ============================================================ */
const J_ANCHO=82,J_ALTO=138,J_CANSADO=94;
/* Todo lo que decide la dificultad del combate, por modo. Las listas van por asalto: primero, segundo y tercero.
   saltos: cuántos da antes de marearse · mareo: segundos para darle · aviso y vuelo: segundos para apartarse
   ondas: si al caer lanza ondas · v y vida: velocidad y duración de la onda · ancho: a qué distancia hace daño al caer */
const PELEA={
  facil:{saltos:[1,1,2],mareo:9,aviso:1.1,vuelo:1.1,pausa:.9,ondas:[0,0,0],v:150,vida:1.4,ancho:60},
  normal:{saltos:[1,2,2],mareo:7,aviso:.95,vuelo:1,pausa:.85,ondas:[0,0,1],v:165,vida:1.5,ancho:66},
  reto:{saltos:[2,2,3],mareo:5,aviso:.62,vuelo:.8,pausa:.6,ondas:[0,1,1],v:230,vida:1.9,ancho:76}
};
const jefeActivo=j=>j&&!['duerme','vencido','libre'].includes(j.estado);
// Cada derrota ayuda un poco más: menos saltos, sin ondas y más tiempo. En Experto, solo a partir de la tercera.
const ayudaJefe=j=>Math.min(3,saved.modo==='reto'?Math.max(0,j.derrotas-2):j.derrotas);
function asalto(j){
  const c=PELEA[saved.modo],k=clamp(3-j.vida,0,2),h=ayudaJefe(j);
  return{...c,saltos:Math.max(1,c.saltos[k]-h),ondas:c.ondas[k]&&h<2,mareo:c.mareo+h*1.5,aviso:c.aviso+h*.12};
}
function nuevoJefe(x,y){return{x,y,x0:x,suelo:y,izq:x-470,der:x+300,vida:3,saltos:0,derrotas:0,estado:'duerme',t:0,dir:-1,aplasta:0,parpadea:0,de:0,a:x,z:0,fin:0}}
function jefeA(e){const j=nivel.jefe;j.estado=e;j.t=0}
function pintarVidaJefe(){const j=nivel.jefe,v=!!j&&jefeActivo(j);$('jefe').classList.toggle('hidden',!v);if(v)$('jefeVida').innerHTML=[0,1,2].map(i=>'<i class="'+(i<j.vida?'on':'')+'"></i>').join('')}
// Si Nilo vuelve al portal, el rey se echa a dormir pero no recupera vida.
function calmarJefe(){const j=nivel.jefe;if(!jefeActivo(j))return;j.derrotas++;nivel.ondas=[];Object.assign(j,{x:j.x0,y:j.suelo,saltos:0});jefeA('duerme');musica.poner(level);pintarVidaJefe()}
function actualizarJefe(dt){
  const j=nivel.jefe;if(!j)return;
  const p=player,facil=saved.modo==='facil',c=asalto(j);
  j.t+=dt;j.parpadea=Math.max(0,j.parpadea-dt);j.aplasta=Math.max(0,j.aplasta-dt*1.6);
  if(jefeActivo(j))p.x=clamp(p.x,j.izq+14,j.der-14);else if(j.estado!=='libre')p.x=Math.min(p.x,j.der-14);
  const mira=()=>{j.dir=p.x>j.x?1:-1};
  // Elige dónde caer y lo enseña desde el principio. En las esquinas nunca cae encima: son un sitio seguro.
  const apunta=()=>{j.de=j.x;j.a=clamp(p.x,j.izq+155,j.der-155);jefeA('prepara')};
  switch(j.estado){
    case 'duerme':
      if(p.x>j.x-900&&(j.z-=dt)<0){j.z=1.5;flotar(j.x+40,j.suelo-165,'Z z')}
      if(p.x>j.izq+90&&p.grounded){
        // Se empieza con todos los corazones y, si se pierde, se vuelve aquí y no al portal.
        checkpoint={x:j.izq+30,y:j.suelo};if(modo().corazones)corazones=modo().corazones;if(ayudaJefe(j))p.escudo=1;updateHUD();
        jefeA('despierta');musica.poner('jefe');sound('rugido');sacudir(1.2);pintarVidaJefe();toast('¡El Rey Gruñón!',1700);
        speak(j.derrotas?'¡Tú puedes, Vega! Apártate del círculo rojo y, cuando se maree, salta contra él.':'¡El Rey Gruñón ha despertado! Apártate del círculo rojo. Cuando se maree, ¡salta contra él!')}break;
    case 'despierta':mira();p.golpe=Math.max(p.golpe,.04);p.vx=0;if(j.t>1.7){apunta();toast('¡Sal del círculo rojo!',2000)}break;
    case 'prepara':mira();if(j.t>c.aviso){jefeA('aire');sound('muelle')}break;
    case 'aire':{const q=Math.min(1,j.t/c.vuelo);j.x=j.de+(j.a-j.de)*q;j.y=j.suelo-4*q*(1-q)*185;
      if(q>=1){j.y=j.suelo;j.aplasta=.3;j.saltos++;sacudir(1.6);sound('terremoto');polvo(j.x-50,j.suelo,10,1);polvo(j.x+50,j.suelo,10,-1);
        // La onda nace quieta un momento, para que dé tiempo a verla
        if(c.ondas)for(const d of[-1,1])nivel.ondas.push({x:j.x+d*60,y:j.suelo,dir:d,v:c.vida,espera:.4});jefeA('posa')}break}
    case 'posa':if(j.t>c.pausa)if(j.saltos>=c.saltos){jefeA('cansado');sound('mareo');toast('¡Está mareado! ¡Salta contra él!',2600);if(j.vida===3||j.derrotas)speak('¡Está mareado! ¡Salta contra él!')}else apunta();break;
    case 'cansado':if(j.t>c.mareo){j.saltos=0;apunta()}break;
    case 'herido':if(j.t>.8){j.t=-99;lanzarReto('Golpe '+(4-j.vida)+' de 3',true,jefeRespondido)}break;
    case 'vencido':if(j.t>j.fin){j.fin+=.22;burst(j.x+(Math.random()-.5)*150,j.suelo-40-Math.random()*130,16,['#ffd76a','#ff9ede','#8ffcff'][Math.floor(Math.random()*3)]);sound('star',Math.floor(j.t*5))}
      if(j.t>2.7){jefeA('libre');score+=10;updateHUD();flotar(j.x,j.suelo-120,'+10 ✦','grande');speak('¡Perdón, Vega! Solo quería un poco de luz. Te devuelvo las estrellas.');toast('¡Las estrellas son libres!',2600);musica.poner(level)}break;
    case 'libre':mira();
  }
  // Ondas que recorren el suelo: cualquier salto las esquiva
  for(const w of nivel.ondas){if(w.espera>0){w.espera-=dt;continue}w.x+=w.dir*c.v*dt;w.v-=dt;if(!facil&&p.grounded&&Math.abs(w.x-p.x)<18)golpear(w.x)}
  nivel.ondas=nivel.ondas.filter(w=>w.v>0&&w.x>j.izq&&w.x<j.der);
  if(!jefeActivo(j)||['despierta','herido'].includes(j.estado))return;
  const dx=Math.abs(p.x-j.x),cans=j.estado==='cansado',alto=cans?J_CANSADO:J_ALTO;if(dx>(cans?J_ANCHO:c.ancho)||p.y<j.y-alto-8||p.y-60>j.y)return;
  // Mareado: vale cualquier salto que le toque, aunque sea corto. Andando, solo se le empuja.
  if(cans&&(facil||!p.grounded||p.giroT>0||p.superT>0)){
    saltar(p,540);p.doble=false;p.inv=1.6;p.vx=(p.x<j.x?-1:1)*230;j.parpadea=.8;jefeA('herido');sound('golpeJefe');congelar=.13;sacudir(2);destello('#ffffff',.5);burst(j.x,j.y-110,36,'#ffd76a');
  }else if(cans)p.x=p.x<j.x?j.x-J_ANCHO:j.x+J_ANCHO;
  else golpear(j.x);
}
function jefeRespondido(){
  const j=nivel.jefe;j.vida--;player.inv=1.8;gameState='playing';sacudir(1.2);if(corazones<modo().corazones){corazones++;flotar(player.x,player.y-110,'¡+1 corazón!');updateHUD()}
  if(j.vida<=0){nivel.ondas=[];j.fin=0;jefeA('vencido');sound('win');musica.parar();destello('#fff3b0',.8)}else{j.saltos=0;j.de=j.x;j.a=clamp(player.x,j.izq+155,j.der-155);jefeA('prepara');sound('rugido')}
  pintarVidaJefe();
}
