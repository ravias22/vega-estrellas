'use strict';
/* ============================================================
   BANCO DE PREGUNTAS
   Hay un bloque por isla, en el mismo orden que el mapa.

   Para añadir una pregunta, copia una línea y cambia sus datos:
     n: nivel de dificultad (1 fácil, 2 medio, 3 difícil)
     p: pregunta que se lee en pantalla
     v: dibujo, palabra u operación que aparece en grande
     r: respuesta correcta
     o: respuestas incorrectas (¡que ninguna pueda ser válida!)
     a: ayuda que aparece al fallar
     d: lo que dice la voz (opcional; si falta, lee la pregunta)
     palabra: true si "v" es texto para leer
     contar:  true si "v" son dibujos para contar, separados por espacios

   RETOS DE CONSTRUIR (arrastrar o tocar piezas):
     letras(nivel, dibujo, 'GATO', letras de más, ayuda)
     trozos(nivel, dibujo, 'TO-MA-TE', sílabas de más, ayuda)
     frase(nivel, 'Ana lee un cuento.', ayuda)   que solo tenga un orden posible
   Con tipo 'ordenar' hay que colocar las piezas en su sitio; con
   tipo 'juntar', reunir piezas hasta sumar un total.

   Las líneas con "gen" inventan números nuevos en cada partida.
   Su "id" sirve para recordar qué hay que repasar: no lo repitas.
   ============================================================ */
