// Exercise the shipped card typography and watch real renderer submissions.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdir}=require('node:fs/promises');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8937/';
const shots=path.resolve(__dirname,'../work/table-shots');

async function inspect(browser,v){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(new URL('?view='+v,base).href);
    await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.lab?.load);
    const f=page.frames()[1];
    const top=(await page.locator('iframe').boundingBox()).y;
    const audit=await f.evaluate(()=>{
      const ctx=document.createElement('canvas').getContext('2d');
      const cards=Object.values(CWData.cards);
      const issues=[];
      for(const d of cards){
        const runs=Ink.ruleLayout(ctx,d);
        for(const run of runs){
          ctx.font=run.font;
          const m=ctx.measureText(run.text);
          if(run.y-m.actualBoundingBoxAscent<256||run.y+m.actualBoundingBoxDescent>380||
             run.x-m.actualBoundingBoxLeft<17||run.x+m.actualBoundingBoxRight>303)issues.push(d.key);
        }
        const words=runs.map(r=>r.text).join('');
        const expected=CWData.printed(d.rules).replace(/<\/?[ib]>|\s/g,'');
        if(expected&&words!==expected)issues.push(d.key+' text changed');
      }
      return {total:cards.length,issues};
    });
    assert.deepEqual(audit.issues,[]);
    await page.waitForTimeout(280);
    const points=await f.evaluate(()=>{
      const [p,q]=lab.state().players;
      const card=c=>{
        const {id,x,y,w,h,key,opts}=lab.node(c.id);
        return {id,x,y,w,h,key,playable:!!opts.length};
      };
      const hand=p.hand.map(card);
      const events=window.handEvents=[];
      function record(name,value){
        events.push({name,value,t:performance.now()});
      }
      // Watch the actual canvas movement or Go calls, without changing timers.
      if(window.goTable){
        const lift=goTable.lift,overlay=goTable.overlay;
        goTable.lift=(id,dy)=>{lift(id,dy);if(id===hand[0].id)record('lift',dy)};
        goTable.overlay=(list,t)=>{overlay(list,t);record('overlay',JSON.parse(list)[0]?.key||null)};
      }else{
        const first=document.querySelector('#pieces canvas[data-sprite="'+hand[0].key+'"]');
        new MutationObserver(()=>record('lift',Math.abs(parseFloat(first.style.translate.split(' ')[1]||0))))
          .observe(first,{attributes:true,attributeFilter:['style']});
        const layer=document.querySelector('#overlay');
        new MutationObserver(()=>record('overlay',layer.firstChild?.dataset.sprite||null))
          .observe(layer,{childList:true});
      }
      return {hand,trogg:card(q.board.find(c=>c.key==='trogg'))};
    });
    const first=points.hand[0],sweep=o=>page.mouse.move(o.x,o.y+top);
    for(const o of points.hand)assert.equal(o.key.split('.')[3],String(o.playable));
    assert.ok(first.playable);
    assert.ok(!points.hand[2].playable);
    await sweep(first);
    await f.waitForFunction(()=>handEvents.some(e=>e.name==='overlay'&&e.value));
    const entries=await f.evaluate(()=>handEvents.slice());
    const lift=entries.find(e=>e.name==='lift'&&e.value>0);
    const high=entries.find(e=>e.name==='lift'&&e.value>=12);
    const preview=entries.find(e=>e.name==='overlay'&&e.value);
    assert.ok(lift&&high&&preview,'instant lift, full height and preview');
    assert.ok(lift.value>=9,'first movement immediately raises the card');
    assert.ok(high.t<preview.t&&preview.t-lift.t>=150,'lift precedes enlargement');
    assert.equal(preview.value,first.key);
    await page.mouse.move(5,top+5);
    await page.waitForTimeout(120);
    await f.evaluate(()=>{handEvents.length=0});
    for(const o of [...points.hand,...points.hand.slice().reverse()])await sweep(o);
    await page.mouse.move(5,top+5);
    await page.waitForTimeout(250);
    assert.equal(await f.evaluate(()=>handEvents.some(e=>e.name==='overlay'&&e.value)),false,'fast sweep leaves no preview');
    await sweep(points.trogg);
    await f.waitForFunction(()=>handEvents.some(e=>e.name==='overlay'&&e.value?.startsWith('card.trogg.')));
    await page.waitForTimeout(100);
    await page.screenshot({path:path.join(shots,'trogg-'+v+'.jpg'),quality:95});
    // Grab the part protruding above the resting card, then cancel.
    await sweep(first);
    await page.waitForTimeout(110);
    await page.mouse.move(first.x,first.y+top-first.h/2-6);
    await page.mouse.down();
    await sweep(points.trogg);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await f.evaluate(()=>lab.state().players[0].mana),10);
    for(const [width,height] of [[768,1024],[844,390],[390,844],[320,640]]){
      await page.setViewportSize({width,height});
      await f.waitForFunction(w=>innerWidth===w,width);
      await page.waitForTimeout(100);
      assert.ok(await f.evaluate(()=>[...document.querySelectorAll('.crystals')].every(e=>{
        const b=e.getBoundingClientRect();
        return b.width>0&&b.right<=innerWidth&&b.left>=0;
      })),width+'px mana fits');
    }
    assert.deepEqual(errors,[]);
    console.log(v,audit.total,'card faces. Full lift and preview after first movement (ms)',Math.round(high.t-lift.t),Math.round(preview.t-lift.t));
  }finally{await page.close()}
}
(async()=>{
  await mkdir(shots,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const v of ['b','c'])await inspect(browser,v)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
