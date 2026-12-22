'use strict';
/* ============================================================
   ASPECTO DE CADA ISLA en el mundo 3D.
   Cambia aquí los colores, la luz o la decoración; el código que
   los usa está en mundo3d.js.
     hierba: [luz, sombra]      roca: [base, oscura, clara]
     hojas:  colores de copas y arbustos    flores: pétalos
     fondo:  ilustración, giro de color (grados), saturación y tinte
     sol:    [color, fuerza]    cielo: [arriba, abajo, fuerza]
     brillo: intensidad del resplandor     aire: qué flota en el ambiente
   ============================================================ */
const TEMAS=[
 {estilo:'roca',hierba:['#b4ec4c','#3c9a3c'],roca:['#b98659','#7c4f3b','#dcb283'],hojas:['#ff8fbd','#ffc9df','#e8588f'],arbusto:['#7ed957','#2f8f45'],tronco:'#8a5a3c',
  flores:['#ff6f9c','#ffd84d','#ffffff','#7cc7ff'],fondo:{img:'prado',giro:0,sat:1.05,tinte:[1.02,1.02,1.02],alto:.655},
  niebla:'#cfeefb',sol:['#fff0cc',3.3],cielo:['#bfe4ff','#8fc06a',1.45],borde:'#fff3c4',brillo:.5,aire:'petalos',rayos:.5,deco:['arbol','arbol','arbusto','roca','flores']},
 {estilo:'roca',hierba:['#f0dc4e','#9aa02f'],roca:['#cf8350','#8f4a34','#f0b67c'],hojas:['#ffa62e','#ffd063','#e9662a'],arbusto:['#e8b93a','#a8702a'],tronco:'#8f5636',
  flores:['#ff8a4c','#fff0a8','#ff5d5d','#ffffff'],fondo:{img:'prado',giro:14,sat:1.02,tinte:[1.13,.98,.83],alto:.655},
  niebla:'#ffe6c2',sol:['#ffd79a',3.4],cielo:['#ffe9c9','#c79a58',1.35],borde:'#ffe2a0',brillo:.55,aire:'hojas',rayos:.55,deco:['seta','seta','arbol','roca','flores','setita']},
 {estilo:'roca',hierba:['#6fdc7c','#19744f'],roca:['#86805c','#48503f','#aca67a'],hojas:['#3fb765','#9fe56c','#177a52'],arbusto:['#4fc06a','#15694a'],tronco:'#6d5138',
  flores:['#c9a2ff','#ffffff','#9ff0ff','#ffe27a'],fondo:{img:'prado',giro:-14,sat:.98,tinte:[.74,.98,.86],alto:.655},
  niebla:'#a6dcc6',sol:['#fff3b8',2.9],cielo:['#a9ecd0','#3f8a5c',1.35],borde:'#e6ffb8',brillo:.6,aire:'luciernagas',rayos:.95,deco:['pino','arbol','pino','helecho','roca','flores','setita']},
 {estilo:'roca',hierba:['#9d86ff','#4b33ad'],roca:['#70539f','#352561','#9a79cc'],hojas:['#b26cff','#ff8df0','#6a3fd6'],arbusto:['#8e6bff','#3c2a92'],tronco:'#4d3a78',
  flores:['#7df3ff','#ff9df2','#d6c4ff','#ffffff'],fondo:{img:'luna',giro:-6,sat:1.05,tinte:[.5,.42,.78],alto:.7},
  niebla:'#54389a',sol:['#d5c3ff',1.9],cielo:['#8f7dff','#45286f',1.35],borde:'#8ff2ff',brillo:.95,aire:'chispas',rayos:0,deco:['cristal','cristal','cristal','roca','cristal','setita'],techo:true},
 {estilo:'roca',hierba:['#eef2ff','#93a2dc'],roca:['#8d93c8','#555a94','#c3c9ef'],hojas:['#7fe3ff','#c9f6ff','#4a9be0'],arbusto:['#a8c0ff','#5a6cc0'],tronco:'#6a6fae',
  flores:['#7ff7ff','#ffb7f5','#fff6a8','#ffffff'],fondo:{img:'luna',giro:0,sat:1.05,tinte:[.92,.92,1.0],alto:.7},
  niebla:'#8d8ee6',sol:['#e3eaff',2.6],cielo:['#a9b4ff','#6a5bb0',1.3],borde:'#bfe9ff',brillo:.8,aire:'polvo',rayos:0,deco:['bulbo','arbol','roca','bulbo','crater','flores']},
 {estilo:'marmol',hierba:['#9440dc','#5a1f9e'],roca:['#fbe3d0','#c4849a','#fff6ea'],hojas:['#ffb3d9','#ffe0ee','#e87ab8'],arbusto:['#6fce82','#2f8a58'],tronco:'#a06a5a',
  flores:['#ffd95e','#ffffff','#ff9ecb','#b7a1ff'],fondo:{img:'luna',giro:34,sat:.95,tinte:[1.06,.92,.98],alto:.7},
  niebla:'#ffcfd0',sol:['#ffdfae',3.1],cielo:['#ffe3ee','#a06cb0',.95],borde:'#fff0b8',brillo:.65,aire:'brillos',rayos:.16,deco:['columna','topiario','estandarte','columna','topiario','farol']}
];
