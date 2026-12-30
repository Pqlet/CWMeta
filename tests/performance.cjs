// Compare the same crowded board in two Windows builds. Use a fresh browser per run.
// node tests/performance.cjs [path or URL] [chrome|msedge] [deviceScaleFactor]
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const [target='docs/index.html',channel='chrome',scale='1']=process.argv.slice(2);
const url=target.startsWith('http')?target:pathToFileURL(target).href;
const viewport={width:1536,height:864};
const round=x=>Math.round(x*10)/10;
async function main(){
  const browser=await chromium.launch({channel,headless:true,args:process.argv.includes('--software')?['--disable-gpu']:[]});
  try {
    const page=await browser.newPage({viewport,deviceScaleFactor:+scale});
    const cdp=await page.context().newCDPSession(page);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,120));});
    await cdp.send('Performance.enable');
    const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
    await page.addInitScript(()=>{
      window.framesMs=[];
      window.longTasks=[];
      let last=0;
      requestAnimationFrame(function tick(t){
        if(last>0)framesMs.push(t-last);
        last=t;
        requestAnimationFrame(tick);
      });
      new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask',buffered:true});
    });
    let workerTime;
    const run=async(name,fn)=>{
      await page.waitForTimeout(300);
      const start=await metrics();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
        framesMs.length=0;longTasks.length=0;resolve();
      })));
      await fn();
      const {times,blocks}=await page.evaluate(()=>({times:framesMs.slice(),blocks:longTasks.slice()}));
      const end=await metrics();
      const count=k=>round(end[k]-start[k]),ms=k=>round((end[k]-start[k])*1000);
      times.sort((a,b)=>a-b);
      const total=times.reduce((a,b)=>a+b,0);
      assert.ok(times.length>0,name);
      console.log(JSON.stringify({name,frames:times.length,fps:round(1000*times.length/total),p95:round(times[Math.ceil(times.length*.95)-1]),worst:round(times.at(-1)),over25ms:times.filter(t=>t>25).length,layout:count('LayoutCount'),style:count('RecalcStyleCount'),layoutMs:ms('LayoutDuration'),mainMs:ms('TaskDuration'),long:blocks}));
    };
    const res=await page.goto(url,{timeout:75000});
    assert.ok(res?.ok());
    await page.waitForSelector('.hero-card',{timeout:5000});
    await page.waitForTimeout(360);
    const load=()=>page.evaluate(()=>{
      const nav=performance.getEntriesByType('navigation')[0];
      const bytes=performance.getEntriesByType('resource').reduce((n,t)=>n+t.transferSize,nav.transferSize);
      return {msToFirstByte:Math.round(nav.responseStart),htmlBytes:nav.decodedBodySize,totalKB:Math.round(bytes/1000),
        interactive:Math.round(nav.domContentLoadedEventEnd),paint:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),long:longTasks.slice()};
    });
    console.log(JSON.stringify({channel,scale,software:process.argv.includes('--software'),version:browser.version(),location:target,load:await load()}));
    const sweep=async(x,y,x1,y1,n=42)=>{
      await page.mouse.move(x,y);
      await page.mouse.move(x1,y1,{steps:n});
      await page.mouse.move(x,y,{steps:n});
    };
    const idle=()=>page.waitForTimeout(1400);
    await run('idle-menu',idle);
    await run('menu',async()=>{const r=await page.locator('.hero-card').first().boundingBox();await sweep(r.x+30,r.y+60,viewport.width-r.x-30,r.y+60);});
    await page.evaluate(()=>{
      const {create,exchange}=CWRules;
      CWRules.create=()=>create('shtan','shaman',371,0);
      CWRules.exchange=(g,...args)=>{
        const ok=exchange(g,...args);
        for(const p of g.players){
          p.maxMana=p.mana=10;
          p.board=['ghoul','golem','keeper','hyena','tide','brann','azure'].map(key=>{
            const {atk,hp}=CWData.cards[key];
            return {key,atk,hp,maxHp:hp,guard:false,shield:false,hidden:false,id:g.nextId++,ready:p.id===0,fresh:false,hits:0};
          });
        }
        g.players[0].hand=['bash','strikeSpell','slam','moonfire','bolt','wrath','swipe','quick','rage','roots'].map(key=>({key,id:g.nextId++}));
        window.state=g;
        return ok;
      };
      window.botMs=[];
      window.Worker=class extends Worker{
        postMessage(...args){
          const t=performance.now();
          this.addEventListener('message',()=>botMs.push(Math.round(performance.now()-t)),{once:true});
          super.postMessage(...args);
        }
      };
      for(const act of ['sound','start','speed','confirm'])document.querySelector('[data-action='+act+']').click();
    });
    await page.waitForSelector('.lower .unit.ready',{timeout:5000});
    await page.waitForTimeout(650);
    const center=async sel=>{const r=await page.locator(sel).first().boundingBox();return {x:r.x+r.width*.5,y:r.y+r.height*.5};};
    const a=await center('.hand-card'),b=await center('.hand-card:last-child');
    const left=await center('.upper .unit'),right=await center('.upper .unit:last-child');
    await run('idle-board',idle);
    await run('hand',()=>sweep(a.x,a.y,b.x,b.y,60));
    for(const [name,sel] of [['attack','.lower .unit.ready'],['spell','.hand-card.playable']]){
      const {x,y}=await center(sel);
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(left.x,left.y,{steps:8});
      await page.waitForSelector('.aim-guide',{timeout:2000});
      await run(name,()=>sweep(left.x,left.y,right.x,right.y));
      await page.keyboard.press('Escape');await page.mouse.up();
    }
    await page.mouse.move(8,8);
    await run('bot',async()=>{
      await page.locator('.end-turn').click();
      await page.waitForFunction(()=>state.active===0||state.phase==='over',null,{timeout:30000});
    });
    workerTime=await page.evaluate(()=>botMs);
    console.log(JSON.stringify({workerTime,errors}));
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
