'use strict';
/* ============================================================
   CONTENIDO DEL JUEGO
   Aquí se añaden colores, animales, frutas o casas.

   "desde" es el nivel en el que empieza a aparecer (1 a 4).
   "pista" es la adivinanza del nivel 4 y "c", su color, si es claro.
   Los dibujos salen de assets/objetos.webp (hoja: columna y fila)
   o, si no están en la hoja, de un emoji.
   ============================================================ */
const COLORES={
  rojo:{hex:'#ef5355',fem:'roja',desde:1},azul:{hex:'#269dee',desde:1},amarillo:{hex:'#ffd739',fem:'amarilla',desde:1},verde:{hex:'#5fc04d',desde:1},
  rosa:{hex:'#f78fc4',desde:2},naranja:{hex:'#ff922e',desde:2},morado:{hex:'#9459d6',fem:'morada',desde:3},marrón:{hex:'#94603a',desde:3}
};
const FORMAS={círculo:{el:'el',desde:1},cuadrado:{el:'el',desde:1},triángulo:{el:'el',desde:1},estrella:{el:'la',desde:1},corazón:{el:'el',desde:2},luna:{el:'la',desde:2},rectángulo:{el:'el',desde:3},rombo:{el:'el',desde:3}};
const ANIMALES={
  gato:{el:'el',pista:'Tiene bigotes y dice miau',hoja:[0,0],emoji:'🐱',hace:'miau, miau',desde:1},perro:{el:'el',pista:'Mueve la cola y dice guau',hoja:[1,0],emoji:'🐶',hace:'guau, guau',desde:1},
  pájaro:{el:'el',pista:'Vuela y hace su nido en los árboles',c:'azul',hoja:[2,0],emoji:'🐦',hace:'pío, pío',desde:1},conejo:{el:'el',pista:'Tiene las orejas muy largas y da saltos',hoja:[3,0],emoji:'🐰',desde:1},
  vaca:{el:'la',pista:'Es muy grande y nos da leche',emoji:'🐄',hace:'muuu',desde:2},pato:{el:'el',pista:'Tiene pico y nada en el estanque',emoji:'🦆',hace:'cua, cua',desde:2},oveja:{el:'la',pista:'Nos da lana para hacer jerséis',emoji:'🐑',hace:'beee',desde:2},cerdo:{el:'el',pista:'Le encanta revolcarse en el barro',c:'rosa',emoji:'🐖',hace:'oinc, oinc',desde:2},
  rana:{el:'la',pista:'Es verde y salta en la charca',c:'verde',emoji:'🐸',hace:'croac, croac',desde:3},gallo:{el:'el',pista:'Canta por la mañana para despertarnos',emoji:'🐓',hace:'quiquiriquí',desde:3},elefante:{el:'el',pista:'Es enorme y tiene una trompa',emoji:'🐘',desde:3},pez:{el:'el',pista:'Vive en el agua y no tiene patas',emoji:'🐟',desde:3}
};
const FRUTAS={
  manzana:{el:'la',pista:'Es redonda, roja y crujiente',c:'rojo',hoja:[0,1],emoji:'🍎',desde:1},plátano:{el:'el',pista:'Es largo y hay que pelarlo',c:'amarillo',hoja:[1,1],emoji:'🍌',desde:1},pera:{el:'la',pista:'Es verde y más gordita por abajo',c:'verde',hoja:[2,1],emoji:'🍐',desde:1},fresa:{el:'la',pista:'Es pequeña, roja y tiene puntitos',c:'rojo',hoja:[3,1],emoji:'🍓',desde:1},
  naranja:{el:'la',pista:'Es redonda y con ella hacemos zumo',emoji:'🍊',desde:2},uvas:{el:'las',pista:'Son muchas bolitas juntas en un racimo',c:'morado',emoji:'🍇',desde:2},sandía:{el:'la',pista:'Es verde por fuera y roja por dentro',emoji:'🍉',desde:2},cerezas:{el:'las',pista:'Son dos bolitas rojas con rabito',c:'rojo',emoji:'🍒',desde:3},piña:{el:'la',pista:'Pincha por fuera y lleva una corona de hojas',emoji:'🍍',desde:3}
};
// Quién vive en cada casa. Los dibujos de las casas están en dibujos.js.
const CASAS={caseta:{el:'la',de:'perro'},nido:{el:'el',de:'pájaro'},madriguera:{el:'la',de:'conejo'},estanque:{el:'el',de:'pato'},colmena:{el:'la',de:'abeja'},granja:{el:'la',de:'vaca'}};
const OTROS={abeja:{el:'la',emoji:'🐝'}};
const NUMEROS=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'];
const todo=Object.assign({},OTROS,FRUTAS,ANIMALES); // ficha de cualquier dibujo por su nombre

/* Actividades, en el orden del mapa. El orden no debe cambiar:
   cada flor del jardín recuerda el número de su actividad. */
const worlds=[
  {id:'colors',title:'Colores',image:'jardin',filter:'none',tint:'#ffd9b8',edge:'#e5a678'},
  {id:'shapes',title:'Formas',image:'prado',filter:'hue-rotate(15deg)',tint:'#d5edff',edge:'#9bbde2'},
  {id:'animals',title:'Animales',image:'jardin',filter:'hue-rotate(12deg) saturate(1.05)',tint:'#daefc3',edge:'#a5c890'},
  {id:'fruit',title:'Frutas',image:'jardin',filter:'hue-rotate(-8deg) saturate(1.12)',tint:'#ffd9d8',edge:'#e4a6a6'},
  {id:'numbers',title:'Números',image:'luna',filter:'none',tint:'#e2ddff',edge:'#b0a7d7'},
  {id:'sizes',title:'Grande y pequeño',image:'prado',filter:'hue-rotate(-10deg)',tint:'#fff1b7',edge:'#d8c385'},
  {id:'homes',title:'¿Dónde vive?',image:'prado',filter:'none',tint:'#cfeedd',edge:'#92c6aa'},
  {id:'balloons',title:'Globos',image:'prado',filter:'hue-rotate(8deg)',tint:'#cdeafb',edge:'#92bfdb'},
  {id:'pairs',title:'Parejas',image:'luna',filter:'hue-rotate(-12deg)',tint:'#f6d7f0',edge:'#d09fc8'}
];
const NIVEL_MAX=4,NIVEL_INICIAL=2;
const EXPLICA_NIVEL=['1: ve un dibujo de muestra.','2: escucha y elige entre tres.','3: más dibujos y preguntas más difíciles.','4: adivinanzas, series, sumas y dos cosas a la vez.'];
