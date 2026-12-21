'use strict';
// Actividades interactivas y jardín, compatibles con la máquina de estados de game.js.
const FARM=['gato','perro','pato','vaca','oveja','cerdo','rana','gallo','pájaro'];
const FACES=['alegre','triste','enfadada','sorprendida'];
const INSTR=['xilófono','tambor','campana','maraca'];
const TOYS=['osito','libro','pelota','zapatos'];
const BOXES={osito:'juguetes',pelota:'juguetes',libro:'libros',zapatos:'zapatos'};
const BOXICONS={juguetes:'🧺',libros:'📚',zapatos:'📦'}, BOXEXAMPLE={juguetes:'osito',libros:'libro',zapatos:'zapatos'};
const NOMBRES={alegre:'Contenta',triste:'Triste',enfadada:'Enfadada',sorprendida:'Sorprendida'};
const label=n=>NOMBRES[n]||mayus(n);
const card=(art,txt,attr='')=>'<button class="option" '+attr+'><span class="option-picture">'+art+'</span><span class="option-text">'+esc(txt)+'</span></button>';
const rowButtons=(html,n)=>{$('options').className='options expansion-options n'+n;$('options').style.setProperty('--cols',n);$('options').innerHTML=html};
function newQuestions(id,nivel){
  const farmTargets=elegirObjetivos(FARM.filter(a=>nivel>1||['gato','perro','pato','vaca'].includes(a)),POR_RONDA),faceTargets=shuffle(FACES),fruitTargets=elegirObjetivos(hasta(FRUTAS,nivel),POR_RONDA);
  return Array.from({length:POR_RONDA},(_,i)=>{
    const count=Math.min(4,nivel+1),q={tipo:id,nivel};
    if(id==='farm'){const pool=FARM.filter(a=>nivel>1||['gato','perro','pato','vaca'].includes(a));q.answer=farmTargets[i];q.options=opciones(pool,q.answer,count);q.prompt='¿Quién hace ese sonido?';q.voice='Escucha el animal. ¿Quién es?';}
    if(id==='emotions'){q.answer=faceTargets[i];q.options=opciones(FACES,q.answer,count);q.prompt=nivel===4?({alegre:'Le han dado un regalo. ¿Cómo se siente?',triste:'Ha perdido su juguete. ¿Cómo se siente?',enfadada:'No le dejan jugar. ¿Cómo se siente?',sorprendida:'¡Una caja se abre de repente! ¿Cómo se siente?'}[q.answer]):'¿Quién está '+NOMBRES[q.answer].toLowerCase()+'?';q.voice=q.prompt;}
    if(id==='train'){q.wagons=shuffle(hasta(COLORES,nivel)).slice(0,count);q.prompt='¡Completa el tren!';q.voice='Pon cada vagón en el hueco de su mismo color.';}
    if(id==='puzzle'){q.image=pick(['jardin','prado','luna']);q.pieces=nivel===1?2:nivel===2?3:4;q.prompt='¡Monta el puzle!';q.voice='Toca una pieza y después su lugar. También puedes arrastrarla.';}
    if(id==='basket'){q.fruit=fruitTargets[i];q.amount=Math.min(4,nivel===1?1:nivel===2?2:azar(2,nivel));q.list=shuffle([...Array(q.amount).fill(q.fruit),...shuffle(hasta(FRUTAS,nivel).filter(f=>f!==q.fruit)).slice(0,nivel===1?1:Math.min(3,nivel))]);q.prompt='Llena la cesta';q.voice='Pon '+NUMEROS[q.amount]+' de esta fruta: '+q.fruit+'.';}
    if(id==='music'){q.instruments=INSTR.slice(0,count);q.sequence=Array.from({length:nivel},()=>pick(q.instruments));q.prompt='¡Repite la música!';q.voice='Escucha y mira. Después toca los instrumentos en el mismo orden.';}
    if(id==='tidy'){q.toys=shuffle(TOYS).slice(0,count);q.prompt='Guarda los juguetes';q.voice='Pon cada cosa en su sitio. Toca un objeto y después su caja.';}
    return q;
  });
}
function active(q){return scene==='game'&&phase==='question'&&questions[idx]===q&&$('modal').classList.contains('hidden')}
function okStep(q,text='¡Bien!'){tema().tries++;$('feedback').className='feedback good';$('feedback').textContent=text;chime('tap')}
function badStep(q,text='¡Prueba otra vez!'){if(active(q))apuntarFallo(text,text)}
function done(q){if(!active(q))return;$('options').querySelectorAll('button').forEach(b=>b.disabled=true);premiar('¡Genial, Alba! ¡Lo has conseguido!')}
function sample(html){$('target').className='target ancho expansion-target';$('target').innerHTML=html}
function renderNew(q){
  $('target').className='target hidden';$('options').innerHTML='';$('feedback').textContent='¡Toca para jugar!';
  q.replay=()=>speak(q.voice);
  ({farm:renderFarm,emotions:renderEmotion,train:renderTrain,puzzle:renderPuzzle,basket:renderBasket,music:renderMusic,tidy:renderTidy}[q.tipo])(q);
}
// Sound design: genuine local recordings when available, friendly spoken sound if not.
let animalAudio=null; const REAL_ANIMALS=[]; // populated only with verified bundled recordings
function stopAnimal(){if(animalAudio){animalAudio.pause();animalAudio=null}}
function animalSound(animal){if(!saved.sound)return;stopSpeech();if(REAL_ANIMALS.includes(animal)){animalAudio=new Audio('assets/audio/'+animal+'.mp3');animalAudio.volume=.5;animalAudio.play().catch(()=>speak(ANIMALES[animal]?.hace||animal));}else speak(ANIMALES[animal]?.hace||animal)}
function renderFarm(q){
  const showClue=()=>sample('<button class="sound-animal" aria-label="Escuchar el sonido">'+(q.nivel===1||!saved.sound||!hayVoz()?obj(q.answer):'<span>🔊</span>')+'</button>');
  showClue();$('target').onclick=()=>q.replay();
  q.replay=()=>{if(!active(q))return;animalSound(q.answer);if(!saved.sound||(!hayVoz()&&!REAL_ANIMALS.includes(q.answer))){q.nivel=1;showClue()}};
  rowButtons(q.options.map((x,i)=>card(obj(x),label(x),'data-choice="'+i+'"')).join(''),q.options.length);
  $('options').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(!active(q)||b.disabled)return;if(q.options[i]!==q.answer){b.disabled=true;b.classList.add('wrong');badStep(q);sample('<button class="sound-animal" aria-label="Repetir sonido">'+obj(q.answer)+'</button>');return}b.classList.add('correct');okStep(q);done(q)});
  q.replay();
}
function renderEmotion(q){
  sample(q.nivel===1||!hayVoz()?'<span class="sample">'+obj(q.answer)+'</span>':'<button class="oreja" onclick="repetir()" aria-label="Escuchar">👂</button>');
  rowButtons(q.options.map(x=>card(obj(x),label(x))).join(''),q.options.length);
  $('options').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(!active(q))return;if(q.options[i]!==q.answer){b.classList.add('wrong');b.disabled=true;badStep(q);sample('<span class="sample">'+obj(q.answer)+'</span>');return}b.classList.add('correct');okStep(q);done(q)});
  speak(q.voice);
}
// Pointer dragging augments two-tap controls; no precision or drag required.
function draggable(b,accept,selector){
  let start=null;
  b.addEventListener('pointerdown',e=>{if(b.disabled)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};try{b.setPointerCapture(e.pointerId)}catch{}});
  b.addEventListener('pointermove',e=>{if(!start||start.id!==e.pointerId)return;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10){b.classList.add('held');b.style.transform='translate('+(e.clientX-start.x)+'px,'+(e.clientY-start.y)+'px)'}});
  const end=(e,drop)=>{if(!start)return;const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>10;start=null;b.style.transform='';b.classList.remove('held');if(moved&&drop){b.dataset.dragged='yes';setTimeout(()=>delete b.dataset.dragged,350);const el=[...document.querySelectorAll(selector)].find(x=>{const r=x.getBoundingClientRect();return e.clientX>=r.left-10&&e.clientX<=r.right+10&&e.clientY>=r.top-10&&e.clientY<=r.bottom+10});if(el)accept(el)}};
  b.addEventListener('pointerup',e=>end(e,true));b.addEventListener('pointercancel',e=>end(e,false));
}
function matchBoard(q,slots,pieces,slotArt,pieceArt,match){
  let chosen=null,placed=0;
  sample('<div class="match-slots">'+slots.map((x,i)=>'<button class="match-slot" data-slot="'+i+'" aria-label="Lugar '+(i+1)+'">'+slotArt(x,i)+'</button>').join('')+'</div>');
  rowButtons(pieces.map((x,i)=>'<button class="match-piece" data-piece="'+i+'" aria-label="'+esc(typeof x==='string'?x:'Pieza '+(x+1))+'">'+pieceArt(x,i)+'</button>').join(''),pieces.length);
  const pb=[...$('options').querySelectorAll('.match-piece')],sb=[...$('target').querySelectorAll('.match-slot')];
  function select(i){if(!active(q)||pb[i].disabled)return;chosen=i;pb.forEach((b,j)=>b.classList.toggle('selected',j===i));$('feedback').textContent='Ahora toca su lugar';chime('tap')}
  function assign(i,s){if(!active(q)||pb[i].disabled||s.disabled)return;const j=+s.dataset.slot;if(!match(pieces[i],slots[j])){badStep(q);s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake');return}pb[i].disabled=true;pb[i].classList.remove('selected');pb[i].classList.add('placed');s.innerHTML=pieceArt(pieces[i],i);s.classList.add('filled');s.disabled=true;chosen=null;placed++;okStep(q);if(placed===pieces.length)done(q);else if(q.nivel===1){const next=pb.findIndex(b=>!b.disabled);select(next)}}
  pb.forEach((b,i)=>{b.onclick=()=>{if(!b.dataset.dragged)select(i)};draggable(b,s=>assign(i,s),'.match-slot')});
  sb.forEach(b=>b.onclick=()=>{if(chosen===null){$('feedback').textContent='Elige una pieza primero';return}assign(chosen,b)});
  if(q.nivel===1)select(0);
  speak(q.voice);
}
const wagon=(c,ghost=false)=>'<span class="wagon '+(ghost?'wagon-ghost':'')+'" style="--wagon:'+COLORES[c].hex+'"><i></i><b></b></span>';
function renderTrain(q){matchBoard(q,q.wagons,shuffle(q.wagons),x=>wagon(x,true),x=>wagon(x), (a,b)=>a===b)}
function renderPuzzle(q){
  const n=q.pieces,cols=n===4?2:n,rows=n===4?2:1,parts=Array.from({length:n},(_,i)=>i);
  const tile=(i,hint=false)=>'<span class="puzzle-tile '+(hint?'puzzle-hint':'')+'" style="--pic:url(assets/'+q.image+'.webp);--px:'+(i%cols)*100/(cols-1)+'%;--py:'+(rows===1?50:Math.floor(i/cols)*100)+'%;--pw:'+cols*100+'%;--ph:'+rows*100+'%;--ratio:'+((1672/941)*rows/cols)+'"></span>';
  matchBoard(q,parts,shuffle(parts),x=>tile(x,true),x=>tile(x),(a,b)=>a===b);
  $('target').classList.add('puzzle-target');$('target').querySelector('.match-slots').style.setProperty('--pcols',cols);$('target').querySelector('.match-slots').style.setProperty('--piece-ratio',(1672/941)*rows/cols);
}
function renderBasket(q){
  let remaining=q.amount,got=0;
  const update=()=>sample('<div class="basket-target"><span class="shopping-list">'+numero(q.amount)+obj(q.fruit)+'</span><span class="basket-count"><span class="basket-filled">'+obj(q.fruit).repeat(got)+'</span>🧺 <b>'+got+'/'+q.amount+'</b></span></div>');
  update();rowButtons(q.list.map((x,i)=>card(obj(x),label(x),'data-fruit="'+esc(x)+'"')).join(''),Math.min(4,q.list.length));
  $('options').classList.add('basket-options');
  $('options').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!active(q)||b.disabled)return;if(b.dataset.fruit!==q.fruit){badStep(q,'Busca '+q.fruit);return}b.disabled=true;b.classList.add('placed');got++;remaining--;update();okStep(q,'¡A la cesta!');if(!remaining)done(q)});
  speak(q.voice);
}
function instrument(n){
  if(!saved.sound)return;
  try{
    context=context||new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==='suspended')context.resume().catch(()=>{});
    const t=context.currentTime;
    function tone(f,type,vol,duration,endF=f){const o=context.createOscillator(),g=context.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(endF,t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+duration+.01)}
    function noise(duration,vol,cutoff){const size=Math.floor(context.sampleRate*duration),buffer=context.createBuffer(1,size,context.sampleRate),d=buffer.getChannelData(0);for(let i=0;i<size;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/size,2);const src=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();src.buffer=buffer;f.type='bandpass';f.frequency.value=cutoff;g.gain.value=vol;src.connect(f);f.connect(g);g.connect(context.destination);src.start(t)}
    if(n==='tambor'){tone(155,'sine',.16,.19,55);noise(.12,.07,800)}
    else if(n==='campana'){tone(784,'sine',.11,.55);tone(1182,'sine',.045,.35);tone(1860,'sine',.022,.23)}
    else if(n==='maraca'){noise(.28,.2,3800)}
    else{tone(523,'triangle',.13,.19);tone(1046,'sine',.06,.12)}
  }catch{notas([523])}
}
function renderMusic(q){
  let pos=0,playing=false,run=0;
  const cue=()=>sample('<div class="music-sequence">'+q.sequence.map((x,i)=>'<span class="music-note '+(i<pos?'played':'')+'">'+(q.nivel===1||!saved.sound||q.hintShown||i<pos?obj(x):'♪')+'</span>').join('')+'</div>');
  cue();rowButtons(q.instruments.map(n=>card(obj(n),label(n),'data-instr="'+esc(n)+'"')).join(''),q.instruments.length);
  const buttons=[...$('options').querySelectorAll('button')];
  q.replay=()=>{if(!active(q))return;stopSpeech();cue();const my=++run;playing=true;buttons.forEach(b=>b.disabled=true);$('feedback').textContent='Escucha y mira';q.sequence.forEach((n,i)=>setTimeout(()=>{if(!active(q)||my!==run)return;instrument(n);buttons.forEach(b=>b.classList.toggle('playing',b.dataset.instr===n));},i*650));setTimeout(()=>{if(my!==run||!active(q))return;playing=false;buttons.forEach(b=>{b.disabled=false;b.classList.remove('playing')});$('feedback').textContent='¡Ahora tú!'},q.sequence.length*650+100)};
  buttons.forEach(b=>b.onclick=()=>{if(!active(q)||playing)return;instrument(b.dataset.instr);if(q.sequence[pos]!==b.dataset.instr){badStep(q,'¡Escucha otra vez!');q.hintShown=true;pos=0;cue();setTimeout(()=>{if(active(q))q.replay()},400);return}pos++;cue();okStep(q,'¡Muy bien!');if(pos===q.sequence.length)done(q)});
  q.replay();
}
function renderTidy(q){
  let i=0;
  const display=()=>{const toy=q.toys[i],boxes=shuffle([...new Set(Object.values(BOXES))]).slice(0,q.nivel===1?2:3);if(!boxes.includes(BOXES[toy]))boxes[0]=BOXES[toy];
    sample('<span class="tidy-toy">'+obj(toy)+'</span>');
    rowButtons(boxes.map(x=>card('<span class="box-icon">'+BOXICONS[x]+obj(BOXEXAMPLE[x])+'</span>',mayus(x),'data-box="'+x+'"')).join(''),boxes.length);
    function choose(b){if(!active(q))return;if(b.dataset.box!==BOXES[toy]){badStep(q);b.classList.add('wrong');return}okStep(q);b.classList.add('correct');i++;if(i===q.toys.length)done(q);else display()}
    $('options').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b));
    draggable($('target').firstChild,choose,'.expansion-options button');
    $('feedback').textContent='Guarda '+con(toy);
    if(q.nivel===1)$('options').querySelector('[data-box="'+BOXES[toy]+'"]').classList.add('subtle-guide');
    q.replay=()=>speak('¿Dónde guardamos '+con(toy)+'?');q.replay();
  };display()
}

