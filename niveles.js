'use strict';
/* ============================================================
   RECORRIDO DE CADA ISLA
   Un nivel es una lista de tramos, de izquierda a derecha:
     suelo(ancho, altura, ...cosas)   terreno firme
     hueco(ancho, ...cosas)           vacío que hay que cruzar
   Dentro de cada tramo, "x" se mide desde el inicio del tramo y
   "alto" desde el nivel 0 del suelo.

   Con un salto normal Nilo sube unos 125 y avanza unos 200
   (en la Luna, unos 210 y 350). Un muelle lo lanza unos 300.
   Con el doble salto llega unos 80 más arriba, pero ningún
   recorrido lo necesita: es una ayuda y un truco.
   Cada isla lleva 5 portales, una llave antes de cada portal,
   3 gemas y una meta.
   ============================================================ */
const suelo=(w,h,...c)=>({w,h,c,firme:true}), hueco=(w,...c)=>({w,h:0,c});
const rama=(x,alto,w)=>['rama',x,alto,w];                                // plataforma fija
const movil=(x,alto,w,ax,ay,seg)=>['movil',x,alto,w,ax,ay,seg];          // se mueve: ax a los lados, ay arriba y abajo
const fragil=(x,alto,w)=>['fragil',x,alto,w];                            // se cae al pisarla
const bicho=(x,rango)=>['bicho',x,rango];                                // pasea por el suelo
const volador=(x,alto,amp)=>['volador',x,alto,amp];                      // sube y baja
const pinchos=(x,n)=>['pinchos',x,n];
const muelle=x=>['muelle',x];
const llave=(x,alto)=>['llave',x,alto], gema=(x,alto)=>['gema',x,alto];
const est=(x,alto,n,paso=45,sube=0)=>['est',x,alto,n,paso,sube];         // fila de estrellas
const caja=(x,alto,premio)=>['caja',x,alto,premio];                      // premio: est, iman, escudo, super o corazon
const jefe=x=>['jefe',x];                                                // Rey Gruñón (necesita 1150 de suelo llano)
const portal=x=>['portal',x], meta=x=>['meta',x];

