// Real mouse and touch input. Only the opening positions are supplied.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;

async function check(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const page=await browser.newPage({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const {touch,point,gesture}=await pointer(page,mobile,async()=>{});
  const press=sel=>page.locator(sel)[mobile?'tap':'click']();
  const act=key=>press('[data-action='+key+']');
  const power='.self .power-medal';
  const finger=(type,pos)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pos?[{...pos,id:1}]:[]});
  const down=async pos=>{
    if(mobile)return finger('touchStart',pos);
    await page.mouse.move(pos.x,pos.y);await page.mouse.down();
  };
  const move=pos=>mobile?finger('touchMove',pos):page.mouse.move(pos.x,pos.y);
  const up=()=>mobile?finger('touchEnd'):page.mouse.up();
  const state=()=>page.evaluate(()=>{
    const [p,q]=window.powerTest.players;
    return [p.powerUses,p.mana,p.armor,p.hp,q.hp];
  });
  const clean=async()=>{
    assert.equal(await page.locator('dialog[open],.aim-guide,.drag-layer,.field.drop-zone,.battle .target').count(),0);
  };
  const start=async kind=>{
    if(await page.locator('.battle').count()){await act('leave');await act('menu');}
    await act('start');
    await page.evaluate(k=>{window.powerTest.players[0].powerClass=k;},kind);
    await act('confirm');
  };
  try{
    await page.goto(url,{timeout:55000});await act('sound');
    await page.evaluate(()=>{
      const {create,exchange}=CWRules;
      CWRules.create=(me,other)=>window.powerTest=create(me,other,1531,0);
      CWRules.exchange=(g,swaps)=>{
        const ok=exchange(g,swaps),p=g.players[0];
        p.mana=p.maxMana=4;
        // A duplicate click really can spend mana twice in this position.
        p.board.push({key:'garrisonCommander',id:g.nextId++,atk:2,hp:3,maxHp:3});
        if(p.powerClass==='priest')p.hp=25;
        return ok;
      };
    });
    await start('warrior');
    const center=await point(power),outside=await point('.lower');
    const before=[0,4,0,30,30];
    await down(center);
    await page.waitForTimeout(600);
    await clean();assert.deepEqual(await state(),before);
    await move(outside);await clean();
    await up();await clean();assert.deepEqual(await state(),before);
    await down(center);
    if(mobile)await finger('touchCancel');
    else{await page.keyboard.press('Escape');await up();}
    await clean();assert.deepEqual(await state(),before);
    // Drift beyond the drag threshold but stay inside the medal.
    await down(center);await move({x:center.x+12,y:center.y});
    await clean();assert.deepEqual(await state(),before);
    await up();await clean();assert.deepEqual(await state(),[1,2,2,30,30]);
    await press(power);await clean();assert.deepEqual(await state(),[2,0,4,30,30]);
    await press(power);await clean();assert.deepEqual(await state(),[2,0,4,30,30]);

    // Targeting follows the current power even on a Warrior with a replacement.
    for(const kind of ['mage','priest']){
      await start(kind);
      const target=kind==='mage'?'.enemy .hero':'.self .hero';
      const initial=await state();
      await gesture(power,target,false,async()=>{
        assert.equal(await page.locator('.aim-guide').count(),1);
        assert.deepEqual(await state(),initial);
      });
      await clean();
      assert.deepEqual(await state(),kind==='mage'?[1,2,0,30,29]:[1,2,0,27,30]);
      await press(power);
      assert.equal(await page.locator('dialog[open]').count(),0);
      assert.equal(await page.locator(target+'.target').count(),1);
      await press(target);await clean();
      assert.deepEqual(await state(),kind==='mage'?[2,0,0,30,28]:[2,0,0,29,30]);
    }
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch':'Mouse','hold, slide off, cancel, release, repeat and aimed powers passed');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
