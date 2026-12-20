// Exercise a fixed opening through the real hand, targeting, history and combat UI.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const pageURL=new URL(process.argv[2]||pathToFileURL('CWMeta.html'));

function setup(){
  const {create,exchange}=CWRules;
  window.Worker=class extends Worker{
    constructor(...args){super(...args);window.testPlanner=this;}
  };
  CWRules.create=(one,two)=>create(one,two,371,0);
  CWRules.exchange=(g,...args)=>{
    exchange(g,...args);
    const [p,q]=g.players;
    p.mana=p.maxMana=10;
    const card=key=>({key,id:g.nextId++});
    if(CWData.seasonId==='tgt'){
      p.hand=['frothingBerserker','warsongCommander','frothingBerserker','whirlwind'].map(card);
    }else{
      p.hand=['starfall','wrath'].map(card);
      function add(side,key,shield=false){
        const {atk,hp}=CWData.cards[key];
        side.board.push({...card(key),atk,hp,maxHp:hp,shield});
      }
      add(p,'fandral');
      add(p,'thalnos');
      add(q,'tirionFordring',true);
      add(q,'mountainGiant');
    }
    return true;
  };
}

async function checkOpening(){
  const g=CWRules.create('yogg','yogg',6,0);
  // Use the ordinary engine for this independent bot position.
  const [q,p]=g.players;
  g.phase='play';g.active=1;g.turn=2;
  p.mana=p.maxMana=q.maxMana=1;
  p.hand=['roots','innervate','coin','nourish','azure','mire'].map(key=>({key,id:g.nextId++}));
  const log=[];
  for(let i=0;i<8&&g.active===1;i++){
    const {move}=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('No bot reply')),4000);
      window.testPlanner.addEventListener('message',e=>{clearTimeout(timer);resolve(e.data);},{once:true});
      window.testPlanner.postMessage({id:-1,state:CWBot.observe(g)});
    });
    log.push(p.hand.find(c=>c.id===move.id)?.key||move.type);
    if(!CWRules.act(g,move))throw Error('Illegal bot move');
  }
  return {log,board:p.board.map(u=>u.key),hp:q.hp};
}

async function check(browser,meta,mobile){
  pageURL.searchParams.set('meta',meta);
  const page=await browser.newPage({offline:pageURL.protocol==='file:',isMobile:mobile,hasTouch:mobile,
    viewport:mobile?{width:390,height:844}:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(9000);
  const select=sel=>page.locator(sel).first()[mobile?'tap':'click']();
  const act=key=>select('[data-action='+key+']');
  const hand=k=>'.hand-card[data-key='+k+']';
  const unit=k=>'.unit[data-look='+k+']';
  const {gesture}=await pointer(page,mobile,async()=>{});
  try{
    await page.goto(pageURL.href,{timeout:60000});
    assert.equal(await page.evaluate(()=>CWData.seasonId),meta);
    await page.evaluate(setup);
    await act('sound');
    await act('start');
    await act('confirm');
    if(meta==='tgt'){
      const berserker=unit('frothingBerserker');
      assert.match(await page.locator(hand('warsongCommander')+' .effect').innerText(),/When you summon another minion/);
      await gesture(hand('frothingBerserker'),'.lower');
      await gesture(hand('warsongCommander'),'.lower');
      assert.equal(await page.locator(berserker+'.ready').count(),0);
      await gesture(hand('frothingBerserker'),'.lower');
      await gesture(hand('whirlwind'),'.lower');
      assert.equal(await page.locator(berserker+'.ready').count(),1);
      assert.match(await page.locator(berserker+'.ready').getAttribute('aria-label'),/5 attack.*Charge from Warsong/);
      await gesture(berserker+'.ready','.enemy .hero');
      await page.locator('.enemy .hero .health',{hasText:'25'}).waitFor();
    }else{
      const kft=meta==='kft';
      const target=unit('tirionFordring');
      const damage=key=>page.locator(hand(key)+' .spell-gain').allTextContents();
      assert.deepEqual(await damage('starfall'),kft?['6','3']:['8','3']);
      assert.deepEqual(await damage('wrath'),kft?['4','2']:['5']);
      await gesture(hand('starfall'),target);
      assert.equal(await page.locator(target+'.shielded').count(),0);
      assert.equal(await page.locator(target+' .life').textContent(),kft?'3':'6');
      assert.equal(await page.locator(unit('mountainGiant')+' .life').textContent(),'5');
      await act('log');
      const history=await page.locator('.history').innerText();
      assert.match(history,/Divine Shield broke/);
      assert.equal((history.match(/3 damage/g)||[]).length,kft?2:1);
      await act('close');
      await gesture(hand('wrath'),target);
      if(kft){
        await page.locator(target).waitFor({state:'detached'});
        await act('log');
        assert.equal(await page.locator('.history-kill').count(),1);
      }else{
        assert.equal(await page.locator(target+' .life').textContent(),'1');
        assert.deepEqual(await page.evaluate(checkOpening),{
          log:['roots','end'],board:['sapling','sapling'],hp:30
        });
      }
    }
    assert.deepEqual(errors,[]);
    console.log(meta,mobile?'phone':'desktop','passed');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const mobile of [false,true])for(const id of ['tgt','kara','kft'])await check(browser,id,mobile);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
