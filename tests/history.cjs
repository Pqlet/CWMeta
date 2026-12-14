// Replay actual end-of-turn hits on both the board and the history panel.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const shots=process.env.CW_SHOTS;
if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;

function prepare(kind){
  // Let the opponent end the turn normally, with the next random target fixed.
  CWBot.choose=()=>({type:'end'});
  const exchange=CWRules.exchange;
  CWRules.exchange=(g,...args)=>{
    const ok=exchange(g,...args),[p,q]=g.players;
    g.active=1;g.turn=18;
    p.deck=[{key:'axe',id:g.nextId++}];p.armor=3;
    const target=kind==='shield'?'chosen':'grandmother',c=CWData.cards[target];
    p.board=[{key:target,id:g.nextId++,atk:c.atk,hp:c.hp,maxHp:c.hp,shield:!!c.shield}];
    q.hand=[{key:'firelord',id:g.nextId++}];q.mana=q.maxMana=10;
    CWRules.act(g,{type:'play',id:q.hand[0].id,position:0});
    g.seed=kind==='hero'?0:1000;
    return ok;
  };
}

async function run(browser,mobile){
  const viewport=mobile?{width:360,height:740}:{width:1366,height:768};
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,offline:url.startsWith('file:')});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const use=sel=>mobile?page.locator(sel).first().tap():page.locator(sel).first().click();
  const act=key=>use('[data-action='+key+']');
  const take=async(name,el=page)=>{if(shots)await el.screenshot({path:path.join(shots,(mobile?'phone':'desk')+'-'+name+'.png')});};
  try{
    await page.addInitScript(()=>{window.Worker=undefined;});
    for(const kind of ['kill','hero','shield']){
      await page.goto(url,{timeout:45000});
      await act('sound');
      await use('[data-action=pick][data-key=warrior]');await act('rivals');
      await use('[data-action=set-rival][data-key=shaman]');await act('start');
      await page.evaluate(prepare,kind);await act('speed');await act('confirm');
      await page.waitForSelector('.end-turn:not([disabled])');
      const pair=page.locator('.hit-record[data-look=firelord]');
      await pair.waitFor();
      const caption=await pair.getAttribute('aria-label');
      const target=kind==='hero'?'hero':kind==='kill'?'Kindly Grandmother':"C'Thun's Chosen";
      assert.ok(caption.includes('Ragnaros the Firelord → Your '+target),caption);
      assert.ok((await page.locator('.last-action').innerText()).includes(target));
      assert.ok(await page.locator('.last-action span').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
      assert.equal(await pair.locator('.log-portrait').count(),2);
      assert.equal(await pair.locator('.log-portrait.foe + .hit-arrow + .log-portrait.ally').count(),1);
      assert.equal(await pair.locator('.hit-arrow').textContent(),kind==='shield'?'0':'−8');
      assert.equal(await pair.locator('.hit-kill').count(),kind==='kill'?1:0);
      if(kind==='kill')assert.equal(await page.locator('.lower .unit[data-look=wolf]').count(),1);
      if(kind==='hero')assert.equal(await pair.locator('.ally .portrait').count(),1);
      await page.waitForTimeout(280);
      if(!mobile){
        await pair.hover();await page.waitForSelector('#peek .history-entry');
        assert.ok((await page.locator('#peek').innerText()).includes(target));
        if(shots&&kind==='kill'){
          const [a,b]=await Promise.all([page.locator('.side-log').boundingBox(),page.locator('#peek').boundingBox()]);
          await page.screenshot({path:path.join(shots,'recent.png'),
            clip:{x:a.x+12,y:a.y-5,width:b.x+b.width-a.x,height:b.y+b.height-a.y+16}});
        }
      }
      await take(kind);
      await use('.hit-record');
      const entry=page.locator('.history .picked-hit');
      assert.match(await entry.locator('.history-title').innerText(),/Ragnaros the Firelord.*End of turn/);
      const result=await entry.locator('.history-results').innerText();
      assert.ok(result.includes(target),result);
      if(kind==='hero'){
        assert.match(result,/3 absorbed by armor/);
        assert.deepEqual(await entry.locator('.history-hp').allTextContents(),['25 health','30 health']);
      }else if(kind==='kill'){
        assert.match(result,/8 damage.*Killed/s);
        assert.match(await page.locator('.history .history-entry').first().innerText(),/Deathrattle/);
      }else assert.match(result,/Divine Shield broke/);
      await take(kind+'-log',page.locator('dialog'));
    }
    assert.deepEqual(errors,[]);
    console.log(mobile?'Phone':'Desktop','Ragnaros hit a minion, an armored hero and a shield. All three links opened the right event.');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{await Promise.all([run(browser,false),run(browser,true)]);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
