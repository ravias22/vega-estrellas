'use strict';
/* ============================================================
   JUEGO: guardado, voz, pantallas y reglas.
   El contenido está en datos.js y las imágenes en dibujos.js.
   ============================================================ */
const $=id=>document.getElementById(id);
const POR_RONDA=4;

/* ---------- Guardado ---------- */
const dataKey='alba-jardin-magico-2026-v1'; // misma clave que la primera versión: conserva las flores
const ficha=()=>({flowers:0,rounds:0,tries:0,correct:0,preguntas:0,primera:0,nivel:NIVEL_INICIAL,racha:0}); // racha: rondas flojas seguidas
const defaults=()=>({version:4,sound:true,flowers:0,rounds:0,jardin:'',custom:{plants:[0,0,0],decor:[],pets:[],care:0},topics:Object.fromEntries(worlds.map(w=>[w.id,ficha()]))});
let saved=defaults();
try{
  const s=JSON.parse(localStorage.getItem(dataKey)||'null');
  if(s&&s.topics){
    const ok=defaults(),num=v=>Math.max(0,Math.floor(Number(v))||0);
    ok.sound=s.sound!==false;ok.flowers=num(s.flowers);ok.rounds=num(s.rounds);
    for(const w of worlds)if(s.topics[w.id])for(const k in ok.topics[w.id])if(s.topics[w.id][k]!==undefined)ok.topics[w.id][k]=num(s.topics[w.id][k]);
    for(const w of worlds){const t=ok.topics[w.id];t.nivel=Math.min(NIVEL_MAX,Math.max(1,t.nivel));
      // Las partidas anteriores a esta versión empiezan, como mínimo, en el nivel inicial nuevo.
      if(s.version<3){t.nivel=Math.max(NIVEL_INICIAL,t.nivel);t.racha=0}}
    // El jardín es una lista de flores: una cifra por flor, con el número de su actividad.
    ok.jardin=typeof s.jardin==='string'?s.jardin.replace(/[^0-9a-f]/g,''):worlds.map((w,i)=>i.toString(36).repeat(Math.min(400,ok.topics[w.id].flowers))).join('');
    if(s.custom&&typeof s.custom==='object'){
      ok.custom.plants=[0,1,2].map(i=>Math.min(2,num(s.custom.plants?.[i])));
      for(const key of ['decor','pets'])ok.custom[key]=Array.isArray(s.custom[key])?s.custom[key].filter(x=>typeof x==='string').slice(0,8):[];
      ok.custom.care=num(s.custom.care);
    }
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
function stopSpeech(){stopAnimal();niloAnim('');try{window.speechSynthesis?.cancel()}catch{}}
const voces=()=>{try{return window.speechSynthesis?window.speechSynthesis.getVoices():[]}catch{return[]}};
function speak(str){if(!saved.sound||!('speechSynthesis' in window))return;try{stopSpeech();const u=new SpeechSynthesisUtterance(str);u.lang='es-ES';u.rate=.8;u.pitch=1.12;const l=voces(),v=l.find(v=>v.lang.toLowerCase().replace('_','-')==='es-es')||l.find(v=>v.lang.toLowerCase().startsWith('es'));if(v)u.voice=v;u.onstart=()=>niloAnim('talk');u.onend=()=>niloAnim('');u.onerror=e=>{niloAnim('');if(e.error==='canceled'||e.error==='interrupted')return;if(scene==='game'&&phase==='question'){const q=questions[idx];if(q?.tipo==='farm')sample('<button class="sound-animal" aria-label="Escuchar el sonido">'+obj(q.answer)+'</button>');else if(q?.tipo==='emotions')sample('<span class="sample">'+obj(q.answer)+'</span>');else if(q&&!NUEVOS.includes(q.tipo)&&q.tipo!=='parejas'){q.muestra=true;ponerMuestra(q)}}};window.speechSynthesis.speak(u)}catch{}}
// Sin voz en español no tendría ninguna pista: en ese caso se enseña siempre la muestra.
function hayVoz(){if(!saved.sound||!('speechSynthesis' in window))return false;const l=voces();return !l.length||l.some(v=>v.lang.toLowerCase().startsWith('es'))}
try{window.speechSynthesis?.getVoices()}catch{}

/* ---------- Pantallas ---------- */
let scene='home',current=0,questions=[],idx=0,phase='idle',timer=null,roundFlowers=0,primeras=0,fallos=0,pagina=0;
function clearTimer(){clearTimeout(timer);timer=null}
function closeModal(){$('modal').classList.add('hidden');$('modalInner').innerHTML=''}
function modal(html,bind){$('modalInner').innerHTML=html;$('modal').classList.remove('hidden');if(bind)bind()}
function show(id){
  clearTimer();stopSpeech();closeModal();scene=id;if(id!=='game'){phase='idle';$('stageHero').classList.remove('talking','dancing')};
  for(const s of document.querySelectorAll('.screen'))s.classList.toggle('hidden',s.id!==id);
  if(id==='home')$('homeCount').textContent=saved.flowers;
  if(id==='map')renderMap();if(id==='garden')renderGarden();if(id==='parents')renderParents();updateSound();
}
function updateSound(){document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=saved.sound?'🔊':'🔇';b.setAttribute('aria-pressed',String(saved.sound));b.setAttribute('aria-label',saved.sound?'Desactivar sonido':'Activar sonido')})}
function toggleSound(){saved.sound=!saved.sound;persist();updateSound();if(!saved.sound){stopSpeech();if(scene==='game'&&phase==='question'){const q=questions[idx];if(q.tipo==='farm'||q.tipo==='music')q.replay();else if(q.tipo==='emotions')sample('<span class="sample">'+obj(q.answer)+'</span>');else if(!NUEVOS.includes(q.tipo)&&q.tipo!=='parejas')ponerMuestra(q)}}else if(scene==='game'&&phase==='question')repetir();else chime('tap')}
function renderMap(){
  $('mapGrid').innerHTML=worlds.map((w,i)=>{const t=saved.topics[w.id];return '<button data-world="'+i+'" class="map-card" style="--tint:'+w.tint+';--edge:'+w.edge+'" aria-label="Jugar a '+esc(w.title)+', nivel '+t.nivel+'"><span class="map-item">'+iconoMapa(w.id)+'</span><span class="map-title">'+esc(w.title)+'</span><span class="map-level" aria-hidden="true">'+'★'.repeat(t.nivel)+'<i>'+'★'.repeat(NIVEL_MAX-t.nivel)+'</i></span></button>'}).join('');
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
  '<div class="parent-card"><h3>Qué va aprendiendo</h3>'+worlds.map((w,i)=>{const t=saved.topics[w.id];return '<div class="parent-row"><span class="parent-name"><i class="mini-flor">'+flor(i,false)+'</i><span>'+esc(w.title)+'<small>'+(t.preguntas?t.primera+' de '+t.preguntas+' a la primera':'Aún sin datos')+'</small></span></span><span class="niveles" role="group" aria-label="Nivel de '+esc(w.title)+'">'+[1,2,3,4].map(n=>'<button data-tema="'+w.id+'" data-nivel="'+n+'" class="'+(t.nivel===n?'on':'')+'" aria-pressed="'+(t.nivel===n)+'" aria-label="Nivel '+n+'">'+n+'</button>').join('')+'</span></div>'}).join('')+
  '<p><b>Niveles.</b> '+EXPLICA_NIVEL.join(' ')+'</p><p>Sube al completar una aventura acertando todo a la primera, y baja tras dos seguidas que le cuesten. También puedes cambiarlo tú aquí.</p></div>'+
  '<div class="parent-card"><h3>Sonido</h3><div class="parent-row"><span>Sonido y voz en español</span><button class="secondary" id="parentSound">'+(saved.sound?'Activados':'Desactivados')+'</button></div>'+(hayVoz()?'<p>A partir del nivel 2 se juega escuchando. Comprueba que el volumen está alto.</p>':'<p><b>Ahora no hay voz en español disponible.</b> Por eso se enseña siempre el dibujo de muestra, en cualquier nivel.</p>')+'</div>'+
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
    return '<button class="planta'+(nueva?' nueva':'')+'" data-t="'+t+'" aria-label="Flor de '+esc(worlds[parseInt(t,36)].title)+'" style="left:'+x.toFixed(1)+'%;bottom:'+y.toFixed(1)+'%;width:'+tam+'%;z-index:'+(fila+1)+';--retraso:'+(nueva?.5+(ini+k-(total-nuevas))*.75:0)+'s">'+flor(parseInt(t,36))+'</button>'}).join('')+
    Array.from({length:Math.min(5,Math.floor(total/8))},(_,i)=>'<span class="mariposa" aria-hidden="true" style="left:'+(12+i*18)+'%;top:'+(10+azarFijo(i+5)*26)+'%;animation-delay:-'+i*1.7+'s">'+emoji('🦋')+'</span>').join('');
  $('gardenScene').querySelectorAll('.planta').forEach(b=>b.onclick=()=>{b.classList.remove('baila','nueva');void b.offsetWidth;b.classList.add('baila');notas([[262,294,330,349,392,440,494,523,587][parseInt(b.dataset.t,36)%9]*1.5],.1,.11)});
  $('gardenPrev').classList.toggle('hidden',pagina===0);$('gardenNext').classList.toggle('hidden',pagina>=paginas-1);
  $('gardenPage').textContent=paginas>1?'Jardín '+(pagina+1)+' de '+paginas:'';
  renderCustomGarden();
  if(nuevas){for(let i=0;i<nuevas;i++)setTimeout(()=>{if(scene==='garden')chime('crece')},500+i*750);speak('¡Mira cómo crecen tus flores!')}
}