const NIVELES=[
/* 0 · Prado: aprender a saltar y buscar llaves */
[ suelo(420,0,est(140,45,4),caja(345,140,'est')), suelo(480,55,rama(110,145,150),llave(185,190),est(60,100,1),portal(410)),
  hueco(110,est(55,130,1)),
  suelo(400,0,bicho(230,100),est(60,45,3),caja(230,150,'iman')), hueco(100), suelo(470,30,rama(50,120,120),rama(200,200,110),llave(255,245),est(90,165,2),portal(410)),
  hueco(120),
  suelo(330,0,pinchos(190,2),est(80,45,1),est(170,110,2)), suelo(240,75,rama(60,165,120),gema(120,210)), suelo(480,0,bicho(170,90),rama(230,90,120),llave(290,135),portal(420)),
  hueco(80), suelo(90,40), hueco(100), suelo(460,0,rama(60,95,110),rama(210,180,110),gema(265,225),bicho(230,110),llave(320,45),portal(400)),
  hueco(120,est(60,125,1)),
  suelo(300,30,bicho(150,90),caja(150,175,'escudo')), suelo(220,100,pinchos(110,1),est(95,200,1)), suelo(500,20,rama(60,110,120),gema(120,155),rama(230,195,110),llave(285,240),portal(430)),
  hueco(120,est(60,130,1)), suelo(400,0,est(60,45,3),meta(270)) ],
/* 1 · Números: muelles */
[ suelo(520,0,est(80,45,3),muelle(250),est(250,110,3,0,50),rama(310,230,160),llave(390,275)), suelo(300,60,caja(105,205,'est'),portal(230)),
  hueco(120,est(60,150,1)),
  suelo(420,0,bicho(220,90),rama(120,95,120),gema(180,140),caja(345,145,'super')), suelo(430,90,muelle(80),rama(130,270,120),llave(190,315),est(230,135,2),portal(360)),
  hueco(130),
  suelo(260,40,pinchos(150,1)), hueco(230,rama(70,90,90),est(115,135,1)), suelo(490,0,muelle(120),rama(180,230,110),rama(340,280,110),gema(395,325),llave(235,275),bicho(290,80),portal(430)),
  hueco(110), suelo(120,60,est(60,105,1)), hueco(120), suelo(120,110,est(60,155,1)), hueco(120), suelo(500,30,bicho(180,90),rama(260,120,120),llave(320,165),est(80,75,2),portal(430)),
  hueco(130),
  suelo(340,0,bicho(110,60),caja(110,150,'escudo'),muelle(240)), suelo(420,200,est(80,245,3),gema(200,330),llave(330,245)), suelo(420,0,pinchos(150,2),portal(340)),
  hueco(120,est(60,130,1)), suelo(400,20,est(60,65,3),meta(270)) ],
/* 2 · Sílabas: plataformas que se mueven */
[ suelo(380,0,est(100,45,4),bicho(260,70),caja(165,145,'est')), hueco(300,movil(95,40,110,80,0,4.5),est(150,100,1)), suelo(430,0,rama(60,95,110),llave(115,140),est(220,45,2),portal(350)),
  hueco(280,movil(85,60,110,0,60,4),est(140,180,1)), suelo(400,110,bicho(200,110),rama(240,205,100),gema(290,250),llave(350,155)), suelo(340,0,est(80,45,3),portal(270)),
  hueco(130),
  suelo(300,0,caja(55,145,'escudo'),pinchos(150,2),est(130,115,2)), hueco(420,movil(60,60,100,30,0,4),movil(280,130,100,0,50,3.6),gema(330,260)), suelo(470,40,muelle(90),rama(150,250,130),llave(215,295),bicho(270,90),portal(400)),
  hueco(120), suelo(260,60,bicho(130,70),caja(130,210,'super')), hueco(340,movil(120,90,100,90,0,5),llave(170,180)), suelo(370,0,bicho(170,80),est(60,45,2),portal(300)),
  hueco(130),
  suelo(240,50,est(80,95,2)), hueco(200,rama(60,130,80),gema(100,175)), suelo(240,50,pinchos(120,2)), hueco(300,movil(100,80,100,80,0,4.2),est(150,130,1)), suelo(490,0,rama(60,95,100),rama(200,180,100),llave(250,225),portal(420)),
  hueco(120,est(60,130,1)), suelo(400,20,est(60,65,3),meta(270)) ],
/* 3 · Cueva: cristales que se rompen y pinchos */
[ suelo(380,0,est(60,45,3),caja(195,145,'escudo'),pinchos(290,1)), hueco(330,fragil(60,30,80),fragil(190,70,80),est(100,80,1),est(230,120,1)), suelo(430,40,rama(70,135,100),llave(120,180),bicho(250,80),portal(360)),
  hueco(120),
  suelo(260,80,pinchos(140,2),est(125,190,2)), suelo(570,0,muelle(110),fragil(170,220,90),gema(215,265),fragil(310,250,90),llave(355,295),bicho(330,100),portal(500)),
  hueco(340,fragil(70,40,70),movil(190,90,90,0,50,3.4)), suelo(300,60,bicho(150,80),est(60,105,1),caja(150,210,'iman')), hueco(330,fragil(50,100,70),fragil(200,150,70),llave(235,195)), suelo(350,30,pinchos(120,2),portal(280)),
  hueco(130), suelo(200,90,est(40,135,3),caja(100,240,'est')), hueco(140), suelo(160,150,gema(80,275)), suelo(530,0,pinchos(170,3),rama(100,90,120),rama(250,170,110),llave(305,215),bicho(370,60),portal(460)),
  hueco(420,fragil(50,20,80),fragil(180,60,80),fragil(310,100,80),gema(350,200),est(90,70,1),est(220,110,1)), suelo(430,0,volador(270,70,40),rama(90,90,100),llave(140,135),portal(360)),
  hueco(120,est(60,130,1)), suelo(400,20,est(60,65,3),meta(270)) ],
/* 4 · Luna: se salta mucho más alto y se cae más despacio */
[ suelo(360,0,est(80,90,4),caja(250,190,'iman')), hueco(230,est(70,190,3)), suelo(430,60,rama(90,220,110),llave(145,265),volador(270,120,30),portal(360)),
  hueco(420,movil(160,80,100,0,70,4.5),est(210,220,1)), suelo(300,120,volador(170,190,45),est(60,165,1),caja(60,300,'escudo')), suelo(430,0,rama(80,150,100),gema(130,195),rama(230,290,100),llave(280,335),portal(360)),
  hueco(240,est(120,200,1)),
  suelo(140,80), hueco(240,volador(120,210,50)), suelo(140,150,est(45,195,2)), hueco(250,gema(125,330)), suelo(470,40,pinchos(150,3),rama(220,190,110),llave(275,235),bicho(310,60),portal(400)),
  hueco(450,fragil(110,90,80),fragil(290,170,80),llave(330,215),est(150,140,1)), suelo(470,30,volador(170,120,50),pinchos(290,2),portal(400)),
  hueco(230,est(70,190,3)), suelo(260,100,bicho(130,70),caja(130,280,'super')), hueco(400,movil(150,140,90,90,0,4.4),gema(200,310)), suelo(470,0,rama(100,150,100),rama(250,290,100),llave(300,335),est(60,45,2),portal(400)),
  hueco(220,est(65,190,3)), suelo(420,30,est(60,75,3),meta(290)) ],
/* 5 · Palacio: todo mezclado */
[ suelo(340,0,bicho(220,80),est(50,45,3),caja(110,145,'escudo')), hueco(300,movil(100,50,90,70,0,3.6),est(145,110,1)), suelo(450,60,muelle(100),rama(160,290,120),llave(220,335),bicho(280,80),portal(380)),
  hueco(360,fragil(60,90,70),fragil(220,130,70),est(95,140,1)), suelo(240,150,pinchos(120,2),est(100,260,2)), suelo(490,0,rama(110,90,100),llave(160,135),rama(240,175,100),gema(290,220),volador(320,70,35),portal(420)),
  hueco(130), suelo(150,60,est(30,105,3),caja(75,205,'corazon')), hueco(330,movil(110,110,90,0,70,3.2),gema(155,290)), suelo(530,40,pinchos(120,2),bicho(270,90),rama(200,135,100),rama(330,215,100),llave(380,260),portal(460)),
  hueco(420,fragil(50,60,70),movil(190,110,80,40,0,3),fragil(320,150,60),est(85,110,1)), suelo(490,90,bicho(180,80),pinchos(300,1),rama(60,185,100),llave(110,230),portal(420)),
  hueco(130), suelo(340,0,volador(140,70,30),muelle(260),caja(55,145,'super')), suelo(300,210,bicho(150,90),gema(150,335)), hueco(300,fragil(40,170,70),fragil(180,110,70),llave(215,155)), suelo(470,20,pinchos(150,3),volador(290,90,40),portal(400)),
  hueco(120,est(60,130,1)), suelo(1240,0,est(60,45,4),caja(120,145,'corazon'),jefe(680),meta(1110)) ]
];
const BASE=410; // altura en pantalla del "nivel 0" del suelo

