// Play real cards in seeded positions. Only the starting hand, turn and
// random stream are supplied. The UI and rules resolve the whole sequence.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;
const yogg='yoggsaronHopesEnd';

async function run(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:url.startsWith('file:')});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const tap=sel=>page.locator(sel).first()[mobile?'tap':'click']();
  const act=key=>tap('[data-action='+key+']');
  const panel=page.locator('.spell-cast');
  const castMs=()=>panel.evaluate(el=>parseFloat(el.style.getPropertyValue('--cast-ms')));
  const gone=()=>panel.waitFor({state:'detached'});
  const name=()=>panel.locator('strong').textContent();
  const check=async(title,n)=>{
    await page.waitForFunction(count=>document.querySelector('.cast-count')?.textContent===count,n);
    assert.equal(await name(),title);
    assert.ok(await panel.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return Number(getComputedStyle(el.querySelector('.cast-note')).opacity)===1 &&
        r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
    }));
  };
  async function begin(seed,n,key=yogg,actor=0,enemyHp=30){
    await page.evaluate(setup=>{window.scenario=setup;},{seed,n,key,actor,enemyHp});
    await act('start');
    if(mobile && !await page.locator('[data-action=speed].fast').count())await act('speed');
    await act('confirm');
    if(!actor){
      await tap('.hand-card[data-key='+key+']');
      if(mobile)await tap('[data-confirm=yes]');
    }
  }
  async function leave(){
    await act('leave');await act('menu');
  }
  try{
    await page.goto(url,{timeout:55000});await act('sound');
    await page.evaluate(()=>{
      const {create,exchange}=CWRules;
      CWRules.create=()=>create('token','hunter',9,0);
      CWRules.exchange=g=>{
        exchange(g);
        const {seed,n,key,actor,enemyHp}=window.scenario;
        const p=g.players[actor];
        g.seed=seed;g.active=actor;
        p.mana=p.maxMana=10;p.spells=n;
        p.hand=[{key,id:g.nextId++}];
        g.players[1-actor].hp=enemyHp;
        window.position=g;
      };
      // The test opponent plays its only card then passes.
      window.Worker=undefined;
      CWBot.choose=g=>CWRules.legal(g).find(a=>a.type==='play')||{type:'end'};
    });
    await begin(1692662,3);
    await check('Shiv','1 / 3');
    assert.equal(await castMs(),mobile?1000:1650);
    assert.equal(await panel.locator('.cast-target').textContent(),'Rexxar');
    assert.ok(await page.locator('.end-turn').isDisabled());
    const offset=await page.locator('.spell-trace .spark').evaluate(node=>{
      const animation=node.getAnimations()[0];
      animation.currentTime=animation.effect.getTiming().duration/2;
      return parseFloat(getComputedStyle(node).strokeDashoffset);
    });
    assert.ok(offset<-.5 && offset>-.7,'The spark must be travelling at the midpoint');
    assert.equal(await page.locator('.lower .unit').count(),1);
    const final=await page.evaluate(()=>JSON.stringify(window.position));
    await check('Ironforge Portal','2 / 3');
    assert.equal(await page.locator('.enemy .health').textContent(),'29');
    if(mobile)await act('skip-casts');
    else{
      await check('Ironforge Portal','3 / 3');
      assert.equal(await page.locator('.self .armor').textContent(),'4');
    }
    await gone();
    assert.equal(await page.locator('.lower .unit').count(),3);
    assert.equal(await page.locator('.self .armor').textContent(),'8');
    assert.equal(await page.evaluate(()=>JSON.stringify(window.position)),final);
    assert.ok(await page.locator('.end-turn').isEnabled());
    await leave();

    await begin(682525,6);
    await check('Naturalize','1 / 1');
    await gone();
    assert.equal(await page.locator('.lower .unit').count(),0);
    await leave();

    await begin(27301,0,'servantOfYoggSaron');
    await check('Mark of the Wild','1 / 1');
    await gone();await leave();

    await begin(4,0,'coin');
    assert.equal(await name(),'The Coin');
    assert.ok(await page.locator('.end-turn').isEnabled());
    await act('end');await gone();
    await page.locator('.end-turn:not(:disabled)').waitFor();
    await leave();

    await page.emulateMedia({reducedMotion:'reduce'});
    await begin(245709,2,yogg,1);
    await check('Secret','1 / 2');
    assert.equal(await page.locator('.spell-trace').count(),0);
    assert.ok(!(await panel.innerText()).includes('Freezing Trap'));
    assert.equal(await page.evaluate(()=>window.position.history[1].key),null);
    await check('Ice Lance','2 / 2');
    await gone();
    await page.locator('.end-turn:not(:disabled)').waitFor();
    await leave();

    await begin(27301,7,yogg,0,1);
    await check('Healing Touch','1 / 2');
    await check('Forgotten Torch','2 / 2');
    assert.equal(await page.locator('dialog.outcome[open]').count(),0);
    await gone();
    assert.equal(await page.locator('dialog.outcome h2').textContent(),'Victory');
    await act('menu');
    // Feed the UI a real room projection without opening a network connection.
    const {view}=await import('../server/room.mjs');
    const {rules}=await import('./load.mjs');
    const g=rules.create('token','hunter',9,0);
    rules.exchange(g);g.seed=245709;
    Object.assign(g.players[0],{mana:10,maxMana:10,spells:2,hand:[{key:yogg,id:g.nextId++}]});
    const seat=mobile?1:0;
    const packet=()=>({game:view(g,seat),deck:g.players[seat].k,online:true});
    const before=structuredClone(packet());
    assert.ok(rules.act(g,{type:'play',id:g.players[0].hand[0].id}));
    const after=packet();
    await page.evaluate(()=>{
      CWOnline.connect=(id,deck,handlers)=>{
        window.updateRoom=handlers.state;
        return {ready:true,online:true,close(){}};
      };
    });
    await act('friend');
    await page.evaluate(([start,play])=>{
      window.updateRoom({...start,v:1});
      window.updateRoom({...play,v:2,change:'play'});
    },[before,after]);
    await check(mobile?'Secret':'Freezing Trap','1 / 2');
    assert.equal(await page.locator('[data-action=speed]').count(),0);
    assert.ok(await castMs()>=1650,'A friend match must ignore the solo speed preference');
    await check('Ice Lance','2 / 2');
    assert.ok(await castMs()>=1650);
    await page.evaluate(state=>window.updateRoom({...state,v:2,change:'play'},true),after);
    assert.equal(await panel.count(),0,'Reconnecting must not replay old casts');
    assert.equal(await page.locator('[data-action=speed]').count(),0);
    await leave();
    await act('start');
    assert.equal(await page.locator('[data-action=speed]').textContent(),mobile?'2×':'1×');
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch 2x':'Desktop 1x','ordered casts, impacts, controls, Secrets, early stop, lethal and room replay passed.');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const results=await Promise.allSettled([run(browser,false),run(browser,true)]);
    for(const result of results)if(result.status==='rejected'){
      console.error(result.reason);process.exitCode=1;
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