const azar=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const elige=lista=>lista[azar(0,lista.length-1)];
function shuffle(list){const arr=[...list];for(let i=arr.length-1;i>0;i--){const j=azar(0,i);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
// Tres números cercanos al correcto, sin repetir.
function cerca(n,min=0,saltos=[1,2,3]){
  const out=[];
  for(const s of shuffle(saltos.flatMap(x=>[x,-x])))if(out.length<3&&n+s>=min&&!out.includes(n+s))out.push(n+s);
  for(let k=1;out.length<3;k++)if(!out.includes(n+k))out.push(n+k);
  return out;
}
const euro=lista=>lista.map(x=>x+' €');
const DIBUJOS=['🍓','⭐','🐚','🍎','🌼','🐟'];

const inicial=(n,v,palabra,r,o,a)=>({n,p:'¿Con qué letra empieza?',v,r,o,a,d:'¿Con qué letra empieza '+palabra+'?'});
const final=(n,v,palabra,r,o,a)=>({n,p:'¿Con qué letra termina?',v,r,o,a,d:'¿Con qué letra termina '+palabra+'?'});
const falta=(n,v,palabra,r,o,a)=>({n,p:'¿Qué falta para completar la palabra?',v,r,o,a,d:'¿Qué falta para escribir '+palabra+'?',palabra:true});
const silabas=(n,v,r,o,a)=>({n,p:'¿Cuántas sílabas tiene?',v,r,o,a,d:'¿Cuántas sílabas tiene la palabra '+v.toLowerCase()+'?',palabra:true});

// Retos de construir
const construir=(n,v,piezas,de_mas,a,palabra)=>({n,id:'formar:'+palabra,tipo:'ordenar',pegado:true,p:'Forma la palabra.',v,piezas,extra:de_mas,a,d:'Forma la palabra '+palabra.toLowerCase()+'.'});
const letras=(n,v,palabra,de_mas,a)=>construir(n,v,[...palabra],[...de_mas],a,palabra);
const trozos=(n,v,palabra,de_mas,a)=>construir(n,v,palabra.split('-'),de_mas,a,palabra.replace(/-/g,''));
const frase=(n,texto,a)=>({n,id:'frase:'+texto,tipo:'ordenar',p:'Ordena las palabras.',v:'',piezas:texto.split(' '),extra:[],a,d:'Ordena las palabras para formar una frase.'});
// Reparte un total en piezas de los valores indicados y añade algunas de más.
function cartera(total,valores,de_mas){
  const out=[];let queda=total;
  for(const v of [...valores].sort((a,b)=>b-a))while(queda>=v&&out.length<6){out.push(v);queda-=v}
  for(let i=0;i<de_mas;i++)out.push(elige(valores));
  return out;
}
const monedas=(n,id,min,max,valores,de_mas)=>({n,id,tipo:'juntar',euros:true,gen(){let t=azar(min,max);if(valores.includes(t))t++;const[cosa,nombre]=elige([['🧸','El peluche'],['⚽','El balón'],['📕','El cuento'],['🪁','La cometa'],['🎨','La caja de pinturas']]);return{p:'Paga el precio exacto.',v:cosa+' '+t+' €',total:t,piezas:cartera(t,valores,de_mas),a:'Empieza por lo que vale más y ve sumando hasta '+t+'.',d:nombre+' cuesta '+t+' euros. Paga el precio exacto.'}}});
const cristales=(n,id,min,max,partes)=>({n,id,tipo:'juntar',gen(){
  const t=azar(min,max),sol=[];let queda=t;
  for(let k=partes;k>1;k--){const x=azar(Math.max(1,queda-9*(k-1)),Math.min(9,queda-(k-1)));sol.push(x);queda-=x}sol.push(queda);
  const otras=Array.from({length:3},()=>azar(1,Math.min(9,t-1)));
  return{p:'Junta cristales que sumen '+t+'.',v:'💎 '+t,total:t,piezas:[...sol,...otras],a:'Elige un cristal y piensa cuánto falta para llegar a '+t+'.'}}});
const ordenNumeros=(n,id,cuantos,min,max,baja)=>({n,id,tipo:'ordenar',gen(){
  const s=new Set();while(s.size<cuantos)s.add(azar(min,max));const l=[...s].sort((a,b)=>baja?b-a:a-b);
  return{p:baja?'Ordena de mayor a menor.':'Ordena de menor a mayor.',v:baja?'🐘 → 🐜':'🐜 → 🐘',piezas:l,extra:[],a:baja?'Busca el número más grande y colócalo primero.':'Busca el número más pequeño y colócalo primero.'}}});

const BANCO=[
/* 0 · Prado de las Letras */
[
  inicial(1,'☀️','sol','S',['M','L','P'],'Escucha: sol. Suena como la S de sapo.'),
  inicial(1,'✋','mano','M',['T','S','P'],'Mano. Junta los labios, como en mamá.'),
  inicial(1,'🦆','pato','P',['L','M','S'],'Pato empieza igual que papá.'),
  inicial(1,'🌙','luna','L',['M','S','N'],'Luna empieza igual que lápiz.'),
  inicial(1,'🐸','rana','R',['P','M','S'],'Rana empieza igual que ratón.'),
  inicial(1,'🌸','flor','F',['R','S','T'],'Flor empieza igual que foca.'),
  inicial(2,'🦒','jirafa','J',['G','L','F'],'Jirafa se escribe con la J de jamón.'),
  final(2,'🌸','flor','R',['L','N','S'],'Dilo despacio: flor. ¿Qué suena al final?'),
  final(2,'🚂','tren','N',['T','M','R'],'Dilo despacio: tren. ¿Qué suena al final?'),
  final(2,'☀️','sol','L',['S','R','N'],'Dilo despacio: sol. ¿Qué suena al final?'),
  falta(2,'☀️ S _ L','sol','O',['E','I','U'],'Dilo despacio: sol. ¿Qué vocal suena en medio?'),
  falta(2,'🌸 FL _ R','flor','O',['A','E','U'],'Dilo despacio: flor.'),
  falta(2,'🚂 TR _ N','tren','E',['A','I','U'],'Dilo despacio: tren.'),
  falta(2,'☁️ N _ BE','nube','U',['A','E','O'],'Dilo despacio: nube.'),
  final(3,'✏️','lápiz','Z',['S','C','D'],'Lápiz termina igual que pez.'),
  falta(3,'🧀 __ ESO','queso','QU',['C','K','G'],'El sonido de queso se escribe con dos letras juntas.'),
  falta(3,'🔑 __ AVE','llave','LL',['L','CH','Ñ'],'Llave empieza igual que lluvia.'),
  falta(3,'🥄 CU __ ARA','cuchara','CH',['LL','C','Ñ'],'Suena como en coche.'),
  falta(3,'🕷️ ARA _ A','araña','Ñ',['N','LL','CH'],'Suena como en niña.'),
  falta(3,'🎸 __ ITARRA','guitarra','GU',['G','J','C'],'Suena como en guisante.'),
  letras(1,'☀️','SOL','','Dilo despacio: sol. ¿Qué suena primero?'),
  letras(1,'🐱','GATO','','Dilo despacio: gato. Empieza por la G.'),
  letras(1,'🌙','LUNA','','Dilo despacio: luna. Empieza por la L.'),
  letras(1,'🐸','RANA','','Dilo despacio: rana. La A sale dos veces.'),
  letras(2,'🌸','FLOR','E','Dilo despacio: flor. La F y la L van juntas.'),
  letras(2,'🚂','TREN','A','Dilo despacio: tren. La T y la R van juntas.'),
  letras(2,'☁️','NUBE','VO','Dilo despacio: nube. Se escribe con B.'),
  letras(2,'🏠','CASA','KE','Dilo despacio: casa. Empieza por la C.'),
  letras(3,'🧀','QUESO','CK','Empieza con Q y U juntas: queso.'),
  letras(3,'🔑','LLAVE','YB','Empieza con dos eles y se escribe con V: llave.'),
  letras(3,'🕷️','ARAÑA','NE','Suena como en niña: araña.'),
  letras(3,'🦒','JIRAFA','GE','Empieza con la J de jamón: jirafa.')
],
/* 1 · Isla de los Números */
[
  {n:1,id:'contar1',gen(){const a=azar(4,9);return{p:'¿Cuántos hay?',v:Array(a).fill(elige(DIBUJOS)).join(' '),r:a,o:cerca(a,1),a:'Señala y cuenta de uno en uno.',contar:true}}},
  {n:1,id:'mayor1',gen(){const[a,b,c]=shuffle([1,2,3,4,5,6,7,8,9,10]);const m=Math.max(a,b,c);return{p:'¿Qué número es el mayor?',v:[a,b,c].join('  ·  '),r:m,o:[a,b,c].filter(x=>x!==m),a:'Cuenta hacia adelante: el que sale más tarde es el mayor.'}}},
  {n:1,id:'serie1',gen(){const n=azar(3,14);return{p:'¿Qué número falta?',v:(n-1)+'  ·  ?  ·  '+(n+1),r:n,o:cerca(n,0),a:'Cuenta desde '+(n-1)+' de uno en uno.'}}},
  {n:2,id:'contar2',gen(){const a=azar(10,15);return{p:'¿Cuántos hay?',v:Array(a).fill(elige(DIBUJOS)).join(' '),r:a,o:cerca(a,1),a:'Haz un grupo de diez y sigue contando.',contar:true}}},
  {n:2,id:'mayor2',gen(){const l=shuffle(Array.from({length:20},(_,i)=>i+10)).slice(0,4),m=Math.max(...l);return{p:'¿Qué número es el mayor?',v:'🏆',r:m,o:l.filter(x=>x!==m),a:'Mira primero las decenas. Si son iguales, mira las unidades.'}}},
  {n:2,id:'serie2',gen(){const n=azar(16,38);return{p:'¿Qué número falta?',v:(n-2)+' · '+(n-1)+' · ? · '+(n+1),r:n,o:cerca(n,0,[1,2,10]),a:'Cuenta desde '+(n-2)+' de uno en uno.'}}},
  {n:2,id:'anterior',gen(){const n=azar(11,40);return{p:'¿Qué número va justo antes?',v:'?  ·  '+n,r:n-1,o:[n+1,n-2,n+9],a:'Cuenta un paso hacia atrás desde '+n+'.',d:'¿Qué número va justo antes del '+n+'?'}}},
  {n:3,id:'saltos',gen(){const s=elige([2,5,10]),i=s*azar(1,4);const r=i+3*s;return{p:'¿Cómo sigue la serie?',v:[i,i+s,i+2*s,'?'].join(' · '),r,o:cerca(r,0,s===2?[1,2,3]:[s,1,2*s]),a:'Cada vez sumamos '+s+'.'}}},
  {n:3,id:'decenas',gen(){const d=azar(2,6),u=azar(1,9)===d?d-1:azar(1,9);const r=d*10+u;return{p:'¿Qué número es?',v:d+' decenas y '+u,r,o:[...new Set([u*10+d,d+u,r+10,r+1])].filter(x=>x!==r).slice(0,3),a:'Cada decena vale 10. Cuenta de diez en diez y añade '+u+'.',palabra:true}}},
  {n:3,id:'menor3',gen(){const d=azar(2,7),l=shuffle([d*10+azar(1,4),d*10+azar(5,9),(d+1)*10+azar(0,4),(d+2)*10+azar(0,9)]),m=Math.min(...l);return{p:'¿Qué número es el menor?',v:'🐜',r:m,o:l.filter(x=>x!==m),a:'Busca la decena más pequeña. Si hay dos iguales, mira las unidades.'}}},
  ordenNumeros(1,'orden1',4,1,12), ordenNumeros(2,'orden2',4,10,40), ordenNumeros(2,'orden2b',4,5,30,true), ordenNumeros(3,'orden3',5,20,99), ordenNumeros(3,'orden3b',5,20,99,true)
],
/* 2 · Bosque de las Sílabas */
[
  {n:1,p:'Une las sílabas.',v:'MA + NO',r:'MANO',o:['MONA','MESA','LUNA'],a:'Lee cada sílaba y luego júntalas: mano.',palabra:true},
  {n:1,p:'Une las sílabas.',v:'PA + TO',r:'PATO',o:['PATA','PALO','GATO'],a:'Lee cada sílaba y luego júntalas: pato.',palabra:true},
  {n:1,p:'¿Qué palabra nombra el dibujo?',v:'🌙',r:'LUNA',o:['LANA','LUPA','LIMA'],a:'Sale en el cielo por la noche: luna.'},
  {n:1,p:'¿Qué palabra nombra el dibujo?',v:'🐱',r:'GATO',o:['GOTA','PATO','GALLO'],a:'Este animal hace miau: gato.'},
  falta(1,'🏠 __ SA','casa','CA',['LU','BI','NE'],'Es el lugar donde vivimos: casa.'),
  falta(1,'🍐 PE __','pera','RA',['MI','FU','BI'],'Es una fruta: pera.'),
  {n:2,p:'¿Qué palabra nombra el dibujo?',v:'🐭',r:'RATÓN',o:['RAMÓN','BOTÓN','RATO'],a:'Le gusta el queso: ratón.'},
  {n:2,p:'Ordena las sílabas.',v:'TE · TO · MA  🍅',r:'TOMATE',o:['MATETO','TEMATO','TOTEMA'],a:'Es rojo y va en la ensalada: tomate.',palabra:true},
  {n:2,p:'Ordena las sílabas.',v:'TA · LO · PE  ⚽',r:'PELOTA',o:['TALOPE','LOPETA','PETALO'],a:'Sirve para jugar al fútbol: pelota.',palabra:true},
  silabas(2,'MARIPOSA','4',['2','3','5'],'Da una palmada por sílaba: ma, ri, po, sa.'),
  silabas(2,'PELOTA','3',['2','4','5'],'Da una palmada por sílaba: pe, lo, ta.'),
  silabas(2,'ÁRBOL','2',['1','3','4'],'Da una palmada por sílaba: ár, bol.'),
  silabas(2,'SOL','1',['2','3','4'],'Se dice de un solo golpe de voz: sol.'),
  {n:3,p:'¿Qué palabra rima con GATO?',v:'🎵',r:'ZAPATO',o:['GOMA','PERRO','GALLINA'],a:'Las palabras que riman terminan igual: gato termina en ATO.'},
  {n:3,p:'¿Qué palabra rima con CAMIÓN?',v:'🎵',r:'AVIÓN',o:['COCHE','CAMINO','BARCO'],a:'Las palabras que riman terminan igual: camión termina en IÓN.'},
  {n:3,p:'¿Cuál está bien escrita?',v:'🌸',r:'FLOR',o:['FOLR','FOR','FROL'],a:'Dila despacio: flor. La F y la L suenan juntas.'},
  falta(3,'📕 LI ___','libro','BRO',['BO','BOR','RO'],'Dilo despacio: libro. La B y la R suenan juntas.'),
  falta(3,'🐯 TI ___','tigre','GRE',['GUE','GER','RE'],'Dilo despacio: tigre. La G y la R suenan juntas.'),
  falta(3,'🍌 ___ TANO','plátano','PLÁ',['PÁ','PAL','LA'],'Dilo despacio: plátano. La P y la L suenan juntas.'),
  {n:3,p:'Completa: un pez, dos…',v:'🐟🐟',r:'PECES',o:['PEZES','PEZ','PESES'],a:'La Z cambia a C cuando hay más de uno.'},
  trozos(1,'🐱','GA-TO',['PE'],'Dilo con palmadas: ga, to.'),
  trozos(1,'🍐','PE-RA',['LU'],'Dilo con palmadas: pe, ra.'),
  trozos(1,'🏠','CA-SA',['MI'],'Dilo con palmadas: ca, sa.'),
  trozos(2,'🍅','TO-MA-TE',['LO'],'Dilo con palmadas: to, ma, te.'),
  trozos(2,'⚽','PE-LO-TA',['MA'],'Dilo con palmadas: pe, lo, ta.'),
  trozos(2,'🐰','CO-NE-JO',['GO'],'Dilo con palmadas: co, ne, jo.'),
  trozos(2,'🍌','PLÁ-TA-NO',['PA'],'Dilo con palmadas: plá, ta, no.'),
  trozos(3,'🦋','MA-RI-PO-SA',['SO','RRI'],'Dilo con palmadas: ma, ri, po, sa.'),
  trozos(3,'🐘','E-LE-FAN-TE',['FA','EL'],'Dilo con palmadas: e, le, fan, te.'),
  trozos(3,'🐢','TOR-TU-GA',['TO','GUA'],'Dilo con palmadas: tor, tu, ga.'),
  trozos(3,'🚲','BI-CI-CLE-TA',['CE','SI'],'Dilo con palmadas: bi, ci, cle, ta.')
],
/* 3 · Cueva de los Cristales */
[
  {n:1,id:'suma1',gen(){const a=azar(2,6),b=azar(1,10-a);return{p:'¿Cuánto suman?',v:a+' + '+b,r:a+b,o:cerca(a+b),a:'Empieza en '+a+' y cuenta '+b+' más.',d:'¿Cuánto es '+a+' más '+b+'?'}}},
  {n:1,id:'resta1',gen(){const a=azar(4,10),b=azar(1,a-1);return{p:'¿Cuánto queda?',v:a+' − '+b,r:a-b,o:cerca(a-b),a:'Tienes '+a+'. Quita '+b+' y cuenta los que quedan.',d:'¿Cuánto es '+a+' menos '+b+'?'}}},
  {n:1,id:'estrellas',gen(){const a=azar(2,5),b=azar(2,4);return{p:'¿Cuántas estrellas hay en total?',v:Array(a).fill('⭐').join(' ')+' + '+Array(b).fill('⭐').join(' '),r:a+b,o:cerca(a+b),a:'Cuenta todas las estrellas, de izquierda a derecha.',contar:true}}},
  {n:2,id:'suma2',gen(){const a=azar(6,9),b=azar(11-a,9);return{p:'¿Cuánto suman?',v:a+' + '+b,r:a+b,o:cerca(a+b),a:'Primero llega a 10 y luego suma lo que falta.',d:'¿Cuánto es '+a+' más '+b+'?'}}},
  {n:2,id:'resta2',gen(){const a=azar(11,18),b=azar(2,8);return{p:'¿Cuánto queda?',v:a+' − '+b,r:a-b,o:cerca(a-b),a:'Cuenta '+b+' pasos hacia atrás desde '+a+'.',d:'¿Cuánto es '+a+' menos '+b+'?'}}},
  {n:2,id:'hueco',gen(){const a=azar(2,7),r=azar(2,10-a);return{p:'¿Qué número falta?',v:a+' + ? = '+(a+r),r,o:cerca(r,0),a:'Cuenta desde '+a+' hasta '+(a+r)+'.',d:a+' más, ¿cuánto?, es igual a '+(a+r)}}},
  {n:2,id:'doble',gen(){const a=azar(3,10);return{p:'¿Cuál es el doble de '+a+'?',v:a+' + '+a,r:2*a,o:cerca(2*a,0,[1,2,a]),a:'El doble es sumar el número dos veces.'}}},
  {n:3,id:'tres',gen(){const a=azar(2,7),b=azar(2,6),c=azar(1,6);return{p:'¿Cuánto suman?',v:a+' + '+b+' + '+c,r:a+b+c,o:cerca(a+b+c),a:'Suma primero '+a+' y '+b+'. Después añade '+c+'.',d:'¿Cuánto es '+a+' más '+b+' más '+c+'?'}}},
  {n:3,id:'suma3',gen(){const a=azar(1,4)*10+azar(1,5),b=azar(1,4)*10+azar(1,4);return{p:'¿Cuánto suman?',v:a+' + '+b,r:a+b,o:cerca(a+b,0,[1,10,2]),a:'Suma las unidades y después las decenas.',d:'¿Cuánto es '+a+' más '+b+'?'}}},
  {n:3,id:'problema',gen(){const a=azar(8,15),b=azar(2,5),c=azar(1,4);return{p:'¿Cuántos cristales tiene ahora?',v:'Nilo tiene '+a+' cristales. Regala '+b+' y encuentra '+c+'.',r:a-b+c,o:cerca(a-b+c),a:'Primero quita '+b+'. Después suma '+c+'.',d:'Nilo tiene '+a+' cristales. Regala '+b+' y encuentra '+c+'. ¿Cuántos tiene ahora?',palabra:true}}},
  cristales(1,'junta1',5,9,2), cristales(2,'junta2',10,15,2), cristales(3,'junta3',15,22,3)
],
/* 4 · Islas de la Luna. La voz no lee la frase: tiene que leerla ella. */
[
  {n:1,p:'Lee y elige el dibujo.',v:'El gato duerme.',r:'🐱💤',o:['🐶💤','🐱🍽️','🐟💤'],a:'Busca primero quién es y después qué hace.',palabra:true},
  {n:1,p:'Lee y elige el dibujo.',v:'La luna brilla.',r:'🌙',o:['☀️','🌧️','🌈'],a:'Lee otra vez la segunda palabra.',palabra:true},
  {n:1,p:'¿Qué tiene Eva?',v:'Eva tiene dos globos.',r:'🎈🎈',o:['🎈','🎈🎈🎈','⚽⚽'],a:'Fíjate en el número que aparece en la frase.',palabra:true},
  {n:1,p:'¿Qué come Nilo?',v:'Nilo come una manzana.',r:'🍎',o:['🍌','🍐','🍓'],a:'Lee la última palabra.',palabra:true},
  {n:1,p:'Completa la frase.',v:'El pez vive en el ___.',r:'AGUA',o:['ÁRBOL','NIDO','BOSQUE'],a:'Los peces nadan. ¿Dónde pueden nadar?',palabra:true},
  {n:2,p:'¿Dónde está el gato?',v:'El gato está debajo de la mesa.',r:'DEBAJO',o:['ENCIMA','DENTRO','DETRÁS'],a:'Busca la palabra que dice el lugar.',palabra:true},
  {n:2,p:'¿De qué color es la pelota de Leo?',v:'Ana tiene una pelota roja. Leo tiene una pelota azul.',r:'AZUL',o:['ROJA','VERDE','AMARILLA'],a:'Busca el nombre de Leo y lee lo que viene después.',palabra:true},
  {n:2,p:'¿Qué hace primero?',v:'Ana desayuna. Después va al cole.',r:'DESAYUNAR',o:['IR AL COLE','DORMIR','JUGAR'],a:'La palabra «después» dice lo que pasa en segundo lugar.',palabra:true},
  {n:2,p:'¿Qué frase está bien ordenada?',v:'pan · El · come · niño',r:'El niño come pan.',o:['Pan niño el come.','Come el pan niño.','El come niño pan.'],a:'Empieza por quién lo hace: el niño.',palabra:true},
  {n:2,p:'¿Es verdad?',v:'Los pájaros tienen plumas.',r:'SÍ, TIENEN',o:['NO, TIENEN PELO','NO, TIENEN ESCAMAS'],a:'Piensa en las alas de un pájaro.',palabra:true},
  {n:3,p:'¿Qué tiempo hace?',v:'Vega se pone el abrigo, los guantes y la bufanda.',r:'HACE FRÍO',o:['HACE CALOR','ES VERANO','HAY RUIDO'],a:'¿Cuándo te pones tú guantes y bufanda?',palabra:true},
  {n:3,p:'¿Quién llega antes?',v:'La tortuga anda despacio. La liebre corre mucho. Las dos van a la misma meta.',r:'LA LIEBRE',o:['LA TORTUGA','EL CONEJO','LAS DOS A LA VEZ'],a:'¿Cuál de las dos va más rápido?',palabra:true},
  {n:3,p:'¿Qué día es hoy?',v:'Mañana es martes.',r:'LUNES',o:['MARTES','MIÉRCOLES','DOMINGO'],a:'Piensa qué día va justo antes del martes.',palabra:true},
  {n:3,p:'¿Por qué está contento Nilo?',v:'Nilo perdió su bufanda. La buscó mucho. Al final estaba en la mochila. ¡Qué contento!',r:'LA ENCONTRÓ',o:['LA PERDIÓ','COMIÓ PAN','ES SU CUMPLE'],a:'Lee dónde estaba la bufanda al final.',palabra:true},
  {n:3,p:'¿Quién es la más alta?',v:'Eva es más alta que Ana. Ana es más alta que Lola.',r:'EVA',o:['ANA','LOLA'],a:'Pon a las tres en fila, de mayor a menor.',palabra:true},
  frase(1,'Ana lee un cuento.','La primera palabra lleva mayúscula. La última, un punto.'),
  frase(1,'El perro corre mucho.','La primera palabra lleva mayúscula. La última, un punto.'),
  frase(1,'Vega juega con Nilo.','¿Quién juega? Empieza por ella.'),
  frase(2,'El pez nada en el agua.','Primero di quién es y después qué hace.'),
  frase(2,'Los niños juegan en el parque.','Primero di quiénes son y después qué hacen.'),
  frase(2,'Mañana vamos a la playa.','Empieza por cuándo: la palabra con mayúscula.'),
  frase(3,'Hoy hace frío y llevo abrigo.','Primero el tiempo que hace y después la ropa.'),
  frase(3,'Cuando llueve uso mi paraguas.','¿Cuándo lo usas? Empieza por ahí.'),
  frase(3,'Nilo busca la llave del portal.','¿Quién busca? ¿Qué busca? ¿De dónde es?')
],
/* 5 · Palacio de las Estrellas */
[
  {n:1,id:'monedas1',gen(){const n=azar(3,7);return{p:'¿Cuánto dinero hay?',v:Array(n).fill('1€').join(' + '),r:n+' €',o:euro(cerca(n,1)),a:'Cada moneda vale un euro. Cuéntalas.'}}},
  {n:1,id:'monedas2',gen(){const a=azar(1,3),b=azar(1,3),r=2*a+b;return{p:'¿Cuánto dinero hay?',v:[...Array(a).fill('2€'),...Array(b).fill('1€')].join(' + '),r:r+' €',o:euro(cerca(r,1)),a:'Cuenta de dos en dos las monedas de 2 y después suma las de 1.'}}},
  {n:2,id:'cambio5',gen(){const a=azar(1,4);return{p:'¿Cuánto te devuelven?',v:'Cuesta '+a+' €. Pagas con 5 €.',r:(5-a)+' €',o:euro(cerca(5-a,0)),a:'Cuenta desde '+a+' hasta 5.',palabra:true,d:'Cuesta '+a+' euros y pagas con 5. ¿Cuánto te devuelven?'}}},
  {n:2,id:'billetes',gen(){const a=azar(1,4),r=10+a;return{p:'¿Cuánto dinero hay?',v:elige(['10€','5€ + 5€'])+' + '+(a>2?'2€ + '+(a===3?'1€':'2€'):a+'€'),r:r+' €',o:euro(cerca(r,1)),a:'Empieza por los billetes y después suma las monedas.'}}},
  {n:2,id:'compra2',gen(){const a=azar(2,6),b=azar(2,6);return{p:'Compras las dos cosas. ¿Cuánto pagas?',v:'🧸 '+a+' €  +  ⚽ '+b+' €',r:(a+b)+' €',o:euro(cerca(a+b,1)),a:'Suma los dos precios: '+a+' más '+b+'.',palabra:true}}},
  {n:3,id:'cambio10',gen(){const a=azar(2,8);return{p:'¿Cuánto te devuelven?',v:'Cuesta '+a+' €. Pagas con 10 €.',r:(10-a)+' €',o:euro(cerca(10-a,0)),a:'Cuenta desde '+a+' hasta 10.',palabra:true,d:'Cuesta '+a+' euros y pagas con 10. ¿Cuánto te devuelven?'}}},
  {n:3,id:'falta',gen(){const a=azar(8,15),b=azar(3,a-2);return{p:'¿Cuánto dinero te falta?',v:'El juego cuesta '+a+' €. Tienes '+b+' €.',r:(a-b)+' €',o:euro(cerca(a-b,1)),a:'Cuenta desde '+b+' hasta '+a+'.',palabra:true}}},
  {n:3,id:'compra3',gen(){const a=azar(2,5),b=azar(2,4);return{p:'Compras las dos cosas y pagas con 10 €. ¿Cuánto te devuelven?',v:'📕 '+a+' €  +  🍦 '+b+' €',r:(10-a-b)+' €',o:euro(cerca(10-a-b,0)),a:'Primero suma los precios. Después cuenta hasta 10.',palabra:true}}},
  monedas(1,'paga1',3,7,[1,2],2), monedas(2,'paga2',8,14,[1,2,5],2), monedas(3,'paga3',16,38,[1,2,5,10],2), monedas(3,'paga3b',22,44,[1,2,5,10,20],1)
]
];
// Cada pregunta recibe una clave estable, para recordar cuáles hay que repasar.
BANCO.forEach((lista,isla)=>lista.forEach(q=>{q.isla=isla;q.clave=isla+':'+(q.id||q.p+q.v)}));
const porClave=new Map(BANCO.flat().map(q=>[q.clave,q]));
// Convierte una entrada del banco en una pregunta lista para mostrar.
function preparar(entrada){
  const q={...entrada,...(entrada.gen?entrada.gen():{})};
  if(q.tipo){
    const solucion=q.tipo==='ordenar'?q.piezas.map(String):null;let piezas;
    do piezas=shuffle([...q.piezas,...(q.extra||[])]).map(String);while(solucion&&solucion.every((x,i)=>piezas[i]===x));
    return{clave:q.clave,isla:q.isla,n:q.n,tipo:q.tipo,prompt:q.p,visual:q.v,solucion,piezas,total:q.total,euros:!!q.euros,pegado:!!q.pegado,help:q.a,say:q.d||q.p};
  }
  const r=String(q.r);
  return{clave:q.clave,isla:q.isla,n:q.n,prompt:q.p,visual:String(q.v),answer:r,options:shuffle([r,...q.o.map(String)]),help:q.a,say:q.d||q.p,word:!!q.palabra,count:!!q.contar};
}
/* Elige la siguiente pregunta de una isla.
   nivel: 1 a 3 · repaso: claves falladas · usadas: las ya vistas en esta partida
   construir: true para un reto de piezas, false para uno de elegir */
function elegirPregunta(isla,nivel,repaso,usadas,abiertas,construir=false){
  const libre=q=>q&&!usadas.has(q.clave);
  // De cada tres preguntas, una procede de lo que falló otras veces.
  const pendientes=repaso.map(c=>porClave.get(c)).filter(q=>libre(q)&&q.isla<=abiertas);
  if(!construir&&pendientes.length&&Math.random()<.4){
    const propias=pendientes.filter(q=>q.isla===isla);
    return Object.assign(preparar(elige(propias.length?propias:pendientes)),{repaso:true});
  }
  // El Palacio mezcla el dinero con las demás islas.
  const tema=isla===5&&!construir&&Math.random()<.35?azar(0,4):isla;
  for(const n of [nivel,nivel-1,nivel+1,nivel-2,nivel+2]){
    const lista=BANCO[tema].filter(q=>q.n===n&&!!q.tipo===construir&&libre(q));
    if(lista.length)return preparar(elige(lista));
  }
  return preparar(elige(BANCO[tema].filter(q=>!!q.tipo===construir)));
}
