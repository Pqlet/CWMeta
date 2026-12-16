(async function main(){
  const $=s=>document.querySelector(s), R=CWRules, D=CWData;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let g=startingTurn(), board=[], actions=[], targets=new Map(), pick=null, selection=null;
  let renderer, busy=false, epoch=0, scroll=0, limit=0, middle=0, area=0, step=0, mobile=false;
  let previewTimer, noticeTimer, fieldH, edge, hover=null, pointer=null;
  const lifts=new Map();
  let liftFrame=0;
  // Animate the drawn card only. The hit areas never move during a sweep.
  const rise=o=>clamp(o.h*.075,8,15);
  function tickLift(t){
    liftFrame=0;
    let pending=false;
    for(const [id,lift] of lifts){
      const k=clamp((t-lift.start)/lift.ms,0,1);
      lift.value=lift.to+(lift.from-lift.to)*(1-k)**3;
      renderer.lift(id,lift.value);
      if(k<1)pending=true;
      else if(!lift.to)lifts.delete(id);
    }
    if(pending)liftFrame=requestAnimationFrame(tickLift);
  }
  function raiseCard(o,up){
    if(o?.kind!=='card')return;
    const to=up?rise(o):0;
    if(!motion()){renderer.lift(o.id,to);return}
    // Match the classic 9px lift on the first input, then finish the short rise.
    const from=Math.max(lifts.get(o.id)?.value||0,Math.min(to,9));
    lifts.set(o.id,{value:from,from,to,start:performance.now(),ms:up?48:78});
    renderer.lift(o.id,from);
    if(!liftFrame)liftFrame=requestAnimationFrame(tickLift);
  }
  function clearHover(){
    clearTimeout(previewTimer);
    cancelAnimationFrame(liftFrame);liftFrame=0;
    for(const id of lifts.keys())renderer.lift(id,0);
    if(hover?.kind==='card')renderer.lift(hover.id,0);
    lifts.clear();hover=null;
    document.body.style.cursor='';
  }
  function hovered(x,y){
    const h=hover;
    if(h?.kind==='card'&&y<h.y-h.h/2&&y>=h.y-h.h/2-rise(h)&&Math.abs(x-h.x)<h.w/2)return h;
    return point(x,y);
  }
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=()=>g.players.flatMap(p=>['hero-'+p.heroClass+'-classic',...p.board.map(u=>u.key),...(p.id?[]:p.hand.map(c=>c.key))]);
  const wasm=location.search.includes('go');
  function show(message,delay=1400){
    clearTimeout(noticeTimer);$('#notice').textContent=message;
    if(message&&delay)noticeTimer=setTimeout(()=>show(''),delay);
  }
  const item=(key,x,y,w,h=w,extra={})=>({key,x,y,w,h,angle:0,alpha:1,...extra});
  const node=id=>targets.get(id);
  const point=(x,y)=>node(renderer.hit(x,y)-1);
  function layer(list,stamp=0){renderer.overlay(list,stamp)}
  const art=(u,p)=>Ink.token(p,u,p.id===0&&actions.some(a=>a.type==='hit'&&a.id===(u??p).id));
  const face=o=>o.kind==='unit'?Ink.card(o.entity.key,undefined,false,o.entity,g.players.find(p=>p.board.includes(o.entity))):
    o.kind==='card'?o.key:Ink.card(o.entity.key);
  function heroInfo(p,y,size){
    const ability=R.power(p);
    return '<div class="meta'+(p.gear?' armed':'')+'" style="--y:'+y+'px;--avatar:'+size+'px">'+
      '<div class="inventory"><span title="Cards in hand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 19 2 6l6-2M12 19 8 4l6-1M14 7l7 1-1 13-8-1Z"/></svg>'+p.hand.length+'</span>'+
      '<span title="Cards in deck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="3" width="14" height="16" rx="2"/><path d="M3 6v14q0 2 2 2h11M13 7l3 4-3 4-3-4Z"/></svg>'+p.deck.length+'</span></div>'+
      '<div class="name"><small>'+(p.id?'OPPONENT':'YOU')+'</small><strong>'+(p.id?'Shaman':'Warrior')+'</strong></div>'+
      '<div class="power"><strong>'+ability.name+'</strong><span>'+(p.powerUsed?(p.id?'Used last turn':'Used this turn'):ability.text)+'</span></div>'+
      '<div class="crystals" aria-label="'+p.mana+' of '+p.maxMana+' mana"><div aria-hidden="true">'+
      Array.from({length:p.maxMana},(_,i)=>'<i class="'+(i<p.mana?'fill':'')+'"></i>').join('')+'</div>'+
      '<span><svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1 23 15 12 29 1 15Z" fill="#2170d1" stroke="#87dbff"/>'+
      '<path d="M12 1 12 16 1 15Z" fill="#caefff"/><path d="M12 1 23 15 12 16Z" fill="#76cfff"/>'+
      '<path d="M1 15 12 16 12 29Z" fill="#418cf7"/><path d="M12 6 18 15 12 22 6 15Z" fill="#55bdff"/></svg>'+
      '<b>'+p.mana+'</b>/'+p.maxMana+'</span></div></div>';
  }
  function layout(prev=null, events=[]){
    const w=innerWidth,h=innerHeight;
    mobile=w<=760;
    const compact=h<500;
    clearHover();layer([]);
    const handW=mobile?Math.min(w/4.35,h*.183,117):Math.min(h*.174,w*.093,165);
    const handH=handW*460/320;
    const tray=handH+(mobile?29:Math.max(21,h*.036));
    area=h-tray;middle=area*.5;
    edge=mobile?9:Math.max(w*.071,(w-1610)/2);
    fieldH=Math.min(area*(mobile ? .564 : .574),compact?248:mobile?Math.max(234,w*.68):Math.min(510,w*.42));
    const margin=(area-fieldH)/2;
    const avatar=Math.min(margin*.87,w*(mobile ? .206 : .108),123);
    const size=Math.min(fieldH*.374,(w-edge*2-(mobile?12:56))/(mobile?7:8.15),156);
    step=Math.min(size*1.065,(w-edge*2-(mobile?10:54))/7);
    const gap=fieldH*(mobile ? .262 : .244);
    const heroTop=margin*.495;
    const table=$('#table');
    table.style.setProperty('--edge',edge+'px');
    table.style.setProperty('--fieldH',fieldH+'px');
    const [p,q]=g.players;
    targets=new Map();board=[];
    actions=g.phase==='play'&&g.active===0?R.legal(g):[];
    function register(a,entity,kind){
      const id=kind==='power'?-2-entity.id:entity.id;
      const o={...a,id:id+1};
      board.push(o);
      const opts=actions.filter(m=>kind==='power'?entity.id===0&&m.type==='power':m.id===id);
      const actor={...o,entity,kind,num:id,opts};
      targets.set(id,actor);
    }
    let info='';
    for(const side of [q,p]){
      const y=side.id?heroTop:area-heroTop, uy=middle+gap*(side.id?-1:1);
      info+=heroInfo(side,y,avatar);
      register(item(art(null,side),w*.5,y,avatar),side,'hero');
      register(item(Ink.power(side,!side.id&&actions.some(a=>a.type==='power')),w*.5+avatar*(mobile?.96:1.05),y,avatar*.71),side,'power');
      if(side.gear){
        const gear={...side.gear,id:-8-side.id,hp:side.gear.uses};
        register(item(art(gear,{...side,board:[gear]}),Math.max(23,w*.5-avatar*.61-(mobile?104:152)),y,Math.min(avatar*.68,mobile?47:72)),gear,'gear');
      }
      side.board.forEach((u,i)=>{
        const x=w/2+(i-(side.board.length-1)/2)*step;
        register(item(art(u,side),x,uy,size),u,'unit');
      });
    }
    $('#stats').innerHTML=info;
    $('#table').style.setProperty('--middle',middle+'px');
    const pitch=mobile?handW+4:Math.min(handW*1.025,(w*.968-handW)/Math.max(1,p.hand.length-1));
    const reach=(p.hand.length-1)*pitch+handW;
    limit=mobile?Math.max(0,reach-w+26):0;
    scroll=clamp(scroll,0,limit);
    p.hand.forEach((card,i)=>{
      const off=i-(p.hand.length-1)/2;
      const x=limit?13+handW/2+i*pitch-scroll:w/2+off*pitch;
      const y=h-handH/2-(mobile?17:tray-handH-6)+(mobile?0:(off/4.5)**2*handH*.028);
      const ready=actions.some(a=>a.type==='play'&&a.id===card.id);
      register(item(Ink.card(card.key,R.cost(p,card),ready),x,y,handW,handH,{angle:mobile?0:off*.006}),card,'card');
    });
    const bar=$('#scroll');
    bar.hidden=!limit;
    bar.firstChild.style.width=w/(limit+w)*100+'%';
    bar.firstChild.style.transform='translateX('+scroll/w*100+'%)';
    $('#end').disabled=busy||g.active!==0;
    const accessibility=$('#accessible');
    accessibility.replaceChildren();
    for(const o of targets.values()){
      const b=document.createElement('button');b.dataset.entity=o.num;
      b.style.cssText='left:'+(o.x-o.w/2)+'px;top:'+(o.y-o.h/2)+'px;width:'+o.w+'px;height:'+o.h+'px';
      b.setAttribute('aria-label',o.kind==='power'?R.power(o.entity).name:D.cards[o.entity.key]?.name??o.entity.heroClass);
      b.onclick=()=>tap(o);
      accessibility.appendChild(b);
    }
    Ink.tools();
    const active=new Set([...board.map(s=>s.key),'line','active','lineRing','activeRing','lineShield','activeShield','lineDot','activeDot']);
    for(const o of targets.values()){
      if(o.kind==='unit'||o.kind==='gear')active.add(face(o));
    }
    if(prev&&motion()){
      for(const s of board){
        const before=prev.get(s.id-1);
        if(!before)Object.assign(s,{ms:200,effect:'enter'});
        else if(s.x!==before.x)Object.assign(s,{ms:180,dx:before.x-s.x,dy:before.y-s.y});
      }
      for(const old of prev.values())if(old.kind==='unit'&&!targets.has(old.num)){
        board.push(item(old.key,old.x,old.y,old.w,old.h,{effect:'fall',ms:290}));active.add(old.key);
      }
      for(const e of events){
        if(!['hp','armor','shield'].includes(e.type))continue;
        const dest=prev.get(e.id)||node(e.id);
        if(!dest)continue;
        const key=Ink.mark(e.type==='shield'?'0':(e.n>0?'+':'')+e.n,e.type);
        active.add(key);
        const size=clamp(dest.w*.8,54,108);
        board.push(item(key,dest.x,dest.y-(e.type==='armor'?18:0),size,size/1.92,{ms:740,effect:'rise',dy:40}));
      }
    }
    renderer.commit(board);
    Ink.select(active);
  }
  function clear(){
    clearHover();selection=null;pick=null;layer([]);show('');
  }
  async function move(a){
    if(busy||g.active!==0||g.phase!=='play'||!a)return;
    clear();busy=true;$('#end').disabled=true;
    const rev=epoch, prev=targets;
    if(a.type==='hit'&&motion()){
      const from=node(a.id),to=node(a.target);
      if(!from||!to){busy=false;layout();return}
      const source=board.find(v=>v.id===a.id+1);
      const still=board.filter(v=>v!==source&&v.id).map(({key,x,y,w,h,id,angle})=>item(key,x,y,w,h,{id,angle}));
      renderer.commit([...still,item(from.key,from.x,from.y,from.w,from.h,{ms:230,effect:'attack',dx:(to.x-from.x)*.8,dy:(to.y-from.y)*.8})]);
      await sleep(215);
      if(rev!==epoch)return;
    }
    const title=a.type==='play'?D.cards[prev.get(a.id).entity.key].name:null;
    if(!R.act(g,a)){busy=false;layout();return}
    try{await Ink.load(keys())}catch(err){parent.labError(String(err));return}
    if(rev!==epoch)return;
    busy=false;layout(prev,g.events);
    if(a.type==='end'||g.phase==='over')return parent.endLab();
    if(title)show(title,800);
  }
  function preview(o){
    if(!o||!['card','unit','gear'].includes(o.kind))return;
    const ww=Math.min(272,innerWidth*.55,innerHeight*.385),hh=ww*460/320;
    const inHand=o.kind==='card';
    const x=clamp(o.x+(inHand?0:(o.x>innerWidth/2?-1:1)*(ww*.5+o.w*.55)),ww*.52,innerWidth-ww*.52);
    const y=clamp(o.y-(inHand?o.h/2+hh/2+rise(o)+5:0),hh*.52,innerHeight-hh*.52);
    layer([item(face(o),x,y,ww,hh)]);
  }
  function allowed(o,x,y){
    const to=point(x,y);
    if(!o.opts.length)return;
    if(o.opts[0].target!=null)return o.opts.find(m=>m.target===to?.num);
    if(o.kind!=='card')return;
    const card=D.cards[o.entity.key];
    if(y<0||y>area||x<0||x>innerWidth)return;
    if(card.type==='Weapon'&&to?.num===0)return o.opts[0];
    if(x<edge||x>innerWidth-edge||Math.abs(y-middle)>fieldH/2)return;
    if(card.type==='Unit'){
      if(y<middle)return;
      const position=g.players[0].board.filter(u=>node(u.id).x<x).length;
      return {...o.opts[0],position};
    }
    return o.opts[0];
  }
  function indicate(o,x,y,stamp=0,touch=false){
    const aim=allowed(o,x,y), list=[];
    const shade=aim?'active':'line';
    for(const a of o.opts)if(a.target!=null){
      const t=node(a.target);
      if(t)list.push(item((a===aim?'active':'line')+(t.entity.guard?'Shield':'Ring'),t.x,t.y,t.w,t.h,{alpha:a===aim?1:.53}));
    }
    if(aim?.position!=null){
      const row=g.players[0].board,j=aim.position;
      const l=node(row[j-1]?.id),r=node(row[j]?.id);
      const sx=l?l.x+step/2:r?r.x-step/2:innerWidth/2;
      list.push(item('active',sx,(l||r)?.y||area*.65,4,Math.min(step*.86,94)));
    }
    if(o.opts[0]?.target!=null){
      const dx=x-o.x,dy=y-o.y;
      list.push(item(shade,o.x+dx*.5,o.y+dy*.5,Math.hypot(dx,dy),2.5,{angle:Math.atan2(dy,dx)}));
      list.push(item(shade+'Dot',x,y,30));
    }
    if(o.kind==='card'){
      const w=Math.min(o.w*1.18,154);
      const offset=o.opts[0]?.target!=null?(x<innerWidth/2?1:-1)*(w*.6+17):0;
      list.push(item(o.key,clamp(x+offset,w/2,innerWidth-w/2),clamp(y-(touch?42:0),w*.72,innerHeight-w*.72),w,w*460/320,{angle:-.045,alpha:.96}));
    }
    layer(list,stamp);
  }
  function tap(o){
    if(busy||!o)return;
    if(selection){
      const a=selection.opts.find(m=>m.target===o.num);
      clear();
      if(a)return move(a);
    }
    if(o.kind==='power'){
      if(o.opts.length)return move(o.opts[0]);
      return show(R.power(o.entity).name+' · '+(o.entity.powerUsed?'Already used':R.power(o.entity).text));
    }
    if(o.kind==='card'&&!o.opts.length){
      show(R.blocked(g.players[0],g.players[1],o.entity)||'Cannot play this card');
    }
    if(o.opts.length){
      selection=o;
      if(o.opts[0].target!=null)indicate(o,o.x,o.y);
      else show(D.cards[o.entity.key].type==='Unit'?'Choose a space in your row':'Choose a spot on the table',0);
    }
    if(o.kind==='card'||!o.opts.length)preview(o);
  }
  function input(type,src,x,y,touch=mobile,stamp=0){
    if(busy||g.active!==0)return;
    if(type==='down'){
      const o=hovered(x,y);
      clearHover();
      if(selection){
        const a=allowed(selection,x,y);
        clear();if(a){move(a);return}
      }
      layer([]);show('');
      if(!o)return;
      pick={o,x,y,scroll};
      if(touch&&o.kind!=='power')previewTimer=setTimeout(()=>{if(pick&&!pick.mode)preview(o)},270);
    }else if(type==='cancel'){clear()}
    else if(pick){
      const {o}=pick;
      const dx=x-pick.x,dy=y-pick.y;
      if(type==='move'){
        if(o.kind==='power')return;
        if(!pick.mode){
          if(Math.hypot(dx,dy)<(touch?10:5))return;
          clearTimeout(previewTimer);layer([]);
          pick.mode=o.kind==='card'&&mobile&&Math.abs(dx)>Math.abs(dy)*1.4?'scroll':'drag';
          if(pick.mode==='drag'&&!o.opts.length){
            if(o.kind==='card')show(R.blocked(...g.players,o.entity));
            else if(o.kind==='unit')show('This minion cannot attack');
          }
        }
        if(pick.mode==='scroll'){
          scroll=clamp(pick.scroll-dx,0,limit);
          panHand();
        }else if(o.opts.length)indicate(o,x,y,stamp,touch);
      }else{
        const {mode}=pick;
        clear();
        if(mode==='drag')move(allowed(o,x,y));
        else if(!mode&&point(x,y)?.num===o.num)tap(o);
      }
    }
  }
  function panHand(){
    let i=0;
    for(const s of board){
      const o=node(s.id-1);
      if(o?.kind!=='card')continue;
      o.x=s.x=13+s.w/2+i++*(s.w+4)-scroll;
    }
    $('#scroll span').style.transform='translateX('+scroll/innerWidth*100+'%)';
    renderer.commit(board);
  }

  window.painted=stamp=>parent.labPaint?.(stamp);
  const boot=async()=>{
    if(!wasm)return domStage();
    if(!document.createElement('canvas').getContext('webgl2'))throw Error('WebGL 2 is unavailable. Try Valley HTML.');
    await new Promise((yes,no)=>{
      const script=document.createElement('script');script.src='wasm_exec.js';
      script.onload=yes;script.onerror=()=>no(Error('Go runtime unavailable'));document.head.append(script);
    });
    return wasmStage();
  };
  [renderer]=await Promise.all([boot(),Ink.load(keys())]);
  Ink.init(renderer);
  const handle=e=>{
    if(!e.isPrimary)return;
    if(e.target.closest('button')){
      if(hover&&!pick&&!selection){clearHover();layer([])}
      return;
    }
    const x=e.clientX,y=e.clientY;
    if(e.type==='pointerdown'){
      if(e.button!==0)return;
      window.focus();
      e.preventDefault();pointer=e.pointerId;e.target.setPointerCapture(pointer);
      input('down',null,x,y,e.pointerType==='touch');
    }else if(e.type==='pointermove'&&pointer===null){
      if(!selection&&!busy&&e.pointerType==='mouse'){
        const o=hovered(x,y);
        if(o!==hover){
          raiseCard(hover,false);raiseCard(o,true);
          hover=o;clearTimeout(previewTimer);layer([]);
          document.body.style.cursor=o?.opts.length?'grab':o?'pointer':'default';
          if(o)previewTimer=setTimeout(()=>{if(hover===o&&!busy&&!pick&&!selection)preview(o)},190);
        }
      }
    }else if(e.pointerId===pointer){
      const type=e.type==='pointermove'?'move':e.type==='pointerup'?'up':'cancel';
      input(type,null,x,y,e.pointerType==='touch',e.timeStamp);
      if(type!=='move')pointer=null;
    }
  };
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,handle,true);
  document.documentElement.addEventListener('pointerleave',()=>{
    if(!pick&&!selection){clearHover();layer([])}
  });
  window.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
  window.addEventListener('blur',()=>{pointer=null;clear()});
  window.addEventListener('resize',()=>{clear();layout()});
  $('#end').onclick=()=>move({type:'end'});
  function reset(){epoch++;clear();g=startingTurn();busy=false;scroll=0;hover=null;pointer=null;layout()}
  layout();
  window.lab={state:()=>g,reset,cancel:clear,busy:()=>busy,node,move,input,memory:()=>({...Ink.memory(),wasm:renderer.heap?.()??0}),frames:()=>window.goTable?.frames()};
  requestAnimationFrame(()=>requestAnimationFrame(()=>parent.readyLab()));
})().catch(err=>{console.error(err);parent.labError(String(err))});
