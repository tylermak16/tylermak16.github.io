/* Friends: a shark, a puffer fish, a leafy sea dragon and a sea turtle in the sea of the home page, a white hamster in space on the About page.
   One file for both pages: <script src="friends.js" defer></script> at the end of the body. No buttons, nothing that catches a click.
   No friend appears by itself. Call window.FRIEND.call(name) to summon one for a single short visit where the visitor is right now.
   ?friend=shark (puffer, dragon, turtle, hamster) in the address calls it once, about two seconds after the first scroll, for testing only. */
(()=>{
 const ROWS={"shark":[0,76,48,4],"puffer":[48,50,46,8],"dragon":[94,72,54,7],"turtle":[148,62,48,8],"hamster":[196,58,54,8],"seed":[250,9,9,8]},SHEET='data:image/png;base64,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',SIZE=[504,259];
 window.FRIEND_SHEET={rows:ROWS,sheet:SHEET,size:SIZE};
 const SEA_NAMES=['shark','puffer','dragon','turtle'];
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
  const base=small()?{shark:1.0,puffer:1.0,dragon:1.0,turtle:1.0,hamster:.85}[name]:{shark:1.5,puffer:1.5,dragon:1.25,turtle:1.5,hamster:1.5}[name];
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
  // The sea dragon is sure that you take it for a plant. (unchanged)
  dragon(L){
   const s=sprite('dragon'),sp=small()?26:32;
   const enterX=L.a<=0?-s.w*.5:L.a;
   const stopX=clamp((Math.max(0,L.a)+Math.min(innerWidth,L.b))/2-s.w*.5,Math.max(20,L.a+s.w*.4),Math.min(innerWidth-s.w-24,L.b-s.w-20));
   let x=enterX,t0=-1,done=0,exiting=false,exDir=1,exT=-1;
   return{
    body:s,
    retire(){if(!exiting){exiting=true;exDir=x+s.w/2>innerWidth/2?1:-1;t0=-1;done=1}},
    step(t,dt,poke){
     const y=L.y+Math.sin(t*.8)*5;
     if(exiting){
      if(exT<0)exT=t;
      x+=exDir*sp*1.5*dt;s.frame(swim(t,1.2));s.at(x,y,exDir);
      return x<-s.w-30||x>innerWidth+30||(t-exT)>2.4;
     }
     if(t0<0){
      x+=sp*dt;s.frame(swim(t,1.6));s.at(x,y,1);
      if(!done&&(x>=stopX||poke&&x>Math.max(8,L.a+s.w*.3))){t0=t;done=1}
      if(done&&x>Math.min(innerWidth+24,L.b+s.w))return true;
      return x>innerWidth+24;
     }else{
      const u=t-t0;s.frame(u<.9?4:u<1.7?5:u<2.5?6:u<3?5:4);s.at(x,y,1);
      if(u>3.7)t0=-1;
     }
    },
    still(){s.frame(6);s.at(stopX,L.y)}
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
  // The hamster drifts weightlessly across the open space scene, never looping, never covering text, buttons, or the constellation.
  hamster(P){
   const s=sprite('hamster'),d=sprite('seed');
   const rx=s.w*.68,ry=s.h*.19;s.front(2);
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
      const a=t*.68-2.4,dx=Math.cos(a),dy=Math.sin(a);
      d.front(dy>0?3:1);d.frame(Math.floor(t*2)%8);d.at(bx+s.w*.53-d.w/2+dx*rx,by+s.h*.48-d.h/2+dy*ry-dx*6);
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

     const a=t*.68-2.4,dx=Math.cos(a),dy=Math.sin(a),front=dy>0;
     d.front(front?3:1);d.frame(Math.floor(t*2)%8);d.at(x+s.w*.53-d.w/2+dx*rx,y+s.h*.48-d.h/2+dy*ry-dx*6);
     const q=((a%6.283)+6.283)%6.283,blink=t%5.3<.18,pushing=t<pushEnd;
     s.frame(pushing?7:blink||q>.75&&q<.95?6:q>5.5||q<.35?7:q>4.2?4:q>3.2?5:swim(t,3.4));
     s.at(x,y,1,roll);
    },
    still(){s.frame(0);s.at(P.x,P.y);d.front(3);d.frame(1);d.at(P.x+s.w*.96,P.y+s.h*.32)}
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
  const P=name==='hamster'?spot(w*k*1.5,h*k*1.1):lane(w*k,h*k+16,{shark:1.3,puffer:1.25,dragon:1.15,turtle:1.2}[name]);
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
