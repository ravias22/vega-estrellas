'use strict';
/* ============================================================
   DIBUJOS: cada función devuelve el HTML de una imagen.
   ============================================================ */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(dentro,clase='')=>'<svg class="dib '+clase+'" viewBox="0 0 100 100" aria-hidden="true">'+dentro+'</svg>';
const emoji=e=>svg('<text x="50" y="54" font-size="80" text-anchor="middle" dominant-baseline="central">'+e+'</text>');
let atlasFailed=false;
function obj(nombre){
  const o=todo[nombre];
  if(o.casaArt)return '<span aria-hidden="true" class="object new-art art-c" style="--sx:'+o.casaArt[0]*100/3+'%;--sy:'+o.casaArt[1]*100+'%"></span>';
  if(o.art||o.extra){const c=o.art||o.extra;return '<span aria-hidden="true" class="object new-art '+(o.art?'art-b':'art-a')+'" style="--sx:'+c[0]*100/3+'%;--sy:'+c[1]*100/(o.art?3:2)+'%"></span>';}
  if(!o.hoja||atlasFailed)return '<span class="object" aria-hidden="true">'+emoji(o.emoji)+'</span>';
  return '<span aria-hidden="true" class="object asset" data-n="'+esc(nombre)+'" style="--sx:'+o.hoja[0]*100/3+'%;--sy:'+o.hoja[1]*100+'%"></span>';
}
const color=n=>'<span aria-hidden="true" class="color-visual" style="--fill:'+COLORES[n].hex+'"></span>';
const TRAZOS={
  círculo:'<circle cx="50" cy="48" r="42"/>',cuadrado:'<rect x="10" y="8" width="80" height="80" rx="9"/>',triángulo:'<path d="M50 8 92 86 8 86Z"/>',
  estrella:'<path d="M50 4 63 35 96 38 71 60 79 92 50 75 21 92 29 60 4 38 37 35Z"/>',corazón:'<path d="M50 90C-12 48 14 4 50 28 86 4 112 48 50 90Z"/>',
  luna:'<path d="M66 6A44 44 0 1 0 94 64 36 36 0 1 1 66 6Z"/>',rectángulo:'<rect x="4" y="26" width="92" height="46" rx="8"/>',rombo:'<path d="M50 4 86 48 50 92 14 48Z"/>'
};
const shape=(n,fill)=>'<span class="object">'+svg('<g transform="translate(0 5)" fill="#2b4f4533" stroke="#2b4f4500" stroke-width="5" stroke-linejoin="round">'+TRAZOS[n]+'</g><g fill="'+fill+'" stroke="'+fill+'" stroke-width="5" stroke-linejoin="round">'+TRAZOS[n]+'</g><ellipse cx="36" cy="32" rx="12" ry="7" fill="#fff" opacity=".35" transform="rotate(-25 36 32)"/>')+'</span>';
// Todos los dibujos miden lo mismo: así tiene que contar, no fijarse en el tamaño.
const grupo=(n,item)=>'<span class="grupo'+(n>6?' g5':'')+'">'+obj(item).repeat(n)+'</span>';
const tamano=(t,item)=>'<span class="tam tam-'+t+'">'+obj(item)+'</span>';
const serie=l=>'<span class="serie">'+l.join('')+'<b>?</b></span>';
const escalera='<span class="escalera" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const numero=n=>'<span class="numeral">'+n+'</span>';
const globo=hex=>svg('<path d="M50 78q-6 9 1 14t-1 8" fill="none" stroke="#6b7f7a" stroke-width="2"/><path d="M50 4c24 0 34 18 34 36S62 76 50 78C38 76 16 58 16 40S26 4 50 4Z" fill="'+hex+'"/><path d="M50 76l-7 8h14Z" fill="'+hex+'"/><path d="M50 4c24 0 34 18 34 36S62 76 50 78c20-14 24-44 0-74Z" fill="#000" opacity=".1"/><ellipse cx="35" cy="26" rx="7" ry="12" fill="#fff" opacity=".55" transform="rotate(24 35 26)"/>');
const SUELO='<ellipse cx="50" cy="90" rx="46" ry="8" fill="#7fc36a"/>';
const DIB_CASAS={
  caseta:SUELO+'<path d="M18 44h64v46H18Z" fill="#e0834f"/><path d="M18 58h64M18 73h64" stroke="#b96236" stroke-width="2"/><path d="M8 48 50 12 92 48 84 55 50 27 16 55Z" fill="#c8453f"/><path d="M35 90V68a15 15 0 0 1 30 0v22Z" fill="#5a3325"/><path d="M41 40h18" stroke="#fff3d2" stroke-width="7" stroke-linecap="round"/>',
  nido:'<path d="M2 74q48-14 96 4" stroke="#7d5232" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#6fbf5c"><ellipse cx="12" cy="62" rx="10" ry="5" transform="rotate(-30 12 62)"/><ellipse cx="90" cy="64" rx="10" ry="5" transform="rotate(35 90 64)"/></g><g fill="#cdeaf6" stroke="#8fc0d6" stroke-width="1.5"><ellipse cx="37" cy="44" rx="9" ry="12"/><ellipse cx="52" cy="41" rx="9" ry="12"/><ellipse cx="66" cy="45" rx="9" ry="12"/></g><path d="M16 46q34 14 70 0-2 32-35 32T16 46Z" fill="#b98348"/><path d="M20 54q30 14 62 0M23 62q28 14 56 0M30 70q20 9 42 0M30 52l10 20M52 56l-6 20M72 52 62 74" stroke="#7f5429" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  madriguera:'<path d="M2 92Q10 26 50 26t48 66Z" fill="#78bf5b"/><path d="M10 92q10-52 40-56-34 4-30 56Z" fill="#a0d97d"/><path d="M28 92V70a22 22 0 0 1 44 0v22Z" fill="#8a5a38"/><path d="M34 92V71a16 16 0 0 1 32 0v21Z" fill="#3f2719"/><g fill="#fff"><circle cx="16" cy="76" r="3.5"/><circle cx="84" cy="72" r="3.5"/></g><g fill="#ffc93f"><circle cx="16" cy="76" r="1.5"/><circle cx="84" cy="72" r="1.5"/></g><path d="M78 40q4-12 2-18M82 42q6-8 10-12" stroke="#4f9a40" stroke-width="3" fill="none" stroke-linecap="round"/>',
  estanque:'<ellipse cx="50" cy="68" rx="48" ry="26" fill="#7cc163"/><ellipse cx="50" cy="66" rx="41" ry="20" fill="#3fa9dc"/><path d="M22 62q8-5 16 0t16 0M42 74q8-5 16 0t16 0" stroke="#c4ebfb" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M80 60V20M88 64V30" stroke="#4d8f3d" stroke-width="3"/><path d="M80 14v18M88 24v16" stroke="#8a5633" stroke-width="7" stroke-linecap="round"/><ellipse cx="26" cy="74" rx="10" ry="4.5" fill="#57a846"/><circle cx="26" cy="71" r="4" fill="#f79ac6"/>',
  colmena:'<path d="M50 0v14" stroke="#7d5232" stroke-width="5"/><g fill="#f2b632" stroke="#c98715" stroke-width="2.5"><rect x="32" y="12" width="36" height="17" rx="8.5"/><rect x="22" y="28" width="56" height="18" rx="9"/><rect x="15" y="45" width="70" height="19" rx="9.5"/><rect x="20" y="63" width="60" height="18" rx="9"/><rect x="31" y="80" width="38" height="14" rx="7"/></g><circle cx="50" cy="57" r="11" fill="#54320f"/><path d="M27 34q8-3 16-2M21 52q6-2 10-2" stroke="#ffe391" stroke-width="3" stroke-linecap="round"/>',
  granja:SUELO+'<path d="M14 46 50 14 86 46V90H14Z" fill="#d6433f"/><path d="M8 48 50 9 92 48" fill="none" stroke="#fff4df" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><rect x="31" y="56" width="38" height="34" fill="#8e2826" stroke="#fff4df" stroke-width="4"/><path d="M31 56 69 90M69 56 31 90" stroke="#fff4df" stroke-width="4"/><circle cx="50" cy="38" r="8" fill="#5b2322" stroke="#fff4df" stroke-width="3"/>'
};
const casa=n=>{const i=Object.keys(CASAS).indexOf(n);return '<span aria-hidden="true" class="object new-art art-c" style="--sx:'+(i%4)*100/3+'%;--sy:'+Math.floor(i/4)*100+'%"></span>'};
// Una flor distinta por actividad: [pétalos, color, color interior, forma]
const FLORES=[[6,'#f0506e','#ffd84a','ancha'],[8,'#ffffff','#ffc531','fina'],[12,'#ffbf26','#8a4f22','fina'],[5,'#ff8fb3','#fff1a6','ancha'],[7,'#8d78ea','#ffe27a','fina'],[5,'#ffc2dc','#f0638f','corazon'],[6,'#ff9447','#7b3f14','ancha'],[9,'#4fb5f0','#fff3b0','fina'],[8,'#c65fd0','#ffe98a','corazon']];
function flor(t,tallo=true){
  if(tallo)return '<span class="new-flower" style="--hue:'+([0,50,54,332,270,340,36,184,300,67,211,12,315,44,260,116][t]||0)+'deg">'+obj('flor')+'</span>';
  const [n,c,centro,tipo]=FLORES[t%FLORES.length],cy=tallo?32:50,e=tallo?1:1.5;
  const p={ancha:'<ellipse cx="0" cy="-17" rx="11" ry="14"/>',fina:'<ellipse cx="0" cy="-18" rx="6.5" ry="14"/>',corazon:'<path d="M0-5C-16-16-11-34 0-27 11-34 16-16 0-5Z"/>'}[tipo];
  return svg((tallo?'<path d="M50 34q-5 30 0 64" stroke="#3f9148" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M49 76Q24 74 20 56q24 0 29 20ZM50 84q22 0 28-18-22-2-28 18Z" fill="#5cb45a"/>':'')+
    '<g transform="translate(50 '+cy+') scale('+e+')"><g fill="'+c+'" stroke="#00000022" stroke-width="1">'+Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+')">'+p+'</g>').join('')+'</g><circle r="9" fill="'+centro+'"/><circle cx="-2" cy="-3" r="3" fill="#fff" opacity=".4"/></g>','flor');
}
function iconoMapa(id){
  if(id==='farm')return '<div class="trio">'+obj('gato')+obj('vaca')+obj('pato')+'</div>';
  if(id==='train')return '<div class="map-train">🚂<i style="--wagon:#ff7777"></i><i style="--wagon:#6ecb75"></i></div>';
  if(id==='puzzle')return '<div class="map-puzzle">'+obj('conejo')+'<span>✦</span></div>';
  if(id==='basket')return '<div class="map-basket">🧺'+obj('manzana')+obj('plátano')+'</div>';
  if(id==='emotions')return '<div class="trio">'+obj('alegre')+obj('triste')+obj('sorprendida')+'</div>';
  if(id==='music')return '<div class="trio">'+obj('xilófono')+obj('tambor')+obj('campana')+'</div>';
  if(id==='tidy')return '<div class="trio">'+obj('osito')+obj('libro')+obj('pelota')+'</div>';
  if(id==='colors')return '<div class="swatches">'+['rojo','amarillo','azul'].map(c=>'<span class="swatch" style="--fill:'+COLORES[c].hex+'"></span>').join('')+'</div>';
  const tres={shapes:[shape('círculo','#ef8e88'),shape('triángulo','#f5c83c'),shape('cuadrado','#5caee6')],numbers:['#e77b76','#4b98e2','#68a75d'].map((c,i)=>'<span class="numeral" style="color:'+c+'">'+(i+1)+'</span>'),balloons:['rojo','amarillo','azul'].map(c=>globo(COLORES[c].hex))}[id];
  if(tres)return '<div class="trio">'+tres.join('')+'</div>';
  if(id==='sizes')return '<div class="trio"><span class="tam tam-grande">'+obj('conejo')+'</span><span class="tam tam-pequeño">'+obj('conejo')+'</span></div>';
  if(id==='homes')return '<div class="trio">'+obj('perro')+casa('caseta')+'</div>';
  if(id==='pairs')return '<div class="trio"><span class="mini-carta">'+obj('fresa')+'</span><span class="mini-carta">'+obj('fresa')+'</span></div>';
  return obj(id==='animals'?'gato':'fresa');
}
