'use strict';
/* ============================================================
   JUEGO: menús, guardado, reglas y movimiento.
   Las preguntas están en preguntas.js, los recorridos en
   niveles.js, el jefe final en jefe.js, el sonido en sonido.js
   y los gráficos en mundo3d.js (o dibujo.js si no hay 3D).
   ============================================================ */
const worlds=[
 {name:'Prado de las Letras',topic:'Letras y sonidos',symbol:'🌼',medal:'🌻',image:'prado',filter:'none',sky:'#77dce8',grass:['#b8f073','#429f60'],earth:['#a47c51','#633f36'],accent:'#ffcf52',desc:'Salta, busca llaves y juega con letras.'},
 {name:'Isla de los Números',topic:'Contar y comparar',symbol:'🍄',medal:'🍄',image:'prado',filter:'hue-rotate(25deg) saturate(1.09)',sky:'#89e0bd',grass:['#c9ef81','#65a444'],earth:['#c28560','#805145'],accent:'#ff9f70',desc:'Muelles gigantes y números hasta el 99.'},
 {name:'Bosque de las Sílabas',topic:'Sílabas y palabras',symbol:'🦋',medal:'🦋',image:'prado',filter:'hue-rotate(325deg) saturate(1.12)',sky:'#a6e2ad',grass:['#9af0c5','#308b78'],earth:['#b0906d','#66514a'],accent:'#c9f8ff',desc:'Plataformas en movimiento y palabras.'},
 {name:'Cueva de los Cristales',topic:'Sumas y restas',symbol:'💎',medal:'💎',image:'luna',filter:'hue-rotate(8deg) saturate(1.1)',sky:'#9a93ec',grass:['#bbd2f9','#715abe'],earth:['#986bba','#504078'],accent:'#98faff',desc:'Cristales que se rompen, sumas y restas.'},
 {name:'Islas de la Luna',topic:'Frases y comprensión',symbol:'🌙',medal:'🌙',image:'luna',filter:'none',sky:'#9c8bdf',grass:['#aef2f1','#5587ca'],earth:['#a17aba','#4c4a95'],accent:'#fbe281',desc:'Saltos lunares y frases para leer.'},
 {name:'Palacio de las Estrellas',topic:'Dinero y repaso',symbol:'🏰',medal:'👑',image:'luna',filter:'hue-rotate(325deg) saturate(1.15)',sky:'#e2a8e7',grass:['#f3d9a1','#b77bb1'],earth:['#b985b0','#67486d'],accent:'#fce18d',desc:'La gran prueba final: euros y repaso.'}
];

/* ---------- Guardado ---------- */
const STORE='vega-reino-estrellas-v1'; // misma clave que la primera versión: conserva el progreso
const MODOS={
  facil:{nombre:'Tranquilo',corazones:0,ritmo:.8,texto:'Nilo salta solo, no pierde corazones y los portales se abren sin llave.'},
  normal:{nombre:'Aventura',corazones:3,ritmo:1,texto:'Hay que saltar, encontrar las llaves y cuidar 3 corazones.'},
  reto:{nombre:'Experto',corazones:2,ritmo:1.45,texto:'Solo 2 corazones y todo se mueve más deprisa.'}
};
const seis=f=>Array.from({length:6},f);
function emptySave(){return{unlocked:0,best:seis(()=>0),completed:seis(()=>false),attempts:seis(()=>({correct:0,total:0,primera:0,preguntas:0})),sound:true,musica:true,horizontal:true,plays:0,
  modo:'normal',destreza:seis(()=>1),repaso:[],tiempos:seis(()=>0),medallas:seis(()=>[false,false,false]),segundos:0,dias:{}}}