// Jardín personalizable: los premios nunca se gastan ni se pierden.
const UNLOCKS=[
  {name:'conejo',at:4,kind:'pets',x:12,y:42},
  {name:'casita',at:8,kind:'decor',x:72,y:48},
  {name:'pato',at:12,kind:'pets',x:77,y:26},
  {name:'fuente',at:16,kind:'decor',x:42,y:49},
  {name:'gato',at:20,kind:'pets',x:25,y:24},
  {name:'árbol',at:24,kind:'decor',x:8,y:58},
  {name:'vaca',at:32,kind:'pets',x:58,y:36}
];
function niloAnim(kind){
  const hero=document.getElementById('stageHero');if(!hero)return;
  if(kind==='talk'&&hero.classList.contains('dancing'))return;
  hero.classList.toggle('talking',kind==='talk');
  if(kind==='dance'){hero.classList.remove('dancing');void hero.offsetWidth;hero.classList.add('dancing');setTimeout(()=>hero.classList.remove('dancing'),1600)}
}
function gardenHappy(text,icon='♥'){
  const n=$('gardenNilo');if(n){n.classList.remove('happy');void n.offsetWidth;n.classList.add('happy');n.querySelector('.garden-heart').textContent=icon}
  $('gardenText').textContent=text;speak(text);chime('crece');
}
function renderCustomGarden(){
  const g=saved.custom,area=$('gardenScene'),tools=$('gardenTools');
  if(!g||!area||!tools)return;
  // Keep old reward plants and add a separate row of personal planting pots.
  area.insertAdjacentHTML('beforeend','<button id="gardenNilo" class="garden-nilo" aria-label="Acariciar a Nilo"><img src="assets/nilo.webp" alt=""><span class="garden-heart">♥</span></button>'+
    '<div class="personal-pots">'+g.plants.map((state,i)=>'<button class="garden-pot '+(state===2?'grown':'')+'" data-pot="'+i+'" aria-label="'+['Plantar semilla','Regar planta','Flor crecida, tocar'][state]+'">'+(state===2?flor((i*5+4)%worlds.length):'<span>'+['🪴','🌱'][state]+'</span>')+'<small>'+['Plantar','Regar','¡Creció!'][state]+'</small></button>').join('')+'</div>');
  for(const u of UNLOCKS){if(g[u.kind].includes(u.name)){area.insertAdjacentHTML('beforeend','<button class="garden-thing '+(u.kind==='pets'?'pet-wander':'')+'" data-thing="'+u.name+'" style="left:'+u.x+'%;bottom:'+u.y+'%" aria-label="'+mayus(u.name)+'">'+obj(u.name)+'</button>')}}
  const unlocked=UNLOCKS.filter(u=>saved.flowers>=u.at);
  const next=UNLOCKS.find(u=>saved.flowers<u.at);
  tools.innerHTML='<div class="care-actions"><button id="petNilo" class="care-button"><span>💗</span> Acariciar</button><button id="feedNilo" class="care-button"><span>🍎</span> Dar fruta</button><button id="decorateGarden" class="care-button"><span>🏡</span> Decorar'+(unlocked.some(u=>!g[u.kind].includes(u.name))?'<i>★</i>':'')+'</button></div><p class="garden-unlock">'+(next?'Próximo premio: '+label(next.name)+' · '+saved.flowers+'/'+next.at+' flores':'¡Todos los amigos y adornos conseguidos!')+'</p>';
  const care=(food)=>{g.care++;persist();gardenHappy(food?'¡Ñam! ¡Gracias, Alba!':'¡Qué bien me cuidas, Alba!',food?'🍎':'♥')};
  $('gardenNilo').onclick=$('petNilo').onclick=()=>care(false);
  $('feedNilo').onclick=()=>care(true);
  area.querySelectorAll('[data-pot]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pot;if(g.plants[i]===0){g.plants[i]=1;persist();renderGarden();gardenHappy('¡Una semillita! Ahora riégala.','🌱')}else if(g.plants[i]===1){g.plants[i]=2;persist();renderGarden();gardenHappy('¡Ha crecido tu flor!','💧')}else {b.classList.remove('bloomed');void b.offsetWidth;b.classList.add('bloomed');gardenHappy('¡Qué flor tan bonita!','🌸')}});
  area.querySelectorAll('[data-thing]').forEach(b=>b.onclick=()=>{const n=b.dataset.thing;b.classList.remove('bloomed');void b.offsetWidth;b.classList.add('bloomed');if(ANIMALES[n]?.hace)animalSound(n);else speak('¡Hola, '+n+'!')});
  $('decorateGarden').onclick=()=>modal('<h2 id="modalTitle">Decora tu jardín</h2><p>Consigue flores jugando para desbloquear amigos y adornos.</p><div class="decoration-list">'+UNLOCKS.map((u,i)=>'<button class="decoration-option '+(g[u.kind].includes(u.name)?'on':'')+'" data-decoration="'+i+'" '+(saved.flowers<u.at?'disabled':'')+'>'+obj(u.name)+'<span>'+label(u.name)+'</span><small>'+(saved.flowers<u.at?'🔒 '+u.at+' flores':g[u.kind].includes(u.name)?'✓ En el jardín':'Colocar')+'</small></button>').join('')+'</div><button id="closeDecor" class="primary">¡Listo!</button>',()=>{$('closeDecor').onclick=closeModal;$('modalInner').querySelectorAll('[data-decoration]').forEach(b=>b.onclick=()=>{const u=UNLOCKS[+b.dataset.decoration];if(saved.flowers<u.at)return;const a=g[u.kind];if(a.includes(u.name))g[u.kind]=a.filter(x=>x!==u.name);else a.push(u.name);persist();closeModal();renderGarden();gardenHappy('¡Tu jardín es precioso!','✨')})});
}
// Optimiza la primera transición y permite uso sin conexión tras la primera visita.
for(const url of ['jardin','prado','luna','objetos','animales-3d','juguetes-3d','casas-3d','nilo','nilo-poses']){const img=new Image();img.src='assets/'+url+'.webp'}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{}));