/* ---------- Preguntas ----------
   1: con muestra y dos dibujos.  2: solo la voz y tres dibujos.
   3: cuatro dibujos y preguntas más difíciles.  4: hay que pensar:
   adivinanzas, series, sumas o dos condiciones a la vez. */
const opciones=(pool,ans,n)=>shuffle([ans,...shuffle(pool.filter(x=>x!==ans)).slice(0,n-1)]);
function elegirObjetivos(pool,n){let t=shuffle(pool);while(t.length<n)t=t.concat(shuffle(pool));for(let i=1;i<t.length;i++)if(t[i]===t[i-1]){const j=t.findIndex((x,k)=>k>i&&x!==t[i]);if(j>0)[t[i],t[j]]=[t[j],t[i]]}return t.slice(0,n)}
const esSon=a=>todo[a].el==='las'?'Son ':'Es ',estan=a=>todo[a].el==='las'?'están ':'está ';
// "¿Qué sigue?": muestra una serie que se repite y hay que continuarla.
function preguntaSerie(base,pool,ver,nombre,art){
  const [a,b,c,d]=shuffle(pool),molde=pick([[a,b],[a,a,b],[a,b,c],[a,b,b]]),largo=5;
  const l=Array.from({length:largo},(_,i)=>molde[i%molde.length]),r=molde[largo%molde.length];
  return{...base,siempre:true,ancho:true,prompt:'¿Qué sigue?',voice:'Mira la fila. ¿Qué dibujo sigue?',answer:r,options:shuffle([...new Set([a,b,c,d])]),target:serie(l.map(ver)),ver,nombre,hint:'Dilo conmigo: '+l.map(nombre).join(', ')+'… ¿y ahora?',bien:'¡Eso es! Sigue '+art(r)+'.'};
}
function makeQuestions(id,nivel){
  if(NUEVOS.includes(id))return newQuestions(id,nivel);
  const n=[2,3,4,4][nivel-1],base={muestra:nivel===1,nivel};
  if(id==='colors'){
    const pool=hasta(COLORES,nivel);
    if(nivel===4){
      const cosas=Object.keys(todo).filter(k=>todo[k].c);
      return elegirObjetivos(cosas,POR_RONDA).map((a,i)=>{
        const c=todo[a].c;
        if(i%2)return{...base,prompt:'¿Qué es de color '+c+'?',voice:'¿Qué es de color '+c+'?',answer:a,options:shuffle([a,...shuffle(cosas).filter((x,k,l)=>todo[x].c!==c&&l.findIndex(y=>todo[y].c===todo[x].c)===k).slice(0,3)]),target:color(c),ver:obj,nombre:o=>o,hint:'Busca algo de color '+c+'.',bien:mayus(con(a))+(todo[a].el==='las'?' son':' es')+' de color '+c+'.'};
        return{...base,prompt:'¿De qué color '+(todo[a].el==='las'?'son ':'es ')+con(a)+'?',voice:'¿De qué color '+(todo[a].el==='las'?'son ':'es ')+con(a)+'?',answer:c,options:opciones(pool,c,n),target:obj(a),ver:color,nombre:o=>o,hint:'Piensa en '+con(a)+'.',bien:mayus(con(a))+(todo[a].el==='las'?' son':' es')+' de color '+c+'.'};
      });
    }
    return elegirObjetivos(pool,POR_RONDA).map(a=>({...base,prompt:'Toca el '+a,voice:'Toca el color '+a+'.',answer:a,options:opciones(pool,a,n),target:color(a),ver:color,nombre:o=>o,hint:'Busca el color '+a+'.',bien:'Es el color '+a+'.'}));
  }
  if(id==='balloons'){
    const pool=hasta(COLORES,nivel);
    return elegirObjetivos(pool,POR_RONDA).map(a=>{
      // En el nivel 4 hay que recordar dos colores a la vez.
      const buscar=nivel===4?[a,pick(pool.filter(c=>c!==a))]:[a],otros=shuffle(pool.filter(c=>!buscar.includes(c))).slice(0,[1,2,3,3][nivel-1]);
      return{...base,tipo:'globos',prompt:buscar.length>1?'¡Explota dos colores!':'¡Explota los globos!',voice:'¡Explota los globos de color '+buscar.join(' y '+(buscar.length>1?'de color ':''))+'!',buscar,otros,veces:nivel===4?2:3,cuantos:[6,8,10,10][nivel-1],target:buscar.map(c=>globo(COLORES[c].hex)).join('')};
    });
  }
  if(id==='shapes'){
    const pool=hasta(FORMAS,nivel),tinte=['#5caee6','#e88b79','#eebf3f','#7fc55c'],la=a=>FORMAS[a].el+' '+a;
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{
      if(nivel===4&&i%2){const f=shuffle(pool).slice(0,4),cs=Object.fromEntries(f.map((x,k)=>[x,tinte[k]]));return preguntaSerie(base,f,o=>shape(o,cs[o]),o=>o,la)}
      if(nivel===4){
        // Forma y color a la vez: las otras tarjetas aciertan solo en una de las dos cosas.
        const cs=['rojo','azul','amarillo','verde','morado'],c=pick(cs),c2=pick(cs.filter(x=>x!==c)),f2=pick(pool.filter(x=>x!==a)),k=(f,x)=>f+'|'+x;
        const dice=o=>{const[f,x]=o.split('|');return f+' '+(FORMAS[f].el==='la'?COLORES[x].fem||x:x)},ver=o=>{const[f,x]=o.split('|');return shape(f,COLORES[x].hex)},r=k(a,c),txt=FORMAS[a].el+' '+dice(r);
        return{...base,prompt:'Toca '+txt,voice:'Toca '+txt+'.',answer:r,options:shuffle([r,k(a,c2),k(f2,c),k(f2,c2)]),target:ver(r),ver,nombre:dice,hint:'Busca '+txt+'. Fíjate en la forma y en el color.',bien:'Es '+txt+'.'};
      }
      const ver=o=>shape(o,tinte[i]);return{...base,prompt:'Toca '+la(a),voice:'Toca '+la(a)+'.',answer:a,options:opciones(pool,a,n),target:ver(a),ver,nombre:o=>o,hint:'Busca '+la(a)+'.',bien:'Es '+la(a)+'.'};
    });
  }
  if(id==='animals'||id==='fruit'){
    const animal=id==='animals',lista=animal?ANIMALES:FRUTAS,pool=hasta(lista,nivel);
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{
      const lo=todo[a].el==='las'?'las':todo[a].el==='la'?'la':'lo',q={...base,answer:a,options:opciones(pool,a,n),target:obj(a),ver:obj,nombre:o=>o,hint:'Busca '+con(a)+'.',bien:esSon(a)+con(a)+'.'};
      if(todo[a].hace)q.bien=mayus(con(a))+' hace '+todo[a].hace+'.';
      if(nivel===4&&i===3){
        if(animal)return preguntaSerie(base,pool,obj,o=>o,con);
        const intruso=pick(hasta(ANIMALES,3));return{...base,prompt:'¿Cuál no es una fruta?',voice:'¿Cuál no es una fruta?',answer:intruso,options:shuffle([intruso,...shuffle(pool).slice(0,3)]),target:obj(intruso),ver:obj,nombre:o=>o,hint:'Busca el que no se come de postre. ¡Es un animal!',bien:mayus(con(intruso))+' no es una fruta. ¡Es un animal!'};
      }
      if(nivel===4)return{...q,prompt:animal?'¿Quién es?':'¿Qué fruta es?',voice:todo[a].pista+'. '+(animal?'¿Quién es?':'¿Qué fruta es?'),hint:todo[a].pista+'.',bien:'¡'+esSon(a)+con(a)+'! '+todo[a].pista+'.'};
      if(nivel===3&&todo[a].hace&&i%2)return{...q,prompt:'¿Quién hace así?',voice:'¿Quién hace '+todo[a].hace+'?',hint:'Es '+con(a)+'. Búsca'+lo+'.'};
      return{...q,prompt:'¿Dónde '+estan(a)+con(a)+'?',voice:'¿Dónde '+estan(a)+con(a)+'?'};
    });
  }
  if(id==='numbers'){
    const contables=Object.keys(FRUTAS).filter(f=>!['uvas','cerezas'].includes(f)),cuenta=a=>NUMEROS.slice(1,a+1).join(', ');
    const pool=nivel===4?[0,1,2,3]:nivel===3?[3,4,5,6]:[1,2,3,4,5].slice(0,nivel===1?3:5);
    return elegirObjetivos(pool,POR_RONDA).map((a,i)=>{
      const item=pick(contables),cifras=(r,max)=>{const l=[r];for(const x of shuffle([r-1,r+1,r-2,r+2,r-3,r+3]))if(l.length<n&&x>0&&x<=max)l.push(x);return shuffle(l)};
      const q={...base,nombre:o=>NUMEROS[o]};
      const cuantos=r=>({...q,siempre:true,ancho:true,prompt:'¿Cuántos hay?',voice:'¿Cuántos dibujos hay? Cuéntalos.',answer:r,options:cifras(r,10),target:grupo(r,item),ver:numero,hint:'Cuenta conmigo: '+cuenta(r)+'.',bien:mayus(cuenta(r))+'. ¡Hay '+NUMEROS[r]+'!'});
      if(nivel===4){
        if(a<2){const x=azar(2,5),y=azar(1,a?4:2);return{...q,siempre:true,ancho:true,prompt:'¿Cuántos hay ahora?',voice:'Hay '+NUMEROS[x]+' dibujos y '+(y===1?'llega uno más':'llegan '+NUMEROS[y]+' más')+'. ¿Cuántos hay ahora?',answer:x+y,options:cifras(x+y,10),target:'<span class="mas">'+grupo(x,item)+'<b>+</b>'+grupo(y,item)+'</span>',ver:numero,hint:'Cuéntalos todos: '+cuenta(x+y)+'.',bien:mayus(NUMEROS[x])+' y '+NUMEROS[y]+' son '+NUMEROS[x+y]+'.'}}
        if(a===2){const l=shuffle([2,3,4,5,6]).slice(0,3),mas=Math.random()<.5,r=mas?Math.max(...l):Math.min(...l);return{...q,prompt:'¿Dónde hay '+(mas?'más':'menos')+'?',voice:'¿Dónde hay '+(mas?'más':'menos')+' dibujos?',answer:r,options:l,target:grupo(r,item),ancho:true,ver:o=>grupo(o,item),hint:'Cuenta los dibujos de cada tarjeta.',bien:'¡Sí! Ahí hay '+NUMEROS[r]+'.'}}
        const r=azar(5,10);return{...q,prompt:'Toca el número que oyes',voice:'Toca el '+NUMEROS[r]+'.',answer:r,options:cifras(r,10),target:numero(r),ver:numero,nombre:()=>'',hint:'Busca el '+NUMEROS[r]+'.',bien:'Es el '+NUMEROS[r]+'.'};
      }
      if(nivel===3&&i%2)return cuantos(azar(5,10));
      return{...q,answer:a,options:opciones(pool,a,Math.min(3,n)),prompt:'¿Dónde hay '+NUMEROS[a]+'?',voice:'¿Dónde hay '+NUMEROS[a]+'?',target:numero(a)+'<span class="target-pips" aria-hidden="true">'+'<i></i>'.repeat(a)+'</span>',ancho:true,ver:o=>grupo(o,item),hint:'Cuenta conmigo: '+cuenta(a)+'.',bien:a===1?'Hay uno.':mayus(cuenta(a))+'. ¡Hay '+NUMEROS[a]+'!'};
    });
  }
  if(id==='sizes'){
    if(nivel>=3)return Array.from({length:POR_RONDA},(_,i)=>{
      // Tocar los dibujos en orden. En el nivel 4 son cuatro y también al revés.
      const item=pick([...hasta(ANIMALES,nivel),...hasta(FRUTAS,nivel)]),t=nivel===4?[1,2,3,4]:[1,2,4],baja=nivel===4&&i%2===1;
      return{...base,tipo:'orden',siempre:true,prompt:baja?'Del más grande al más pequeño':'Del más pequeño al más grande',voice:baja?'Tócalos en orden: del más grande al más pequeño.':'Tócalos en orden: del más pequeño al más grande.',orden:baja?[...t].reverse():t,options:shuffle(t),target:'<span class="'+(baja?'baja':'')+'">'+escalera+'</span>',ancho:true,ver:o=>tamano('t'+o,item),hint:baja?'Ahora, el más grande de los que quedan.':'Ahora, el más pequeño de los que quedan.'};
    });
    const pool=nivel===1?['grande','pequeño']:['grande','mediano','pequeño'];
    return elegirObjetivos(pool,POR_RONDA).map(a=>{const item=pick([...hasta(ANIMALES,nivel),...hasta(FRUTAS,1)]);return{...base,prompt:'Toca el '+a,voice:'Toca el dibujo '+a+'.',answer:a,options:shuffle(pool),target:tamano(a,item),ver:o=>tamano(o,item),nombre:o=>o,hint:{grande:'Busca el más grande.',pequeño:'Busca el más pequeño.',mediano:'No es el más grande ni el más pequeño.'}[a],bien:'Es el '+a+'.'}});
  }
  if(id==='homes'){
    const pool=Object.keys(CASAS),vecinos=pool.map(c=>CASAS[c].de);
    return elegirObjetivos(pool,POR_RONDA).map((c,i)=>{
      const a=CASAS[c].de,la=CASAS[c].el+' '+c,ll='¡Llév'+(todo[a].el==='la'?'ala':'alo')+' a su casa!',vive=mayus(con(a))+' vive en '+la+'.';
      // En el nivel 4, la mitad son al revés: de quién es esa casa.
      if(nivel===4&&i%2)return{...base,siempre:true,prompt:'¿Quién vive aquí?',voice:'¿Quién vive en '+la+'?',answer:a,options:opciones(vecinos,a,4),target:casa(c),ver:obj,nombre:o=>o,hint:todo[a].pista?todo[a].pista+'.':'Vuela y hace miel.',bien:vive};
      return{...base,tipo:'casa',siempre:true,prompt:'¿Dónde vive '+con(a)+'?',voice:nivel===1?vive+' '+ll:nivel===4?(todo[a].pista||'Vuela y hace miel')+'. '+ll:'¿Dónde vive '+con(a)+'? '+ll,answer:c,options:opciones(pool,c,[2,3,4,5][nivel-1]),target:obj(a),ver:casa,nombre:o=>o,hint:vive,bien:vive};
    });
  }
  // Parejas: 2 + 2, cuatro mirando antes, cuatro sin mirar y seis.
  const pool=shuffle([...hasta(ANIMALES,nivel),...hasta(FRUTAS,nivel)]),tab=l=>({tipo:'parejas',prompt:'Busca las parejas',voice:'Busca dos dibujos iguales.',cartas:shuffle([...l,...l]),mirar:nivel<3});
  return nivel===1?[tab(pool.slice(0,2)),tab(pool.slice(2,4))]:[tab(pool.slice(0,nivel===4?6:4))];
}
const azar=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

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
function repetir(){const q=questions[idx];if(q){if(q.replay)q.replay();else speak(q.voice)}}
function ponerMuestra(q){
  const ver=q.siempre||q.muestra||!hayVoz();
  $('target').className='target'+(q.ancho&&ver?' ancho':'');
  $('target').innerHTML=ver?'<span class="sample'+(q.tipo==='casa'?' arrastrable':'')+'">'+q.target+'</span>':'<button class="oreja" id="oreja" aria-label="Escuchar otra vez"><span>👂</span><i></i><i></i><i></i></button>';
  if(!ver)$('oreja').onclick=repetir;
  if(q.tipo==='casa')arrastrar($('target').firstChild);
}
function renderQuestion(){
  if(scene!=='game')return;phase='question';fallos=0;const q=questions[idx];$('target').onclick=null;
  $('task').dataset.tipo=q.tipo||'elegir';$('question').textContent=q.prompt;
  $('feedback').className='feedback';$('feedback').textContent={casa:'Arrástralo o toca su casa',globos:'Toca los globos',parejas:'Toca una carta',orden:'Tócalos en orden'}[q.tipo]||'Toca un dibujo';
  $('next').classList.add('hidden');$('collectStar').classList.add('hidden');$('sparkles').innerHTML='';
  $('niloBubble').textContent=roundFlowers?'¡Otra semilla!':'¡Vamos, Alba!';renderPath();
  if(NUEVOS.includes(q.tipo))return renderNew(q);
  if(q.tipo==='parejas'){$('target').className='target hidden';return parejas(q)}
  ponerMuestra(q);
  if(q.tipo==='globos')return globos(q);
  if(q.tipo==='orden')return ordenar(q);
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
    // En los niveles 3 y 4 la muestra espera al segundo fallo.
    if(!q.siempre&&!q.muestra&&fallos>=(q.nivel>2?2:1)){q.muestra=true;ponerMuestra(q)}
    const quedan=[...$('options').querySelectorAll('button:not(.wrong)')];if(quedan.length===1)quedan[0].classList.add('guide');
    return;
  }
  tema().tries++;b.classList.add('correct');$('options').querySelectorAll('button').forEach(x=>{x.disabled=true;x.classList.remove('guide')});
  if(q.tipo==='casa'){const s=$('target').querySelector('.sample');if(s)s.classList.add('en-casa');b.querySelector('.option-picture').insertAdjacentHTML('beforeend','<span class="vecino">'+q.target+'</span>')}
  else if(!q.muestra&&!q.siempre){$('target').className='target'+(q.ancho?' ancho':'');$('target').innerHTML='<span class="sample">'+q.target+'</span>'}
  premiar('¡Muy bien, Alba! '+q.bien);
  if(worlds[current].id==='animals'&&typeof q.answer==='string'&&ANIMALES[q.answer]?.hace){const actual=q;setTimeout(()=>{if(scene==='game'&&questions[idx]===actual&&phase==='reward'&&saved.sound)animalSound(actual.answer)},2000)}

}
function sumarFlor(aLaPrimera){
  const t=tema();t.correct++;t.preguntas++;t.flowers++;saved.flowers++;saved.jardin+=current.toString(36);roundFlowers++;
  if(aLaPrimera){t.primera++;primeras++}persist();
  $('niloBubble').textContent='¡Una flor nueva!';renderPath();chime('correct');niloAnim('dance');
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
  // Todo a la primera: sube un nivel. Dos rondas flojas seguidas: baja uno.
  if(primeras===POR_RONDA){t.racha=0;if(t.nivel<NIVEL_MAX)t.nivel++}
  else if(primeras<=1){if(++t.racha>=2){t.racha=0;if(t.nivel>1)t.nivel--}}else t.racha=0;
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

/* ---------- Ordenar por tamaño ---------- */
function ordenar(q){
  let paso=0;$('options').className='options n'+q.options.length;$('options').style.setProperty('--cols',q.options.length);
  $('options').innerHTML=q.options.map((o,i)=>'<button class="option" aria-label="Dibujo de tamaño '+o+'"><span class="option-picture">'+q.ver(o)+'</span><span class="option-text">&nbsp;</span></button>').join('');
  $('options').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    if(phase!=='question'||b.disabled)return;
    if(q.options[i]!==q.orden[paso]){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');return apuntarFallo('¡Ese todavía no!','Todavía no. '+q.hint)}
    paso++;b.disabled=true;b.classList.add('correct');b.querySelector('.option-text').innerHTML='<span class="puesto">'+paso+'</span>';tema().tries++;
    if(paso<q.orden.length){notas([440+paso*110]);$('feedback').className='feedback good';$('feedback').textContent='¡Bien! ¿Y ahora?';speak(NUMEROS[paso])}
    else premiar('¡Muy bien, Alba! ¡Los has ordenado todos!');
  });
  speak(q.voice);
}

