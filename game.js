'use strict';
const $=id=>document.getElementById(id);
const worlds=[
 {name:'Prado de las Letras',topic:'Letras y sonidos',symbol:'🌼',medal:'🌻',image:'prado',filter:'none',sky:'#77dce8',grass:['#b8f073','#429f60'],earth:['#a47c51','#633f36'],accent:'#ffcf52',desc:'Escucha y reconoce letras.'},
 {name:'Isla de los Números',topic:'Contar y comparar',symbol:'🍄',medal:'🍄',image:'prado',filter:'hue-rotate(25deg) saturate(1.09)',sky:'#89e0bd',grass:['#c9ef81','#65a444'],earth:['#c28560','#805145'],accent:'#ff9f70',desc:'Cuenta objetos y descubre números.'},
 {name:'Bosque de las Sílabas',topic:'Sílabas y palabras',symbol:'🦋',medal:'🦋',image:'prado',filter:'hue-rotate(325deg) saturate(1.12)',sky:'#a6e2ad',grass:['#9af0c5','#308b78'],earth:['#b0906d','#66514a'],accent:'#c9f8ff',desc:'Une sílabas y lee palabras.'},
 {name:'Cueva de los Cristales',topic:'Sumas y restas',symbol:'💎',medal:'💎',image:'luna',filter:'hue-rotate(8deg) saturate(1.1)',sky:'#9a93ec',grass:['#bbd2f9','#715abe'],earth:['#986bba','#504078'],accent:'#98faff',desc:'Resuelve operaciones sencillas.'},
 {name:'Islas de la Luna',topic:'Frases y comprensión',symbol:'🌙',medal:'🌙',image:'luna',filter:'none',sky:'#9c8bdf',grass:['#aef2f1','#5587ca'],earth:['#a17aba','#4c4a95'],accent:'#fbe281',desc:'Lee y entiende frases cortas.'},
 {name:'Palacio de las Estrellas',topic:'Dinero y repaso',symbol:'🏰',medal:'👑',image:'luna',filter:'hue-rotate(325deg) saturate(1.15)',sky:'#e2a8e7',grass:['#f3d9a1','#b77bb1'],earth:['#b985b0','#67486d'],accent:'#fce18d',desc:'Usa euros y repasa lo aprendido.'}
];
const STORE='vega-reino-estrellas-v1';
function emptySave(){return {unlocked:0,best:[0,0,0,0,0,0],completed:[false,false,false,false,false,false],attempts:Array.from({length:6},()=>({correct:0,total:0})),sound:true,assist:true,plays:0}}
let saved=emptySave();
try{const s=JSON.parse(localStorage.getItem(STORE)||'null');if(s&&Array.isArray(s.best)&&s.best.length===6&&Array.isArray(s.attempts)&&s.attempts.length===6){saved={...saved,...s};saved.unlocked=Math.min(5,Math.max(0,Number(saved.unlocked)||0))}}catch{}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{}}
const totalStars=()=>saved.best.reduce((a,b)=>a+b,0);
const completed=()=>saved.completed.filter(Boolean).length;
function refreshHome(){$('homeStars').textContent=totalStars();$('homeWorlds').textContent=completed()+'/6';$('soundHome').textContent=saved.sound?'♫':'♪̸';$('soundHome').setAttribute('aria-pressed',String(saved.sound))}
let scene='home';
function show(id){scene=id;for(const screen of document.querySelectorAll('.screen'))screen.classList.toggle('hidden',screen.id!==id);closeModal();clearInput();if(id==='home')refreshHome();if(id==='map')renderMap();if(id==='collection')renderCollection();if(id==='parents')renderParents();if(id==='game')resize()}
function renderMap(){
 $('mapCount').textContent='✦ '+totalStars();
 $('worldGrid').innerHTML=worlds.map((w,i)=>{const locked=i>saved.unlocked;return '<button class="world-card" '+(locked?'disabled aria-label="'+w.name+', bloqueado"':'aria-label="Jugar '+w.name+'"')+' data-world="'+i+'" style="--cover:url(assets/'+w.image+'.webp);--filter:'+w.filter+';--world:'+w.sky+'"><div class="world-image"><span class="world-tag">'+w.topic+'</span><span class="world-picture">'+w.symbol+'</span><span class="world-state">'+(locked?'🔒':saved.completed[i]?'★':'▶')+'</span></div><div class="world-text"><b>'+w.name+'</b><span>'+w.desc+'</span><span class="done">'+(saved.completed[i]?'✦ '+saved.best[i]+' estrellas':locked?'Completa la isla anterior':'¡Lista para jugar!')+'</span></div></button>'}).join('');
 $('worldGrid').querySelectorAll('button:not(:disabled)').forEach(b=>b.onclick=()=>startLevel(Number(b.dataset.world)));
}
function renderCollection(){
 $('collectionCount').textContent='✦ '+totalStars();
 $('treasureGrid').innerHTML=worlds.map((w,i)=>'<div class="treasure '+(!saved.completed[i]?'locked':'')+'"><div class="medal">'+(saved.completed[i]?w.medal:'✦')+'</div><strong>'+w.name+'</strong><small>'+(saved.completed[i]?'¡Conseguido! ✦ '+saved.best[i]+' estrellas':'Completa esta isla para conseguirlo')+'</small></div>').join('');
}
function renderParents(){
 const tries=saved.attempts.reduce((a,v)=>a+v.total,0),right=saved.attempts.reduce((a,v)=>a+v.correct,0);
 $('parentPanel').innerHTML='<div class="parent-card"><h3>Resumen de la aventura</h3><div class="parent-stats"><div><b>'+completed()+'/6</b>Islas completadas</div><div><b>'+totalStars()+'</b>Estrellas</div><div><b>'+(tries?Math.round(right/tries*100)+'%':'—')+'</b>Aciertos</div></div><p>El progreso se guarda de forma local en este navegador. No hay cuentas, publicidad ni compras.</p></div><div class="parent-card"><h3>Aprendizaje por habilidades</h3>'+worlds.map((w,i)=>'<div class="skill-row"><span>'+w.topic+'</span><b>'+(saved.attempts[i].total?saved.attempts[i].correct+' / '+saved.attempts[i].total+' respuestas':'Aún sin practicar')+'</b></div>').join('')+'</div><div class="parent-card"><h3>Cómo acompañar a Vega</h3><p>Ideal para sesiones breves y tranquilas. Anímala a intentar leer la pregunta antes de escucharla. Si falla, puede volver a probar con una pista; no pierde estrellas ni tiene límite de tiempo.</p><p><b>En móvil:</b> gira el dispositivo si quieres ver más mundo. En ordenador puedes usar las flechas o A/D y la barra espaciadora.</p><p><b>Ayuda de plataformas:</b> si está activada, Nilo salta automáticamente justo antes de los huecos grandes. Así Vega puede centrarse en aprender.</p><button class="secondary" id="assistToggle">Ayuda de saltos: '+(saved.assist?'activada':'desactivada')+'</button> <button class="secondary" id="resetProgress">Reiniciar progreso</button></div>';
 $('assistToggle').onclick=()=>{saved.assist=!saved.assist;persist();renderParents()};
 $('resetProgress').onclick=()=>openModal('<h2 id="modalTitle">¿Empezar de nuevo?</h2><p>Se borrarán las estrellas y las islas desbloqueadas de este dispositivo.</p><div class="modal-actions"><button class="primary" id="confirmReset">Reiniciar</button><button class="secondary" id="cancelReset">Cancelar</button></div>',()=>{$('confirmReset').onclick=()=>{saved=emptySave();persist();closeModal();renderParents()};$('cancelReset').onclick=closeModal;});
}
$('play').onclick=()=>{sound('click');show('map')};$('homeCollection').onclick=()=>show('collection');$('homeParents').onclick=()=>show('parents');
document.querySelectorAll('[data-back]').forEach(x=>x.onclick=()=>show(x.dataset.back));
$('soundHome').onclick=()=>{saved.sound=!saved.sound;persist();refreshHome();if(!saved.sound)stopSpeech();else sound('click')};
$('heroHome').onerror=()=>{const f=document.createElement('span');f.className='fallback-art';f.textContent='🦊';$('heroHome').replaceWith(f)};
refreshHome();
// Original short musical cues. No external audio required.
let audio;
function sound(kind){if(!saved.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const seq={click:[550],jump:[330,580],star:[760,980],correct:[523,659,784,1047],wrong:[330,295],gate:[440,660,880],win:[523,659,784,1047,1318]}[kind]||[450];seq.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.075;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.18)})}catch{}}
function stopSpeech(){try{window.speechSynthesis?.cancel()}catch{}}
function speak(str){if(!saved.sound||!('speechSynthesis' in window))return;try{stopSpeech();const u=new SpeechSynthesisUtterance(str);u.lang='es-ES';u.rate=.81;u.pitch=1.08;const voices=window.speechSynthesis.getVoices();const v=voices.find(v=>v.lang==='es-ES')||voices.find(v=>v.lang.startsWith('es'));if(v)u.voice=v;window.speechSynthesis.speak(u)}catch{}}
function openModal(html,bind){$('modalCard').innerHTML=html;$('modal').classList.remove('hidden');clearInput();if(bind)bind()}
function closeModal(){stopSpeech();$('modal').classList.add('hidden');$('modalCard').innerHTML=''}
function toast(text){$('toast').textContent=text;$('toast').classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.add('hidden'),1800)}
// Learning challenges. Question alternatives are reshuffled each play.
const Q=(prompt,visual,answer,options,help,extra={})=>({prompt,visual,answer,options,help,...extra});
const letters=[
 Q('¿Con qué letra empieza SOL?','☀️','S',['S','M','L','P'],'Escucha: ssssol. Suena como la S.',{say:'¿Con qué letra empieza sol?'}),
 Q('¿Con qué letra empieza MESA?','🪑','M',['T','M','S','P'],'Mmmesa. La M suena al juntar los labios.',{say:'¿Con qué letra empieza mesa?'}),
 Q('¿Con qué letra empieza PATO?','🦆','P',['L','P','M','S'],'P de pato, como papá.',{say:'¿Con qué letra empieza pato?'}),
 Q('¿Con qué letra empieza LUNA?','🌙','L',['M','S','L','N'],'Llluna. Empieza por el sonido ele.',{say:'¿Con qué letra empieza luna?'}),
 Q('¿Qué letra falta?','S _ L','O',['A','O','E','U'],'Lee despacio: S O L.',{say:'¿Qué letra falta para escribir sol?'}),
 Q('¿Qué letra falta?','P _ N','A',['U','A','I','O'],'Se come y se llama PAN.',{say:'¿Qué letra falta para escribir pan?'}),
 Q('¿Con qué letra empieza RANA?','🐸','R',['P','R','M','S'],'Rrrana. ¡Escucha el sonido de la R!',{say:'¿Con qué letra empieza rana?'}),
 Q('¿Con qué letra empieza CASA?','🏠','C',['C','L','P','S'],'C de casa, como cama.',{say:'¿Con qué letra empieza casa?'}),
 Q('¿Con qué letra empieza FOCA?','🦭','F',['R','F','S','L'],'Fffoca, como flor.',{say:'¿Con qué letra empieza foca?'}),
 Q('¿Qué letra falta?','L _ N A','U',['U','O','I','E'],'Se ve en el cielo de noche: LUNA.',{say:'¿Qué letra falta para escribir luna?'})
];
const syllables=[
 Q('Une las sílabas y elige la palabra.','MA + NO','MANO',['MANO','MONA','MESA','LUNA'],'MA… NO. Leemos despacito y luego juntamos.',{say:'Une las sílabas y elige la palabra.',word:true}),
 Q('Une las sílabas.','PA + TO','PATO',['PATA','PATO','PALO','GATO'],'PA, TO. Ahora las dos juntas.',{word:true}),
 Q('¿Qué palabra lees?','🌙','LUNA',['LANA','LUNA','LUPA','LIMA'],'LU-NA. La imagen está en el cielo por la noche.',{say:'Lee y elige la palabra que nombra el dibujo.'}),
 Q('¿Qué palabra nombra el dibujo?','🐱','GATO',['GOTA','PATO','GATO','GATA'],'GA-TO. El animal hace miau.'),
 Q('¿Qué palabra nombra el dibujo?','🐭','RATÓN',['RATÓN','RANA','RAMÓN','RATITA'],'RA-TÓN. Es un pequeño animal con cola.'),
 Q('¿Qué sílaba falta?','__ SA','CA',['PA','CA','MA','LA'],'CA-SA es el lugar donde vivimos.',{say:'¿Qué sílaba falta para escribir casa?',word:true}),
 Q('Completa la palabra.','PE __','LO',['TO','SO','LO','PA'],'PE-LO. Lo tenemos en la cabeza.',{say:'Completa la palabra pelo.',word:true}),
 Q('¿Qué palabra nombra el dibujo?','🍅','TOMATE',['TOMATE','PATATA','MONTE','MATE'],'TO-MA-TE. Es rojo y lo usamos en ensaladas.'),
 Q('¿Cuántas sílabas tiene la palabra?','MARIPOSA','4',['2','3','4','5'],'Da una palmada por cada sílaba: MA-RI-PO-SA.',{word:true,say:'¿Cuántas sílabas tiene la palabra mariposa?'}),
 Q('¿Qué palabra nombra el dibujo?','🐘','ELEFANTE',['ELEFANTE','ENANO','GIGANTE','ESTRELLA'],'E-LE-FAN-TE. Tiene una trompa larga.')
];
const sentences=[
 Q('Lee la frase y elige el dibujo.','EL GATO DUERME.','🐱💤',['🐶💤','🐱💤','🐱🍽️','🐟💤'],'Busca primero GATO y después DUERME.',{word:true,say:'Lee la frase y elige el dibujo.'}),
 Q('Lee y responde: ¿quién?','Lola salta en el parque.','LOLA',['LOLA','NILO','PEPE','VEGA'],'Mira el nombre que aparece al principio.',{word:true,say:'Lee y responde: ¿quién salta?'}),
 Q('Lee y responde: ¿qué come?','Nilo come una manzana.','🍎',['🍌','🍎','🍐','🍓'],'Lee las dos últimas palabras.',{word:true,say:'Lee y responde: ¿qué come Nilo?'}),
 Q('Elige el dibujo que corresponde.','LA LUNA BRILLA.','🌙',['☀️','🌙','🌧️','🌈'],'La primera palabra importante es LUNA.',{word:true,say:'Lee y elige el dibujo.'}),
 Q('Completa la frase.','El pez vive en el ___.','AGUA',['ÁRBOL','AGUA','CIELO','BOSQUE'],'Los peces nadan. ¿Dónde pueden nadar?',{word:true,say:'Completa la frase.'}),
 Q('¿Qué tiene Eva?','Eva tiene dos globos.','🎈🎈',['🎈','🎈🎈','🎈🎈🎈','🐱'],'Lee el número DOS y la palabra GLOBOS.',{word:true,say:'Lee y responde: ¿qué tiene Eva?'}),
 Q('¿Qué hace el perro?','El perro corre.','CORRE',['DUERME','COME','CORRE','BEBE'],'Busca la palabra que indica lo que hace.',{word:true,say:'Lee y responde: ¿Qué hace el perro?'}),
 Q('¿Dónde está el oso?','El oso está en la cueva.','CUEVA',['CASA','LAGO','CUEVA','PATIO'],'Mira las dos palabras del final.',{word:true,say:'Lee y responde: ¿Dónde está el oso?'}),
 Q('Lee y elige el dibujo.','Vega tiene un libro.','📕',['🧸','⚽','📕','🎸'],'Lee LIBRO, el objeto que sirve para leer.',{word:true,say:'Lee la frase y elige el dibujo.'}),
 Q('Completa la frase.','Para dormir usamos la ___.','CAMA',['MESA','CAMA','SILLA','PUERTA'],'¿En qué mueble te acuestas por la noche?',{word:true,say:'Completa la frase.'})
];
const rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
function shuffle(list){const arr=[...list];for(let i=arr.length-1;i>0;i--){const j=rand(0,i);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function numberOptions(a,min=0,max=20){let arr=[String(a)],cs=shuffle([a-1,a+1,a-2,a+2,a-3,a+3,a-4,a+4]).filter(n=>n>=min&&n<=max);for(const n of cs)if(arr.length<4&&!arr.includes(String(n)))arr.push(String(n));for(let n=min;arr.length<4;n++)if(!arr.includes(String(n)))arr.push(String(n));return arr}
function numbers(which){let a=rand(2,9),b=rand(1,9);if(a===b)b=b===9?8:b+1;const things=['🍓','⭐','🐚','🍎','🌼','🐟'];const icon=things[rand(0,things.length-1)];
 if(which===0)return Q('¿Cuántos hay?',Array(a).fill(icon).join(' '),String(a),numberOptions(a,0,12),'Señala y cuenta de uno en uno.',{count:true,say:'¿Cuántos objetos hay? Cuenta uno a uno.'});
 if(which===1){const larger=Math.max(a,b);return Q('¿Qué número es mayor?',a+'  o  '+b,String(larger),[String(a),String(b)],'Cuenta hacia adelante. El último número es el mayor.',{say:'¿Qué número es mayor, '+a+' o '+b+'?'})}
 const n=rand(3,12);return Q('¿Qué número falta?',(n-1)+'  ·  ?  ·  '+(n+1),String(n),numberOptions(n,0,15),'Cuenta desde '+(n-1)+' de uno en uno.',{say:'¿Qué número falta después del '+(n-1)+'?'});
}
function maths(which){let a=rand(1,7),b=rand(1,5);if(which===0){const sum=a+b;return Q('¿Cuánto suman?',a+' + '+b+' = ?',String(sum),numberOptions(sum,0,15),'Empieza en '+a+' y cuenta '+b+' más.',{say:'¿Cuánto es '+a+' más '+b+'?'})}if(which===1){a=rand(4,12);b=rand(1,a-1);const diff=a-b;return Q('¿Cuánto queda?',a+' − '+b+' = ?',String(diff),numberOptions(diff,0,12),'Tienes '+a+'. Quita '+b+' y cuenta los que quedan.',{say:'¿Cuánto es '+a+' menos '+b+'?'})}
 a=rand(2,5);b=rand(1,4);return Q('Nilo recoge estas estrellas. ¿Cuántas tiene en total?',Array(a).fill('⭐').join(' ')+' + '+Array(b).fill('⭐').join(' '),String(a+b),numberOptions(a+b,0,12),'Cuenta todas las estrellas, de izquierda a derecha.',{count:true,say:'Nilo recoge estas estrellas. ¿Cuántas tiene en total?'});
}
function euros(which){if(which===0){const n=rand(2,5);return Q('Cada moneda vale 1 €. ¿Cuánto dinero hay?',Array(n).fill('1€').join('  ·  '),n+' €',numberOptions(n,0,10).map(x=>x+' €'),'Cuenta las monedas de un euro.',{say:'Cada moneda vale un euro. ¿Cuánto dinero hay?'})}
 if(which===1){let a=rand(2,4),b=rand(1,a-1);let pay=5+b;return Q('El juguete cuesta '+a+' €. Pagas con 5 €. ¿Cuánto te devuelven?','5 € − '+a+' €',5-a+' €',numberOptions(5-a,0,7).map(x=>x+' €'),'Cuenta desde el precio hasta 5 euros.',{say:'El juguete cuesta '+a+' euros. Pagas con cinco euros. ¿Cuánto te devuelven?'})}
 let a=rand(2,6);return Q('¿Con cuánto pagas exactamente?', '🧸 '+a+' €',a+' €',numberOptions(a,0,10).map(x=>x+' €'),'Elige la cantidad que pone en el precio.',{say:'El peluche cuesta '+a+' euros. ¿Con cuánto pagas exactamente?'});
}
function makeQuestions(l){let qs;if(l===0)qs=shuffle(letters).slice(0,3);else if(l===1)qs=shuffle([0,1,2]).map(numbers);else if(l===2)qs=shuffle(syllables).slice(0,3);else if(l===3)qs=shuffle([0,1,2]).map(maths);else if(l===4)qs=shuffle(sentences).slice(0,3);else qs=shuffle([euros(0),euros(rand(1,2)),rand(0,1)?shuffle(syllables)[0]:maths(rand(0,1))]);return qs.map(q=>({...q,options:shuffle(q.options)}))}
let level=0,questions=[],terrain=[],gates=[],stars=[],particles=[],gameState='idle',score=0,opened=0,player,cam=0,clock=0,checkpoint={x:100,y:355},last=0,elapsed=0,goalX=3000;
const input={left:false,right:false,jump:false};
function clearInput(){input.left=input.right=input.jump=false;document.querySelectorAll('.control').forEach(b=>b.classList.remove('pressed'))}
function bindControl(id,prop){let b=$(id);const down=e=>{e.preventDefault();if(scene!=='game'||gameState!=='playing')return;b.setPointerCapture?.(e.pointerId);input[prop]=true;b.classList.add('pressed')},up=e=>{e.preventDefault();input[prop]=false;b.classList.remove('pressed')};b.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,up));b.addEventListener('contextmenu',e=>e.preventDefault())}
bindControl('left','left');bindControl('right','right');bindControl('jump','jump');
window.addEventListener('keydown',e=>{if(scene!=='game')return;const key=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup',' ','a','d','w'].includes(key))e.preventDefault();if(gameState==='playing'){if(['a','arrowleft'].includes(key))input.left=true;if(['d','arrowright'].includes(key))input.right=true;if(['w','arrowup',' '].includes(key))input.jump=true}if(key==='escape'&&gameState==='playing')pauseGame()});
window.addEventListener('keyup',e=>{const key=e.key.toLowerCase();if(['a','arrowleft'].includes(key))input.left=false;if(['d','arrowright'].includes(key))input.right=false;if(['w','arrowup',' '].includes(key))input.jump=false});
window.addEventListener('blur',clearInput);
function platform(x,w,y,main=true){return{x,w,y,main}}
function initTerrain(){
 const offsets=[[0,-16,12,-10],[0,-25,0,-18],[0,6,-14,8],[0,-34,-10,-25],[0,-14,-32,-12],[0,-22,-12,-30]][level];
 terrain=[platform(-150,910,355+offsets[0]),platform(830,690,355+offsets[1]),platform(1590,640,355+offsets[2]),platform(2300,880,355+offsets[3])];
 terrain.push(platform(220,170,terrain[0].y-86,false),platform(1010,163,terrain[1].y-84,false),platform(1710,185,terrain[2].y-82,false),platform(2480,190,terrain[3].y-88,false));
 gates=[{x:625,y:terrain[0].y,open:false},{x:1375,y:terrain[1].y,open:false},{x:2080,y:terrain[2].y,open:false}];
 stars=[];for(const p of terrain){const ns=p.main?7:3;for(let i=0;i<ns;i++){const x=p.x+(p.main?125:31)+(p.w-(p.main?235:62))*i/(ns-1);if(x>110&&x<goalX&&gates.every(g=>Math.abs(g.x-x)>40))stars.push({x,y:p.y-(p.main?48:26),taken:false,phase:Math.random()*6.28})}}
 const g1=terrain[0],g2=terrain[1],g3=terrain[2];[[790,Math.min(g1.y,g2.y)-66],[1555,Math.min(g2.y,g3.y)-65],[2265,Math.min(g3.y,terrain[3].y)-72]].forEach(([x,y])=>stars.push({x,y,taken:false,phase:0}));
}
function startLevel(i){if(i>saved.unlocked)return;level=i;questions=makeQuestions(i);initTerrain();particles=[];score=0;opened=0;elapsed=0;cam=0;clock=0;player={x:105,y:terrain[0].y,vx:0,vy:0,grounded:true,dir:1,jumpLatch:false,walk:0};checkpoint={x:105,y:terrain[0].y};$('levelName').textContent=worlds[level].name;$('tutorial').style.opacity=1;$('tutorial').style.display='flex';updateHUD();show('game');gameState='playing';sound('click');if(i===0)speak('¡Hola Vega! Recoge estrellas, salta y cruza los portales.');}
function updateHUD(){$('score').textContent=score;$('gatesScore').textContent=opened+'/3';$('progressBar').style.width=Math.min(100,player?Math.round(player.x/goalX*100):0)+'%'}
function pauseGame(){if(gameState!=='playing')return;gameState='paused';openModal('<div class="reward-art">🌟</div><h2 id="modalTitle">Un pequeño descanso</h2><p>Tu aventura te espera.</p><div class="modal-actions"><button class="primary" id="resume">Seguir jugando</button><button class="secondary" id="soundToggle">Sonido: '+(saved.sound?'activado':'desactivado')+'</button><button class="secondary" id="exitLevel">Volver a las islas</button></div>',()=>{$('resume').onclick=()=>{closeModal();gameState='playing'};$('soundToggle').onclick=()=>{saved.sound=!saved.sound;persist();$('soundToggle').textContent='Sonido: '+(saved.sound?'activado':'desactivado');if(!saved.sound)stopSpeech();else sound('click')};$('exitLevel').onclick=()=>{gameState='idle';show('map')}})}
$('pause').onclick=pauseGame;
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let questionResolved=false;
function gateChallenge(idx){gameState='question';questionResolved=false;clearInput();player.vx=0;sound('gate');const q=questions[idx],topic=worlds[level].topic;
 const visual=q.count?q.visual.split(' ').map(v=>'<span class="emoji">'+escapeHtml(v)+'</span>').join(''):escapeHtml(q.visual);
 openModal('<div class="modal-head"><span class="lesson-tag">◆ '+escapeHtml(topic)+'</span><span class="lesson-count">Reto '+(idx+1)+' de 3</span></div><h2 id="modalTitle">'+escapeHtml(q.prompt)+'</h2><div class="big-visual '+(q.word?'word':'')+'" style="'+(q.visual.length>24&&!q.count?'font-size:clamp(1.28rem,4vw,2.1rem);':'')+'">'+visual+'</div><button class="speak" id="speakQuestion" aria-label="Escuchar la pregunta">🔊 Escuchar</button><div class="answer-grid">'+q.options.map((o,i)=>'<button class="answer '+(o.length>9?'long':'')+'" data-answer="'+i+'">'+escapeHtml(o)+'</button>').join('')+'</div><div class="question-feedback" id="feedback" aria-live="polite">Elige una respuesta.</div><button class="primary continue hidden" id="continueGame">¡Genial! Seguir jugando</button>',()=>{
  $('speakQuestion').onclick=()=>{if(!saved.sound){saved.sound=true;persist()}speak(q.say||q.prompt)};
  $('modalCard').querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answerQuestion(idx,Number(b.dataset.answer),b));
  $('continueGame').onclick=()=>{if(!questionResolved)return;closeModal();gates[idx].open=true;opened++;score+=5;checkpoint={x:gates[idx].x+52,y:gates[idx].y};player.x=Math.max(player.x,gates[idx].x+38);player.y=gates[idx].y;player.vy=0;player.grounded=true;burst(gates[idx].x,gates[idx].y-55,22,worlds[level].accent);gameState='playing';updateHUD();toast('+5 estrellas por aprender ✦')};
 });
 speak(q.say||q.prompt);
}
function answerQuestion(idx,index,button){
 if(questionResolved||button.disabled)return;
 const q=questions[idx],stats=saved.attempts[level];stats.total++;
 if(q.options[index]===q.answer){questionResolved=true;stats.correct++;button.classList.add('correct');$('modalCard').querySelectorAll('.answer').forEach(b=>b.disabled=true);$('feedback').className='question-feedback good';$('feedback').textContent='¡Muy bien, Vega! Has abierto el portal.';$('continueGame').classList.remove('hidden');sound('correct');speak('¡Muy bien, Vega!');}
 else{button.classList.add('wrong');button.disabled=true;$('feedback').className='question-feedback hint';$('feedback').textContent='💡 '+q.help;sound('wrong');speak(q.help)}
 persist();
}
function finishLevel(){if(gameState!=='playing')return;gameState='complete';saved.plays++;saved.best[level]=Math.max(saved.best[level],score);saved.completed[level]=true;if(level<5)saved.unlocked=Math.max(saved.unlocked,level+1);persist();sound('win');speak(level===5?'¡Has devuelto la luz al Reino de las Estrellas!':'¡Enhorabuena, Vega! Has completado la isla.');burst(player.x,player.y-40,55,'#ffee83');
 openModal('<div class="reward-art">'+worlds[level].medal+'</div><span class="lesson-tag">ISLA COMPLETADA</span><h2 id="modalTitle">'+(level===5?'¡El Reino vuelve a brillar!':'¡Lo has conseguido, Vega!')+'</h2><p>'+ (level===5?'Has iluminado las seis islas. Puedes volver a jugar para seguir aprendiendo.':'Has devuelto la luz a '+worlds[level].name+'.')+'</p><div class="reward-stats"><div><b>✦ '+score+'</b>Estrellas ganadas</div><div><b>◆ 3/3</b>Retos superados</div></div><div class="modal-actions"><button class="primary" id="nextLevel">'+(level<5?'Siguiente isla':'Ver mi colección')+'</button><button class="secondary" id="backMap">Volver al mapa</button></div>',()=>{$('nextLevel').onclick=()=>level<5?startLevel(level+1):show('collection');$('backMap').onclick=()=>{gameState='idle';show('map')}});
}
// Canvas world: original artwork, layered terrain, bouncing collectibles and particles.
const canvas=$('worldCanvas'),ctx=canvas.getContext('2d',{alpha:false});
let W=960,H=540,dpr=1,scale=1;
const img=(src)=>{const a=new Image();a.src='assets/'+src+'.webp';return a};
const art={prado:img('prado'),luna:img('luna'),nilo:img('nilo')};
function resize(){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(b.width*dpr);canvas.height=Math.round(b.height*dpr);scale=b.height/H;W=b.width/scale;if(player)cam=Math.max(0,Math.min(goalX+130-W,player.x-W*.36))}
window.addEventListener('resize',resize);
function rnd(seed){const n=Math.sin(seed*127.1+31.7)*43758.5453;return n-Math.floor(n)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function grad(x1,y1,x2,y2,stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(([p,c])=>g.addColorStop(p,c));return g}
function starPath(x,y,r,inner=.46,rot=-Math.PI/2){ctx.beginPath();for(let i=0;i<10;i++){let a=rot+i*Math.PI/5,k=i%2?r*inner:r;let px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
function drawStar(x,y,r,phase,ghost=false){const pulse=.86+Math.sin(phase)*.12;ctx.save();ctx.translate(x,y);ctx.scale(pulse,1);ctx.shadowColor='#fff6a3';ctx.shadowBlur=ghost?0:12;starPath(0,1.8,r);ctx.fillStyle='#b9812d';ctx.fill();ctx.shadowBlur=0;starPath(0,-1,r);ctx.fillStyle=grad(0,-r,0,r,[[0,'#fffdbd'],[.5,'#ffde57'],[1,'#ff9b30']]);ctx.fill();ctx.strokeStyle='#fff7c0';ctx.lineWidth=1.6;ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*.68);ctx.lineTo(r*.16,-r*.16);ctx.lineTo(-r*.36,-r*.03);ctx.closePath();ctx.fillStyle='#fffde6aa';ctx.fill();ctx.restore()}
function drawBg(w){
 ctx.fillStyle=w.sky;ctx.fillRect(0,0,W,H);
 const im=art[w.image];if(im.complete&&im.naturalWidth){
  const ih=H*1.03,iw=im.naturalWidth*ih/im.naturalHeight,viewWidth=Math.max(W+60,iw),viewHeight=Math.max(ih,viewWidth*im.naturalHeight/im.naturalWidth);
  const x = viewWidth>W ? -(viewWidth-W)*clamp(.17+cam/goalX*.62,0,1):0;
  ctx.save();ctx.filter=w.filter==='none'?'none':w.filter;ctx.drawImage(im,x,(H-viewHeight)*.37,viewWidth,viewHeight);ctx.restore();
 }else{
  ctx.fillStyle=grad(0,0,0,H,[[0,w.sky],[.7,'#c9efeb'],[1,'#297b92']]);ctx.fillRect(0,0,W,H);
  for(let l=0;l<3;l++){ctx.fillStyle=['#7bcecd','#4cb4bb','#3e958a'][l];ctx.beginPath();ctx.moveTo(0,H);for(let x=-70;x<W+70;x+=40){const y=205+l*40+Math.sin((x+cam*(.06+l*.04))/115+l)*40+Math.sin((x+cam*.05)/47)*16;ctx.lineTo(x,y)}ctx.lineTo(W,H);ctx.closePath();ctx.fill()}
 }
 ctx.fillStyle=grad(0,0,0,H,[[0,'#081d4024'],[.3,'#ffffff00'],[.62,'#f1ffff00'],[1,'#163d5a82']]);ctx.fillRect(0,0,W,H);
 // Floating dust adds depth without hiding game objects.
 for(let i=0;i<26;i++){let x=((rnd(i+100)*W+clock*(6+i%4)-cam*.06)%W+W)%W;let y=80+rnd(i*3+44)*(H-120)+Math.sin(clock*.7+i)*8;let a=.18+.24*(1+Math.sin(clock*1.5+i))/2;ctx.fillStyle='rgba(255,255,225,'+a+')';ctx.beginPath();ctx.arc(x,y,1+rnd(i)*2,0,Math.PI*2);ctx.fill()}
}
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
 if(p.main){for(let j=0;j<Math.floor(ww/105);j++){let xx=x+30+j*105+rnd(j+p.x)*31;if(gates.some(g=>Math.abs(g.x-xx)<76)||Math.abs(xx-goalX)<110)continue;drawPlant(xx,y-11,j+p.x,w)}}
 ctx.restore();
}
function drawPlant(x,y,seed,w){
 const c=level>=3?'#d0baff':w.grass[0],h=10+rnd(seed)*9;
 ctx.save();ctx.translate(x,y);ctx.strokeStyle=level>=3?'#8681c9':'#377c4d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,3);ctx.quadraticCurveTo(-3,-8,0,-h);ctx.stroke();
 for(const dir of [-1,1]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-5);ctx.quadraticCurveTo(dir*15,-14,dir*10,-3);ctx.quadraticCurveTo(dir*5,1,0,-5);ctx.fill()}
 const flower=rnd(seed+50)>.40;if(flower){const col=['#ffd16a','#ffaabd','#ffefcf','#a6f6fe'][Math.floor(rnd(seed+3)*4)];ctx.translate(0,-h);ctx.fillStyle=col;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;ctx.beginPath();ctx.ellipse(Math.cos(a)*3.2,Math.sin(a)*3.2,3.8,3.8,0,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#ed953f';ctx.beginPath();ctx.arc(0,0,2.4,0,Math.PI*2);ctx.fill()}
 ctx.restore()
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
 const y=terrain[3].y,x=goalX;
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
function drawPlayer(){
 const p=player;if(!p)return;const x=p.x,y=p.y;
 // Cast soft contact shadow and use a fully illustrated sprite, gently animated.
 let pl=terrain.filter(t=>x>=t.x&&x<=t.x+t.w&&t.y>=y-2).sort((a,b)=>a.y-b.y)[0];if(pl){const dist=Math.max(0,pl.y-y);ctx.fillStyle='rgba(18,45,46,'+(.28-clamp(dist/400,0,.24))+')';ctx.beginPath();ctx.ellipse(x,pl.y-6,19+dist*.045,5+dist*.012,0,0,Math.PI*2);ctx.fill()}
 const bob=p.grounded?Math.sin(p.walk*1.65)*Math.min(3,Math.abs(p.vx)/60):-1;
 const lean=clamp(p.vx/1900,-.17,.17);
 ctx.save();ctx.translate(x,y+bob);ctx.rotate(lean);ctx.scale(p.dir,1);
 const im=art.nilo;
 // Sprite is isolated on transparency; draw full silhouette around feet.
 if(im.complete&&im.naturalWidth){
  let h=89,w=h*im.naturalWidth/im.naturalHeight;ctx.shadowColor='#17324a78';ctx.shadowBlur=3;ctx.drawImage(im,-w*.49,-h+6,w,h);
 }else{
  ctx.fillStyle='#ee8d45';ctx.beginPath();ctx.ellipse(-10,-36,25,30,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f7b063';ctx.beginPath();ctx.arc(12,-52,25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#854326';ctx.beginPath();ctx.arc(26,-55,3,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(0,-75,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#52d4c8';rounded(-16,-26,34,10,5);ctx.fill();
 }
 ctx.restore();
}
function burst(x,y,n,color){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,spd=40+Math.random()*160;particles.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-30,life:.5+Math.random()*.55,max:1.04,color,r:1.8+Math.random()*4})}}
function drawParticles(){for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
function physics(dt){
 const p=player;
 if(gameState!=='playing')return;
 elapsed+=dt;
 if(elapsed>5||p.x>220){$('tutorial').style.opacity=0;$('tutorial').style.display=elapsed>7?'none':'flex'}
 let dir=(input.right?1:0)-(input.left?1:0);let target=dir*255;
 p.vx+=(target-p.vx)*Math.min(1,dt*11);if(Math.abs(p.vx)<.05)p.vx=0;if(dir)p.dir=dir;
 const standing=terrain.find(t=>t.main&&p.x>=t.x&&p.x<=t.x+t.w&&Math.abs(p.y-t.y)<3);
 const hop=Boolean(saved.assist&&standing&&p.grounded&&((dir>0&&standing.x+standing.w<goalX+100&&standing.x+standing.w-p.x<19)||(dir<0&&standing.x>0&&p.x-standing.x<19)));
 if((hop||input.jump&&!p.jumpLatch)&&p.grounded){p.vy=-555;p.grounded=false;p.jumpLatch=true;sound('jump');burst(p.x,p.y-4,5,'#e1fbd5')}
 if(!input.jump)p.jumpLatch=false;
 const oldY=p.y;
 p.x=Math.max(32,p.x+p.vx*dt);p.vy+=1250*dt;p.y+=p.vy*dt;p.grounded=false;
 if(p.vy>=0){const hits=terrain.filter(t=>p.x+12>=t.x&&p.x-12<=t.x+t.w&&oldY<=t.y+2&&p.y>=t.y).sort((a,b)=>a.y-b.y);if(hits.length){p.y=hits[0].y;p.vy=0;p.grounded=true}}
 if(p.grounded&&Math.abs(p.vx)>15)p.walk+=dt*Math.abs(p.vx)*.10;
 if(p.y>H+70){p.x=checkpoint.x;p.y=checkpoint.y;p.vx=p.vy=0;p.grounded=true;clearInput();toast('¡Inténtalo otra vez!');burst(p.x,p.y-24,9,'#b7fff0')}
 for(const star of stars){if(!star.taken&&Math.abs(p.x-star.x)<35&&Math.abs((p.y-34)-(star.y+Math.sin(clock*2.7+star.phase)*3))<44){star.taken=true;score++;sound('star');burst(star.x,star.y,8,'#ffeb8a');updateHUD()}}
 for(let i=0;i<gates.length;i++){const g=gates[i];if(!g.open&&p.x>=g.x-35){p.x=g.x-35;p.vx=0;gateChallenge(i);break}}
 if(p.x>=goalX-27&&opened===3&&Math.abs(p.y-terrain[3].y)<90)finishLevel();
 const maxCam=Math.max(0,goalX+150-W);const targetCam=clamp(p.x-W*.40,0,maxCam);cam+=(targetCam-cam)*Math.min(1,dt*5.2);
 $('progressBar').style.width=Math.min(100,p.x/goalX*100)+'%';
}
function render(){
 if(scene!=='game'||!player)return;
 const w=worlds[level];ctx.setTransform(scale*dpr,0,0,scale*dpr,0,0);ctx.clearRect(0,0,W,H);drawBg(w);ctx.save();ctx.translate(-cam,0);
 // Long, soft shadows and gentle atmospheric perspective.
 for(const p of terrain){if(p.x+p.w<cam-100||p.x>cam+W+100)continue;drawPlatform(p,w)}
 for(const star of stars){if(star.taken||star.x<cam-30||star.x>cam+W+30)continue;drawStar(star.x,star.y+Math.sin(clock*2.7+star.phase)*3,12,clock*2+star.phase)}
 for(let i=0;i<gates.length;i++){const g=gates[i];if(g.x>=cam-75&&g.x<=cam+W+75)drawGate(g,i,w)}
 if(goalX>=cam-100&&goalX<=cam+W+100)drawGoal(w);
 drawPlayer();drawParticles();ctx.restore();
 // Foreground vignette at the bottom, so buttons remain legible.
 ctx.fillStyle=grad(0,H-80,0,H,[[0,'#092c4600'],[1,'#092c4655']]);ctx.fillRect(0,H-80,W,80);
}
function tick(t){const dt=Math.min(.12,Math.max(0,(t-last)/1000||.016));last=t;if(scene==='game'){clock+=dt;let remaining=dt;while(remaining>0){const step=Math.min(.016,remaining);physics(step);remaining-=step;}for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);render()}requestAnimationFrame(tick)}
requestAnimationFrame(tick);
