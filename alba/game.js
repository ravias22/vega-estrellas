'use strict';
/* ============================================================
   JUEGO: guardado, voz, pantallas y reglas.
   El contenido está en datos.js y las imágenes en dibujos.js.
   ============================================================ */
const $=id=>document.getElementById(id);
const POR_RONDA=4;

/* ---------- Guardado ---------- */
const dataKey='alba-jardin-magico-2026-v1'; // misma clave que la primera versión: conserva las flores
const ficha=()=>({flowers:0,rounds:0,tries:0,correct:0,preguntas:0,primera:0,nivel:1,racha:0});
const defaults=()=>({sound:true,flowers:0,rounds:0,jardin:'',topics:Object.fromEntries(worlds.map(w=>[w.id,ficha()]))});
let saved=defaults();
try{
  const s=JSON.parse(localStorage.getItem(dataKey)||'null');
  if(s&&s.topics){
    const ok=defaults(),num=v=>Math.max(0,Math.floor(Number(v))||0);
    ok.sound=s.sound!==false;ok.flowers=num(s.flowers);ok.rounds=num(s.rounds);
    for(const w of worlds)if(s.topics[w.id])for(const k in ok.topics[w.id])if(s.topics[w.id][k]!==undefined)ok.topics[w.id][k]=num(s.topics[w.id][k]);
    for(const w of worlds){const t=ok.topics[w.id];t.nivel=Math.min(3,Math.max(1,t.nivel))}
    // El jardín es una lista de flores: una cifra por flor, con el número de su actividad.
    ok.jardin=typeof s.jardin==='string'?s.jardin.replace(/[^0-8]/g,''):worlds.map((w,i)=>String(i).repeat(Math.min(400,ok.topics[w.id].flowers))).join('');
    saved=ok;
  }
}catch{}
const persist=()=>{try{localStorage.setItem(dataKey,JSON.stringify(saved))}catch{}};

/* ---------- Utilidades ---------- */
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pick=a=>a[Math.floor(Math.random()*a.length)];
const mayus=s=>s.charAt(0).toUpperCase()+s.slice(1);
const con=n=>todo[n].el+' '+n;                       // "el gato"
const hasta=(lista,nivel)=>Object.keys(lista).filter(k=>lista[k].desde<=nivel);

/* ---------- Sonido y voz ---------- */
let context;
function notas(lista,paso=.085,vol=.075){if(!saved.sound)return;try{context=context||new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume().catch(()=>{});lista.forEach((f,i)=>{const a=context.createOscillator(),g=context.createGain(),t=context.currentTime+paso*i;a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.21);a.connect(g);g.connect(context.destination);a.start(t);a.stop(t+.23)})}catch{}}
const chime=k=>notas({tap:[550],correct:[523,659,784,1047],finish:[523,659,784,1047,1318],gentle:[440,391],pop:[900,320],crece:[392,523,659]}[k]||[500],k==='pop'?.04:.085);
function stopSpeech(){try{window.speechSynthesis?.cancel()}catch{}}
const voces=()=>{try{return window.speechSynthesis?window.speechSynthesis.getVoices():[]}catch{return[]}};
function speak(str){if(!saved.sound||!('speechSynthesis' in window))return;try{stopSpeech();const u=new SpeechSynthesisUtterance(str);u.lang='es-ES';u.rate=.8;u.pitch=1.12;const l=voces(),v=l.find(v=>v.lang.toLowerCase().replace('_','-')==='es-es')||l.find(v=>v.lang.toLowerCase().startsWith('es'));if(v)u.voice=v;window.speechSynthesis.speak(u)}catch{}}
// Sin voz en español no tendría ninguna pista: en ese caso se enseña siempre la muestra.
function hayVoz(){if(!saved.sound||!('speechSynthesis' in window))return false;const l=voces();return !l.length||l.some(v=>v.lang.toLowerCase().startsWith('es'))}
try{window.speechSynthesis?.getVoices()}catch{}