let saved=emptySave();
try{
  const s=JSON.parse(localStorage.getItem(STORE)||'null');
  if(s&&typeof s==='object'){
    const base=emptySave();
    for(const k in base)if(s[k]!==undefined&&typeof s[k]===typeof base[k]&&(!Array.isArray(base[k])||Array.isArray(s[k])&&(k==='repaso'||s[k].length===6)))base[k]=s[k];
    base.attempts=base.attempts.map(a=>({correct:0,total:0,primera:0,preguntas:0,...a}));
    if(!MODOS[base.modo])base.modo='normal';
    base.unlocked=clamp(Number(base.unlocked)||0,0,5);
    base.repaso=base.repaso.filter(c=>porClave.has(c));
    base.completed.forEach((ok,i)=>{if(ok)base.medallas[i][0]=true});
    saved=base;
  }
}catch{}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{}}
const totalStars=()=>saved.best.reduce((a,b)=>a+b,0);
const completed=()=>saved.completed.filter(Boolean).length;
const reloj=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function duracion(s){const m=Math.floor(s/60);return m<1?(s>=1?'<1 min':'0 min'):m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'}
function diaLocal(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
let sinGuardar=0;
function sumarTiempo(dt){
  const hoy=diaLocal();saved.segundos+=dt;saved.dias[hoy]=(saved.dias[hoy]||0)+dt;sinGuardar+=dt;
  if(sinGuardar>10){sinGuardar=0;for(const d of Object.keys(saved.dias).sort().slice(0,-14))delete saved.dias[d];persist()}
}
const MEDALLAS=[['🏁','Isla completada'],['🎯','Todos los retos a la primera'],['💎','Las 3 gemas']];
const verMedallas=i=>'<span class="medals">'+MEDALLAS.map(([e,t],k)=>'<i class="'+(saved.medallas[i][k]?'on':'')+'" title="'+t+'">'+e+'</i>').join('')+'</span>';

/* ---------- Pantallas ---------- */
let scene='home';
function refreshHome(){$('homeStars').textContent=totalStars();$('homeWorlds').textContent=completed()+'/6';$('soundHome').textContent=saved.sound?'🔊':'🔇';$('soundHome').setAttribute('aria-pressed',String(saved.sound))}
function show(id){scene=id;for(const s of document.querySelectorAll('.screen'))s.classList.toggle('hidden',s.id!==id);closeModal();clearInput();if(id==='home')refreshHome();if(id==='map')renderMap();if(id==='collection')renderCollection();if(id==='parents')renderParents();pantalla.escena(id);if(id==='game')resize();musica.poner(id==='game'?level:'menu')}
function renderMap(){
  $('mapCount').textContent='✦ '+totalStars();
  $('worldGrid').innerHTML=worlds.map((w,i)=>{
    const cerrado=i>saved.unlocked,hecho=saved.completed[i];
    const pie=hecho?verMedallas(i)+'<span class="done">✦ '+saved.best[i]+(saved.tiempos[i]?' · ⏱ '+reloj(saved.tiempos[i]):'')+'</span>':'<span class="done">'+(cerrado?'Completa la isla anterior':'¡Lista para jugar!')+'</span>';
    return '<button class="world-card" '+(cerrado?'disabled aria-label="'+w.name+', bloqueada"':'aria-label="Jugar '+w.name+'"')+' data-world="'+i+'" style="--cover:url(assets/isla-'+i+'.webp);--filter:none;--world:'+w.sky+'"><div class="world-image"><span class="world-tag">'+w.topic+'</span>'+(i===Math.min(saved.unlocked,5)&&!hecho?'<img class="world-nilo" src="assets/icono-192.png" alt="">':'')+'<span class="world-state">'+(cerrado?'🔒':hecho?'★':'▶')+'</span></div><div class="world-text"><b>'+w.name+'</b><span>'+w.desc+'</span><div class="world-foot">'+pie+'</div></div></button>'}).join('');
  $('worldGrid').querySelectorAll('button:not(:disabled)').forEach(b=>b.onclick=()=>startLevel(Number(b.dataset.world)));
}
function renderCollection(){
  $('collectionCount').textContent='🏅 '+saved.medallas.flat().filter(Boolean).length+'/18';
  $('treasureGrid').innerHTML=worlds.map((w,i)=>'<div class="treasure '+(!saved.completed[i]?'locked':'')+'"><div class="medal">'+(saved.completed[i]?w.medal:'✦')+'</div><strong>'+w.name+'</strong>'+verMedallas(i)+'<small>'+(saved.completed[i]?'✦ '+saved.best[i]+' estrellas':'Completa esta isla para conseguirlo')+'</small></div>').join('');
}
const graficos=()=>{try{return localStorage.getItem('vega-graficos')||'alta'}catch{return'alta'}};
function renderParents(){
  const suma=k=>saved.attempts.reduce((a,v)=>a+v[k],0),preg=suma('preguntas'),nivelTxt=['Inicial','Medio','Avanzado'];
  const semana=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return{l:'DLMXJVS'[d.getDay()],s:saved.dias[diaLocal(d)]||0}}),tope=Math.max(60,...semana.map(d=>d.s));
  $('parentPanel').innerHTML=
   '<div class="parent-card"><h3>Resumen de la aventura</h3><div class="parent-stats"><div><b>'+completed()+'/6</b>Islas completadas</div><div><b>'+totalStars()+'</b>Estrellas</div><div><b>'+(preg?Math.round(suma('primera')/preg*100)+'%':'—')+'</b>Aciertos a la primera</div></div></div>'+
   '<div class="parent-card"><h3>Tiempo de juego</h3><div class="parent-stats dos"><div><b>'+duracion(saved.dias[diaLocal()]||0)+'</b>Hoy</div><div><b>'+duracion(saved.segundos)+'</b>En total</div></div><div class="week" role="img" aria-label="Minutos jugados en los últimos siete días: '+semana.map(d=>d.l+' '+Math.round(d.s/60)).join(', ')+'">'+semana.map(d=>'<div><small>'+(d.s?Math.max(1,Math.round(d.s/60)):'')+'</small><i style="height:'+Math.round(d.s/tope*54)+'px"></i><span>'+d.l+'</span></div>').join('')+'</div><p>Minutos de los últimos 7 días. Cuenta el juego y los retos, no los menús ni las pausas.</p></div>'+
   '<div class="parent-card"><h3>Dificultad del recorrido</h3><div class="modes">'+Object.entries(MODOS).map(([k,m])=>'<button class="mode '+(saved.modo===k?'on':'')+'" data-modo="'+k+'" aria-pressed="'+(saved.modo===k)+'"><b>'+m.nombre+'</b><span>'+m.texto+'</span></button>').join('')+'</div></div>'+
   '<div class="parent-card"><h3>Sonido y gráficos</h3><div class="opciones"><button class="secondary" id="pMusica">Música: '+(saved.musica?'activada':'desactivada')+'</button><button class="secondary" id="pGraficos">Gráficos: '+(graficos()==='alta'?'3D':'sencillos')+'</button><button class="secondary" id="pGiro">En el móvil: '+(saved.horizontal?'siempre horizontal':'según se gire')+'</button></div><p>'+(window.GRAFICOS==='3d'?'El 3D se ajusta solo a la potencia del dispositivo. Si va a tirones o gasta mucha batería, elige los sencillos.':graficos()==='alta'?'Este dispositivo no puede con el 3D, así que usa los gráficos sencillos. Pulsa dos veces el botón para volver a intentarlo.':'Con los gráficos en 3D el juego se ve mucho mejor, pero gasta más batería.')+'</p></div>'+
   '<div class="parent-card"><h3>Aprendizaje por habilidades</h3>'+worlds.map((w,i)=>{const a=saved.attempts[i];return '<div class="skill-row"><span>'+w.topic+'<small>Nivel '+nivelTxt[nivelDe(i)-1].toLowerCase()+'</small></span><b>'+(a.preguntas?a.primera+' de '+a.preguntas+' a la primera':'Aún sin practicar')+'</b></div>'}).join('')+'<p>Las preguntas suben de nivel cuando acierta a la primera y bajan si falla. '+(saved.repaso.length?'Ahora tiene <b>'+saved.repaso.length+'</b> para repasar, que volverán a salir.':'No tiene nada pendiente de repasar.')+'</p></div>'+
   '<div class="parent-card"><h3>Cómo acompañar a Vega</h3><p>Anímala a leer la pregunta antes de escucharla. Acertar a la primera da 5 estrellas; a la segunda, 3; después, 1. El reloj se para durante los retos, para que pueda pensar sin prisa.</p><p><b>Trucos:</b> con dos toques de salto, Nilo gira en el aire: llega más alto, vence a los bichos y rompe cajas. Las cajas dan escudo, imán, corazones o Súper Nilo. Diez estrellas seguidas hacen un combo.</p><p><b>En móvil:</b> las islas se juegan en horizontal, aunque el teléfono tenga el giro bloqueado. Se camina tocando la mitad izquierda de la pantalla y se salta tocando la derecha. Para verlo sin barras en iPhone: Compartir y «Añadir a pantalla de inicio». <b>En ordenador:</b> flechas o A/D, espacio para saltar y teclas 1 a 4 para responder.</p><p>Todo se guarda solo en este navegador. No hay cuentas, publicidad ni compras.</p><button class="secondary" id="resetProgress">Reiniciar progreso</button></div>';
  $('parentPanel').querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{const y=$('parents').scrollTop;saved.modo=b.dataset.modo;persist();renderParents();$('parents').scrollTop=y});
  $('pMusica').onclick=()=>{const y=$('parents').scrollTop;saved.musica=!saved.musica;persist();musica.clave='menu';musica.revisar();renderParents();$('parents').scrollTop=y};
  $('pGiro').onclick=()=>{const y=$('parents').scrollTop;saved.horizontal=!saved.horizontal;persist();renderParents();$('parents').scrollTop=y};
  $('pGraficos').onclick=()=>{try{localStorage.setItem('vega-graficos',graficos()==='alta'?'sencilla':'alta');localStorage.removeItem('vega-calidad')}catch{}persist();location.reload()};
  $('resetProgress').onclick=()=>openModal('<h2 id="modalTitle">¿Empezar de nuevo?</h2><p>Se borrarán las estrellas, las medallas, los tiempos y las islas desbloqueadas de este dispositivo.</p><div class="modal-actions"><button class="primary" id="confirmReset">Reiniciar</button><button class="secondary" id="cancelReset">Cancelar</button></div>',()=>{$('confirmReset').onclick=()=>{saved=emptySave();persist();closeModal();renderParents()};$('cancelReset').onclick=closeModal});
}
$('play').onclick=()=>{sound('click');show('map')};$('homeCollection').onclick=()=>show('collection');$('homeParents').onclick=()=>show('parents');
document.querySelectorAll('[data-back]').forEach(x=>x.onclick=()=>show(x.dataset.back));
$('soundHome').onclick=()=>{saved.sound=!saved.sound;persist();refreshHome();if(!saved.sound)stopSpeech();else sound('click');musica.revisar()};
$('heroHome').onerror=()=>{const f=document.createElement('span');f.className='fallback-art';f.textContent='🦊';$('heroHome').replaceWith(f)};

