// Real pointer events against the single-file game. Seeds select reproducible opening hands.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function check(browser,deck,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport,offline:true,hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>errors.push(e.message));
  const touch=mobile?await ctx.newCDPSession(page):null;
  const name=deck+(mobile?'-phone':'-desk');
  const capture=async(tag)=>{if(shots)await page.screenshot({path:path.join(shots,name+'-'+tag+'.jpg'),quality:95});};
  async function point(sel){
    const b=await page.locator(sel).first().boundingBox();assert.ok(b,sel);
    return {x:b.x+b.width/2,y:b.y+b.height/2};
  }
  async function gesture(from,to,cancel=false) {
    const a=await point(from),b=typeof to==='string'?await point(to):to;
    const finger=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});
    if(mobile) await finger('touchStart',a.x,a.y);
    else {await page.mouse.move(a.x,a.y);await page.mouse.down();}
    for(let i=1;i<=8;i++){
      const x=a.x+(b.x-a.x)*i/8,y=a.y+(b.y-a.y)*i/8;
      if(mobile) await finger('touchMove',x,y);
      else await page.mouse.move(x,y);
    }
    await page.waitForSelector('.drag-layer');
    if(!cancel && typeof to==='string') {
      await page.waitForSelector('.legal-drop');await capture('drop');
    }
    if(mobile) await finger(cancel?'touchCancel':'touchEnd');
    else {if(cancel) await page.keyboard.press('Escape');await page.mouse.up();}
    await page.waitForSelector('.drag-layer',{state:'detached'});
    assert.equal(await page.locator('dialog[open]').count(),0);
  }
  const action=name=>page.locator('[data-action="'+name+'"]').first().click();
  try{
    await page.addInitScript(seed=>{Math.random=()=>seed/4294967296;},{hunter:9,druid:16,warrior:54}[deck]);
    await page.goto(pathToFileURL(path.resolve('docs/index.html')).href);
    await action('sound');
    await page.locator('[data-action="pick"][data-key="'+deck+'"]').click();
    await action('rivals');await page.locator('[data-action="set-rival"][data-key="warrior"]').click();
    await action('start');await action('speed');
    if(deck==='warrior'){
      await capture('brann');
      const boxes=await page.locator('.opening-card:first-child .badge-value').evaluateAll(elements=>elements.map(el=>{
        const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();
        return [el.textContent,a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2];
      }));
      assert.deepEqual(boxes.map(b=>b[0]),['3','2','4']);
      for(const [,dx,dy] of boxes){assert.ok(Math.abs(dx)<.1 && Math.abs(dy)<.1);}
      console.log(name,boxes);
      return;
    }
    await action('confirm');await page.waitForSelector('.end-turn:not(:disabled)');
    const card=deck==='hunter'?'.hand-card[data-key=keeper]':'.hand-card[data-key=moonfire]';
    const handSize=()=>page.locator('.hand-card').count();
    const before=await handSize();
    const mana=()=>page.locator('.self .mana b').textContent();
    if(mobile){
      const mid=await point('.hand-card:nth-child(3)');
      const swipe=(type,x)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:mid.y,id:1}]});
      await swipe('touchStart',mid.x);
      for(let x=mid.x-14;x>mid.x-120;x-=14)await swipe('touchMove',x);
      await swipe('touchEnd');
      await page.waitForFunction(()=>document.querySelector('.hand').scrollLeft>0);
      assert.equal(await handSize(),before);
      assert.equal(await page.locator('.drag-layer').count(),0);
      await page.locator('.hand').evaluate(el=>el.scrollLeft=0);
    }
    await gesture(card,{x:(await point(card)).x,y:viewport.height-45});
    assert.equal(await handSize(),before);
    await gesture(card,deck==='hunter'?'.lower':'.enemy .hero',true);
    assert.equal(await handSize(),before);
    assert.equal(await mana(),'1');
    if(deck==='hunter'){
      await gesture(card,'.lower');
      assert.equal(await handSize(),before-1);assert.equal(await mana(),'0');
      assert.equal(await page.locator('.lower .unit').count(),1);
      await action('end');
      await page.waitForSelector('.end-turn:not(:disabled)');
      await gesture('.lower .unit.ready','.enemy .hero');
      await page.waitForSelector('.lower .unit:not(.ready)');
      assert.equal(await page.locator('.lower .unit.ready').count(),0);
    }else{
      await gesture(card,{x:viewport.width/2,y:viewport.height*.46});
      assert.equal(await handSize(),before);
      await gesture(card,'.enemy .hero');
      assert.equal(await handSize(),before-1);
      assert.equal(await page.locator('.enemy .health').textContent(),'29');
    }
    await capture('after');assert.deepEqual(errors,[]);
    console.log(name,'passed');
  }catch(e){await capture('fail');console.error(name,errors);throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const all=await Promise.allSettled(['warrior','hunter','druid'].flatMap(deck=>[true,false].map(t=>check(browser,deck,t))));
    const errors=all.filter(t=>t.status==='rejected');
    if(errors.length) throw new AggregateError(errors.map(e=>e.reason),'gesture checks failed');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
