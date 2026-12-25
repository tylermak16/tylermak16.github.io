/* Shared by the games: copy a result, notice a new day, and announce sounds. */
'use strict';
const GameFrame={
  site:'https://tylermak-hi.com/',
  async copy(text,btn){
    let ok=false;
    try{ await navigator.clipboard.writeText(text); ok=true }catch{
      const t=document.createElement('textarea'); t.value=text; t.style.cssText='position:fixed;opacity:0'; document.body.append(t); t.select();
      try{ ok=document.execCommand('copy') }catch{} t.remove();
    }
    if(btn){ clearTimeout(btn.t); btn.textContent=ok?'Copied':"Couldn't copy"; btn.t=setTimeout(()=>{btn.textContent='Copy result'},1800) }
    return ok;
  },
  /* A page left open overnight still shows yesterday. canLeave() says whether a round would be lost. */
  newDay(canLeave){ const was=new Date().toDateString();
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&new Date().toDateString()!==was&&canLeave()) location.reload() }) },
  /* games.html shows today's results. what: 'deepest' | 'pond' | 'model' */
  today(what,text){ try{ const d=new Date().toDateString(),o=JSON.parse(localStorage.getItem('games-today'))||{}; localStorage.setItem('games-today',JSON.stringify({...(o.d===d?o:{}),d,[what]:text})) }catch{} },
  /* Nobody hears this unless game-sound.js is on the page and the visitor turned sound on. */
  sound(name,value){ dispatchEvent(new CustomEvent('gamesound',{detail:{name,value}})) }
};
