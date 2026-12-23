'use strict';
/* ============================================================
   SONIDO: efectos, música y voz. Todo se genera al momento con
   Web Audio; no hay archivos de audio.
   ============================================================ */
let audio=null,maestro=null,canalM=null,canalE=null,blanco=null;
function abrirAudio(){
  if(!audio){
    audio=new (window.AudioContext||window.webkitAudioContext)();const c=audio.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;c.connect(audio.destination);
    maestro=audio.createGain();maestro.gain.value=.9;maestro.connect(c);canalE=audio.createGain();canalE.gain.value=2.3;canalE.connect(maestro);canalM=audio.createGain();canalM.gain.value=.5;canalM.connect(maestro);
    blanco=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);const d=blanco.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  if(audio.state!=='running')audio.resume().catch(()=>{});return audio;
}
// Una nota: f frecuencia, d duración, v volumen, a: frecuencia a la que se desliza.
function nota(canal,t,f,d,{tipo='triangle',v=.12,a=0,ataque=.008,corte=0,sosten=.0}={}){
  const o=audio.createOscillator(),g=audio.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);if(a)o.frequency.exponentialRampToValueAtTime(a,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+ataque);if(sosten)g.gain.setValueAtTime(v*.8,t+d*sosten);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  if(corte){const l=audio.createBiquadFilter();l.type='lowpass';l.frequency.value=corte;o.connect(l);l.connect(g)}else o.connect(g);g.connect(canal);o.start(t);o.stop(t+d+.03);
}
function soplo(canal,t,d,{v=.1,f=1200,a=0,tipo='bandpass',q=1}={}){
  const s=audio.createBufferSource(),l=audio.createBiquadFilter(),g=audio.createGain();s.buffer=blanco;l.type=tipo;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(a)l.frequency.exponentialRampToValueAtTime(a,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(l);l.connect(g);g.connect(canal);s.start(t,Math.random()*.5,d+.05);
}
const midi=n=>440*Math.pow(2,(n-69)/12);
const fila=(t,l,p,o)=>l.forEach((n,i)=>nota(canalE,t+i*p,midi(n),.22,o));
const EFECTOS={
  click:t=>nota(canalE,t,620,.09,{v:.1,a:880}),
  jump:t=>{nota(canalE,t,330,.2,{tipo:'square',v:.045,a:720,corte:2400});soplo(canalE,t,.12,{v:.04,f:900,a:2600})},
  giro:t=>{for(let i=0;i<3;i++)soplo(canalE,t+i*.09,.13,{v:.1,f:700+i*300,a:2600+i*500,q:2});nota(canalE,t,440,.28,{tipo:'square',v:.04,a:1250,corte:3000})},
  star:(t,n)=>{const m=[84,86,88,91,93,96,98,100,103,105,108][Math.min(n,10)];nota(canalE,t,midi(m-5),.07,{v:.07});nota(canalE,t+.055,midi(m),.26,{v:.09});nota(canalE,t+.055,midi(m+12),.18,{tipo:'sine',v:.03})},
  combo:t=>fila(t,[79,84,88,91,96],.05,{tipo:'square',v:.045}),
  correct:t=>{fila(t,[72,76,79,84],.09,{v:.12});fila(t+.09,[64,67,72],.09,{tipo:'sine',v:.08})},
  wrong:t=>{nota(canalE,t,300,.18,{v:.1,a:250});nota(canalE,t+.16,240,.26,{v:.1,a:190})},
  gate:t=>{fila(t,[69,74,76,81],.11,{tipo:'sine',v:.1});soplo(canalE,t,.7,{v:.05,f:300,a:3200,q:3})},
  win:t=>{[[72,64],[72,64],[72,64],[79,67],[76,67],[79,67],[84,72]].forEach(([a,b],i)=>{const q=t+[0,.12,.24,.36,.6,.76,.92][i],d=i===6?1.1:.24;nota(canalE,q,midi(a),d,{tipo:'square',v:.055,corte:3600,sosten:.6});nota(canalE,q,midi(b),d,{v:.09,sosten:.6});nota(canalE,q,midi(a-24),d,{v:.12})})},
  llave:t=>{fila(t,[81,85,88,93],.07,{v:.1});nota(canalE,t+.3,midi(100),.5,{tipo:'sine',v:.05})},
  gema:t=>[88,92,95,100,104].forEach((n,i)=>nota(canalE,t+i*.055,midi(n),.45,{tipo:'sine',v:.075})),
  muelle:t=>{nota(canalE,t,170,.34,{v:.16,a:900});nota(canalE,t+.03,240,.3,{tipo:'square',v:.035,a:1300,corte:2600})},
  golpe:t=>{nota(canalE,t,260,.26,{tipo:'square',v:.09,a:90,corte:1800});soplo(canalE,t,.14,{v:.15,f:500})},
  pisar:t=>{nota(canalE,t,520,.1,{tipo:'square',v:.07,a:180,corte:2400});nota(canalE,t+.07,330,.18,{v:.12,a:880});soplo(canalE,t,.08,{v:.14,f:1500})},
  caja:t=>{soplo(canalE,t,.2,{v:.22,f:900,a:300});nota(canalE,t,190,.12,{tipo:'square',v:.08,a:90,corte:1200});fila(t+.08,[76,83,88],.06,{v:.09})},
  poder:t=>[60,64,67,72,76,79,84,88].forEach((n,i)=>nota(canalE,t+i*.045,midi(n),.2,{tipo:'square',v:.045,corte:3200})),
  burbuja:t=>{nota(canalE,t,900,.16,{tipo:'sine',v:.12,a:240});soplo(canalE,t,.12,{v:.08,f:2600})},
  turbo:t=>{soplo(canalE,t,.45,{v:.1,f:400,a:3600,q:1.5});nota(canalE,t,220,.35,{tipo:'sawtooth',v:.03,a:660,corte:1500})},
  terremoto:t=>{nota(canalE,t,95,.45,{tipo:'sine',v:.5,a:34});soplo(canalE,t,.4,{v:.25,f:260,tipo:'lowpass'})},
  rugido:t=>{nota(canalE,t,120,.8,{tipo:'sawtooth',v:.13,a:58,corte:620});nota(canalE,t,83,.8,{tipo:'square',v:.08,a:50,corte:420});soplo(canalE,t,.7,{v:.12,f:350,q:.7})},
  mareo:t=>[79,76,72,76,79,76,72].forEach((n,i)=>nota(canalE,t+i*.1,midi(n),.12,{tipo:'sine',v:.09})),
  golpeJefe:t=>{nota(canalE,t,190,.3,{tipo:'square',v:.14,a:60,corte:1400});nota(canalE,t,90,.4,{tipo:'sine',v:.4,a:40});soplo(canalE,t,.25,{v:.25,f:900});fila(t+.12,[79,84,91],.07,{v:.1})}
};
function sound(kind,n=0){if(!saved.sound)return;try{abrirAudio();(EFECTOS[kind]||EFECTOS.click)(audio.currentTime+.005,n)}catch{}}

/* ---------- Música ----------
   Cada pieza: ocho compases de ocho corcheas. En la melodía, 1-9 y a-e son
   notas de la escala, "-" alarga la anterior y "." es un silencio. */
const MAYOR=[0,2,4,5,7,9,11],MENOR=[0,2,3,5,7,8,10],LIDIO=[0,2,4,6,7,9,11],DORICO=[0,2,3,5,7,9,10],MIXO=[0,2,4,5,7,9,10];
const PIEZAS_M={
  menu:{bpm:92,raiz:60,esc:MAYOR,ac:[1,6,4,5,1,3,4,5],mel:'5--3--5- 8---6-.. 6--4--6- 7---5-.. 5--3--5- a--9--8. 6--8--6- 5----...',voz:'sine',arp:'triangle',perc:0},
  0:{bpm:126,raiz:60,esc:MAYOR,ac:[1,5,6,4,1,5,4,1],mel:'5.35.8-5 7.52.5-. 8.68.a-8 6-4-6-.. 5.35.8-a 9-7-5-7. 6.86.4.6 5-3-1-..',voz:'square',arp:'triangle',perc:1},
  1:{bpm:134,raiz:62,esc:MIXO,ac:[1,7,4,1,1,7,4,5],mel:'1.3.5.3. 2.4.7.4. 4.6.8.6. 5-.5-.3. 8.8.7.5. 7.7.6.4. 6.4.6.8. 9-7-5-..',voz:'square',arp:'square',perc:2},
  2:{bpm:108,raiz:57,esc:DORICO,ac:[1,4,1,7,3,4,7,1],mel:'8---5-7- 6-----.. 5-3-5-8- 7-----.. a---9-7- 8---6-4- 5-7-9-7- 8-----..',voz:'triangle',arp:'sine',perc:1},
  3:{bpm:98,raiz:55,esc:MENOR,ac:[1,6,3,7,1,4,5,1],mel:'8..c..b. a--..... 9..a..7. 5--..... 8..c..e. d--b-... c.b.9.b. 8-----..',voz:'sine',arp:'sine',perc:.5},
  4:{bpm:88,raiz:58,esc:LIDIO,ac:[1,2,1,2,6,5,2,1],mel:'5---8--- 9-----.. b---a-8- 9---..5. 6---8--- 7---5--- 6-8-b--- 8-----..',voz:'sine',arp:'triangle',perc:.5},
  5:{bpm:122,raiz:60,esc:MAYOR,ac:[1,4,5,1,6,4,5,1],mel:'1.135-5. 6.68a-8. 9.97b-9. 8-----5. 6.68a-a. 8.86a-8. 9-b-d-b. c-----..',voz:'square',arp:'square',perc:2},
  jefe:{bpm:152,raiz:52,esc:MENOR,ac:[1,1,6,7,1,1,4,5],mel:'8.8.a.9. 8.5.8-.. a.a.c.b. 9.7.9-.. 8.8.a.c. e.d.c.a. b.b.d.b. c-b-9-..',voz:'sawtooth',arp:'square',perc:3}
};
const musica={
  clave:null,paso:0,vuelta:0,sig:0,id:0,baja:false,rapida:1,
  poner(k){k=String(k);if(this.clave===k&&this.id)return;this.parar();this.clave=k;if(!saved.musica||!saved.sound||!audio)return;this.paso=this.vuelta=0;this.sig=audio.currentTime+.12;this.id=setInterval(()=>this.programar(),70);this.nivelar()},
  parar(){clearInterval(this.id);this.id=0;this.clave=null;this.rapida=1},
  revisar(){const k=this.clave;clearInterval(this.id);this.id=0;this.clave=null;if(k!==null)this.poner(k)},
  bajar(b){this.baja=b;this.nivelar()},
  nivelar(){if(audio)canalM.gain.setTargetAtTime(this.baja?.13:.5,audio.currentTime,.18)},
  programar(){
    if(!audio||document.hidden)return;if(this.sig<audio.currentTime)this.sig=audio.currentTime+.05;
    while(this.sig<audio.currentTime+.32){this.tocar(this.sig);this.sig+=30/(PIEZAS_M[this.clave].bpm*this.rapida)}
  },
  tocar(t){
    const p=PIEZAS_M[this.clave],n=this.paso,comp=n>>3,k=n&7,gr=(g,o=0)=>midi(p.raiz+o+12*Math.floor((g-1)/7)+p.esc[(g-1)%7]),d=30/(p.bpm*this.rapida),a=p.ac[comp],v=this.vuelta%4,q=p.perc;
    if(!p.notas)p.notas=p.mel.replace(/ /g,'');
    // Bajo
    if(k===0||k===4||q>=2&&(k===3||k===6))nota(canalM,t,gr(k===4||k===6?a+4:a,-24),d*(k===0?2.6:1.6),{v:.2,corte:700});
    // Arpegio: da movimiento; cambia de dibujo en cada vuelta
    const dib=v%2?[0,2,4,7,4,2,4,2]:[0,4,2,4,7,4,2,4];nota(canalM,t,gr(a+dib[k],0),d*1.5,{tipo:p.arp,v:p.arp==='square'?.022:.05,corte:p.arp==='square'?1700:0});
    if(k===0&&q<2)for(const i of[0,2,4])nota(canalM,t,gr(a+i,-12),d*7.6,{tipo:'triangle',v:.03,ataque:.25,sosten:.6});
    // Melodía: descansa en una de cada cuatro vueltas
    if(v!==0||this.clave==='jefe'){const c=p.notas[n];if(c!=='-'&&c!=='.'){let l=1;while(p.notas[n+l]==='-')l++;const g=parseInt(c,16),o={tipo:p.voz,v:p.voz==='sine'?.12:p.voz==='triangle'?.12:.042,corte:p.voz==='square'||p.voz==='sawtooth'?2600:0,sosten:.55};nota(canalM,t,gr(g,12),d*l*1.02+.05,o);nota(canalM,t+d*1.5,gr(g,12),d*l*.8,{...o,v:o.v*.25});if(v===3)nota(canalM,t,gr(g+2,12),d*l,{...o,v:o.v*.45})}}
    // Percusión
    if(q){if(k===0||k===4||q>2&&k===6)nota(canalM,t,120,.16,{tipo:'sine',v:.3*Math.min(1,q),a:42});if(q>=1&&(k===2||k===6))soplo(canalM,t,.11,{v:.09,f:1900,q:.8});soplo(canalM,t,k%2?.03:.05,{v:q>=1?.035:.02,f:7500,tipo:'highpass'});if(q>=1&&comp===7&&k>3)soplo(canalM,t,.09,{v:.07,f:900+k*180})}
    if(++this.paso>=64){this.paso=0;this.vuelta++}
  }
};
// Los navegadores solo dejan sonar tras el primer toque.
for(const ev of['pointerup','touchend','keydown'])window.addEventListener(ev,()=>{try{const nuevo=!audio;abrirAudio();if(nuevo||!musica.id)musica.revisar()}catch{}},{passive:true});

/* ---------- Voz ---------- */
function stopSpeech(){try{window.speechSynthesis?.cancel()}catch{}}
function speak(str){if(!saved.sound||!('speechSynthesis' in window))return;try{stopSpeech();const u=new SpeechSynthesisUtterance(str);u.lang='es-ES';u.rate=.86;u.pitch=1.08;const voices=window.speechSynthesis.getVoices();const v=voices.find(v=>v.lang==='es-ES')||voices.find(v=>v.lang.startsWith('es'));if(v)u.voice=v;u.onstart=()=>musica.bajar(true);u.onend=u.onerror=()=>musica.bajar(gameState==='question');window.speechSynthesis.speak(u)}catch{}}
