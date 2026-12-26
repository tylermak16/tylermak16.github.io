/* Sound for the games, off until the visitor turns it on.
   To remove all sound: delete the two script lines for ocean-sound.js and game-sound.js from each page. Nothing else changes. */
(function(){
  'use strict';
  var S=window.OceanSound, help=document.getElementById('helpBtn')||document.getElementById('btn-about'), place=document.body.dataset.place;
  if(!S||!help) return;
  var b=document.createElement('button'); b.type='button'; b.className=help.className; b.id='soundBtn';
  function draw(on){
    b.setAttribute('aria-pressed',on?'true':'false'); b.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/>'+(on?'<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>':'<path d="m16 9.5 5 5m0-5-5 5"/>')+'</svg>';
  }
  draw(false); help.before(b); S.onChange(draw);
  b.onclick=function(){ S.toggle(); };
  if(place) S.place(place,0.3);
  /* A returning visitor who left it on: browsers need one tap first. */
  if(S.wasEnabled()){
    var arm=function(e){ removeEventListener('pointerup',arm,true); removeEventListener('keydown',arm,true); if(!S.isOn()&&!b.contains(e.target)) S.on(); };
    addEventListener('pointerup',arm,true); addEventListener('keydown',arm,true);
  }
  /* Shortest time between two of the same sound, in ms, so that the frequent ones stay rare. */
  var GAP={dp_pull:900,pond_drag:260,pond_sorted:1400,pond_lost:1000,bm_buy:110,bm_right:1100,bm_unlock:900}, last={};
  addEventListener('gamesound',function(e){
    var n=e.detail.name==='dp_found'?'dp_record':e.detail.name,v=e.detail.value,t=performance.now();
    if(n==='depth') return S.setDepth(v);
    if(last[n]&&t-last[n]<(GAP[n]||0)) return;
    last[n]=t; S.play(n,v);
  });
})();