/* ---------- Pantallas ---------- */
let scene='home',current=0,questions=[],idx=0,phase='idle',timer=null,roundFlowers=0,primeras=0,fallos=0,pagina=0;
function clearTimer(){clearTimeout(timer);timer=null}
function closeModal(){$('modal').classList.add('hidden');$('modalInner').innerHTML=''}
function modal(html,bind){$('modalInner').innerHTML=html;$('modal').classList.remove('hidden');if(bind)bind()}
function show(id){
  clearTimer();stopSpeech();closeModal();scene=id;if(id!=='game')phase='idle';
  for(const s of document.querySelectorAll('.screen'))s.classList.toggle('hidden',s.id!==id);
  if(id==='home')$('homeCount').textContent=saved.flowers;
  if(id==='map')renderMap();if(id==='garden')renderGarden();if(id==='parents')renderParents();updateSound();
}
function updateSound(){document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=saved.sound?'🔊':'🔇';b.setAttribute('aria-pressed',String(saved.sound));b.setAttribute('aria-label',saved.sound?'Desactivar sonido':'Activar sonido')})}
function toggleSound(){saved.sound=!saved.sound;persist();updateSound();if(!saved.sound)stopSpeech();else if(scene==='game'&&phase==='question')repetir();else chime('tap')}
function renderMap(){
  $('mapGrid').innerHTML=worlds.map((w,i)=>{const t=saved.topics[w.id];return '<button data-world="'+i+'" class="map-card" style="--tint:'+w.tint+';--edge:'+w.edge+'" aria-label="Jugar a '+esc(w.title)+', nivel '+t.nivel+'"><span class="map-item">'+iconoMapa(w.id)+'</span><span class="map-title">'+esc(w.title)+'</span><span class="map-level" aria-hidden="true">'+'★'.repeat(t.nivel)+'<i>'+'★'.repeat(3-t.nivel)+'</i></span></button>'}).join('');
  $('mapGrid').querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{chime('tap');startRound(Number(b.dataset.world))});
}

/* Zona de adultos: hay que mantener pulsado dos segundos.
   Con teclado o lector de pantalla basta con activar el botón. */
function mantener(b,hacer){
  let reloj=null,hecho=0;
  const soltar=()=>{if(!reloj)return;clearTimeout(reloj);reloj=null;b.classList.remove('cargando');aviso('Para mayores: mantén pulsado 2 segundos')};
  b.classList.add('mantener');
  b.onpointerdown=()=>{b.classList.add('cargando');reloj=setTimeout(()=>{reloj=null;hecho=performance.now();b.classList.remove('cargando');hacer()},2000)};
  b.onpointerup=b.onpointerleave=b.onpointercancel=soltar;
  b.oncontextmenu=e=>e.preventDefault();
  b.onclick=e=>{if(e.detail===0&&performance.now()-hecho>600)hacer()};
}
function aviso(t){$('aviso').textContent=t;$('aviso').classList.remove('hidden');clearTimeout(aviso.t);aviso.t=setTimeout(()=>$('aviso').classList.add('hidden'),2200)}
function renderParents(){
  $('parentsPanel').innerHTML='<div class="parent-card"><h3>Progreso en este dispositivo</h3><div class="parent-stats"><div><b>'+saved.flowers+'</b>Flores plantadas</div><div><b>'+saved.rounds+'</b>Aventuras completas</div></div></div>'+
  '<div class="parent-card"><h3>Qué va aprendiendo</h3>'+worlds.map((w,i)=>{const t=saved.topics[w.id];return '<div class="parent-row"><span class="parent-name"><i class="mini-flor">'+flor(i,false)+'</i><span>'+esc(w.title)+'<small>'+(t.preguntas?t.primera+' de '+t.preguntas+' a la primera':'Aún sin datos')+'</small></span></span><span class="niveles" role="group" aria-label="Nivel de '+esc(w.title)+'">'+[1,2,3].map(n=>'<button data-tema="'+w.id+'" data-nivel="'+n+'" class="'+(t.nivel===n?'on':'')+'" aria-pressed="'+(t.nivel===n)+'" aria-label="Nivel '+n+'">'+n+'</button>').join('')+'</span></div>'}).join('')+
  '<p>'+EXPLICA_NIVEL.join(' ')+' En Parejas y en ¿Dónde vive? cambia el número de dibujos.</p><p>Sube de nivel al completar dos aventuras perfectas seguidas y baja si le cuesta. También puedes cambiarlo tú aquí.</p></div>'+
  '<div class="parent-card"><h3>Sonido</h3><div class="parent-row"><span>Sonido y voz en español</span><button class="secondary" id="parentSound">'+(saved.sound?'Activados':'Desactivados')+'</button></div>'+(hayVoz()?'<p>Los niveles 2 y 3 se juegan escuchando. Comprueba que el volumen está alto.</p>':'<p><b>Ahora no hay voz en español disponible.</b> Por eso se enseña siempre el dibujo de muestra, en cualquier nivel.</p>')+'</div>'+
  '<div class="parent-card"><h3>Jugar juntos</h3><p>Nombra los dibujos con ella y pregúntale de qué color son o cuántos hay. No hay prisas, vidas ni anuncios. Todo se guarda solo en este dispositivo.</p><button class="secondary" id="reset">Reiniciar jardín</button></div>';
  $('parentsPanel').querySelectorAll('[data-nivel]').forEach(b=>b.onclick=()=>{const t=saved.topics[b.dataset.tema],y=$('parents').scrollTop;t.nivel=Number(b.dataset.nivel);t.racha=0;persist();renderParents();$('parents').scrollTop=y});
  $('parentSound').onclick=()=>{const y=$('parents').scrollTop;toggleSound();renderParents();$('parents').scrollTop=y};
  mantener($('reset'),()=>modal('<h2 id="modalTitle">¿Reiniciar el jardín?</h2><p>Se borrarán las flores, los niveles y el progreso de este dispositivo.</p><div class="modal-buttons"><button class="primary" id="cancelReset">No, volver</button><button class="secondary" id="confirmReset">Sí, borrar todo</button></div>',()=>{$('confirmReset').onclick=()=>{const s=saved.sound;saved=defaults();saved.sound=s;persist();closeModal();renderParents()};$('cancelReset').onclick=closeModal}));
}

