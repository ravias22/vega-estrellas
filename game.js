'use strict';
const $=id=>document.getElementById(id);
const keys={colors:['rojo','azul','amarillo','verde','rosa'],shapes:['círculo','cuadrado','triángulo','estrella'],animals:['gato','perro','pájaro','conejo'],fruit:['manzana','plátano','pera','fresa'],numbers:[1,2,3],sizes:['grande','pequeño']};
const palette={rojo:'#ef5355',azul:'#269dee',amarillo:'#ffd739',verde:'#6cc95a',rosa:'#f48cbe'};
const marks={círculo:'circle',cuadrado:'square',triángulo:'triangle',estrella:'star'};
const atlas={gato:{x:0,y:0,emoji:'🐱'},perro:{x:1,y:0,emoji:'🐶'},pájaro:{x:2,y:0,emoji:'🐦'},conejo:{x:3,y:0,emoji:'🐰'},manzana:{x:0,y:1,emoji:'🍎'},plátano:{x:1,y:1,emoji:'🍌'},pera:{x:2,y:1,emoji:'🍐'},fresa:{x:3,y:1,emoji:'🍓'}};
const worlds=[
 {id:'colors',title:'Colores',flower:'🌺',image:'jardin',filter:'none',tint:'#ffd9b8',edge:'#e5a678',symbol:'colors',voice:'¡Vamos a descubrir colores!'},
 {id:'shapes',title:'Formas',flower:'🌼',image:'prado',filter:'hue-rotate(15deg)',tint:'#d5edff',edge:'#9bbde2',symbol:'shapes',voice:'¡Vamos a descubrir formas!'},
 {id:'animals',title:'Animales',flower:'🌻',image:'jardin',filter:'hue-rotate(12deg) saturate(1.05)',tint:'#daefc3',edge:'#a5c890',symbol:'gato',voice:'¡Vamos a conocer animales!'},
 {id:'fruit',title:'Frutas',flower:'🌷',image:'jardin',filter:'hue-rotate(-8deg) saturate(1.12)',tint:'#ffd9d8',edge:'#e4a6a6',symbol:'fresa',voice:'¡Vamos a descubrir frutas!'},
 {id:'numbers',title:'Números',flower:'🪻',image:'luna',filter:'none',tint:'#e2ddff',edge:'#b0a7d7',symbol:'numbers',voice:'¡Vamos a contar!'},
 {id:'sizes',title:'Grande y pequeño',flower:'🌸',image:'prado',filter:'hue-rotate(-10deg)',tint:'#fff1b7',edge:'#d8c385',symbol:'sizes',voice:'¡Vamos a descubrir tamaños!'}
];
const dataKey='alba-jardin-magico-2026-v1';
const defaults=()=>({sound:true,choices:2,flowers:0,rounds:0,topics:Object.fromEntries(worlds.map(w=>[w.id,{flowers:0,rounds:0,tries:0,correct:0}]))});
let saved=defaults(),scene='home',current=0,questions=[],idx=0,phase='idle',timer=null,epoch=0,atlasFailed=false,roundFlowers=0;
try{const s=JSON.parse(localStorage.getItem(dataKey)||'null');if(s&&s.topics){const safe=defaults();safe.sound=typeof s.sound==='boolean'?s.sound:true;safe.choices=s.choices===3?3:2;safe.flowers=Math.max(0,Number(s.flowers)||0);safe.rounds=Math.max(0,Number(s.rounds)||0);for(const w of worlds){if(s.topics[w.id])for(const k of ['flowers','rounds','tries','correct'])safe.topics[w.id][k]=Math.max(0,Number(s.topics[w.id][k])||0)}saved=safe}}catch{}
const persist=()=>{try{localStorage.setItem(dataKey,JSON.stringify(saved))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pick=a=>a[Math.floor(Math.random()*a.length)];
function obj(name){const a=atlas[name];if(!a)return '<span class="object">'+esc(name)+'</span>';return '<span aria-hidden="true" class="object asset '+(atlasFailed?'fallback':'')+'" style="--sx:'+(a.x*100/3)+'%;--sy:'+(a.y*100)+'%"><span>'+a.emoji+'</span></span>'}
function color(name){return '<span aria-hidden="true" class="color-visual" style="--fill:'+palette[name]+'"></span>'}
function shape(name,fill='#6ab6ea'){return '<span aria-hidden="true" class="shape-visual"><span class="mark '+marks[name]+'" style="--fill:'+fill+'"></span></span>'}
function countVisual(n,item){return '<span class="count-visual" data-n="'+n+'">'+obj(item).repeat(n)+'</span>'}
function sizeVisual(name,item){return '<span class="size-visual '+(name==='pequeño'?'small-size':'')+'">'+obj(item)+'</span>'}
const article={gato:'el gato',perro:'el perro',pájaro:'el pájaro',conejo:'el conejo',manzana:'la manzana',plátano:'el plátano',pera:'la pera',fresa:'la fresa'};
function mapArt(w){
 if(w.symbol==='colors')return '<div class="swatches">'+['rojo','amarillo','azul'].map(s=>'<span class="swatch" style="--fill:'+palette[s]+'"></span>').join('')+'</div>';
 if(w.symbol==='shapes')return '<div class="map-shapes">'+shape('círculo','#ef8e88')+shape('triángulo','#f9d559')+shape('cuadrado','#6ab6ea')+'</div>';
 if(w.symbol==='numbers')return '<div class="map-counts"><i>1</i><i>2</i><i>3</i></div>';
 if(w.symbol==='sizes')return '<div class="map-size">'+obj('conejo')+obj('conejo')+'</div>';
 return obj(w.symbol)
}
function updateSound(){document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=saved.sound?'🔊':'🔇';b.setAttribute('aria-pressed',String(saved.sound));b.setAttribute('aria-label',saved.sound?'Desactivar sonido':'Activar sonido');});}
let context;
function chime(kind){if(!saved.sound)return;try{context=context||new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume().catch(()=>{});const notes={tap:[550],correct:[523,659,784,1047],finish:[523,659,784,1047,1318],gentle:[440,391]}[kind]||[500];notes.forEach((f,i)=>{const a=context.createOscillator(),g=context.createGain(),t=context.currentTime+.085*i;a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.21);a.connect(g);g.connect(context.destination);a.start(t);a.stop(t+.23)})}catch{}}
function stopSpeech(){try{window.speechSynthesis?.cancel()}catch{}}
function speak(str){if(!saved.sound||!('speechSynthesis' in window))return;try{stopSpeech();const u=new SpeechSynthesisUtterance(str);u.lang='es-ES';u.rate=.8;u.pitch=1.12;const voices=window.speechSynthesis.getVoices();const v=voices.find(v=>v.lang.toLowerCase()==='es-es')||voices.find(v=>v.lang.toLowerCase().startsWith('es'));if(v)u.voice=v;window.speechSynthesis.speak(u)}catch{}}
function clearTimer(){clearTimeout(timer);timer=null;epoch++}
function closeModal(){ $('modal').classList.add('hidden');$('modalInner').innerHTML=''}
function modal(html,bind){$('modalInner').innerHTML=html;$('modal').classList.remove('hidden');if(bind)bind()}
function show(id){clearTimer();stopSpeech();closeModal();scene=id;for(const screen of document.querySelectorAll('.screen'))screen.classList.toggle('hidden',screen.id!==id);if(id==='home')$('homeCount').textContent=saved.flowers;if(id==='map')renderMap();if(id==='garden')renderGarden();if(id==='parents')renderParents();updateSound();}
function renderMap(){$('mapGrid').innerHTML=worlds.map((w,i)=>'<button data-world="'+i+'" class="map-card" style="--tint:'+w.tint+';--edge:'+w.edge+'" aria-label="Jugar a '+w.title+'"><span class="map-medal">'+(saved.topics[w.id].rounds?w.flower:'★')+'</span><span class="map-item">'+mapArt(w)+'</span><span class="map-title">'+esc(w.title)+'</span></button>').join('');
 $('mapGrid').querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{chime('tap');startRound(Number(b.dataset.world))});
}
function renderGarden(){$('gardenTotal').textContent='🌼 '+saved.flowers+' flores plantadas';$('gardenGrid').innerHTML=worlds.map(w=>{const t=saved.topics[w.id];return '<div class="garden-tile"><div class="big-flower">'+(t.flowers?w.flower:'🌱')+'</div><b>'+esc(w.title)+'</b><small>'+t.flowers+' '+(t.flowers===1?'flor':'flores')+'</small></div>'}).join('')}
function renderParents(){
 $('parentsPanel').innerHTML='<div class="parent-card"><h3>Progreso en este dispositivo</h3><div class="parent-stats"><div><b>'+saved.flowers+'</b>Flores plantadas</div><div><b>'+saved.rounds+'</b>Aventuras completas</div></div></div><div class="parent-card"><h3>Actividades</h3>'+worlds.map(w=>'<div class="parent-row"><span>'+w.flower+' '+esc(w.title)+'</span><b>'+saved.topics[w.id].flowers+' flores</b></div>').join('')+'</div><div class="parent-card"><h3>Preferencias</h3><p>Dos dibujos por pregunta son un buen punto de partida. Cuando Alba se sienta segura, puedes elegir tres alternativas.</p><div class="parent-row"><span>Alternativas por reto</span><button class="secondary" id="choiceToggle">'+saved.choices+' dibujos</button></div><div class="parent-row"><span>Sonido y voz en español</span><button class="secondary" id="parentSound">'+(saved.sound?'Activados':'Desactivados')+'</button></div></div><div class="parent-card"><h3>Jugar juntos</h3><p>Las instrucciones se leen con la voz del dispositivo. Puedes reforzar lo aprendido nombrando los dibujos y celebrando los aciertos. El juego no tiene prisas, vidas ni anuncios. El progreso se guarda de forma local.</p><p>Si la narración no se escucha, comprueba el sonido y las voces en español del navegador. Los dibujos también funcionan como pistas visuales.</p><button class="secondary" id="reset">Reiniciar jardín</button></div>';
 $('choiceToggle').onclick=()=>{saved.choices=saved.choices===2?3:2;persist();renderParents()};$('parentSound').onclick=()=>{toggleSound();renderParents()};$('reset').onclick=()=>modal('<h2 id="modalTitle">¿Reiniciar el jardín?</h2><p>Se borrarán las flores y el progreso de este dispositivo.</p><div class="modal-buttons"><button class="primary" id="confirmReset">Reiniciar</button><button class="secondary" id="cancelReset">Cancelar</button></div>',()=>{$('confirmReset').onclick=()=>{const sound=saved.sound,choices=saved.choices;saved=defaults();saved.sound=sound;saved.choices=choices;persist();closeModal();renderParents()};$('cancelReset').onclick=closeModal;});
}
function toggleSound(){saved.sound=!saved.sound;persist();updateSound();if(!saved.sound)stopSpeech();else if(scene==='game'&&phase==='question')speak(questions[idx].voice);else chime('tap')}
document.querySelectorAll('[data-sound]').forEach(b=>b.onclick=toggleSound);document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show(b.dataset.back));
$('play').onclick=()=>{chime('tap');show('map');speak('Alba, toca el dibujo que quieras descubrir.')};
$('stickers').onclick=()=>show('garden');$('family').onclick=()=>show('parents');$('gardenPlay').onclick=()=>show('map');
function quit(){if(scene!=='game')return;clearTimer();stopSpeech();show('map')}
$('leave').onclick=quit;
$('listen').onclick=()=>{if(!saved.sound){saved.sound=true;persist();updateSound()}if(phase==='question')speak(questions[idx].voice);else if(phase==='reward')speak('¡Muy bien, Alba! Has plantado una flor.')};
function makeOptions(pool,answer,n){return shuffle([answer,...shuffle(pool.filter(x=>x!==answer)).slice(0,n-1)])}
function makeQuestions(worldId,choiceCount){
 const n=choiceCount===3?3:2;
 // Every round includes four small tasks. Colors, shapes, fruit and animals never repeat a target within a round.
 let pool=keys[worldId],targets=shuffle(pool);
 while(targets.length<4)targets.push(pick(pool.filter(x=>x!==targets[targets.length-1])));
 return targets.slice(0,4).map((ans,i)=>{
  if(worldId==='colors')return{kind:worldId,prompt:'Toca el '+ans,voice:'Busca el color '+ans+'.',answer:ans,options:makeOptions(pool,ans,n),target:ans,hint:'Busca el color '+ans+'.'};
  if(worldId==='shapes'){const fill=['#69bdeb','#e88b79','#e7bf53','#8cc86a'][i%4];return{kind:worldId,prompt:'Toca '+(ans==='estrella'?'la ':'el ')+ans,voice:'Busca '+(ans==='estrella'?'la estrella.':'el '+ans+'.'),answer:ans,options:makeOptions(pool,ans,n),target:ans,fill,hint:'Mira la forma del dibujo.'}}
  if(worldId==='animals'||worldId==='fruit'){return{kind:worldId,prompt:'¿Dónde está '+article[ans]+'?',voice:'Toca '+article[ans]+'.',answer:ans,options:makeOptions(pool,ans,n),target:ans,hint:'Busca '+article[ans]+'.'}}
  if(worldId==='numbers'){const item=pick(keys.fruit);return{kind:worldId,prompt:'¿Dónde hay '+['','uno','dos','tres'][ans]+'?',voice:'Busca '+['','un dibujo','dos dibujos','tres dibujos'][ans]+'.',answer:ans,options:makeOptions(pool,ans,n),target:ans,item,hint:'Cuenta los dibujos: '+['','uno','uno, dos','uno, dos, tres'][ans]+'.'}}
  const item=pick([...keys.animals,...keys.fruit]);return{kind:'sizes',prompt:'Toca el dibujo '+ans,voice:'Busca el dibujo '+ans+'.',answer:ans,options:makeOptions(pool,ans,2),target:ans,item,hint:'Mira cuál es '+ans+'.'};
 });
}
function targetVisual(q){
 if(q.kind==='numbers')return '<span class="target-number">'+q.answer+'</span><span class="target-pips" aria-hidden="true">'+'<i></i>'.repeat(q.answer)+'</span>';
 let html;if(q.kind==='colors')html=color(q.answer);else if(q.kind==='shapes')html=shape(q.answer,q.fill);else if(q.kind==='sizes')html=sizeVisual(q.answer,q.item);else html=obj(q.answer);
 return '<span class="sample" aria-hidden="true">'+html+'</span>';
}
function optionVisual(q,o){
 if(q.kind==='colors')return color(o);
 if(q.kind==='shapes')return shape(o,q.fill);
 if(q.kind==='numbers')return countVisual(o,q.item);
 if(q.kind==='sizes')return sizeVisual(o,q.item);
 return obj(o)
}
function optionLabel(q,o){return q.kind==='numbers'?['','Uno','Dos','Tres'][o]:String(o).charAt(0).toUpperCase()+String(o).slice(1)}
function startRound(i){if(!worlds[i])return;current=i;questions=makeQuestions(worlds[i].id,saved.choices);idx=0;roundFlowers=0;phase='question';show('game');const w=worlds[i];$('gameArt').style.setProperty('--stage-image','url(assets/'+w.image+'.webp)');$('gameArt').style.setProperty('--stage-filter',w.filter);$('gameLabel').textContent=w.title;$('stageHero').style.left='0%';$('stageHero').classList.remove('hop');$('niloBubble').textContent='¡Vamos, Alba!';renderPath();renderQuestion();chime('tap')}
function renderPath(){
 const w=worlds[current];
 $('path').innerHTML=Array.from({length:4},(_,i)=>'<div aria-label="'+(i<roundFlowers?'Flor plantada':'Semilla')+'" class="step '+(i<roundFlowers?'bloom':i===idx?'current':'')+'"><span>'+(i<roundFlowers?w.flower:'🌱')+'</span></div>').join('');
 $('runScore').textContent=roundFlowers+'/4';
}
function renderQuestion(){if(scene!=='game')return;phase='question';const q=questions[idx];$('question').textContent=q.prompt;$('target').innerHTML=targetVisual(q);$('options').style.setProperty('--cols',q.options.length);$('options').innerHTML=q.options.map((o,i)=>'<button class="option" data-option="'+i+'" aria-label="'+esc(optionLabel(q,o))+'"><span class="option-picture">'+optionVisual(q,o)+'</span><span class="option-text">'+esc(optionLabel(q,o))+'</span></button>').join('');$('feedback').className='feedback';$('feedback').textContent='Toca un dibujo';$('next').classList.add('hidden');$('collectStar').classList.add('hidden');$('sparkles').innerHTML='';$('niloBubble').textContent=idx===0?'¡Vamos, Alba!':'¡Otra semilla!';renderPath();$('options').querySelectorAll('button').forEach(b=>b.onclick=()=>answer(Number(b.dataset.option),b));speak(q.voice)}
function spark(){const s=$('sparkles');s.innerHTML=Array.from({length:19},(_,i)=>'<span class="spark" style="--x:'+(35+Math.random()*40)+'%;--y:'+(22+Math.random()*40)+'%;--dx:'+(Math.random()*190-95)+'px;--dy:'+(Math.random()*150-100)+'px;animation-delay:'+(i*.018)+'s">'+(['✦','✧','★'][i%3])+'</span>').join('')}
function answer(i,b){if(scene!=='game'||phase!=='question'||b.disabled)return;const q=questions[idx],topic=saved.topics[worlds[current].id];topic.tries++;
 if(q.options[i]!==q.answer){b.classList.add('wrong');b.disabled=true;$('feedback').className='feedback hint';$('feedback').textContent='¡Prueba otro dibujo!';$('niloBubble').textContent='¡Tú puedes!';chime('gentle');speak('Casi. '+q.hint);if(q.options.length===2||$('options').querySelectorAll('.wrong').length>=2){const good=q.options.indexOf(q.answer);$('options').querySelector('[data-option="'+good+'"]').classList.add('guide')}persist();return}
 phase='reward';topic.correct++;topic.flowers++;saved.flowers++;roundFlowers++;persist();b.classList.add('correct');$('options').querySelectorAll('button').forEach(x=>{x.disabled=true;x.classList.remove('guide')});$('feedback').className='feedback good';$('feedback').textContent='¡Muy bien, Alba!';$('niloBubble').textContent='¡Una flor nueva!';renderPath();$('stageHero').classList.remove('hop');void $('stageHero').offsetWidth;$('stageHero').classList.add('hop');$('stageHero').style.left=(roundFlowers*9)+'%';spark();$('collectStar').classList.remove('hidden');$('next').classList.remove('hidden');$('next').textContent=roundFlowers===4?'¡Ver mi jardín! 🌼':'¡Siguiente! ★';chime('correct');speak('¡Muy bien, Alba! Una flor nueva.');
 // A child can tap the glowing star or wait. There is no timer for answering questions.
 const e=++epoch;timer=setTimeout(()=>{if(epoch===e&&scene==='game'&&phase==='reward')advance()},4400);
}
function advance(){if(phase!=='reward'||scene!=='game')return;clearTimer();$('collectStar').classList.add('hidden');$('next').classList.add('hidden');stopSpeech();idx++;if(idx>=4){finishRound();return}renderQuestion()}
$('collectStar').onclick=()=>{chime('correct');advance()};$('next').onclick=advance;
function finishRound(){phase='complete';saved.rounds++;saved.topics[worlds[current].id].rounds++;persist();chime('finish');speak('¡Bravo Alba! Has plantado cuatro flores. ¡Tu jardín es precioso!');
 const w=worlds[current];modal('<div class="modal-flowers">'+w.flower+'🌼'+w.flower+'</div><h2 id="modalTitle">¡Bravo, Alba!</h2><p>¡Tu jardín ha florecido!</p><div class="reward-note">🌼 4 flores nuevas</div><div class="modal-buttons"><button class="primary" id="nextWorld">Otro juego</button><button class="secondary" id="repeatWorld">Jugar otra vez</button><button class="secondary" id="myGarden">Ver mi jardín</button></div>',()=>{$('nextWorld').onclick=()=>show('map');$('repeatWorld').onclick=()=>startRound(current);$('myGarden').onclick=()=>show('garden')});
}
window.addEventListener('keydown',e=>{if(scene!=='game')return;if(phase==='question'&&['1','2','3'].includes(e.key)){$('options').querySelector('[data-option="'+(Number(e.key)-1)+'"]')?.click()}else if(phase==='reward'&&e.key==='Enter'){advance()}else if(e.key==='Escape')quit()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSpeech();if(phase==='reward')clearTimer()}});
const testAtlas=new Image();testAtlas.onload=()=>{};testAtlas.onerror=()=>{atlasFailed=true;document.querySelectorAll('.object.asset').forEach(x=>x.classList.add('fallback'))};testAtlas.src='assets/objetos.webp';
document.querySelectorAll('img[src*="nilo"]').forEach(im=>im.onerror=()=>{im.style.display='none';const f=document.createElement('span');f.textContent='🦊';f.style.fontSize='clamp(5rem,15vw,12rem)';im.parentElement.append(f)});
show('home');
