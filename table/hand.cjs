// Exercise the shipped card typography and watch real renderer submissions.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdir}=require('node:fs/promises');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8937/';
const shots=path.resolve(__dirname,'../work/table-shots');

const sizes=[[1440,900],[1366,768],[1920,1080],[1280,1024],[1024,768],[768,1024],[390,844],[320,640],[844,390]];

async function measure(page,f,width,height){
  await page.setViewportSize({width,height});
  await f.waitForFunction(w=>innerWidth===w,width);
  return f.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    // A short landscape window can scroll to the bottom of A. B and C
    // fit the board in the viewport, so compare from the bottom edge.
    const bottom=document.querySelector('.battle')?.getBoundingClientRect().bottom??innerHeight;
    return lab.state().players[0].hand.map(c=>{
      const {x,y,w,h}=lab.node(c.id);
      return {x,y:y-Math.max(0,bottom-innerHeight),w,h};
    });
  });
}

// Read A directly. This catches changed breakpoints, margins, fan angles and
// shrinking cards without maintaining a second copy of the formula in tests.
async function classic(browser){
  const page=await browser.newPage();
  try{
    await page.goto(new URL('?view=a',base).href);
    await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.lab?.load);
    const f=page.frames()[1],result=new Map();
    for(const [w,h] of sizes)result.set(w,await measure(page,f,w,h));
    return result;
  }finally{await page.close()}
}

async function inspect(browser,v,reference){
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
        if(words!==expected)issues.push(d.key+' text changed');
      }
      if(Ink.ruleLayout(ctx,CWData.cards.axe).length)issues.push('unexpected axe description');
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
      document.addEventListener('pointermove',()=>record('move'),true);
      if(window.goTable){
        const lift=goTable.lift,overlay=goTable.overlay;
        goTable.lift=(id,dy,...rest)=>{lift(id,dy,...rest);if(id===hand[0].id)record('lift',dy)};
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
    await f.waitForFunction(()=>handEvents.some(e=>e.name==='overlay'&&e.value)&&
      handEvents.some(e=>e.name==='lift'&&e.value===9));
    const entries=await f.evaluate(()=>handEvents.slice());
    const start=entries.find(e=>e.name==='move').t;
    const lift=entries.find(e=>e.name==='lift'&&e.value>0);
    const high=entries.find(e=>e.name==='lift'&&e.value===9);
    const preview=entries.find(e=>e.name==='overlay'&&e.value);
    assert.ok(lift.value<9,'first movement is eased');
    assert.ok(high.t-start>=180&&high.t-start<450,'200 ms lift');
    assert.ok(preview.t-start>=175&&preview.t-start<450,'190 ms preview');
    assert.ok(entries.filter(e=>e.name==='lift').every(e=>e.value>=0&&e.value<=9));
    assert.equal(preview.value,first.key);
    await page.mouse.move(5,top+5);
    await page.waitForTimeout(300);
    const down=await f.evaluate(()=>handEvents.slice(handEvents.findLastIndex(e=>e.name==='move')).filter(e=>e.name==='lift'));
    assert.ok(down.some(e=>e.value>0&&e.value<9)&&down.at(-1).value===0,'smooth return');
    const axe=points.hand.find(o=>o.key.startsWith('card.axe.'));
    assert.ok(axe.key.endsWith('.3.2')&&axe.key.includes('.axe.2.'));
    await sweep(axe);
    await f.waitForFunction(k=>handEvents.some(e=>e.name==='overlay'&&e.value===k),axe.key);
    await page.waitForTimeout(85);
    await page.screenshot({path:path.join(shots,'axe-'+v+'.jpg'),quality:95});
    await page.mouse.move(5,top+5);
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
    let maxDiff=0;
    await page.mouse.move(5,top+5);
    for(const [width,height] of sizes){
      const cards=await measure(page,f,width,height),original=reference.get(width);
      for(const [i,c] of cards.entries()){
        for(const k of ['w','h','x','y']){
          const diff=Math.abs(c[k]-original[i][k]);
          maxDiff=Math.max(maxDiff,diff);
          assert.ok(diff<.3,width+'px card '+i+' '+k+' differs from A by '+diff);
        }
      }
      if(width===1024){
        const [left,right]=cards,mid=(left.x+right.x)/2;
        assert.ok(right.x-left.x<left.w,'overlap');
        await sweep(left);
        await page.mouse.move(mid,left.y+top);
        await page.waitForTimeout(280);
        assert.equal(await f.evaluate(()=>handEvents.findLast(e=>e.name==='overlay')?.value),first.key,'raised card owns overlap');
        await page.screenshot({path:path.join(shots,'overlap-'+v+'.jpg'),quality:95});
        await page.mouse.click(mid,left.y+top);
        assert.equal(await f.evaluate(()=>handEvents.findLast(e=>e.name==='overlay')?.value),first.key,'click keeps the raised card');
        await page.keyboard.press('Escape');
        await sweep(right);
        await page.waitForTimeout(280);
        assert.equal(await f.evaluate(()=>handEvents.findLast(e=>e.name==='overlay')?.value),points.hand[1].key,'neighbour takes focus');
        await page.mouse.move(5,top+5);
      }
      if(height===390)assert.ok(cards[0].y+cards[0].h/2<height-34,'hand stays in view');
      assert.ok(await f.evaluate(()=>[...document.querySelectorAll('.crystals')].every(e=>{
        const b=e.getBoundingClientRect();
        return b.width>0&&b.right<=innerWidth&&b.left>=0;
      })),width+'px mana fits');
    }
    assert.deepEqual(errors,[]);
    console.log(v,audit.total,'faces. Lift and preview (ms)',Math.round(high.t-start),Math.round(preview.t-start),
      'Max difference from A (px)',maxDiff.toFixed(3));
  }finally{await page.close()}
}
(async()=>{
  await mkdir(shots,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const reference=await classic(browser);
    for(const v of ['b','c'])await inspect(browser,v,reference);
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