/* ---------- Ventanas y avisos ---------- */
function openModal(html,bind){$('modalCard').innerHTML=html;$('modal').classList.remove('hidden');musica.bajar(true);clearInput();if(bind)bind();$('modalCard').focus({preventScroll:true});$('modal').scrollTop=0}
function closeModal(){stopSpeech();musica.bajar(false);$('modal').classList.add('hidden');$('modalCard').innerHTML=''}
function toast(text,ms=1800){if(scene==='game')$('tutorial').classList.add('hidden');$('toast').textContent=text;$('toast').classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.add('hidden'),ms)}
// Texto que sale de un punto del mundo y se desvanece: "+5", "¡Combo!"…
function flotar(x,y,txt,clase=''){
  const c=$('flotantes');if(c.children.length>9)c.firstChild.remove();const [l,t]=proyectar(x,y),e=document.createElement('span');
  e.className='flota '+clase;e.textContent=txt;e.style.top=clamp(t,16,86)+'%';c.append(e);const m=e.offsetWidth/(c.clientWidth||1)*50+1;e.style.left=clamp(l,m,Math.max(m,100-m))+'%';setTimeout(()=>e.remove(),1100);
}
// Efectos de cámara que comparten el juego y los gráficos.
const vista={zoom:1,temblor:0,sube:0,dx:0,destello:0,color:'#ffffff'};let congelar=0;
const sacudir=f=>{if(!quieto)vista.temblor=Math.max(vista.temblor,f)};
const destello=(c,f)=>{if(!quieto){vista.color=c;vista.destello=Math.max(vista.destello,f*.3)}};
const quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

/* ---------- Estado de la partida ---------- */
let level=0,nivel=construirNivel(0),player=null,particles=[],gameState='idle';
let score=0,opened=0,llavesUsadas=0,gemas=0,corazones=3,primeras=0,tiempo=0,combo=0,comboT=0,mejorCombo=0;
let cam=0,camY=0,clock=0,mundoT=0,checkpoint={x:105,y:BASE},last=0,usadas=new Set(),avisoLlave=-9;
const modo=()=>MODOS[saved.modo];
const nivelDe=i=>clamp(Math.floor(saved.destreza[i]),1,3);

/* ---------- Controles ---------- */
const input={left:false,right:false,jump:false,press:false}; // press: acaba de pulsar salto
function clearInput(){input.left=input.right=input.jump=input.press=false;document.querySelectorAll('.control').forEach(b=>b.classList.remove('pressed'))}
/* Con los dedos vale media pantalla: a la izquierda se camina (hacia el lado del botón más cercano, y se
   puede deslizar) y a la derecha se salta. Así no hace falta mirar ni acertar justo en el dibujo. */
