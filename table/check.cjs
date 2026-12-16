// Real browser input, independent of the automated timing loop.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdir}=require('node:fs/promises');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8937/';
const shots=path.resolve(__dirname,'../work/table-shots');

async function test(browser,v,mobile) {
  const name=(mobile?'phone':'desktop')+'-'+v;
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile});
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url().slice(0,110))});
  page.setDefaultTimeout(20000);
  const shot=tag=>page.screenshot({path:path.join(shots,name+'-'+tag+'.jpg'),quality:92});
  try{
    await page.goto(new URL('?view='+v,base).href);
    await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.lab?.load>0);
    const f=page.frames()[1];
    const dy=(await page.locator('iframe').boundingBox()).y;
    const touch=mobile?await page.context().newCDPSession(page):null;
    const point=async key=>f.evaluate(key=>{
      const [p,q]=lab.state().players;
      if(key==='power'&&!window.Ink&&document.querySelector('.self .power')){
        const b=document.querySelector('.self .power').getBoundingClientRect();
        return {x:b.x+b.width/2,y:b.y+b.height/2};
      }
      const id=typeof key==='number'?key:key==='power'?-2:key.startsWith('hand.')?
          p.hand.find(c=>c.key===key.slice(5)).id:[...p.board,...q.board].find(u=>u.key===key).id;
      const {x,y}=lab.node(id);
      return {x,y};
    },key);
    const state=()=>f.evaluate(()=>lab.state().players);
    const progress=async(ms=260)=>{
      await page.waitForTimeout(ms);
      await f.waitForFunction(()=>!lab.busy());
    };
    const gesture=async(a,b,cancel=false)=>{
      const from=typeof a==='object'?a:await point(a);
      const to=typeof b==='object'?b:await point(b);
      const event=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:y+dy,id:1}]});
      if(touch)await event('touchStart',from.x,from.y);
      else{await page.mouse.move(from.x,from.y+dy);await page.mouse.down()}
      for(let i=1;i<=9;i++){
        const x=from.x+(to.x-from.x)*i/9,y=from.y+(to.y-from.y)*i/9;
        if(touch)await event('touchMove',x,y);
        else await page.mouse.move(x,y+dy);
      }
      if(touch)await event(cancel?'touchCancel':'touchEnd');
      else{if(cancel)await page.keyboard.press('Escape');await page.mouse.up()}
      await progress();
    };
    const usePower=async()=>{
      const pt=await point('power');
      if(touch)await page.touchscreen.tap(pt.x,pt.y+dy);else await page.mouse.click(pt.x,pt.y+dy);
      await progress();
    };
    const restart=async()=>{await page.locator('#reset').click();await progress()};
    await progress(420);
    const [p,q]=await state();
    assert.deepEqual([p.board.length,q.board.length,p.hand.length,p.mana],[7,7,10,10]);
    if(v!=='a')assert.equal(await f.evaluate(()=>lab.memory().sheets),12);
    await shot('open');
    if(mobile){
      const c=await point('hand.ghoul');
      await gesture(c,{x:22,y:c.y});
      assert.equal((await state())[0].hand.length,10);
      assert.ok((await point('hand.bash')).x<0,'swipe scrolls without playing');
      await restart();
    }
    await gesture('hand.bash',1,true);
    assert.equal((await state())[1].hp,27,'cancel');
    await gesture('hand.ghoul','violet');
    assert.equal((await state())[0].mana,10,'board limit');
    await gesture('violet',1);
    assert.equal((await state())[1].hp,27,'Taunt');
    await gesture('violet','below');
    assert.equal((await state())[0].board.length,6);
    const l=await point('ghoul'),r=await point('acolyte');
    await gesture('hand.ghoul',{x:(l.x+r.x)/2,y:l.y});
    const [a,b]=await state();
    assert.equal(a.board[2].key,'ghoul');
    assert.equal(a.board.length,7);
    assert.ok(!b.board.some(u=>u.key==='below'));
    assert.equal(b.board.find(u=>u.key==='horserider').shield,false);
    await gesture('hand.bash',1);
    assert.equal((await state())[1].hp,24);
    await usePower();
    assert.equal((await state())[0].armor,11);
    await page.locator('#history').click();
    assert.ok((await page.locator('article li').count())>2);
    await page.locator('#close').click();
    await f.locator(v==='a'?'.end-turn':'#end').click();
    await page.waitForSelector('#again');
    await page.locator('#again').click();
    await progress();
    await gesture('hand.slam','violet');
    assert.equal((await state())[0].board.length,6);
    if(mobile){
      const c=await point('hand.execute');
      await gesture({x:314,y:c.y},{x:116,y:c.y});
    }
    await gesture('hand.axe',0);
    assert.equal((await state())[0].gear?.uses,2);
    await shot('weapon');
    await gesture(0,'below');
    assert.equal((await state())[0].gear.uses,1);
    await restart();
    await gesture('violet','below');
    await usePower();
    if(mobile){
      const c=await point('hand.ghoul');
      await gesture({x:310,y:c.y},{x:136,y:c.y});
    }
    await gesture('hand.justicar','acolyte');
    assert.equal((await state())[0].upgraded,true);
    await usePower();
    assert.equal((await state())[0].armor,12);
    assert.deepEqual(issues,[]);
    console.log(name,'passed');
  }catch(e){await shot('failure').catch(()=>{});console.error(name,issues,e);throw e}
  finally{await page.close()}
}
(async()=>{
  await mkdir(shots,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const failures=[];
    for(const v of process.argv[3]||'abc'){
      for(const mobile of [false,true]){
        if(process.argv[4]&&process.argv[4]!== (mobile?'phone':'desktop'))continue;
        try{await test(browser,v,mobile)}catch{failures.push([v,mobile])}
      }
    }
    assert.deepEqual(failures,[]);
  }finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