/* ---------- Jardín: cada flor ganada se queda plantada ---------- */
const POR_PARCELA=36;
const azarFijo=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
function renderGarden(nuevas=0){
  const total=saved.jardin.length,paginas=Math.max(1,Math.ceil(total/POR_PARCELA));
  if(nuevas||pagina>=paginas)pagina=paginas-1;
  const ini=pagina*POR_PARCELA,trozo=saved.jardin.slice(ini,ini+POR_PARCELA);
  $('gardenText').textContent=total?'Toca las flores: ¡suenan!':'¡Juega para plantar la primera flor!';
  $('gardenCount').textContent='🌼 '+total;
  $('gardenScene').innerHTML=[...trozo].map((t,k)=>{
    // Se reparten salteadas por cuatro filas; las de delante son más grandes.
    const hueco=k*11%POR_PARCELA,fila=Math.floor(hueco/9),col=hueco%9,s=ini+k;
    const x=1.5+col*9.7+(fila%2)*3+azarFijo(s)*2,y=3+(3-fila)*13+azarFijo(s+99)*4,tam=[8,9.5,11,12.5][fila],nueva=ini+k>=total-nuevas;
    return '<button class="planta'+(nueva?' nueva':'')+'" data-t="'+t+'" aria-label="Flor de '+esc(worlds[t].title)+'" style="left:'+x.toFixed(1)+'%;bottom:'+y.toFixed(1)+'%;width:'+tam+'%;z-index:'+(fila+1)+';--retraso:'+(nueva?.5+(ini+k-(total-nuevas))*.75:0)+'s">'+flor(Number(t))+'</button>'}).join('')+
    Array.from({length:Math.min(5,Math.floor(total/8))},(_,i)=>'<span class="mariposa" aria-hidden="true" style="left:'+(12+i*18)+'%;top:'+(10+azarFijo(i+5)*26)+'%;animation-delay:-'+i*1.7+'s">'+emoji('🦋')+'</span>').join('');
  $('gardenScene').querySelectorAll('.planta').forEach(b=>b.onclick=()=>{b.classList.remove('baila','nueva');void b.offsetWidth;b.classList.add('baila');notas([[262,294,330,349,392,440,494,523,587][b.dataset.t]*1.5],.1,.11)});
  $('gardenPrev').classList.toggle('hidden',pagina===0);$('gardenNext').classList.toggle('hidden',pagina>=paginas-1);
  $('gardenPage').textContent=paginas>1?'Jardín '+(pagina+1)+' de '+paginas:'';
  if(nuevas){for(let i=0;i<nuevas;i++)setTimeout(()=>{if(scene==='garden')chime('crece')},500+i*750);speak('¡Mira cómo crecen tus flores!')}
}

/* ---------- Preguntas ----------
   Nivel 1: con muestra y dos dibujos. Nivel 2: solo la voz.
   Nivel 3: solo la voz y más dibujos, o preguntas nuevas. */