// Traduce la lista de tramos a los objetos con los que trabaja el juego.
function construirNivel(i){
  const n={terreno:[],portales:[],estrellas:[],enemigos:[],pinchos:[],muelles:[],llaves:[],gemas:[],cajas:[],ondas:[],jefe:null,meta:0,metaY:BASE};
  let x=-160;
  NIVELES[i].forEach((t,k)=>{
    const x0=k?x:0, y0=BASE-t.h;
    if(t.firme)n.terreno.push({x:k?x:-160,y:y0,w:k?t.w:t.w+160,main:true});
    // En los huecos pequeños, un arco de estrellas dibuja el salto que hay que dar.
    const arco=!t.firme&&t.w<=140&&t.c.every(c=>c[0]==='est');
    if(arco){const h0=NIVELES[i][k-1].h,h1=NIVELES[i][k+1].h;for(let j=0;j<5;j++){const q=j/4;n.estrellas.push({x:x0-22+(t.w+44)*q,y:BASE-(h0+(h1-h0)*q+48+4*q*(1-q)*72),phase:j*.5})}}
    for(const [tipo,a,b,c,d,e,f] of arco?[]:t.c){
      const px=x0+a;
      if(tipo==='rama'||tipo==='movil'||tipo==='fragil')n.terreno.push({x:px,y:BASE-b,w:c,main:false,tipo,bx:px,by:BASE-b,ax:d||0,ay:e||0,seg:f||1,roto:-99});
      else if(tipo==='bicho')n.enemigos.push({bx:px,by:y0,x:px,y:y0,rango:b,fase:n.enemigos.length*1.7});
      else if(tipo==='volador')n.enemigos.push({bx:px,by:BASE-b,x:px,y:BASE-b,amp:c,vuela:true,fase:n.enemigos.length*1.7});
      else if(tipo==='pinchos')n.pinchos.push({x:px,y:y0,w:b*26});
      else if(tipo==='muelle')n.muelles.push({x:px,y:y0,t:-9});
      else if(tipo==='llave')n.llaves.push({x:px,y:BASE-b});
      else if(tipo==='gema')n.gemas.push({x:px,y:BASE-b});
      else if(tipo==='est')for(let j=0;j<c;j++)n.estrellas.push({x:px+j*d,y:BASE-b-j*e,phase:j*.6});
      else if(tipo==='portal')n.portales.push({x:px,y:y0,open:false});
      else if(tipo==='caja')n.cajas.push({x:px,y:BASE-b,premio:c});
      else if(tipo==='jefe')n.jefe=nuevoJefe(px,y0);
      else if(tipo==='meta'){n.meta=px;n.metaY=y0}
    }
    x=k?x+t.w:t.w;
  });
  return n;
}
