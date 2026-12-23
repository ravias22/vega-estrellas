'use strict';
/* ============================================================
   PANTALLA: tamaño, giro del móvil y márgenes de la muesca.
   - En el móvil, las islas se juegan siempre en horizontal. Si el
     teléfono está en vertical (o tiene el giro bloqueado), se
     tumba la página entera: basta con girar el aparato.
   - Los estilos usan --vw, --vh y las clases «vert» (móvil en
     vertical) y «bajo» (móvil en horizontal) en lugar de medias
     del navegador, que no saben que la página está tumbada.
   ============================================================ */
const pantalla={
  w:0,h:0,tumbada:false,bajo:false,jugando:false,
  // Teléfono (no tableta): pantalla táctil y lado corto pequeño.
  movil(){return Math.min(screen.width,screen.height)<=500&&(navigator.maxTouchPoints>0||'ontouchstart'in window)},
  // De un punto del cristal a un punto de la página, esté tumbada o no.
  local(x,y){return this.tumbada?[y,this.h-x]:[x,y]},
  caja(el){
    const r=el.getBoundingClientRect();if(!this.tumbada)return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
    return{left:r.top,right:r.bottom,top:this.h-r.right,bottom:this.h-r.left,width:r.height,height:r.width};
  },
  escena(id){if(id==='game')this.jugando=true;else if(id==='home')this.jugando=false;this.ajustar()},
  ajustar(){
    // Al girar, Safari puede dejar la página desplazada unos píxeles.
    if(window.scrollX||window.scrollY)window.scrollTo(0,0);
    const m=document.getElementById('medida').getBoundingClientRect(),a=Math.round(m.width),b=Math.round(m.height);if(!a||!b)return;
    const t=this.jugando&&b>a&&this.movil()&&saved.horizontal,w=t?b:a,h=t?a:b;
    if(w===this.w&&h===this.h&&t===this.tumbada)return;
    this.w=w;this.h=h;this.tumbada=t;this.bajo=h<=500&&w>h;
    const c=document.documentElement,s=document.getElementById('app').style;
    c.classList.toggle('tumbada',t);c.classList.toggle('bajo',this.bajo);c.classList.toggle('vert',w<=700&&h>=w);c.classList.toggle('mini',this.bajo&&h<300);
    c.style.setProperty('--vw',w/100+'px');c.style.setProperty('--vh',h/100+'px');
    s.width=w+'px';s.height=h+'px';s.transform=t?'translateX('+a+'px) rotate(90deg)':'';
    if(!t){const n=document.getElementById('tutorialText');n.textContent=n.textContent.replace(GIRA,'')}
    return true;
  },
  // Safari avisa del giro antes de terminarlo: se vuelve a medir varias veces.
  revisar(){const f=()=>{if(pantalla.ajustar()&&scene==='game')resize()};f();for(const ms of[60,200,450,900])setTimeout(f,ms)}
};