const opciones=(pool,ans,n)=>shuffle([ans,...shuffle(pool.filter(x=>x!==ans)).slice(0,n-1)]);
function elegirObjetivos(pool,n){let t=shuffle(pool);while(t.length<n)t=t.concat(shuffle(pool));for(let i=1;i<t.length;i++)if(t[i]===t[i-1]){const j=t.findIndex((x,k)=>k>i&&x!==t[i]);if(j>0)[t[i],t[j]]=[t[j],t[i]]}return t.slice(0,n)}
function makeQuestions(id,nivel){
  const n=nivel===3?3:2,base={muestra:nivel===1};
  if(id==='colors'||id==='balloons'){
    const pool=hasta(COLORES,nivel);
    return elegirObjetivos(pool,POR_RONDA).map(a=>id==='colors'
      ?{...base,prompt:'Toca el '+a,voice:'Toca el color '+a+'.',answer:a,options:opciones(pool,a,n),target:color(a),ver:color,nombre:o=>o,hint:'Busca el color '+a+'.',bien:'Es el color '+a+'.'}
      :{...base,tipo:'globos',prompt:'¡Explota los globos!',voice:'¡Explota los globos de color '+a+'!',answer:a,colores:opciones(pool,a,nivel+1),cuantos:nivel===3?8:6,target:globo(COLORES[a].hex)});
  }
  if(id==='shapes'){
    const pool=hasta(FORMAS,nivel),tinte=['#5caee6','#e88b79','#eebf3f','#7fc55c'];
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{const la=FORMAS[a].el+' '+a,ver=o=>shape(o,tinte[i]);return{...base,prompt:'Toca '+la,voice:'Toca '+la+'.',answer:a,options:opciones(pool,a,n),target:ver(a),ver,nombre:o=>o,hint:'Busca '+la+'.',bien:'Es '+la+'.'}});
  }
  if(id==='animals'||id==='fruit'){
    const lista=id==='animals'?ANIMALES:FRUTAS,pool=hasta(lista,nivel);
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{
      const q={...base,answer:a,options:opciones(pool,a,n),target:obj(a),ver:obj,nombre:o=>o,hint:'Busca '+con(a)+'.',bien:(todo[a].el==='las'?'Son ':'Es ')+con(a)+'.'};
      if(todo[a].hace)q.bien=mayus(con(a))+' hace '+todo[a].hace+'.';
      // En el nivel 3, la mitad de los animales se adivinan por su sonido.
      if(nivel===3&&todo[a].hace&&i%2)return{...q,prompt:'¿Quién hace así?',voice:'¿Quién hace '+todo[a].hace+'?',hint:'Es '+con(a)+'. Búscalo.'.replace('lo',todo[a].el==='la'?'la':'lo')};
      return{...q,prompt:'¿Dónde está'+(todo[a].el==='las'?'n ':' ')+con(a)+'?',voice:'¿Dónde está'+(todo[a].el==='las'?'n ':' ')+con(a)+'?'};
    });
  }
  if(id==='numbers'){
    const pool=[1,2,3,4,5].slice(0,nivel+2);
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{
      const item=pick(Object.keys(FRUTAS).filter(f=>FRUTAS[f].desde<3&&f!=='uvas')),cuenta=NUMEROS.slice(1,a+1).join(', '),q={...base,answer:a,options:opciones(pool,a,n),nombre:o=>NUMEROS[o],hint:'Cuenta conmigo: '+cuenta+'.',bien:a===1?'Hay uno.':mayus(cuenta)+'. ¡Hay '+NUMEROS[a]+'!'};
      if(nivel===3&&i%2)return{...q,siempre:true,ancho:true,prompt:'¿Cuántos hay?',voice:'¿Cuántos dibujos hay? Cuéntalos.',target:grupo(a,item),ver:numero};
      return{...q,prompt:'¿Dónde hay '+NUMEROS[a]+'?',voice:'¿Dónde hay '+NUMEROS[a]+'?',target:numero(a)+'<span class="target-pips" aria-hidden="true">'+'<i></i>'.repeat(a)+'</span>',ancho:true,ver:o=>grupo(o,item)};
    });
  }
  if(id==='sizes'){
    const pool=nivel===3?['grande','mediano','pequeño']:['grande','pequeño'];
    return elegirObjetivos(pool,POR_RONDA).map(a=>{const item=pick([...hasta(ANIMALES,nivel),...hasta(FRUTAS,1)]);return{...base,prompt:'Toca el '+a,voice:'Toca el dibujo '+a+'.',answer:a,options:shuffle(pool),target:tamano(a,item),ver:o=>tamano(o,item),nombre:o=>o,hint:{grande:'Busca el más grande.',pequeño:'Busca el más pequeño.',mediano:'No es el más grande ni el más pequeño.'}[a],bien:'Es el '+a+'.'}});
  }
  if(id==='homes'){
    const pool=Object.keys(CASAS);
    return elegirObjetivos(pool,POR_RONDA).map(c=>{const a=CASAS[c].de,la=CASAS[c].el+' '+c;return{tipo:'casa',siempre:true,prompt:'¿Dónde vive '+con(a)+'?',voice:nivel===1?mayus(con(a))+' vive en '+la+'. ¡Llév'+(todo[a].el==='la'?'ala':'alo')+' a su casa!':'¿Dónde vive '+con(a)+'? ¡Llév'+(todo[a].el==='la'?'ala':'alo')+' a su casa!',answer:c,options:opciones(pool,c,nivel+1),target:obj(a),ver:casa,nombre:o=>o,hint:mayus(con(a))+' vive en '+la+'.',bien:mayus(con(a))+' vive en '+la+'.'}});
  }
  // Parejas: dos tableros de dos parejas en el nivel 1, y uno de cuatro en los demás.
  const pool=shuffle([...hasta(ANIMALES,nivel),...hasta(FRUTAS,nivel)]),tab=l=>({tipo:'parejas',prompt:'Busca las parejas',voice:'Busca dos dibujos iguales.',cartas:shuffle([...l,...l]),mirar:nivel<3});
  return nivel===1?[tab(pool.slice(0,2)),tab(pool.slice(2,4))]:[tab(pool.slice(0,4))];
}