const dedos=new Map(),GIRA=' Gira el móvil para jugar en horizontal.';
function leerDedos(){
  let dir=0,salta=false;for(const d of dedos.values())if(d.salto)salta=true;else dir=d.dir;
  if(gameState!=='playing')return;
  input.right=dir>0;input.left=dir<0;input.jump=salta;
  $('right').classList.toggle('pressed',dir>0);$('left').classList.toggle('pressed',dir<0);$('jump').classList.toggle('pressed',salta);
}
{
  const juego=$('game'),centro=()=>{const r=pantalla.caja($('moveControls'));return r.left+r.width/2};
  const alDia=e=>{ // solo cuentan los dedos que siguen en el cristal: ningún botón se queda pegado
    const hay=new Set();for(const t of Array.from(e.touches))hay.add(t.identifier);for(const id of[...dedos.keys()])if(!hay.has(id))dedos.delete(id);leerDedos()};
  juego.addEventListener('touchstart',e=>{
    if(e.target.closest('#pause'))return;
    e.preventDefault(); // sin lupa, selección, zoom ni gesto de volver atrás
    for(const t of Array.from(e.changedTouches)){
      const[x,y]=pantalla.local(t.clientX,t.clientY);if(y<pantalla.h*.28)continue;
      const salto=x>pantalla.w/2;dedos.set(t.identifier,{salto,dir:salto?0:x>=centro()?1:-1});if(salto&&gameState==='playing')input.press=true;
    }
    alDia(e);
  },{passive:false});
  juego.addEventListener('touchmove',e=>{
    if(e.cancelable)e.preventDefault();const c=centro();
    for(const t of Array.from(e.changedTouches)){const d=dedos.get(t.identifier);if(!d||d.salto)continue;const x=pantalla.local(t.clientX,t.clientY)[0];if(Math.abs(x-c)>5)d.dir=x>c?1:-1}
    alDia(e);
  },{passive:false});
  for(const ev of['touchend','touchcancel'])juego.addEventListener(ev,alDia);
  // Con otro dedo apoyado, el iPhone no convierte el toque en «click».
  $('pause').addEventListener('touchend',e=>{e.preventDefault();pauseGame()});
  // Ratón y lápiz
  const raton=e=>!(e.pointerType==='touch'&&'ontouchstart'in window);let boton=null;
  const soltar=()=>{if(!boton)return;input[boton]=false;$(boton).classList.remove('pressed');boton=null};
  juego.addEventListener('pointerdown',e=>{
    if(!raton(e)||gameState!=='playing')return;const zona=e.target.closest('#moveControls,#jump');if(!zona)return;e.preventDefault();soltar();
    boton=zona.id==='jump'?'jump':pantalla.local(e.clientX,e.clientY)[0]>centro()?'right':'left';input[boton]=true;if(boton==='jump')input.press=true;$(boton).classList.add('pressed');
  });
  for(const ev of['pointerup','pointercancel'])window.addEventListener(ev,e=>{if(raton(e))soltar()});
  juego.addEventListener('contextmenu',e=>e.preventDefault());
  for(const ev of['gesturestart','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
}
const TECLAS={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'jump',w:'jump',' ':'jump'};
window.addEventListener('keydown',e=>{
  if(scene!=='game')return;
  const key=e.key.toLowerCase(),accion=TECLAS[key];
  if(gameState==='playing'){
    if(accion){e.preventDefault();input[accion]=true;if(accion==='jump'&&!e.repeat)input.press=true}
    if(key==='escape')pauseGame();
  }else if(gameState==='question'&&'1234'.includes(key)){const b=$('modalCard').querySelectorAll('[data-answer]')[Number(key)-1];if(b)b.click()}
});
window.addEventListener('keyup',e=>{const accion=TECLAS[e.key.toLowerCase()];if(accion)input[accion]=false});
window.addEventListener('blur',()=>{dedos.clear();clearInput()});
for(const ev of['resize','orientationchange','pageshow'])window.addEventListener(ev,()=>pantalla.revisar());
if(window.visualViewport)visualViewport.addEventListener('resize',()=>pantalla.revisar());
if(window.ResizeObserver)new ResizeObserver(()=>pantalla.revisar()).observe($('medida'));
document.addEventListener('visibilitychange',()=>{if(document.hidden){dedos.clear();if(scene==='game')pauseGame();persist()}else pantalla.revisar()});
window.addEventListener('pagehide',persist);

/* ---------- Partida ---------- */
function startLevel(i){
  if(i>saved.unlocked)return;
  level=i;nivel=window.mundo3?.tomarPrevia(i)||construirNivel(i);particles=[];score=opened=llavesUsadas=gemas=primeras=tiempo=cam=camY=clock=mundoT=combo=comboT=mejorCombo=congelar=0;
  avisoLlave=-9;caidas=0;usadas=new Set();corazones=modo().corazones;
  const y=nivel.terreno[0].y;checkpoint={x:105,y};
  player={x:105,y,vx:0,vy:0,grounded:true,dir:1,giro:1,walk:0,sq:0,sqv:0,aire:0,buf:0,inv:0,golpe:0,sobre:null,cortar:false,doble:false,giroT:0,corre:0,turbo:false,escudo:0,imanT:0,superT:0,fiesta:false};
  Object.assign(vista,{zoom:1.5,temblor:0,sube:0,dx:0,destello:0});$('flotantes').innerHTML='';pintarVidaJefe();poderVisto='';$('poderes').innerHTML='';
  $('levelName').textContent=worlds[level].name;$('levelNum').textContent='Isla '+(level+1);
  const ti=$('titulo');ti.classList.remove('hidden');ti.style.animation='none';void ti.offsetWidth;ti.style.animation='';clearTimeout(ti.t);ti.t=setTimeout(()=>ti.classList.add('hidden'),2500);
  pantalla.escena('game');$('tutorial').classList.remove('hidden');
  $('tutorialText').textContent=[saved.modo==='facil'?'Recoge estrellas y llega a los portales.':'Busca la llave para abrir cada portal. ¡Pulsa salto dos veces para girar!','¡Los champiñones te lanzan muy alto!','Espera a que la plataforma se acerque y salta.','¡Los cristales se rompen! No te pares.','En la Luna saltas mucho más alto.','La gran prueba. ¡Cuidado con el Rey Gruñón!'][level]+(pantalla.tumbada?GIRA:'');
  updateHUD();show('game');gameState='playing';sound('click');
  if(i===0)speak('¡Hola Vega! Busca la llave y abre el portal. Pulsa salto dos veces para dar un giro.');
}
function updateHUD(){
  $('score').textContent=score;$('gatesScore').textContent=opened+'/'+nivel.portales.length;
  $('gemsScore').textContent=gemas+'/3';
  const m=modo();$('hearts').innerHTML=m.corazones?Array.from({length:m.corazones},(_,i)=>'<i class="'+(i<corazones?'on':'')+'">♥</i>').join(''):'';
  $('hearts').innerHTML=$('hearts').innerHTML.replace(/♥/g,'<svg><use href="#i-corazon"/></svg>');$('hearts').classList.toggle('hidden',!m.corazones);$('hearts').setAttribute('aria-label',corazones+' corazones');
  const tiene=llavesUsadas<nivel.llaves.length&&nivel.llaves[opened]&&nivel.llaves[opened].cogida;
  $('keyChip').classList.toggle('on',!!tiene);$('keyChip').classList.toggle('hidden',saved.modo==='facil');
}
function pauseGame(){
  if(gameState!=='playing')return;gameState='paused';
  openModal('<div class="reward-art">🌟</div><h2 id="modalTitle">Un pequeño descanso</h2><p>Llevas '+reloj(tiempo)+' en esta isla. Hoy has jugado '+duracion(saved.dias[diaLocal()]||0)+'.</p><div class="modal-actions"><button class="primary" id="resume">Seguir jugando</button><button class="secondary" id="soundToggle">Sonido: '+(saved.sound?'activado':'desactivado')+'</button><button class="secondary" id="musicToggle">Música: '+(saved.musica?'activada':'desactivada')+'</button><button class="secondary" id="restart">Empezar la isla de nuevo</button><button class="secondary" id="exitLevel">Volver a las islas</button></div>',()=>{
    $('resume').onclick=()=>{closeModal();gameState='playing'};
    $('soundToggle').onclick=()=>{saved.sound=!saved.sound;persist();$('soundToggle').textContent='Sonido: '+(saved.sound?'activado':'desactivado');if(!saved.sound)stopSpeech();else sound('click');musica.revisar()};
    $('musicToggle').onclick=()=>{saved.musica=!saved.musica;persist();$('musicToggle').textContent='Música: '+(saved.musica?'activada':'desactivada');musica.clave=String(level);musica.revisar()};
    $('restart').onclick=()=>startLevel(level);
    $('exitLevel').onclick=()=>{gameState='idle';persist();show('map')}});
}
$('pause').onclick=pauseGame;

/* ---------- Retos ---------- */
let pregunta=null,resuelta=false,fallos=0,espera=false,trasReto=null,rotuloReto='';
const retosTotal=()=>nivel.portales.length+(nivel.jefe?3:0);
const gateChallenge=idx=>lanzarReto('Reto '+(idx+1)+' de '+nivel.portales.length,idx%2===1||level===5&&idx===4,()=>abrirPortal(idx));
// Abre una pregunta y, cuando la acierta, ejecuta "despues".
function lanzarReto(rotulo,construir,despues){
  gameState='question';rotuloReto=rotulo;trasReto=()=>{if(resuelta&&gameState==='question'){closeModal();despues()}};resuelta=false;fallos=0;espera=false;player.vx=0;sound('gate');
  const q=pregunta=elegirPregunta(level,nivelDe(level),saved.repaso,usadas,saved.unlocked,construir);usadas.add(q.clave);
  if(q.tipo)return retoDePiezas(q);
  const visual=q.count?q.visual.split(' ').map(v=>'<span class="emoji">'+escapeHtml(v)+'</span>').join(''):escapeHtml(q.visual);
  const talla=q.visual.length>44?'frase larga':q.visual.length>16&&!q.count?'frase':'';
  openModal(cabecera(q)+'<div class="big-visual '+(q.word?'word ':'')+talla+(q.count&&q.visual.length>30?' muchos':'')+'">'+visual+'</div><button class="speak" id="speakQuestion" aria-label="Escuchar la pregunta">🔊 Escuchar</button><div class="answer-grid">'+q.options.map((o,i)=>'<button class="answer '+(o.length>9?'long':'')+'" data-answer="'+i+'">'+escapeHtml(o)+'</button>').join('')+'</div><div class="question-feedback" id="feedback" aria-live="polite">A la primera ganas 5 estrellas. ¡Piénsalo bien!</div><button class="primary continue hidden" id="continueGame">¡Genial! Seguir jugando</button>',()=>{
    $('speakQuestion').onclick=()=>escuchar(q);
    $('modalCard').querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answerQuestion(Number(b.dataset.answer),b));
    $('continueGame').onclick=trasReto;
  });
  speak(q.say);
}
const cabecera=q=>'<div class="modal-head"><span class="lesson-tag">'+(q.repaso?'↻ Repaso':'◆ '+escapeHtml(worlds[q.isla].topic))+'</span><span class="lesson-count">'+rotuloReto+' · <span class="level-dots" aria-label="Nivel '+q.n+' de 3">'+'★'.repeat(q.n)+'☆'.repeat(3-q.n)+'</span></span></div><h2 id="modalTitle">'+escapeHtml(q.prompt)+'</h2>';
function escuchar(q){if(!saved.sound){saved.sound=true;persist()}speak(q.say)}
// Cada intento pasa por aquí, sea de elegir o de piezas: estrellas, nivel y repaso.
function anotarIntento(bien,ayuda){
  const q=pregunta,stats=saved.attempts[q.isla];stats.total++;if(!fallos)stats.preguntas++;
  if(bien){
    resuelta=true;stats.correct++;
    // Dos aciertos seguidos a la primera suben un nivel; un fallo baja medio.
    if(!fallos){stats.primera++;primeras++;saved.destreza[q.isla]=Math.min(3,saved.destreza[q.isla]+.5);saved.repaso=saved.repaso.filter(c=>c!==q.clave)}
    const premio=[5,3][fallos]||1;
    $('feedback').className='question-feedback good';$('feedback').textContent=(fallos?'¡Bien, Vega! ':'¡A la primera, Vega! ')+'+'+premio+(premio>1?' estrellas':' estrella');
    $('continueGame').classList.remove('hidden');$('continueGame').focus({preventScroll:true});$('continueGame').scrollIntoView({block:'nearest'});
    score+=premio;sound('correct');speak(fallos?'¡Muy bien, Vega!':'¡A la primera! ¡Muy bien, Vega!');
  }else{
    if(!fallos){saved.destreza[q.isla]=Math.max(1,saved.destreza[q.isla]-.5);if(!saved.repaso.includes(q.clave))saved.repaso=[...saved.repaso,q.clave].slice(-20)}
    fallos++;$('feedback').className='question-feedback hint';$('feedback').textContent='💡 '+ayuda;sound('wrong');speak(ayuda);
    // Una pausa corta para leer la pista, en vez de probar al azar.
    espera=true;const carta=$('modalCard');carta.classList.add('esperando');setTimeout(()=>{espera=false;carta.classList.remove('esperando')},1500);
  }
  persist();
}
function answerQuestion(index,button){
  if(resuelta||espera||button.disabled)return;
  const bien=pregunta.options[index]===pregunta.answer;
  button.classList.add(bien?'correct':'wrong');button.disabled=true;
  if(bien)$('modalCard').querySelectorAll('.answer').forEach(b=>b.disabled=true);
  anotarIntento(bien,pregunta.help);
}

/* ---------- Retos de piezas: ordenar y juntar ----------
   Cada pieza es un botón. Se puede arrastrar, tocar o usar con el teclado. */
function retoDePiezas(q){
  const ordenar=q.tipo==='ordenar',suma=q.tipo==='juntar';
  const valor=v=>suma?v+(q.euros?' €':''):v;
  const clase=v=>'pieza'+(suma?q.euros?(v>2?' billete':' moneda')+' e'+v:' cristal':!q.pegado&&isNaN(v)?' palabra':'');
  openModal(cabecera(q)+'<div class="reto-fila">'+(q.visual?'<div class="big-visual mini">'+escapeHtml(q.visual)+'</div>':'')+'<button class="speak" id="speakQuestion" aria-label="Escuchar la pregunta">🔊 Escuchar</button></div>'+
    (ordenar?'<div class="huecos'+(q.pegado?' pegado':'')+'" id="destino" aria-label="Tu respuesta">'+q.solucion.map(()=>'<span class="hueco"></span>').join('')+'</div>'
            :'<div class="bandeja'+(q.euros?'':' cueva')+'" id="destino" aria-label="Lo que has juntado"><span class="bandeja-pista">'+(q.euros?'Pon aquí el dinero':'Pon aquí los cristales')+'</span></div>'+(q.n===1?'<div class="suma" id="suma" aria-live="polite">Llevas 0</div>':''))+
    '<div class="piezas" id="piezas" aria-label="Piezas">'+q.piezas.map((v,i)=>'<button class="'+clase(v)+'" data-i="'+i+'" data-v="'+escapeHtml(v)+'">'+escapeHtml(valor(v))+'</button>').join('')+'</div>'+
    '<div class="question-feedback" id="feedback" aria-live="polite">Arrastra o toca las piezas. A la primera ganas 5 estrellas.</div><button class="primary continue" id="comprobar" disabled>Comprobar</button><button class="primary continue hidden" id="continueGame">¡Genial! Seguir jugando</button>',()=>{
    const destino=$('destino'),banco=$('piezas'),huecos=[...destino.querySelectorAll('.hueco')],todas=[...banco.children];
    const puestas=()=>todas.filter(p=>p.parentNode!==banco),total=()=>puestas().reduce((a,p)=>a+Number(p.dataset.v),0);
    const alBanco=p=>{banco.insertBefore(p,[...banco.children].find(o=>Number(o.dataset.i)>Number(p.dataset.i))||null)};
    let tocada=-999;const bloqueada=p=>resuelta||espera||p.classList.contains('fija');
    const refrescar=()=>{
      $('comprobar').disabled=ordenar?huecos.some(h=>!h.firstChild):!puestas().length;
      huecos.forEach(h=>h.classList.toggle('lleno',!!h.firstChild));
      if(suma){destino.classList.toggle('con',!!puestas().length);if($('suma'))$('suma').textContent='Llevas '+valor(String(total()))}
    };
    // lugar: un hueco concreto, la bandeja, el banco, o nada si solo se ha tocado
    const mover=(p,lugar)=>{
      if(bloqueada(p))return;const foco=document.activeElement===p,origen=p.parentNode;
      if(lugar===undefined)lugar=origen!==banco?banco:ordenar?huecos.find(h=>!h.firstChild):destino;
      if(!lugar)return;
      if(lugar===banco)alBanco(p);
      else{
        const otra=ordenar&&lugar.firstChild;
        if(otra&&otra!==p){if(otra.classList.contains('fija'))return;if(origen===banco)alBanco(otra);else origen.appendChild(otra)}
        lugar.appendChild(p);
      }
      if(foco)p.focus({preventScroll:true});sound('click');refrescar();
    };
    for(const p of todas){
      let ini=null,arrastra=false;
      const fin=(e,vale)=>{
        if(!ini||e.pointerId!==ini.id)return;const movia=arrastra;ini=null;arrastra=false;p.classList.remove('arrastrando');p.style.transform='';tocada=performance.now();
        if(!vale)return;if(!movia)return mover(p);
        p.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY);p.style.pointerEvents='';
        let sitio=banco;const caja=pantalla.caja(destino),[ex,ey]=pantalla.local(e.clientX,e.clientY);
        // Se acepta soltar cerca: para manos pequeñas vale el hueco más próximo.
        if(ey>caja.top-30&&ey<caja.bottom+22&&!(el&&banco.contains(el)))
          sitio=suma?destino:huecos.reduce((m,h)=>{const r=pantalla.caja(h),d=Math.hypot(r.left+r.width/2-ex,r.top+r.height/2-ey);return d<m.d?{h,d}:m},{d:Infinity}).h;
        if(sitio!==p.parentNode)mover(p,sitio);
      };
      p.addEventListener('pointerdown',e=>{if(bloqueada(p)||e.button>0)return;const[x,y]=pantalla.local(e.clientX,e.clientY);ini={x,y,id:e.pointerId};try{p.setPointerCapture(e.pointerId)}catch{}});
      p.addEventListener('pointermove',e=>{if(!ini||e.pointerId!==ini.id)return;const[x,y]=pantalla.local(e.clientX,e.clientY),dx=x-ini.x,dy=y-ini.y;if(!arrastra&&Math.hypot(dx,dy)>9){arrastra=true;p.classList.add('arrastrando')}if(arrastra)p.style.transform='translate('+dx+'px,'+dy+'px) scale(1.08)'});
      p.addEventListener('pointerup',e=>fin(e,true));p.addEventListener('pointercancel',e=>fin(e,false));
      // Sin esto, el móvil repite el toque sobre la pieza que ocupa el sitio de la anterior.
      p.addEventListener('touchend',e=>e.preventDefault());
      p.addEventListener('click',()=>{if(performance.now()-tocada>400)mover(p)}); // teclado y lectores de pantalla
    }
    $('comprobar').onclick=()=>{
      if(resuelta||espera)return;let bien,ayuda=q.help;
      if(ordenar){
        const aciertos=huecos.map((h,i)=>h.firstChild&&h.firstChild.dataset.v===q.solucion[i]);bien=aciertos.every(Boolean);
        // Lo que está en su sitio se queda; el resto vuelve abajo.
        huecos.forEach((h,i)=>{if(aciertos[i])h.firstChild.classList.add('fija');else if(h.firstChild)alBanco(h.firstChild)});
      }else{
        const t=total(),d=q.total-t;bien=!d;
        if(!bien)ayuda='Tienes '+valor(String(t))+'. '+(d>0?(d===1?'Falta ':'Faltan '):(d===-1?'Sobra ':'Sobran '))+valor(String(Math.abs(d)))+'.';
        else puestas().forEach(p=>p.classList.add('fija'));
      }
      refrescar();if(bien){destino.classList.add('bien');$('comprobar').classList.add('hidden');banco.classList.add('hidden')}
      anotarIntento(bien,ayuda);
    };
    $('speakQuestion').onclick=()=>escuchar(q);$('continueGame').onclick=trasReto;refrescar();
  });
  speak(q.say);
}
function abrirPortal(idx){
  const g=nivel.portales[idx];g.open=true;caidas=0;opened++;llavesUsadas++;corazones=modo().corazones;
  checkpoint={x:g.x+52,y:g.y};Object.assign(player,{x:g.x+40,y:g.y,vy:0,grounded:true,sobre:null,inv:.6});
  for(const c of[worlds[level].accent,'#7dffb0','#ffffff'])burst(g.x,g.y-80,16,c);destello(worlds[level].accent,.35);sound('poder');flotar(g.x,g.y-150,'¡Portal abierto!','grande');gameState='playing';updateHUD();
}
function finishLevel(){
  if(gameState!=='playing')return;gameState='complete';
  const record=!saved.tiempos[level]||tiempo<saved.tiempos[level],primeraVez=!saved.completed[level],m=saved.medallas[level],antes=[...m];
  saved.plays++;saved.best[level]=Math.max(saved.best[level],score);saved.completed[level]=true;if(record)saved.tiempos[level]=tiempo;
  m[0]=true;if(primeras===retosTotal())m[1]=true;if(gemas===3)m[2]=true;
  if(level<5)saved.unlocked=Math.max(saved.unlocked,level+1);persist();
  sound('win');musica.parar();player.fiesta=true;player.vx=0;player.giroT=0;Object.assign(input,{left:false,right:false,jump:false});destello('#fff3b0',.6);
  // Fuegos artificiales y, enseguida, el resumen.
  const n=nivel,vale=()=>nivel===n&&gameState==='complete'&&scene==='game';
  for(let i=0;i<9;i++)setTimeout(()=>{if(vale()){burst(nivel.meta-150+Math.random()*300,nivel.metaY-150-Math.random()*150,30,['#ffd76a','#ff9ede','#8ffcff','#b6ff8a'][i%4]);if(i%2)sound('star',i)}},i*230);
  setTimeout(()=>{if(vale())resumen(m,antes,record,primeraVez)},quieto?500:2100);
}
function resumen(m,antes,record,primeraVez){
  openModal('<div class="reward-art">'+worlds[level].medal+'</div><span class="lesson-tag">Isla completada</span><h2 id="modalTitle">'+(level===5?'¡El Reino vuelve a brillar!':'¡Lo has conseguido, Vega!')+'</h2><div class="reward-stats"><div><b>✦ '+score+'</b>Estrellas</div><div><b>×'+mejorCombo+'</b>Mejor combo</div><div><b>⏱ '+reloj(tiempo)+'</b>'+(record&&!primeraVez?'¡Nuevo récord!':'Mejor: '+reloj(saved.tiempos[level]))+'</div></div><div class="medal-list">'+MEDALLAS.map(([e,t],k)=>'<div class="'+(m[k]?'on':'')+'"><i>'+e+'</i><span>'+t+(k===1?' ('+primeras+'/'+retosTotal()+')':k===2?' ('+gemas+'/3)':'')+'</span>'+(m[k]&&!antes[k]?'<b>¡Nueva!</b>':'')+'</div>').join('')+'</div><div class="modal-actions"><button class="primary" id="nextLevel">'+(level<5?'Siguiente isla':'Ver mi colección')+'</button><button class="secondary" id="again">Jugar otra vez</button><button class="secondary" id="backMap">Volver al mapa</button></div>',()=>{
    $('nextLevel').onclick=()=>level<5?startLevel(level+1):show('collection');$('again').onclick=()=>startLevel(level);$('backMap').onclick=()=>{gameState='idle';show('map')}});
  speak(level===5?'¡Has devuelto la luz al Reino de las Estrellas!':'¡Enhorabuena, Vega! Has completado la isla.');
}

