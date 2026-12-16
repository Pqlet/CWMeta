// The timed loop drives the real gesture handler, including target changes.
// A callback is an opportunity to draw, not proof of physical display scanout.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const percentile=(values,f)=>values.length?[...values].sort((a,b)=>a-b)[Math.ceil(values.length*f)-1]:null;
const mid=(rows,key)=>percentile(rows.map(s=>s[key]),.5);
async function benchmark(win,lab,mode,count,signal,progress){
  const perf=win.performance, rows=[], W=win.innerWidth,H=win.innerHeight;
  const next=()=>new Promise(resolve=>win.requestAnimationFrame(resolve));
  const check=()=>{
    signal.throwIfAborted();
    if(win.innerWidth!==W||win.innerHeight!==H)throw Error('The window changed size. Repeat with a fixed orientation.');
  };
  await next();
  const resources=[...perf.getEntriesByType('navigation'),...perf.getEntriesByType('resource')].filter(v=>v.name.startsWith('http'));
  const sum=k=>resources.reduce((n,v)=>n+v[k],0);
  const setup={width:W,height:H,dpr:win.devicePixelRatio,ready:lab.load,transfer:sum('transferSize'),bytes:sum('encodedBodySize'),unpacked:sum('decodedBodySize'),...lab.memory?.()};
  let memory=null;
  // No forced GC in the timed path. Some browsers defer this until a GC.
  async function phase(ms,step){
    const times=[],latency=[];
    let start=await next(),last=start;
    const samples=lab.frames?.();
    const measure=stamp=>win.requestAnimationFrame(()=>latency.push(perf.now()-stamp));
    window.labPaint=measure;
    try{
      do{
        check();
        step?.(last-start,measure);
        const t=await next();
        if(t>last)times.push(t-last);
        last=t;
      }while(last-start<ms);
      const seconds=(last-start)/1000;
      return {fps:times.length/seconds,p95:percentile(times,.95),max:Math.max(...times),
        over100:times.filter(n=>n>100).length,p99:percentile(times,.99),latency:percentile(latency,.95),samples:times.length,
        drawn:samples==null?undefined:(lab.frames()-samples)/seconds};
    }finally{window.labPaint=null}
  }
  async function play(a){
    check();
    if(!a)throw Error('Expected legal action missing');
    const log=lab.state().history.length;
    lab.move(a);
    const time=perf.now();
    while(lab.busy()){
      if(perf.now()-time>5000)throw Error('Action timeout');
      check();await next();
    }
    if(lab.state().history.length===log)throw Error('Action was rejected');
  }
  for(let i=0;i<count;i++){
    progress('Round '+(i+1)+' / '+count);
    if(i)lab.reset();
    const idle=await phase(360);
    const [me,foe]=lab.state().players;
    const src=lab.node(me.hand[0].id);
    const pointer=win.document.querySelector('.hand-card[data-key="bash"]');
    const row=lab.node(foe.board[3].id);
    const width=lab.node(foe.board[6].id).x-row.x;
    lab.input('down',pointer,src.x,src.y);
    let first=true;
    const drag=await phase(1880,(ms,ack)=>{
      const t=perf.now();
      const x=row.x+width*Math.sin(ms*.008),y=row.y+row.h*.33*Math.sin(ms*.012);
      lab.input('move',pointer,x,y,W<=760,t);
      if(mode==='a')ack(t);
      if(first){first=false;if(mode==='a'&&!win.document.querySelector('.flying-card'))throw Error('Drag did not start')}
    });
    lab.input('cancel',pointer,0,0);
    const stamp=perf.now();
    const unit=(p,key)=>p.board.find(c=>c.key===key);
    const attack=play({type:'hit',id:unit(me,'violet').id,target:unit(foe,'below').id});
    const swing=await phase(395);
    await attack;
    const card=k=>me.hand.find(c=>c.key===k).id;
    const ghoul=play({type:'play',id:card('ghoul'),position:2});
    const damage=await phase(1250);
    await ghoul;
    if(me.board.length!==7||unit(foe,'below')||unit(foe,'horserider')?.shield)throw Error('Unexpected position after damage');
    const cleanup=play({type:'play',id:card('revenge')});
    const shift=await phase(460);
    await cleanup;
    rows.push({idle,drag,swing,damage,shift,actionMs:perf.now()-stamp,...lab.memory?.()});
  }
  if(window.crossOriginIsolated&&performance.measureUserAgentSpecificMemory){
    progress('Measuring memory');
    memory=await Promise.race([performance.measureUserAgentSpecificMemory().then(m=>m.bytes).catch(()=>null),wait(2200).then(()=>null)]);
  }
  const drag=rows.map(r=>r.drag);
  const display=[mid(drag,'fps').toFixed(0),mid(drag,'p95').toFixed(1)+' ms',mid(drag,'latency')==null?'—':mid(drag,'latency').toFixed(1)+' ms',
    drag.reduce((s,r)=>s+r.over100,0),(setup.ready/1000).toFixed(2)+' s',(setup.bytes/1e6).toFixed(2)+' MB',memory?(memory/1e6).toFixed()+' MB':'—'];
  return {mode,setup,display,memory,rows};
}