/* ---------- Partida ---------- */
const tema=()=>saved.topics[worlds[current].id];
function startRound(i){
  if(!worlds[i])return;current=i;const w=worlds[i];
  questions=makeQuestions(w.id,tema().nivel);idx=roundFlowers=primeras=0;
  show('game');
  $('gameArt').style.setProperty('--stage-image','url(assets/'+w.image+'.webp)');$('gameArt').style.setProperty('--stage-filter',w.filter);
  $('gameLabel').textContent=w.title;$('stageHero').style.left='0%';$('stageHero').classList.remove('hop');
  chime('tap');renderQuestion();
}
function renderPath(){
  $('path').innerHTML=Array.from({length:POR_RONDA},(_,i)=>'<div aria-label="'+(i<roundFlowers?'Flor plantada':'Semilla')+'" class="step '+(i<roundFlowers?'bloom':i===roundFlowers?'current':'')+'"><span>'+(i<roundFlowers?flor(current,false):'🌱')+'</span></div>').join('');
  $('runScore').textContent=roundFlowers+'/'+POR_RONDA;
}
function repetir(){const q=questions[idx];if(q)speak(q.voice)}
function ponerMuestra(q){
  const ver=q.siempre||q.muestra||!hayVoz();
  $('target').className='target'+(q.ancho&&ver?' ancho':'');
  $('target').innerHTML=ver?'<span class="sample'+(q.tipo==='casa'?' arrastrable':'')+'">'+q.target+'</span>':'<button class="oreja" id="oreja" aria-label="Escuchar otra vez"><span>👂</span><i></i><i></i><i></i></button>';
  if(!ver)$('oreja').onclick=repetir;
  if(q.tipo==='casa')arrastrar($('target').firstChild);
}
function renderQuestion(){
  if(scene!=='game')return;phase='question';fallos=0;const q=questions[idx];
  $('task').dataset.tipo=q.tipo||'elegir';$('question').textContent=q.prompt;
  $('feedback').className='feedback';$('feedback').textContent={casa:'Arrástralo o toca su casa',globos:'Toca los globos',parejas:'Toca una carta'}[q.tipo]||'Toca un dibujo';
  $('next').classList.add('hidden');$('collectStar').classList.add('hidden');$('sparkles').innerHTML='';
  $('niloBubble').textContent=roundFlowers?'¡Otra semilla!':'¡Vamos, Alba!';renderPath();
  if(q.tipo==='parejas'){$('target').className='target hidden';return parejas(q)}
  ponerMuestra(q);
  if(q.tipo==='globos')return globos(q);
  $('options').className='options n'+q.options.length;$('options').style.setProperty('--cols',q.options.length);
  $('options').innerHTML=q.options.map((o,i)=>'<button class="option" data-option="'+i+'" aria-label="'+esc(mayus(q.nombre(o)))+'"><span class="option-picture">'+q.ver(o)+'</span><span class="option-text">'+esc(mayus(q.nombre(o)))+'</span></button>').join('');
  $('options').querySelectorAll('button').forEach(b=>b.onclick=()=>answer(Number(b.dataset.option),b));
  speak(q.voice);
}
function apuntarFallo(texto,voz){
  fallos++;tema().tries++;persist();chime('gentle');
  $('feedback').className='feedback hint';$('feedback').textContent=texto;$('niloBubble').textContent='¡Tú puedes!';speak(voz);
}
function answer(i,b){
  if(scene!=='game'||phase!=='question'||b.disabled)return;const q=questions[idx];
  if(q.options[i]!==q.answer){
    b.classList.add('wrong');b.disabled=true;apuntarFallo('¡Prueba otro dibujo!','Casi. '+q.hint);
    // Tras el primer fallo aparece la muestra; si solo queda una opción, late.
    if(!q.siempre&&!q.muestra){q.muestra=true;ponerMuestra(q)}
    const quedan=[...$('options').querySelectorAll('button:not(.wrong)')];if(quedan.length===1)quedan[0].classList.add('guide');
    return;
  }
  tema().tries++;b.classList.add('correct');$('options').querySelectorAll('button').forEach(x=>{x.disabled=true;x.classList.remove('guide')});
  if(q.tipo==='casa'){const s=$('target').querySelector('.sample');if(s)s.classList.add('en-casa');b.querySelector('.option-picture').insertAdjacentHTML('beforeend','<span class="vecino">'+q.target+'</span>')}
  else if(!q.muestra&&!q.siempre){$('target').className='target'+(q.ancho?' ancho':'');$('target').innerHTML='<span class="sample">'+q.target+'</span>'}
  premiar('¡Muy bien, Alba! '+q.bien);
}
function sumarFlor(aLaPrimera){
  const t=tema();t.correct++;t.preguntas++;t.flowers++;saved.flowers++;saved.jardin+=current;roundFlowers++;
  if(aLaPrimera){t.primera++;primeras++}persist();
  $('niloBubble').textContent='¡Una flor nueva!';renderPath();chime('correct');
  const h=$('stageHero');h.classList.remove('hop');void h.offsetWidth;h.classList.add('hop');h.style.left=roundFlowers*9+'%';
  $('sparkles').innerHTML=Array.from({length:19},(_,i)=>'<span class="spark" style="--x:'+(35+Math.random()*40)+'%;--y:'+(22+Math.random()*40)+'%;--dx:'+(Math.random()*190-95)+'px;--dy:'+(Math.random()*150-100)+'px;animation-delay:'+i*.018+'s">'+['✦','✧','★'][i%3]+'</span>').join('');
}
function premiar(voz){
  phase='reward';sumarFlor(!fallos);$('feedback').className='feedback good';$('feedback').textContent='¡Muy bien, Alba!';
  $('collectStar').classList.remove('hidden');$('next').classList.remove('hidden');$('next').textContent=roundFlowers>=POR_RONDA?'¡Terminar! 🌼':'¡Siguiente! ★';
  speak(voz);clearTimer();timer=setTimeout(advance,5200); // sigue sola si no toca nada
}
function advance(){
  if(phase!=='reward'||scene!=='game'||!$('modal').classList.contains('hidden'))return;
  clearTimer();stopSpeech();idx++;if(idx>=questions.length)finishRound();else renderQuestion();
}
function finishRound(){
  phase='complete';const t=tema(),antes=t.nivel;saved.rounds++;t.rounds++;
  // Dos rondas perfectas seguidas suben un nivel. Con una o ninguna a la primera, baja.
  if(primeras===POR_RONDA)t.racha++;else if(primeras<3)t.racha=0;
  if(t.racha>=2&&t.nivel<3){t.nivel++;t.racha=0}else if(primeras<=1&&t.nivel>1){t.nivel--;t.racha=0}
  persist();chime('finish');const sube=t.nivel>antes;
  $('collectStar').classList.add('hidden');$('next').classList.add('hidden');
  speak(sube?'¡Bravo, Alba! ¡Has conseguido una estrella nueva! Vamos a plantar tus flores.':'¡Bravo, Alba! Has ganado cuatro flores. ¡Vamos a plantarlas!');
  modal('<div class="modal-flowers">'+flor(current,false).repeat(POR_RONDA)+'</div><h2 id="modalTitle">¡Bravo, Alba!</h2>'+(sube?'<div class="reward-note sube">'+'★'.repeat(t.nivel)+' ¡Nivel '+t.nivel+'!</div>':'<p>¡Has ganado 4 flores!</p>')+'<div class="modal-buttons"><button class="primary" id="plantar">🌱 Plantar mis flores</button><button class="secondary" id="repeatWorld">Jugar otra vez</button></div>',()=>{$('plantar').onclick=()=>{show('garden');renderGarden(POR_RONDA)};$('repeatWorld').onclick=()=>startRound(current)});
}