/* ---------- Movimiento ---------- */
const VEL=270,SALTO=620,DOBLE=510,GRAV=1500,MUELLE=960; // velocidades en unidades por segundo
const AGUANTE=.65,REGRESO=3.2;                  // segundos que aguanta un cristal y que tarda en volver
const COYOTE=.1,MEMORIA=.14;                    // margen para saltar tras el borde y antes de tocar suelo
const acercar=(v,meta,paso)=>v<meta?Math.min(meta,v+paso):Math.max(meta,v-paso);
const seHaRoto=t=>t.tipo==='fragil'&&mundoT-t.roto>AGUANTE&&mundoT-t.roto<REGRESO;
function moverMundo(dt){
  mundoT+=dt;const r=modo().ritmo,giro=2*Math.PI;
  for(const t of nivel.terreno)if(t.tipo==='movil'){
    const s=Math.sin(giro*mundoT*(r<1?r:1+(r-1)*.4)/t.seg),x=t.bx+t.ax*s,y=t.by+t.ay*s;
    if(player.sobre===t){player.x+=x-t.x;player.y=y}t.x=x;t.y=y;
  }
  for(const e of nivel.enemigos)if(!e.muerto){
    const f=mundoT*r*1.1+e.fase;
    if(e.vuela){e.y=e.by+Math.sin(f*1.5)*e.amp;e.dir=player.x>e.x?1:-1}
    else{const antes=e.x;e.x=e.bx+Math.sin(f)*e.rango*.5;e.dir=e.x>=antes?1:-1}
  }
}
// Modo tranquilo: ¿hay un hueco, un escalón o un peligro justo delante?
function convieneSaltar(p,dir){
  const g=nivel.portales[opened];if(g&&dir>0&&p.x+24>=g.x-35)return false; // ante un portal no hace falta
  const x=p.x+dir*24,apoyo=nivel.terreno.some(t=>!seHaRoto(t)&&x>=t.x-8&&x<=t.x+t.w+8&&t.y>=p.y-10&&t.y<p.y+70);
  const pared=nivel.terreno.some(t=>t.main&&x>t.x&&x<t.x+t.w&&t.y<p.y-10);
  const peligro=nivel.pinchos.some(s=>Math.abs(s.y-p.y)<12&&Math.abs(s.x-(p.x+dir*30))<s.w/2+10)||nivel.enemigos.some(e=>!e.muerto&&Math.abs(e.y-p.y)<40&&(e.x-p.x)*dir>0&&Math.abs(e.x-p.x)<75);
  return !apoyo||pared||peligro;
}
function saltar(p,v){p.vy=-v;p.grounded=false;p.sobre=null;p.aire=1;p.buf=0;p.sqv=3.4}
function moverNilo(dt){
  const p=player,luna=level===4,g=GRAV*(luna?.6:1);
  p.inv=Math.max(0,p.inv-dt);p.golpe=Math.max(0,p.golpe-dt);
  const dir=p.golpe>0?0:(input.right?1:0)-(input.left?1:0);
  // Acelera rápido, frena algo más suave y gira con fuerza; en el aire hay menos control.
  const gira=dir&&p.vx*dir<0,ritmo=p.grounded?(gira?3400:dir?1900:2300):(gira?2300:dir?1500:p.golpe?0:700);
  // Turbo: tras correr un rato sin parar, Nilo coge más velocidad.
  if(p.grounded&&(!dir||gira))p.corre=0;else if(p.grounded&&Math.abs(p.vx)>VEL*.96)p.corre+=dt;
  const antesT=p.turbo;p.turbo=p.corre>1.5;if(p.turbo&&!antesT){sound('turbo');polvo(p.x,p.y,8,dir)}
  const tope=VEL*(p.superT>0?1.2:p.turbo?1.16:1);p.vx=acercar(p.vx,dir*tope,ritmo*dt);
  if(dir){if(p.grounded&&gira&&Math.abs(p.vx)>150)polvo(p.x,p.y,2,-dir);p.dir=dir}
  p.aire=p.grounded?0:p.aire+dt;p.buf=Math.max(0,p.buf-dt);
  p.giroT=Math.max(0,p.giroT-dt);let pulsa=input.press;input.press=false;if(pulsa)p.buf=MEMORIA;
  // ¿Hay suelo justo debajo? Entonces la pulsación espera al aterrizaje en vez de gastar el giro.
  const abajo=(d,m=12)=>nivel.terreno.some(t=>!seHaRoto(t)&&p.x+m>t.x&&p.x-m<t.x+t.w&&t.y>=p.y-2&&t.y<p.y+d);
  if(saved.modo==='facil'&&!p.grounded&&p.vy>120&&dir&&!p.doble&&!abajo(260,26))pulsa=true;
  if(pulsa&&p.aire>=COYOTE&&!p.doble&&p.golpe<=0&&!(p.vy>0&&abajo(34))){
    p.doble=true;p.vy=-DOBLE;p.giroT=.46;p.buf=0;p.cortar=false;p.sqv=3;sound('giro');for(let i=0;i<10;i++)particles.push({x:p.x+(i%2?1:-1)*(8+Math.random()*26),y:p.y-20-Math.random()*50,vx:(Math.random()-.5)*120,vy:60+Math.random()*60,life:.45,max:.5,color:i%2?'#ffffff':'#ffd76a',r:3})
  }
  const solo=saved.modo==='facil'&&p.grounded&&dir&&convieneSaltar(p,dir);
  if((p.buf>0||solo)&&p.aire<COYOTE&&p.golpe<=0){saltar(p,SALTO);p.cortar=!solo;sound('jump');polvo(p.x,p.y,5)}
  // Soltar pronto el botón da un salto más corto.
  if(p.cortar&&!input.jump&&p.vy<-240){p.vy*=.5;p.cortar=false}
  if(p.vy>=0)p.cortar=false;
  const x0=p.x,y0=p.y,enSuelo=p.grounded;
  p.x=Math.max(32,p.x+p.vx*dt);
  // Gravedad más suave en lo alto del salto y más fuerte al caer.
  p.vy=Math.min(900,p.vy+g*(p.vy>0?1.25:Math.abs(p.vy)<70?.7:1)*dt);p.y+=p.vy*dt;
  p.grounded=false;const antes=p.sobre;p.sobre=null;
  for(const t of nivel.terreno){ // paredes: solo las del terreno firme
    if(!t.main||p.x+12<=t.x||p.x-12>=t.x+t.w||y0<=t.y+2)continue;
    if(p.vy>=0&&p.y-t.y<=12){p.y=t.y;continue} // pequeño bordillo
    if(p.y>t.y){p.x=x0<t.x+t.w/2?t.x-12.1:t.x+t.w+12.1;p.vx=0}
  }
  if(p.vy>=0){
    let pie=null;
    for(const t of nivel.terreno)if(!seHaRoto(t)&&p.x+12>t.x&&p.x-12<t.x+t.w&&y0<=t.y+3&&p.y>=t.y&&(!pie||t.y<pie.y))pie=t;
    if(pie){
      if(!enSuelo&&p.vy>260){p.sqv=-Math.min(4.5,p.vy/170);polvo(p.x,pie.y,4)}
      if(!enSuelo&&p.vy>640)sacudir(.35);
      p.y=pie.y;p.vy=0;p.grounded=true;p.sobre=pie;p.doble=false;if(!enSuelo)p.giroT=0;
      if(pie.tipo==='fragil'&&mundoT-pie.roto>REGRESO)pie.roto=mundoT;
      const m=nivel.muelles.find(m=>Math.abs(m.x-p.x)<(saved.modo==='facil'?72:26)&&Math.abs(m.y-p.y)<4);
      if(m){m.t=mundoT;saltar(p,MUELLE);sacudir(.4);p.cortar=false;p.sqv=6;sound('muelle');burst(m.x,m.y-30,8,'#ffd0c0')}
    }
  }
  if(antes&&!p.grounded&&p.vy>0&&p.aire===0)p.aire=dt;
  if(p.grounded){const paso=Math.floor(p.walk/Math.PI);p.walk+=dt*Math.abs(p.vx)*.062;if(Math.floor(p.walk/Math.PI)!==paso&&Math.abs(p.vx)>200)polvo(p.x-p.dir*8,p.y,1,p.dir)}
  // Muelle que estira y aplasta a Nilo, y giro suave al cambiar de lado.
  if((p.superT>0||p.turbo&&p.grounded)&&Math.random()<dt*60)particles.push({x:p.x-p.dir*16,y:p.y-15-Math.random()*60,vx:-p.vx*.2,vy:-15,life:.4,max:.45,color:p.superT>0?['#ff8fb8','#ffe27a','#8ffcff','#b6ff8a'][Math.floor(Math.random()*4)]:'#ffffff',r:p.superT>0?4:2.4});
  p.sqv+=(-p.sq*260-p.sqv*17)*dt;p.sq+=p.sqv*dt;
  p.giro=dir&&gira?.35:acercar(p.giro,1,dt*7);
}
function golpear(desde){
  const p=player;if(p.inv>0||p.superT>0||p.fiesta)return;
  const salva=p.escudo>0;if(salva){p.escudo=0;sound('burbuja');flotar(p.x,p.y-110,'¡El escudo te salva!');burst(p.x,p.y-45,22,'#7ff5e0')}
  p.inv=1.5;p.golpe=.28;p.vx=(p.x<desde?-1:1)*250;p.vy=-330;p.grounded=false;p.sobre=null;p.aire=1;p.cortar=false;
  p.giroT=0;p.corre=0;if(salva)return;
  sound('golpe');burst(p.x,p.y-40,12,'#ff8f9f');sacudir(1);destello('#ff5a6e',.35);congelar=.05;perderCorazon();
}
function perderCorazon(){
  if(!modo().corazones)return;corazones--;
  if(corazones<=0){corazones=modo().corazones;const pelea=jefeActivo(nivel.jefe);if(!pelea)score=Math.max(0,score-5);volver();calmarJefe();toast(pelea?'¡Casi! El rey se ha cansado un poco. ¡Otra vez!':'Vuelves al último portal (−5 ✦)',2400)}
  updateHUD();
}
function volver(){
  Object.assign(player,{x:checkpoint.x,y:checkpoint.y,vx:0,vy:0,grounded:true,sobre:null,inv:1.5,golpe:0,sq:0,sqv:0,doble:false,giroT:0,corre:0});burst(player.x,player.y-24,9,'#b7fff0');
}
// Modo tranquilo: vuelve al borde del hueco y, a la tercera caída, una burbuja lo lleva al otro lado.
let caidas=0;
function rescatar(){
  const firmes=nivel.terreno.filter(t=>t.main),atras=firmes.filter(t=>t.x<player.x).pop()||firmes[0],delante=firmes.find(t=>t.x>player.x),g=nivel.portales[opened];
  volver();calmarJefe();
  if(++caidas>=3&&delante){caidas=0;player.x=Math.min(delante.x+45,g?g.x-60:Infinity);player.y=delante.y;toast('¡Una burbuja te ayuda a cruzar! 🫧')}
  else{player.x=Math.max(checkpoint.x,atras.x+atras.w-110);player.y=player.x===checkpoint.x?checkpoint.y:atras.y;toast('¡Inténtalo otra vez!')}
}
/* ---------- Cajas y poderes ---------- */
const PODERES={
  est:['¡Lluvia de estrellas! +5',p=>{score+=5;for(let i=0;i<5;i++)setTimeout(()=>sound('star',i*2),i*70);latir('hudEstrellas')}],
  corazon:['¡Un corazón!',()=>{if(modo().corazones)corazones=Math.min(modo().corazones+1,corazones+1);else score+=5}],
  iman:['¡Imán de estrellas!',p=>{p.imanT=12}],
  escudo:['¡Escudo burbuja!',p=>{p.escudo=1}],
  super:['¡Súper Nilo!',p=>{p.superT=9;musica.rapida=1.28}]
};
function abrirCaja(c){
  const [txt,f]=PODERES[c.premio];c.rota=true;f(player);sound('caja');if(c.premio!=='est')sound('poder');congelar=.04;sacudir(.6);
  for(const k of['#ffd76a','#ffffff'])burst(c.x,c.y,18,k);flotar(c.x,c.y-34,txt,'grande');updateHUD();
}
let poderVisto='';
function pintarPoderes(){ // un círculo que se vacía mientras dura cada poder
  const p=player,l=[];if(p.superT>0)l.push(['super','★',p.superT/9]);if(p.imanT>0)l.push(['iman','🧲',p.imanT/12]);if(p.escudo>0)l.push(['escudo','🫧',1]);
  const k=l.map(x=>x[0]).join();if(k!==poderVisto){poderVisto=k;$('poderes').innerHTML=l.map(([n,e])=>'<span class="poder '+n+'"><b>'+e+'</b></span>').join('')}
  l.forEach((x,i)=>$('poderes').children[i].style.setProperty('--q',x[2]*360+'deg'));
}
function latir(id){const e=$(id);e.classList.remove('late');void e.offsetWidth;e.classList.add('late')}
function tocarCosas(){
  const p=player,cy=p.y-36,cerca=(o,dx,dy)=>Math.abs(p.x-o.x)<dx&&Math.abs(cy-o.y)<dy;
  if(p.imanT>0)for(const s of nivel.estrellas)if(!s.taken){const dx=p.x-s.x,dy=cy-s.y,d=Math.hypot(dx,dy);if(d<230&&d>1){const v=Math.min(1,.055+4/d);s.x+=dx*v;s.y+=dy*v}}
  for(const s of nivel.estrellas)if(!s.taken&&cerca(s,36,46)){
    s.taken=true;score++;combo=comboT>0?combo+1:1;comboT=1.5;mejorCombo=Math.max(mejorCombo,combo);sound('star',combo-1);burst(s.x,s.y,7,'#ffeb8a');
    if(combo%10===0){score+=3;sound('combo');flotar(p.x,p.y-120,'¡Combo ×'+combo+'! +3','grande');burst(p.x,p.y-60,24,'#ff9ede')}else if(combo>2)flotar(s.x,s.y-14,'×'+combo);
    updateHUD();latir('hudEstrellas');
  }
  for(const g of nivel.gemas)if(!g.cogida&&cerca(g,34,48)){g.cogida=true;gemas++;score+=3;sound('gema');for(const c of['#ff9ede','#ffffff'])burst(g.x,g.y,20,c);destello('#ff9ede',.3);updateHUD();latir('hudGemas');flotar(g.x,g.y-20,'¡Gema '+gemas+' de 3!','grande')}
  for(const k of nivel.llaves)if(!k.cogida&&cerca(k,36,48)){k.cogida=true;sound('llave');burst(k.x,k.y,22,'#ffd24d');destello('#ffd24d',.25);updateHUD();latir('keyChip');if(saved.modo!=='facil')flotar(k.x,k.y-20,'¡Tienes la llave!','grande')}
  // Cajas sorpresa: se rompen de un cabezazo o con el giro.
  for(const c of nivel.cajas)if(!c.rota&&Math.abs(p.x-c.x)<40){
    const cab=p.y-88,desdeAbajo=p.vy<-20&&cab<c.y+24&&cab>c.y-26,cercaC=p.y>c.y-22&&cab<c.y+24;
    if(desdeAbajo||cercaC&&(p.giroT>0||p.superT>0)||p.vy>60&&Math.abs(p.y-(c.y-20))<16){if(desdeAbajo)p.vy=70;else if(p.vy>60)saltar(p,430),p.doble=false;abrirCaja(c)}
  }
  for(const e of nivel.enemigos){
    if(e.muerto||Math.abs(p.x-e.x)>34||p.y<e.y-42||p.y-70>e.y)continue;
    const gira=p.giroT>0||p.superT>0;
    if(gira||p.vy>40&&p.y<e.y-8){
      e.muerto=mundoT;score+=2;congelar=.045;if(gira){e.lanzado=p.x<e.x?1:-1;if(!p.grounded&&p.vy>0)p.vy=-300}else{saltar(p,input.jump?560:430);p.doble=false}
      sound('pisar');sacudir(.5);burst(e.x,e.y-20,18,COLOR_BICHO[level][0]);flotar(e.x,e.y-50,'+2');updateHUD();latir('hudEstrellas');
    }else golpear(e.x);
  }
  for(const s of nivel.pinchos)if(Math.abs(p.x-s.x)<s.w/2+5&&p.y>s.y-17&&p.y<s.y+8){if(p.superT>0&&p.vy>=0){saltar(p,430);sound('pisar')}else golpear(s.x);break}
  if(p.y>ALTO+90){sound('golpe');if(modo().corazones>0){volver();perderCorazon()}else rescatar()}
}
function physics(dt){
  if(gameState!=='playing')return;
  const p=player;tiempo+=dt;
  if(tiempo>6||tiempo>3&&p.x>260)$('tutorial').classList.add('hidden');
  moverMundo(dt);moverNilo(dt);tocarCosas();actualizarJefe(dt);if(gameState!=='playing')return;
  comboT=Math.max(0,comboT-dt);p.imanT=Math.max(0,p.imanT-dt);if(p.superT>0){p.superT=Math.max(0,p.superT-dt);if(!p.superT)musica.rapida=1}
  const i=opened,g=nivel.portales[i];
  if(g&&p.x>=g.x-35){
    p.x=g.x-35;p.vx=Math.min(0,p.vx);
    if(saved.modo==='facil'||nivel.llaves[i].cogida){if(p.grounded||p.y>g.y-60)gateChallenge(i)}
    else if(tiempo-avisoLlave>2.5){avisoLlave=tiempo;toast('Falta la llave. ¡Búscala por arriba!',2200);sound('wrong')}
  }
  if(opened===nivel.portales.length&&p.x>=nivel.meta-27&&(!nivel.jefe||nivel.jefe.estado==='libre'))finishLevel();
  // La cámara se adelanta hacia donde mira Nilo y sube cuando él sube.
  let objetivo=p.x-W*.42+p.dir*Math.min(70,W*.08),lento=4.5;const jf=nivel.jefe;
  if(jf&&(jefeActivo(jf)||jf.estado==='vencido')){objetivo=(W>780?(jf.izq+jf.der)/2:p.x*.6+jf.x*.4)-W/2;lento=2.4}
  objetivo=clamp(objetivo,0,Math.max(0,nivel.meta+190-W));
  cam+=(objetivo-cam)*Math.min(1,dt*lento);camY+=(clamp(250-p.y,0,260)-camY)*Math.min(1,dt*4);
}
let relojVisto='';
function tick(t){
  requestAnimationFrame(tick); // primero: un error puntual no congela el juego
  const dt=Math.min(.1,Math.max(0,(t-last)/1000||.016));last=t;if(scene!=='game')return;
  if(gameState==='playing'||gameState==='question')sumarTiempo(dt);
  clock+=dt;
  // Cámara: entra desde lejos al empezar, se abre con el jefe y vuelve sola a su sitio.
  const zm=gameState==='complete'?.86:nivel.jefe&&jefeActivo(nivel.jefe)?1.1:player.superT>0||player.turbo?1.05:1;
  vista.zoom+=(zm-vista.zoom)*Math.min(1,dt*2.6);vista.temblor*=Math.exp(-dt*7);vista.destello=Math.max(0,vista.destello-dt*1.6);
  if(gameState==='playing'){
    if(dedos.size)leerDedos(); // un dedo que seguía apoyado al cerrar un reto
    // Al golpear algo, el juego se detiene un instante: da sensación de fuerza.
    if(congelar>0)congelar-=dt;else{const n=Math.max(1,Math.ceil(dt/.0125));for(let i=0;i<n&&congelar<=0;i++)physics(dt/n)}
    pintarPoderes();
    const r=reloj(tiempo);if(r!==relojVisto)$('timer').textContent=relojVisto=r;
    $('progreso').style.setProperty('--p',Math.min(100,player.x/nivel.meta*100)+'%');
  }
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);
  render(dt);
}
pantalla.ajustar();refreshHome();
requestAnimationFrame(tick);