/* ---------- Globos ---------- */
function globos(q){
  const buenos=q.buscar.flatMap(c=>Array(q.veces).fill(c)),l=shuffle([...buenos,...Array.from({length:q.cuantos-buenos.length},(_,i)=>q.otros[i%q.otros.length])]);let quedan=buenos.length;
  $('options').className='options globos g'+q.cuantos;$('options').style.setProperty('--cols',q.cuantos/2);
  $('options').innerHTML=l.map((c,i)=>'<button class="globo" data-c="'+c+'" aria-label="Globo '+c+'" style="--d:-'+(i*.63).toFixed(2)+'s">'+globo(COLORES[c].hex)+'</button>').join('');
  $('options').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    if(phase!=='question'||b.disabled)return;const c=b.dataset.c;
    if(!q.buscar.includes(c)){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');apuntarFallo('¡Ese es '+c+'!','Ese es '+c+'. Busca '+q.buscar.join(' y ')+'.');if(!q.muestra&&fallos>=(q.nivel>2?2:1)){q.muestra=true;ponerMuestra(q)}return}
    b.disabled=true;b.classList.add('pum');tema().tries++;chime('pop');quedan--;
    if(quedan){$('feedback').className='feedback good';$('feedback').textContent=quedan===1?'¡Queda uno!':'¡Quedan '+NUMEROS[quedan]+'!';speak(c)}
    else premiar('¡Pum! ¡Muy bien, Alba! Has explotado los globos de color '+q.buscar.join(' y ')+'.');
  });
  speak(q.voice);
}

/* ---------- Parejas ---------- */
function parejas(q){
  const tablero=idx,total=q.cartas.length/2,flores=questions.length>1?2:POR_RONDA;let abiertas=[],quieto=true,hechas=0,errores=0;const vivo=()=>scene==='game'&&phase==='question'&&idx===tablero&&$('options').contains(cartas[0]);
  $('options').className='options cartas c'+q.cartas.length;$('options').style.setProperty('--cols',total===6?4:total);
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
      // Con seis parejas hay cuatro flores: algunas parejas suman flor y otras no.
      const gana=Math.floor(hechas*flores/total)>Math.floor((hechas-1)*flores/total);
      if(gana){sumarFlor(errores<=total/2-1);errores=0}else chime('correct');$('feedback').className='feedback good';$('feedback').textContent='¡Una pareja!';speak('¡Muy bien! Dos '+(todo[x.dataset.c].el==='las'?x.dataset.c:plural(x.dataset.c))+'.');
      if(hechas===total){phase='reward';$('next').classList.remove('hidden');$('next').textContent=roundFlowers>=POR_RONDA?'¡Terminar! 🌼':'¡Más cartas! ★';clearTimer();timer=setTimeout(advance,5200)}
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