/* ---------- ¿Dónde vive?: arrastrar el animal, o tocar la casa ---------- */
function arrastrar(el){
  let ini=null;const casas=()=>[...$('options').querySelectorAll('button:not(:disabled)')];
  const cercana=(x,y)=>casas().map(b=>{const r=b.getBoundingClientRect();return{b,d:Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom))}}).sort((a,b)=>a.d-b.d)[0];
  el.onpointerdown=e=>{if(phase!=='question'||ini)return;e.preventDefault();ini={x:e.clientX,y:e.clientY,id:e.pointerId};try{el.setPointerCapture(e.pointerId)}catch{}el.classList.add('cogido')};
  el.onpointermove=e=>{if(!ini||e.pointerId!==ini.id)return;el.style.transform='translate('+(e.clientX-ini.x)+'px,'+(e.clientY-ini.y)+'px) scale(1.12)';const c=cercana(e.clientX,e.clientY);casas().forEach(b=>b.classList.toggle('encima',!!c&&c.b===b&&c.d<25))};
  const fin=(e,vale)=>{
    if(!ini||e.pointerId!==ini.id)return;const movido=Math.hypot(e.clientX-ini.x,e.clientY-ini.y);ini=null;
    el.classList.remove('cogido');el.style.transform='';casas().forEach(b=>b.classList.remove('encima'));if(!vale)return;
    if(movido<12)return repetir();const c=cercana(e.clientX,e.clientY);if(c&&c.d<25)answer(Number(c.b.dataset.option),c.b);
  };
  el.onpointerup=e=>fin(e,true);el.onpointercancel=e=>fin(e,false);
}

