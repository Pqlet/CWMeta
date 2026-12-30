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
      if(key==='idol')await tap('[data-action=branch][data-key=minion]');
      else if(mobile)await tap('[data-confirm=yes]');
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
      // Play the only card and make any resulting selection.
      window.Worker=undefined;
      CWBot.choose=g=>CWRules.legal(g).find(a=>a.type==='play'||a.type==='take')||{type:'end'};
    });
    // Both ways of reaching an offer must expose the cards on the play
    // itself. One pick happens during the notice, the other after expiry.
    for(const key of ['tracking','idol']){
      await begin(4,0,key);
      const offered=page.locator('dialog[open] .offers button');
      assert.equal(await offered.count(),3,key+' waited for its cast notice');
      assert.equal(await name(),key==='tracking'?'Tracking':'Raven Idol');
      assert.ok(await panel.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return getComputedStyle(el).pointerEvents==='none' && box.top>=0 &&
          box.bottom<=document.querySelector('.offers').getBoundingClientRect().top;
      }));
      const pick=offered.nth(1);
      const id=await pick.getAttribute('data-id');
      if(key==='idol'){
        const original=await pick.elementHandle();
        await gone();
        assert.ok(await original.evaluate(el=>el.isConnected),'Notice expiry replaced the offer');
      }
      await tap('.offers button:nth-child(2)');
      assert.equal(await offered.count(),0);
      assert.equal(await panel.count(),0);
      assert.deepEqual(await page.evaluate(()=>window.position.players[0].hand.map(c=>c.id)),[Number(id)]);
      assert.ok(await page.locator('.end-turn').isEnabled());
      await leave();
    }

    // These deals use the October pool in the multi-era release. Keep the
    // actual spells, targets and impacts fixed when testing render timing.
    await begin(96182719,3);
    await check('Shiv','1 / 3');
    assert.equal(await castMs(),mobile?750:1150);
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

    await begin(83,6);
    await check('Naturalize','1 / 1');
    await gone();
    assert.equal(await page.locator('.lower .unit').count(),0);
    await leave();

    await begin(150,0,'servantOfYoggSaron');
    await check('Mark of the Wild','1 / 1');
    await page.waitForSelector('.end-turn:enabled');
    assert.equal(await panel.count(),1,'Controls waited for the notice after the last impact');
    await gone();await leave();

    await begin(4,0,'coin');
    assert.equal(await name(),'The Coin');
    assert.equal(await castMs(),mobile?550:950);
    assert.ok(await panel.evaluate(el=>el.offsetWidth<=innerWidth*.45));
    assert.ok(await page.locator('.end-turn').isEnabled());
    await act('end');await gone();
    await page.locator('.end-turn:not(:disabled)').waitFor();
    await leave();

    await page.emulateMedia({reducedMotion:'reduce'});
    await begin(23039,2,yogg,1);
    await check('Secret','1 / 2');
    assert.equal(await page.locator('.spell-trace').count(),0);
    assert.ok(!(await panel.innerText()).includes('Freezing Trap'));
    assert.equal(await page.evaluate(()=>window.position.history[1].key),null);
    await check('Ice Lance','2 / 2');
    await gone();
    await page.locator('.end-turn:not(:disabled)').waitFor();
    await leave();

    await begin(227208,7,yogg,0,1);
    await check('Healing Touch','1 / 2');
    await check('Forgotten Torch','2 / 2');
    assert.equal(await page.locator('dialog.outcome[open]').count(),0);
    await gone();
    assert.equal(await page.locator('dialog.outcome h2').textContent(),'Victory');
    await act('menu');
    // Feed the UI a real room projection without opening a network connection.
    const {view}=await import('../server/room.mjs');
    const {loadSeason}=await import('./season-loader.mjs');
    const {rules}=loadSeason('kara');
    const g=rules.create('token','hunter',9,0);
    rules.exchange(g);g.seed=23039;
    Object.assign(g.players[0],{mana:10,maxMana:10,spells:2,hand:[{key:yogg,id:g.nextId++}]});
    const seat=mobile?1:0;
    const packet=()=>({game:view(g,seat),deck:g.players[seat].k,online:true});
    const before=structuredClone(packet());
    assert.ok(rules.act(g,{type:'play',id:g.players[0].hand[0].id}));
    const after=packet();
    await page.evaluate(()=>{
      CWOnline.connect=(id,deck,handlers)=>{
        window.updateRoom=handlers.state;
        return {ready:true,online:true,close(){},send(packet){window.sentMove=packet.move;return true;}};
      };
    });
    await act('friend');
    await page.evaluate(([start,play])=>{
      window.updateRoom({...start,v:1});
      window.updateRoom({...play,v:2,change:'play'});
    },[before,after]);
    await check(mobile?'Secret':'Freezing Trap','1 / 2');
    assert.equal(await page.locator('[data-action=speed]').count(),0);
    assert.equal(await castMs(),1150,'A friend match must ignore the solo speed preference');
    await check('Ice Lance','2 / 2');
    assert.equal(await castMs(),1150);
    await page.evaluate(state=>window.updateRoom({...state,v:2,change:'play'},true),after);
    assert.equal(await panel.count(),0,'Reconnecting must not replay old casts');
    assert.equal(await page.locator('[data-action=speed]').count(),0);
    // Both seats can immediately submit a choice from a server snapshot.
    const room=rules.create('hunter','hunter',9,seat);
    rules.exchange(room);
    const actor=room.players[seat];
    actor.hand=[{key:'tracking',id:room.nextId++}];
    const sendView=(v,change)=>page.evaluate(state=>window.updateRoom(state),
      {game:view(room,seat),deck:actor.k,online:true,v,change});
    await sendView(3);
    assert.ok(rules.act(room,{type:'play',id:actor.hand[0].id}));
    await sendView(4,'play');
    assert.equal(await page.locator('.offers button').count(),3);
    assert.equal(await name(),'Tracking');
    await act('take');
    const move=await page.evaluate(()=>window.sentMove);
    assert.deepEqual(move,{type:'take',id:room.offers[0].cards[0].id});
    assert.ok(rules.act(room,move));
    await sendView(5,'take');
    assert.equal(await panel.count(),0);
    assert.equal(await page.locator('.hand-card').count(),1);
    await leave();
    await act('start');
    assert.equal(await page.locator('[data-action=speed]').textContent(),mobile?'2×':'1×');
    // A bot takes one normal interval per move, independent of notice length.
    await page.evaluate(()=>{window.scenario={seed:4,n:0,key:'tracking',actor:1,enemyHp:30};});
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now()+60000));
    await act('confirm');
    const interval=mobile?230:1050;
    await page.clock.fastForward(interval);
    assert.equal(await name(),'Tracking');
    assert.equal(await page.evaluate(()=>window.position.offers.length),1);
    assert.equal(await page.locator('.offers button').count(),0);
    await page.clock.fastForward(interval);
    assert.equal(await page.evaluate(()=>window.position.offers.length),0,'Bot delayed its pick for the notice');
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch 2x':'Desktop 1x','immediate offers, ordered casts, impacts, controls, Secrets, early stop, lethal and room replay passed.');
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
