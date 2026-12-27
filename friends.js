/* Friends: secret sea creatures in the sea of the home page, and a white hamster in space on the About page.
   One file for both pages: <script src="friends.js" defer></script> at the end of the body. No buttons, nothing that catches a click.
   No friend appears by itself. Call window.FRIEND.call(name) to summon one for a single short visit where the visitor is right now.
   ?friend=shark (puffer, turtle, mercat, orca, crab, megalodon, hamster) in the address calls it once, about two seconds after the first scroll, for testing only. */
(()=>{
 const ROWS={"shark":[0,76,48,4],"puffer":[48,50,46,8],"turtle":[94,62,48,8],"mercat":[142,76,48,8],"orca":[190,78,50,7],"crab":[240,64,52,8],"megalodon":[292,68,40,7],"hamster":[332,58,54,8]},SHEET='data:image/png;base64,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',SIZE=[608,386];
 window.FRIEND_SHEET={rows:ROWS,sheet:SHEET,size:SIZE};
 const SEA_NAMES=['shark','puffer','turtle','mercat','orca','crab','megalodon'];
 const $=s=>document.querySelector(s),root=document.documentElement,world=$('#world');if(!world)return;
 const about=!!$('#astronaut'),wish=new URLSearchParams(location.search).get('friend');
 const valid=n=>about?n==='hamster':SEA_NAMES.includes(n);
 const calmly=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>calmly.matches||root.classList.contains('still'),small=()=>innerWidth<=800,px=v=>Math.round(v*devicePixelRatio)/devicePixelRatio;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,u)=>a+(b-a)*u,ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u),swim=(t,beat)=>Math.floor(t/beat*4)%4;

 // Layer lives inside #world, right before #light so it sits in front of the water/sky (#sea) and BEHIND the 3D drawing (#light) and all text/buttons.
 const layer=document.createElement('div');layer.id='friend';layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .65s ease';
 const style=document.createElement('style');
 style.textContent=`#friend i{position:absolute;left:0;top:0;display:block;image-rendering:pixelated;background:url(${SHEET}) no-repeat;will-change:transform}#friend u{position:absolute;left:0;top:0;border-radius:50%;border:1px solid #9ccad8;opacity:0}#friend em{position:absolute;left:0;top:0;font:700 11px/1 Consolas,"Courier New",monospace;font-style:normal;letter-spacing:.12em;color:#e6f4f9;text-shadow:0 1px 0 #041828,1px 0 0 #041828;opacity:0;white-space:nowrap;pointer-events:none}@media print{#friend{display:none}}`;

 // Inline SVG color-matrix filter (zero external requests) so creatures absorb the water blue at depth or catch warm sunrise / cool starlight in space.
 const NS='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');
 svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
 const defs=svg.appendChild(document.createElementNS(NS,'defs'));
 const flt=defs.appendChild(document.createElementNS(NS,'filter'));flt.id='friendLight';flt.setAttribute('color-interpolation-filters','sRGB');
 const mat=flt.appendChild(document.createElementNS(NS,'feColorMatrix'));mat.setAttribute('type','matrix');

 // Depth / altitude (0..1) and scene-matched lighting
 function progress(){
  const maxY=Math.max(1,root.scrollHeight-innerHeight);
  if(about&&root.classList.contains('lift'))return clamp(1-scrollY/maxY,0,1);
  return clamp(scrollY/maxY,0,1);
 }
 function applyLight(){
  const u=progress();
  if(!about){
   // Sea: Beer-Lambert absorption (red drops fastest, then green, blue stays deepest) + subtle water haze that lowers contrast below the 3D drawing.
   const d=clamp((u-.05)/.88,0,1);
   const rG=mix(.74,.26,d),gG=mix(.88,.45,d),bG=mix(.97,.66,d);
   const rF=mix(.01,.006,d),gF=mix(.05,.022,d),bF=mix(.09,.052,d);
   const c=mix(.92,.80,d);
   mat.setAttribute('values',`${(rG*c).toFixed(3)} 0 0 0 ${rF.toFixed(3)} 0 ${(gG*c).toFixed(3)} 0 0 ${gF.toFixed(3)} 0 0 ${(bG*c).toFixed(3)} 0 ${bF.toFixed(3)} 0 0 0 1 0`);
   layer.style.filter='url(#friendLight)';
   return mix(.80,.68,d);
  }else{
   // Space: hamster stays white, warm from below near the sunrise (low u), dim and cool higher up (high u).
   const hi=clamp((u-.22)/.68,0,1);
   const rG=mix(1.0,.82,hi),gG=mix(.94,.88,hi),bG=mix(.84,.97,hi);
   const rF=mix(.03,0,hi),gF=mix(.012,.008,hi),bF=mix(0,.022,hi);
   mat.setAttribute('values',`${rG.toFixed(3)} 0 0 0 ${rF.toFixed(3)} 0 ${gG.toFixed(3)} 0 0 ${gF.toFixed(3)} 0 0 ${bG.toFixed(3)} 0 ${bF.toFixed(3)} 0 0 0 1 0`);
   const warm=Math.max(0,1-hi*1.45);
   const glow=warm>.05?` drop-shadow(0 3px 6px rgba(255,180,105,${(warm*.45).toFixed(2)}))`:` drop-shadow(0 -1px 3px rgba(155,195,255,${(hi*.26).toFixed(2)}))`;
   layer.style.filter='url(#friendLight)'+glow;
   return mix(.94,.86,hi);
  }
 }

 // One drawing from the sheet. Whole screen pixels, smaller & further away to match #sealife.
 function scaleOf(name){
  const base=small()?{shark:1.0,puffer:1.0,turtle:1.0,mercat:1.0,orca:1.0,crab:1.0,megalodon:.9,hamster:.85}[name]:{shark:1.5,puffer:1.5,turtle:1.5,mercat:1.45,orca:1.5,crab:1.45,megalodon:1.25,hamster:1.5}[name];
  const d=Math.max(4,devicePixelRatio);
  return Math.max(.85,Math.round(base*d)/d);
 }
 function sprite(name){
  const [row,w,h]=ROWS[name],k=scaleOf(name==='seed'?'hamster':name);
  const e=layer.appendChild(document.createElement('i'));
  e.style.width=w*k+'px';e.style.height=h*k+'px';e.style.backgroundSize=SIZE[0]*k+'px '+SIZE[1]*k+'px';
  let was=-1;
  return{w:w*k,h:h*k,k,x:0,y:0,
   frame(n){if(n!==was)e.style.backgroundPosition=`${-(was=n)*w*k}px ${-row*k}px`},
   at(x,y,flip=1,deg=0){this.x=x;this.y=y;e.style.transform=`translate(${px(x)}px,${px(y)}px)${deg?` rotate(${deg.toFixed(1)}deg)`:''}${flip<0?' scaleX(-1)':''}`},
   front(z){e.style.zIndex=z}};
 }

 // ---- where there is room: clear of words & buttons; may pass behind the 3D drawing
 const stops=[...document.querySelectorAll('main section')];
 const SEL_HOME='header,#gauge,#controls>*,#crack,#play,#cityHint,main :is(h1,h2,h3,p,a,button,figure,.timeline,.award,.links,.contact-grid,table,li)';
 const SEL_TXT='header,#gauge,#controls>*,#crack,#cityHint,main :is(h1,h2,h3,p,a,button:not(#play),.timeline,.award,.links,.contact-grid,table,li)';
 const SEL_AB_UI='header,#gauge,#controls>*';
 const SEL_AB_TXT=':is(h1,h2,p,a,button,table,li)';
 function textBoxes(){
  return [...document.querySelectorAll(SEL_TXT)].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight);
 }
 function boxes(){
  let els;
  if(!about){els=[...document.querySelectorAll(SEL_HOME)]}
  else if(root.classList.contains('lift')){
   els=[...document.querySelectorAll(SEL_AB_UI)];
   for(const s of stops){
    const c=s.querySelector('.copy')||s;
    if(s.classList.contains('on')||parseFloat(getComputedStyle(c).opacity)>.08)els.push(...s.querySelectorAll(SEL_AB_TXT));
   }
  }else{els=[...document.querySelectorAll(SEL_AB_UI+',main section '+SEL_AB_TXT)]}
  return els.map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight);
 }
 function hits(x,y,w,h,R,pad=6){
  for(const r of R)if(x+w+pad>r.left&&x-pad<r.right&&y+h+pad>r.top&&y-pad<r.bottom)return true;
  return false;
 }
 function lane(w,h,room=1.3){
  const W=innerWidth,H=innerHeight,R=boxes(),X=small()?W/2:W*.714,Y=small()?H*.22:H/2,S=small()?Math.min(W*.31,H*.128):Math.min(W*.176,H*.288);
  const best=(L,xMin=0)=>{let top=null;for(let y=12;y<H-h-12;y+=8){let x=xMin;for(const r of[...L.filter(r=>r.bottom+8>y&&r.top-8<y+h).sort((a,b)=>a.left-b.left),{left:W+w,right:W+w}]){const a=x,b=r.left-10;if(b-a>(top?top.b-top.a+4:w*room))top={y,a:a<=0?-w:a,b:b>=W?W+w:b};x=Math.max(x,r.right+10)}}return top};
  const wide=l=>l?Math.min(W,l.b)-Math.max(0,l.a):0,need=w*room,clearNeed=Math.max(w*2.6,W*(small()?.55:.28));
  const drawBox={left:X-S*1.05,right:X+S*1.05,top:Y-S*1.0,bottom:Y+S*1.05};
  if(!small()){
   const rc=best([...R,drawBox],W*.44);if(wide(rc)>=clearNeed)return rc;
   const ro=best(R,W*.44);if(wide(ro)>=need)return ro;
  }
  const c=best([...R,drawBox]);if(wide(c)>=clearNeed)return c;
  const o=best(R);
  return wide(o)>=need?o:{y:clamp(small()?H*.18:H*.82,64,H-h-24),a:-w,b:W+w};
 }
 function spot(w,h){
  const W=innerWidth,H=innerHeight,R=boxes(),X=small()?W/2:W*.714,Y=small()?H*.3:H*.455,S=small()?Math.min(W*.39,H*.168):Math.min(W*.204,H*.276);
  let top=null,fb=null;
  const padX=small()?12:8;
  for(let y=70;y<H-h-60;y+=10)for(let x=padX;x<W-w-padX;x+=10){
   let d=70;for(const r of R)d=Math.min(d,Math.max(r.left-x-w,x-r.right,r.top-y-h,y-r.bottom));
   if(d<(small()?6:14))continue;
   const v=d+(x>W*.45?30:0)-Math.abs(x+w/2-X)*.03;
   if(!fb||v>fb.v)fb={x,y,v};
   if(Math.hypot(x+w/2-X,y+h/2-Y)<S*(small()?1.0:1.08)+w*.4)continue;
   if(!top||v>top.v)top={x,y,v};
  }
  return top||fb||{x:Math.max(padX,W-w-24),y:Math.round(H*.22)};
 }

 // ---- what each of them does: enters from edge, does its one small thing, leaves for good (or exits calmly if scrolled on)
 const ACT={
  // The shark wears a Vietnamese conical hat (non la) and swims by calmly and confidently.
  // Now and then (not every time, at most once or twice in a visit), a small pixel-style 'rawr' appears beside its mouth, stays ~1s, and fades away, never over project text.
  shark(L){
   const s=sprite('shark'),sp=small()?34:46;
   const tag=layer.appendChild(document.createElement('em'));tag.textContent='rawr';
   tag.style.fontSize='12px';
   const enterX=L.a<=0?-s.w*.55:L.a;
   // Decide 0, 1, or 2 quiet 'rawr' moments across the pass (not every time: ~30% none, ~50% once, ~20% twice)
   const roll=Math.random(),plan=roll<.3?[]:roll<.8?[1.9+Math.random()*1.4]:[1.6+Math.random()*.9,4.6+Math.random()*1.2];
   let x=enterX,exiting=false,exDir=1,exT=-1,rStart=-10,rIdx=0,rX=0,rY=0,rShown=0;
   function tryRawr(nowT,sx,sy,dir,force=false){
    if(rShown>=2&&!force)return;
    const rx=dir>0?sx+s.w+4:sx-38,ry=sy+s.h*.56;
    if(rx<6||rx+36>innerWidth-6||ry<10||ry+14>innerHeight-10)return;
    if(hits(rx,ry,38,14,textBoxes(),6))return;
    rStart=nowT;rX=rx;rY=ry;rShown++;
    tag.style.transform=`translate(${px(rx)}px,${px(ry)}px)`;
   }
   return{
    body:s,
    say(force){tryRawr(t,s.x,s.y,exiting?exDir:1,force);if(rStart===t)tag.style.opacity='.92'},
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*1.0)*3.5;
     const dir=exiting?exDir:1;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;
      s.frame(swim(t,1.3));s.at(x,y,exDir);
     }else{
      x+=sp*dt;s.frame(swim(t,1.9));s.at(x,y,1);
      if(rIdx<plan.length&&t>=plan[rIdx]){rIdx++;if(t-rStart>1.4)tryRawr(t,x,y,1)}
      if(poke&&t-rStart>1.6&&rShown<2)tryRawr(t,x,y,1);
     }
     const u=t-rStart;
     if(u>=0&&u<1.25){
      const rx=dir>0?x+s.w+4:x-38,ry=y+s.h*.56;
      if(hits(rx,ry,38,14,textBoxes(),4)){tag.style.opacity='0'}
      else{
       const op=u<.15?u/.15:u<.95?1:1-(u-.95)/.3;
       tag.style.transform=`translate(${px(rx)}px,${px(ry-(u*.4))}px)`;
       tag.style.opacity=(op*.92).toFixed(2);
      }
     }else if(tag.style.opacity!=='0'){tag.style.opacity='0'}
     if(exiting)return x<-s.w-40||x>innerWidth+40||(t-exT)>2.4;
     return x>Math.min(innerWidth+30,L.b+s.w);
    },
    still(){
     const x0=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,12,innerWidth-s.w-48);
     s.frame(0);s.at(x0,L.y,1);
     // With reduced motion, 'rawr' simply appears and disappears (no motion), never over text.
     const rx=x0+s.w+4,ry=L.y+s.h*.56;
     if(Math.random()<.7&&!hits(rx,ry,38,14,textBoxes(),6)){
      tag.style.transform=`translate(${px(rx)}px,${px(ry)}px)`;
      setTimeout(()=>{if(act&&who==='shark')tag.style.opacity='.92'},900);
      setTimeout(()=>{if(act&&who==='shark')tag.style.opacity='0'},2000);
     }
    }
   };
  },
  // The puffer fish gets a fright and is a ball. Then the air has to go somewhere. (unchanged)
  puffer(L){
   const s=sprite('puffer'),sp=small()?32:42,B=Array.from({length:7},()=>layer.appendChild(document.createElement('u')));
   const enterX=L.a<=0?-s.w*.55:L.a;
   const mid=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.4,Math.max(24,L.a+s.w*.5),Math.min(innerWidth-s.w*2.2,L.b-s.w*1.6));
   const fly=Math.min(small()?85:160,Math.max(40,Math.min(innerWidth,L.b)-mid-s.w));
   let x=enterX,t0=-1,from=0,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;if(t0>=0){t0=-1;done=1;B.forEach(b=>b.style.opacity=0)}}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*1.3)*4;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.6*dt;s.frame(swim(t,.7));s.at(x,y,exDir);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,.9));s.at(x,y);
      if(!done&&x>=mid||!done&&poke&&x>Math.max(8,L.a+s.w*.4)){t0=t;from=x;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }
     const u=t-t0,up=-Math.min(12,u*5)*s.k/2;
     if(u<.16){s.frame(4);s.at(x,y+up)}
     else if(u<2.8){s.frame([5,6,5,7][swim(t,1.2)]);s.at(x,y+up)}
     else if(u<3.0){s.frame(4);s.at(x,y+up)}
     else{
      const v=Math.min(1,(u-3.0)/1.1),g=1-(1-v)**3;x=from+g*fly;
      s.frame(swim(t,.25));s.at(x,y+up*(1-v)+Math.sin(v*19)*6*(1-v));
      B.forEach((b,i)=>{const q=v*1.6-i*.12,r=(3+i%3*2)*s.k/1.4;b.style.width=b.style.height=r+'px';b.style.opacity=q>0&&q<1?.7*(1-q):0;b.style.transform=`translate(${px(from+s.w*.1+fly*Math.min(g,i/9))}px,${px(y+s.h*.45-q*30)}px)`});
      if(v>=1){t0=-1;B.forEach(b=>b.style.opacity=0)}
     }
    },
    still(){s.frame(5);s.at(clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,12,innerWidth-s.w-12),L.y)}
   };
  },
  // The sea turtle swims calmly in a loose woven straw sun hat with a red band.
  // Trait: a slow stroke lifts the loose hat right off its head; it pauses to watch it float, then nods up to catch it back.
  turtle(L){
   const s=sprite('turtle'),sp=small()?24:34;
   const enterX=L.a<=0?-s.w*.55:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*.9)*4;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.8));s.at(x,y,exDir);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,2.4));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }else{
      const u=t-t0;
      x+=sp*.18*dt;
      s.frame(u<.55?4:u<1.45?5:u<2.15?6:7);
      s.at(x,y-(u>1.45&&u<2.15?2:0),1);
      if(u>2.65)t0=-1;
     }
    },
    still(){s.frame(1);s.at(stopX,L.y)}
   };
  },
  // Underwater blue mermaid cat (mercat): slow tail strokes, lazy roll batting at a bubble with its paw.
  mercat(L){
   const s=sprite('mercat'),sp=small()?26:36,b=layer.appendChild(document.createElement('u'));
   const enterX=L.a<=0?-s.w*.55:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1;b.style.opacity=0}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*.95)*4.5;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.6));s.at(x,y,exDir);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,2.1));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }else{
      const u=t-t0;
      x+=sp*.25*dt;
      const roll=u<1.6?Math.sin(u/1.6*Math.PI)*(-24):0;
      s.frame(u<.55?4:u<1.35?5:u<2.0?6:7);
      s.at(x,y,1,roll);
      const q=(u-.35)/1.5;
      const r=5*s.k/1.4;b.style.width=b.style.height=r+'px';
      b.style.opacity=q>0&&q<1?(.75*(1-q)).toFixed(2):'0';
      b.style.transform=`translate(${px(x+s.w*.92+q*8)}px,${px(y+s.h*.35-q*24)}px)`;
      if(u>2.4){t0=-1;b.style.opacity=0}
     }
    },
    still(){s.frame(0);s.at(stopX,L.y,1)}
   };
  },
  // Orca with a weighted vest and glasses: steady fluke strokes, occasional weighted dip with a glasses glint and strong upward surge.
  orca(L){
   const s=sprite('orca'),sp=small()?28:40,B=Array.from({length:5},()=>layer.appendChild(document.createElement('u')));
   const enterX=L.a<=0?-s.w*.55:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1;B.forEach(b=>b.style.opacity=0)}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*.9)*4;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.5));s.at(x,y,exDir);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,1.9));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }else{
      const u=t-t0;
      const dy=u<.8?Math.sin(u/.8*Math.PI/2)*9:u<1.9?9*(1-(u-.8)/1.1)-Math.sin((u-.8)/1.1*Math.PI)*7:0;
      x+=sp*(u<.8?.45:1.35)*dt;
      s.frame(u<.45?4:u<.95?5:u<1.4?6:swim(t,1.2));
      s.at(x,y+dy,1);
      B.forEach((b,i)=>{const q=(u-.75)*1.4-i*.14,r=(3+i%3*1.8)*s.k/1.4;b.style.width=b.style.height=r+'px';b.style.opacity=q>0&&q<1?.65*(1-q):0;b.style.transform=`translate(${px(x+s.w*.18-i*5)}px,${px(y+dy+s.h*.52-q*28)}px)`});
      if(u>2.1){t0=-1;B.forEach(b=>b.style.opacity=0)}
     }
    },
    still(){s.frame(0);s.at(stopX,L.y)}
   };
  },
  // Crab with curly dark hair holding a wooden baseball bat: scuttles calmly, pauses for a relaxed practice swing.
  crab(L){
   const s=sprite('crab'),sp=small()?24:34;
   const enterX=L.a<=0?-s.w*.55:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*1.8)*2.5;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.1));s.at(x,y,1);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,1.35));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }else{
      const u=t-t0;
      x+=sp*.12*dt;
      s.frame(u<.42?4:u<1.25?5:u<1.95?6:7);
      s.at(x,y,1);
      if(u>2.35)t0=-1;
     }
    },
    still(){s.frame(0);s.at(stopX,L.y,1)}
   };
  },
  // Megalodon: massive prehistoric deep-sea shark gliding slowly, pauses to open its cavernous toothy jaws and snap shut with a bubble surge.
  megalodon(L){
   const s=sprite('megalodon'),sp=small()?24:34,B=Array.from({length:6},()=>layer.appendChild(document.createElement('u')));
   const enterX=L.a<=0?-s.w*.55:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1;B.forEach(b=>b.style.opacity=0)}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*.75)*4;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.6));s.at(x,y,exDir);
      return x<-s.w-40||x>innerWidth+40||(t-exT)>2.6;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,2.2));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+30,L.b+s.w))return true;
      return x>innerWidth+30;
     }else{
      const u=t-t0;
      x+=sp*(u<1.05?.35:1.45)*dt;
      s.frame(u<.42?4:u<1.08?5:u<1.5?6:swim(t,1.4));
      s.at(x,y,1);
      B.forEach((b,i)=>{const q=(u-1.05)*1.5-i*.12,r=(3.5+i%3*2)*s.k/1.6;b.style.width=b.style.height=r+'px';b.style.opacity=q>0&&q<1?.68*(1-q):0;b.style.transform=`translate(${px(x+s.w*.86-i*4)}px,${px(y+s.h*.56-q*30)}px)`});
      if(u>2.2){t0=-1;B.forEach(b=>b.style.opacity=0)}
     }
    },
    still(){s.frame(0);s.at(stopX,L.y,1)}
   };
  },
  // The hamster drifts weightlessly across the open space scene, never looping, never covering text, buttons, or the constellation.
  hamster(P){
   const s=sprite('hamster');
   s.front(2);
   const fromRight=P.x+s.w/2>=innerWidth*.45;
   const edgeX=fromRight?innerWidth+s.w*.6:-s.w*1.6;
   let exiting=false,exitT=-1,inDone=false;
   let x=edgeX,y=P.y-10,vx=0,vy=0;
   let roll=0,rollV=0,spinLeft=0;
   const p1=Math.random()*6.283,p2=Math.random()*6.283,p3=Math.random()*6.283;
   let nextPush=3.5+Math.random()*3.0,pushEnd=-1;
   let obsBoxes=[],cDots=[],obsT=-10;
   // Coarse navigation grid for smooth obstacle-aware wandering across the entire open sky
   const GW=24,GH=16;
   let grid=null,distMap=null,freeCells=[],goalCell=-1,goalT=0,stuckT=0,lastCheckX=P.x,lastCheckY=P.y;
   const cellPos=idx=>[(idx%GW+.5)/GW*(innerWidth-s.w),((idx/GW|0)+.5)/GH*(innerHeight-s.h)];
   const toCell=(px0,py0)=>{
    const cx=clamp(Math.floor(px0/Math.max(1,innerWidth-s.w)*GW),0,GW-1);
    const cy=clamp(Math.floor(py0/Math.max(1,innerHeight-s.h)*GH),0,GH-1);
    return cy*GW+cx;
   };

   function isClear(px0,py0,bPad,cPad){
    const W=innerWidth,H=innerHeight,m=small()?4:14;
    if(px0<m||py0<m||px0+s.w>W-m||py0+s.h>H-m)return false;
    for(const r of obsBoxes){
     if(px0+s.w+bPad>r.left&&px0-bPad<r.right&&py0+s.h+bPad>r.top&&py0-bPad<r.bottom)return false;
    }
    const cx=px0+s.w/2,cy=py0+s.h/2,hr=Math.max(s.w,s.h)*.48+cPad;
    for(const c of cDots){
     if(Math.hypot(cx-c.x,cy-c.y)<hr+c.r)return false;
    }
    return true;
   }

   function buildDist(targetIdx){
    if(targetIdx<0||!grid)return;
    distMap=new Int16Array(GW*GH).fill(-1);
    const q=[targetIdx];distMap[targetIdx]=0;
    for(let h=0;h<q.length;h++){
     const u=q[h],ux=u%GW,uy=u/GW|0,nd=distMap[u]+1;
     for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=ux+dx,ny=uy+dy;
      if(nx<0||nx>=GW||ny<0||ny>=GH)continue;
      const v=ny*GW+nx;
      if(grid[v]&&distMap[v]<0){distMap[v]=nd;q.push(v)}
     }
    }
   }

   function refreshField(nowT){
    if(nowT-obsT<1.2)return;
    obsT=nowT;
    const W=innerWidth,H=innerHeight,isSm=small();
    obsBoxes=boxes();
    cDots=[];
    const l=$('#light');
    if(l&&l.width&&l.height){
     try{
      const gw=36,gh=22,oc=document.createElement('canvas');oc.width=gw;oc.height=gh;
      const ctx=oc.getContext('2d');ctx.drawImage(l,0,0,gw,gh);
      const data=ctx.getImageData(0,0,gw,gh).data;
      const cw=W/gw,ch=H/gh;
      for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){
       if(data[(j*gw+i)*4+3]>14)cDots.push({x:(i+.5)*cw,y:(j+.5)*ch,r:Math.max(cw,ch)*.64});
      }
     }catch(e){}
    }
    grid=new Uint8Array(GW*GH);freeCells=[];
    const bPad=isSm?4:10,cPad=isSm?6:12;
    for(let idx=0;idx<GW*GH;idx++){
     const[gx,gy]=cellPos(idx);
     if(isClear(gx,gy,bPad,cPad)){grid[idx]=1;freeCells.push(idx)}
    }
    if(goalCell>=0&&grid[goalCell])buildDist(goalCell);
   }

   function pickGoal(curX,curY){
    if(!freeCells.length)return;
    // Find connected open cells reachable from current position
    const start=toCell(curX,curY);
    let seed=start;
    if(!grid[seed]){
     let bestD=1e9;
     for(const idx of freeCells){
      const[gx,gy]=cellPos(idx),dd=Math.hypot(gx-curX,gy-curY);
      if(dd<bestD){bestD=dd;seed=idx}
     }
    }
    const seen=new Uint8Array(GW*GH),q=[seed];seen[seed]=1;
    for(let h=0;h<q.length;h++){
     const u=q[h],ux=u%GW,uy=u/GW|0;
     for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=ux+dx,ny=uy+dy;
      if(nx<0||nx>=GW||ny<0||ny>=GH)continue;
      const v=ny*GW+nx;
      if(grid[v]&&!seen[v]){seen[v]=1;q.push(v)}
     }
    }
    // Prefer distant reachable cells so the hamster explores the full open sky without looping
    const minD=Math.min(innerWidth,innerHeight)*(small()?.32:.38);
    const far=q.filter(idx=>{const[gx,gy]=cellPos(idx);return Math.hypot(gx-curX,gy-curY)>=minD});
    const pool=far.length?far:q;
    goalCell=pool[Math.floor(Math.random()*pool.length)];
    buildDist(goalCell);
   }

   function clampSafe(px0,py0){
    const W=innerWidth,H=innerHeight,isSm=small(),m=isSm?4:14,bPad=isSm?4:10,cPad=isSm?6:12;
    let nx=clamp(px0,m,W-s.w-m),ny=clamp(py0,m,H-s.h-m);
    for(let pass=0;pass<3;pass++){
     // Constellation push-out first
     const hr=Math.max(s.w,s.h)*.46+cPad;
     for(const c of cDots){
      const hx=nx+s.w/2,hy=ny+s.h/2,dx=hx-c.x,dy=hy-c.y,dist=Math.hypot(dx,dy),need=hr+c.r;
      if(dist<need&&dist>.01){
       const push=need-dist;
       nx+=dx/dist*push;ny+=dy/dist*push;
       const dot=vx*(dx/dist)+vy*(dy/dist);
       if(dot<0){vx-=1.35*dot*(dx/dist);vy-=1.35*dot*(dy/dist)}
      }
     }
     // Text, buttons, header, and gauge ALWAYS take strict priority last (zero text overlaps!)
     for(const r of obsBoxes){
      const l=r.left-bPad,t0=r.top-bPad,ri=r.right+bPad,bo=r.bottom+bPad;
      if(nx+s.w>l&&nx<ri&&ny+s.h>t0&&ny<bo){
       const dl=nx+s.w-l,dr=ri-nx,dt0=ny+s.h-t0,db=bo-ny;
       const mn=Math.min(dl,dr,dt0,db);
       if(mn===dl){nx=l-s.w;if(vx>0)vx*=-.35}
       else if(mn===dr){nx=ri;if(vx<0)vx*=-.35}
       else if(mn===dt0){ny=t0-s.h;if(vy>0)vy*=-.35}
       else{ny=bo;if(vy<0)vy*=-.35}
      }
     }
     nx=clamp(nx,m,W-s.w-m);ny=clamp(ny,m,H-s.h-m);
    }
    return[nx,ny];
   }

   const IN_DUR=1.6,OUT_DUR=1.8;
   refreshField(0);
   const[sx0,sy0]=clampSafe(P.x,P.y);P.x=sx0;P.y=sy0;
   pickGoal(P.x,P.y);
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exitT=-1}},
    step(t,dt,poke){
     if(exiting&&exitT<0)exitT=t;
     if(exiting){
      const v=clamp((t-exitT)/OUT_DUR,0,1),e=ease(v);
      const exOut=x+s.w/2>innerWidth/2?innerWidth+s.w*.8:-s.w*1.6;
      const bx=mix(x,exOut,e),by=mix(y,y-18,e);
      if(v>=1)return true;
      s.frame(swim(t,3.4));s.at(bx,by,1,roll);
      return false;
     }
     refreshField(t);
     if(!inDone){
      const u=clamp(t/IN_DUR,0,1),e=ease(u);
      x=mix(edgeX,P.x,e);y=mix(P.y-10,P.y,e);
      if(u>=1){
       inDone=true;lastCheckX=x;lastCheckY=y;stuckT=t;goalT=t;
       const[gx,gy]=goalCell>=0?cellPos(goalCell):[P.x,P.y];
       const ga=Math.atan2(gy-y,gx-x),spd=small()?16:26;
       vx=Math.cos(ga)*spd;vy=Math.sin(ga)*spd;
      }
     }else{
      const W=innerWidth,H=innerHeight,isSm=small();
      const[goalX,goalY]=goalCell>=0?cellPos(goalCell):[P.x,P.y];
      const gDist=Math.hypot(goalX-x,goalY-y);
      if(t-stuckT>3.2){
       if(Math.hypot(x-lastCheckX,y-lastCheckY)<(isSm?20:45))pickGoal(x,y);
       lastCheckX=x;lastCheckY=y;stuckT=t;
      }
      if(gDist<(isSm?30:62)||t-goalT>13.0){pickGoal(x,y);goalT=t}

      // Compute smooth BFS flow direction around obstacles toward the open goal
      let dirX=0,dirY=0;
      const curC=toCell(x,y);
      if(distMap&&distMap[curC]>0){
       const cx0=curC%GW,cy0=curC/GW|0;
       let bestD=distMap[curC],tx=x,ty=y;
       for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const nx=cx0+dx,ny=cy0+dy;
        if(nx<0||nx>=GW||ny<0||ny>=GH)continue;
        const v=ny*GW+nx;
        if(distMap[v]>=0&&distMap[v]<bestD){bestD=distMap[v];const[px1,py1]=cellPos(v);tx=px1;ty=py1}
       }
       const dd=Math.hypot(tx-x,ty-y);
       if(dd>1){dirX=(tx-x)/dd;dirY=(ty-y)/dd}
      }else if(gDist>1){
       dirX=(goalX-x)/gDist;dirY=(goalY-y)/gDist;
      }

      // Organic non-looping weightless curve + occasional gentle paw push
      const sway=Math.sin(t*.41+p1)*.55+Math.cos(t*.87+p2)*.35;
      const pull=isSm?18:28;
      let ax=dirX*pull-dirY*sway*(isSm?6:11);
      let ay=dirY*pull+dirX*sway*(isSm?6:11);

      if(t>=nextPush){
       nextPush=t+4.5+Math.random()*4.5;
       pushEnd=t+.68;
       rollV+=(dirX>=0?1:-1)*(8+Math.random()*6);
      }
      if(t<pushEnd){
       const imp=isSm?24:38;
       ax+=dirX*imp;ay+=dirY*imp;
      }

      // Soft boundary turn before viewport edges
      const edgePad=isSm?18:46,eStr=isSm?24:36;
      if(x<edgePad)ax+=eStr*Math.pow((edgePad-x)/edgePad,1.5);
      if(x+s.w>W-edgePad)ax-=eStr*Math.pow((x+s.w-(W-edgePad))/edgePad,1.5);
      if(y<edgePad)ay+=eStr*Math.pow((edgePad-y)/edgePad,1.5);
      if(y+s.h>H-edgePad)ay-=eStr*Math.pow((y+s.h-(H-edgePad))/edgePad,1.5);

      // Soft steering around text/buttons
      const cx=x+s.w/2,cy=y+s.h/2,softB=isSm?14:26,bPad=isSm?3:10;
      for(const r of obsBoxes){
       const l=r.left-bPad,t0=r.top-bPad,ri=r.right+bPad,bo=r.bottom+bPad;
       const qx=clamp(cx,l,ri),qy=clamp(cy,t0,bo);
       const dx=cx-qx,dy=cy-qy,dist=Math.hypot(dx,dy);
       const rad=Math.max(s.w,s.h)*.5+softB;
       if(dist<rad){
        const f=Math.pow((rad-dist)/rad,1.6)*(isSm?34:46);
        if(dist>.5){ax+=dx/dist*f;ay+=dy/dist*f}
        else{ay+=(cy<(t0+bo)/2?-1:1)*f}
       }
      }

      // Soft steering around constellation dots
      const hr=Math.max(s.w,s.h)*.48+(isSm?10:20);
      let cAx=0,cAy=0,cN=0;
      for(const c of cDots){
       const dx=cx-c.x,dy=cy-c.y,dist=Math.hypot(dx,dy),rad=hr+c.r;
       if(dist<rad&&dist>.5){
        const f=Math.pow((rad-dist)/rad,1.6);
        cAx+=dx/dist*f;cAy+=dy/dist*f;cN++;
       }
      }
      if(cN){const sC=(isSm?28:42)/Math.sqrt(cN);ax+=cAx*sC;ay+=cAy*sC}

      vx=(vx+ax*dt)*Math.exp(-.48*dt);
      vy=(vy+ay*dt)*Math.exp(-.48*dt);
      const sp=Math.hypot(vx,vy),maxSp=isSm?28:48;
      if(sp>maxSp){vx=vx/sp*maxSp;vy=vy/sp*maxSp}
      x+=vx*dt;y+=vy*dt;
      const[nx,ny]=clampSafe(x,y);x=nx;y=ny;
     }

     // Gentle continuous weightless roll + slow zero-G somersault if poked
     if(poke&&spinLeft<=0)spinLeft=360;
     if(spinLeft>0){
      const dSpin=Math.min(spinLeft,150*dt);
      roll+=dSpin;spinLeft-=dSpin;
      if(spinLeft<=0)roll=((roll+180)%360+360)%360-180;
     }else{
      const targetRoll=Math.sin(t*.39+p2)*11+Math.cos(t*.21+p3)*6+clamp(vx*.22,-9,9);
      rollV+=(targetRoll-roll)*1.4*dt;
      rollV*=Math.exp(-2.2*dt);
      roll+=rollV*dt;
     }

     const blink=t%5.3<.18,pushing=t<pushEnd;
     s.frame(pushing?7:blink?6:swim(t,3.4));
     s.at(x,y,1,roll);
    },
    still(){s.frame(0);s.at(P.x,P.y)}
   };
  }
 };

 // ---- lifecycle: dormant until window.FRIEND.call(name)
 let who=null,act=null,t=0,last=0,loop=0,poke=false,near=false,startY=0,clearT=0,stillT=0;
 function attach(){
  if(layer.isConnected)return;
  document.head.append(style);
  world.append(svg);
  const front=$('#light');
  front?world.insertBefore(layer,front):world.append(layer);
 }
 function finish(){
  if(!act)return;
  clearTimeout(stillT);
  layer.style.opacity='0';
  act=null;
  clearTimeout(clearT);
  clearT=setTimeout(()=>{if(!act){layer.replaceChildren();who=null}},700);
 }
 const step=now=>{
  loop=0;if(!act||document.hidden)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!calm()){
   t+=dt;
   const done=act.step(t,dt,poke);
   poke=false;
   if(done){finish();return}
  }
  loop=requestAnimationFrame(step);
 };

 function call(name){
  if(!valid(name))return false;
  clearTimeout(clearT);clearTimeout(stillT);
  attach();
  who=name;
  const [,w,h]=ROWS[name],k=scaleOf(name);
  const P=name==='hamster'?spot(w*k*1.5,h*k*1.1):lane(w*k,h*k+16,{shark:1.3,puffer:1.25,turtle:1.2,mercat:1.25,orca:1.3,crab:1.2,megalodon:1.4}[name]);
  if(name==='hamster')P.x+=w*k*.25;else P.y+=8;
  layer.replaceChildren();
  const op=applyLight();
  act=ACT[name](P);t=0;poke=near=false;startY=scrollY;
  calm()?act.still():act.step(0,0,false);
  layer.offsetWidth;layer.style.opacity=String(op.toFixed(2));
  last=performance.now();
  if(calm()){stillT=setTimeout(finish,8000)}
  else if(!loop){loop=requestAnimationFrame(step)}
  return true;
 }

 // If the visitor scrolls on, swim or float out calmly instead of vanishing or following.
 addEventListener('scroll',()=>{
  if(!act)return;
  const op=applyLight();
  if(layer.style.opacity!=='0')layer.style.opacity=String(op.toFixed(2));
  if(Math.abs(scrollY-startY)>Math.max(120,innerHeight*.16)){
   if(calm())finish();else act.retire();
  }
 },{passive:true});

 // ?friend=<name> test helper: calls it once, ~2 seconds after the first real scroll.
 if(valid(wish)){
  let bootY=scrollY,armed=false,fired=false;
  setTimeout(()=>{bootY=scrollY;armed=true},350);
  const onFirst=()=>{
   if(!armed||fired||Math.abs(scrollY-bootY)<12)return;
   fired=true;removeEventListener('scroll',onFirst);
   setTimeout(()=>call(wish),2000);
  };
  addEventListener('scroll',onFirst,{passive:true});
 }

 const touch=(e,r)=>{if(!act)return false;const b=act.body;return e.clientX>b.x-r&&e.clientX<b.x+b.w+r&&e.clientY>b.y-r&&e.clientY<b.y+b.h+r};
 addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const on=touch(e,who==='hamster'?0:18);if(on&&!near)poke=true;near=on},{passive:true});
 addEventListener('pointerdown',e=>{if(touch(e,14))poke=true},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&act&&!calm()&&!loop){last=performance.now();loop=requestAnimationFrame(step)}});

 // Public API: dormant until window.FRIEND.call(name) is called.
 window.FRIEND={
  call,
  get on(){return !!act},
  get who(){return who},
  get t(){return t},
  get body(){return act&&{x:act.body.x,y:act.body.y,w:act.body.w,h:act.body.h}},
  poke(){poke=true},
  rawr(){if(act&&act.say)act.say(true)},
  boxes
 };
})();