/* ---------- Globos ---------- */
function globos(q){
  const buenos=3,resto=q.colores.filter(c=>c!==q.answer),l=shuffle([...Array(buenos).fill(q.answer),...Array.from({length:q.cuantos-buenos},(_,i)=>resto[i%resto.length])]);let quedan=buenos;
  $('options').className='options globos';$('options').style.setProperty('--cols',q.cuantos/2);
  $('options').innerHTML=l.map((c,i)=>'<button class="globo" data-c="'+c+'" aria-label="Globo '+c+'" style="--d:-'+(i*.63).toFixed(2)+'s">'+globo(COLORES[c].hex)+'</button>').join('');
  $('options').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    if(phase!=='question'||b.disabled)return;
    if(b.dataset.c!==q.answer){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');apuntarFallo('¡Ese es '+b.dataset.c+'!','Ese es '+b.dataset.c+'. Busca el '+q.answer+'.');if(!q.muestra){q.muestra=true;ponerMuestra(q)}return}
    b.disabled=true;b.classList.add('pum');tema().tries++;chime('pop');quedan--;
    if(quedan){$('feedback').className='feedback good';$('feedback').textContent=quedan===1?'¡Queda uno!':'¡Quedan '+NUMEROS[quedan]+'!';speak(q.answer)}
    else premiar('¡Pum! ¡Muy bien, Alba! Has explotado los globos de color '+q.answer+'.');
  });
  speak(q.voice);
}

/* ---------- Parejas ---------- */
function parejas(q){
  const tablero=idx;let abiertas=[],quieto=true,hechas=0,errores=0;const vivo=()=>scene==='game'&&phase==='question'&&idx===tablero&&$('options').contains(cartas[0]);
  $('options').className='options cartas c'+q.cartas.length;$('options').style.setProperty('--cols',q.cartas.length/2);
  $('options').innerHTML=q.cartas.map((c,i)=>'<button class="carta'+(q.mirar?' vista':'')+'" data-c="'+esc(c)+'" aria-label="Carta '+(i+1)+'"><span class="cara">'+obj(c)+'</span><span class="dorso">'+flor(8,false)+'</span></button>').join('');
  const cartas=[...$('options').querySelectorAll('button')];
  if(q.mirar){$('feedback').textContent='¡Míralas bien!';speak('Mira bien dónde están. Luego busca dos iguales.');setTimeout(()=>{if(vivo()){cartas.forEach(c=>c.classList.remove('vista'));$('feedback').textContent='Toca una carta';quieto=false}},q.cartas.length>4?4500:3200)}
  else{quieto=false;speak(q.voice)}
  cartas.forEach(b=>b.onclick=()=>{
    if(!vivo()||quieto||b.classList.contains('vista'))return;
    b.classList.add('vista');b.setAttribute('aria-label',mayus(b.dataset.c));abiertas.push(b);tema().tries++;
    if(abiertas.length<2){chime('tap');return speak(b.dataset.c)}
    const [x,y]=abiertas;abiertas=[];
    if(x.dataset.c===y.dataset.c){
      x.classList.add('hecha');y.classList.add('hecha');hechas++;
      // Equivocarse es parte del juego: se permite un error por pareja antes de contarlo.
      sumarFlor(errores<=1);errores=0;$('feedback').className='feedback good';$('feedback').textContent='¡Una pareja!';speak('¡Muy bien! Dos '+(todo[x.dataset.c].el==='las'?x.dataset.c:plural(x.dataset.c))+'.');
      if(hechas===q.cartas.length/2){phase='reward';$('next').classList.remove('hidden');$('next').textContent=roundFlowers>=POR_RONDA?'¡Terminar! 🌼':'¡Más cartas! ★';clearTimer();timer=setTimeout(advance,5200)}
    }else{
      errores++;quieto=true;speak(b.dataset.c);$('feedback').className='feedback hint';$('feedback').textContent='No son iguales. ¡Otra vez!';
      setTimeout(()=>{if(vivo()){[x,y].forEach((c,i)=>{c.classList.remove('vista');c.setAttribute('aria-label','Carta '+(cartas.indexOf(c)+1))});quieto=false}},1500);
    }
  });
}
const plural=p=>({ratón:'ratones',pez:'peces'})[p]||(/[aeiouáéó]$/.test(p)?p+'s':p+'es');

/* ---------- Botones fijos ---------- */
function pedirSalir(){
  if(scene!=='game'||phase==='complete'||!$('modal').classList.contains('hidden'))return;clearTimer();stopSpeech();speak('¿Seguimos jugando?');
  modal('<h2 id="modalTitle">¿Seguimos jugando?</h2><div class="modal-buttons"><button class="primary giant" id="seguir"><span class="play-icon">▶</span> Seguir</button><button class="secondary" id="salir">Salir al mapa</button></div>',()=>{$('seguir').onclick=()=>{closeModal();if(phase==='reward')timer=setTimeout(advance,1500);else repetir()};$('salir').onclick=()=>show('map')});
}
document.querySelectorAll('[data-sound]').forEach(b=>b.onclick=toggleSound);
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show(b.dataset.back));
$('play').onclick=()=>{chime('tap');show('map');speak('Alba, toca el dibujo que quieras descubrir.')};
$('stickers').onclick=()=>{pagina=1e9;show('garden')};$('gardenPlay').onclick=()=>show('map');
$('gardenPrev').onclick=()=>{pagina--;chime('tap');renderGarden()};$('gardenNext').onclick=()=>{pagina++;chime('tap');renderGarden()};
mantener($('family'),()=>show('parents'));
$('leave').onclick=pedirSalir;
$('listen').onclick=()=>{if(!saved.sound){saved.sound=true;persist();updateSound()}if(phase==='question')repetir();else speak('¡Muy bien, Alba! Has ganado una flor.')};
$('collectStar').onclick=$('next').onclick=advance;
window.addEventListener('keydown',e=>{
  if(scene!=='game'||!$('modal').classList.contains('hidden'))return;
  if(phase==='question'&&/^[1-8]$/.test(e.key)){const b=$('options').querySelectorAll('button')[Number(e.key)-1];if(b)b.click()}
  else if(e.key==='Escape')pedirSalir();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech()});
const testAtlas=new Image();testAtlas.onerror=()=>{atlasFailed=true;document.querySelectorAll('.object.asset').forEach(x=>{x.classList.remove('asset');x.innerHTML=emoji(todo[x.dataset.n].emoji)})};testAtlas.src='assets/objetos.webp';
document.querySelectorAll('img[src*="nilo"]').forEach(im=>im.onerror=()=>{im.style.display='none';const f=document.createElement('span');f.textContent='🦊';f.style.fontSize='clamp(5rem,15vw,12rem)';im.parentElement.append(f)});
show('home');
