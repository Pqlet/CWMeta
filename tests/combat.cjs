// Use only seeded starting hands and normal live UI controls.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const url=process.argv[2]||pathToFileURL(path.resolve('docs/index.html')).href;
const scenarios={
  history:['warrior','warrior',12],
  taunt:['warrior','shaman',2150],
  face:['warrior','hunter',4900],
  pulse:['warrior','druid',1],
  spiders:['hunter','warrior',58],
  choose:['druid','warrior',25]
};
async function run(browser,tag,mobile){
  const [deck,rival,seed]=scenarios[tag];
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  const name=tag+(mobile?'-phone':'-desk');
  const capture=async suffix=>{if(shots)await page.screenshot({path:path.join(shots,name+'-'+suffix+'.jpg'),quality:90});};
  const {point,gesture}=await pointer(page,mobile,capture);
  const click=selector=>page.locator(selector).first().click();
  const act=action=>click('[data-action='+action+']');
  const next=async()=>{await act('end');await page.waitForSelector('.end-turn:not([disabled])');};
  const stat=async selector=>Number(await page.locator(selector).first().textContent());
  const play=key=>'.hand-card.playable[data-key='+key+']';
  const self='.self .hero',opponent='.enemy .hero';
  try{
    await page.addInitScript(s=>{Math.random=()=>s/4294967296;},seed);
    await page.goto(url,{timeout:30000});
    if(['taunt','pulse','history'].includes(tag))await require('./replay-opponent.cjs')(page);
    await act('sound');
    await click('[data-action=pick][data-key='+deck+']');
    await act('rivals');await click('[data-action=set-rival][data-key='+rival+']');
    await act('start');await act('speed');await act('confirm');
    if(tag==='history'){
      await next();await click('.self .power.ready');
      if(mobile)await click('dialog[open] [data-confirm]');
      await next();
      await gesture(play('axe'),self);
      await gesture(self,'.upper .unit[data-look=violet]');
      await page.waitForSelector('.self .hero.ready',{state:'detached'});
      const recent=page.locator('.hit-record').first();
      assert.equal(await recent.locator('.hit-arrow').textContent(),'−3');
      assert.equal(await recent.locator('.hit-kill').count(),1);
      await recent.click();
      const entries=page.locator('.history-entry'),hit=entries.first();
      assert.ok(await hit.evaluate(el=>el.classList.contains('picked-hit')));
      assert.match(await hit.locator('.history-title').textContent(),/Hero .*Fiery War Axe.*attacked/);
      assert.match(await hit.locator('.history-result').first().textContent(),/Rival’s Violet Illusionist.*3 damage.*Killed/s);
      assert.match(await hit.locator('.history-result').last().textContent(),/Your hero.*4 damage.*2 absorbed by armor/s);
      assert.deepEqual(await hit.locator('.history-hp').allTextContents(),['28 health','30 health']);
      assert.deepEqual(await hit.locator('.history-armor').allTextContents(),['0 armor','0 armor']);
      assert.deepEqual(await entries.nth(1).locator('.history-hp').allTextContents(),['30 health','30 health']);
      assert.deepEqual(await entries.nth(1).locator('.history-armor').allTextContents(),['2 armor','0 armor']);
      for(const width of mobile?[320,390,525]:[676,800,1366]){
        await page.setViewportSize({...viewport,width});
        if(shots)await page.locator('dialog').screenshot({path:path.join(shots,name+'-'+width+'.jpg'),quality:95});
        assert.deepEqual(await page.locator('dialog,.history,.history-entry,.history-action,.history-totals,.history-result')
          .evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)),[]);
      }
      await act('close');assert.equal(await stat('.self .health'),28);
    }else if(tag==='pulse'){
      await next();await next();
      assert.equal(await page.locator('.upper .unit').count(),2);
      assert.match(await page.locator(play('ghoul')+' .effect').textContent(),/^Battlecry: /);
      await gesture(play('ghoul'),'.lower');
      await page.waitForSelector('.cry-label');
      assert.equal(await page.locator('.lower .cry-source[data-look=ghoul]').count(),1);
      assert.equal(await page.locator('.hand-card.playable').count(),0);
      assert.equal(await page.locator('.pulse-damage').count(),2);
      assert.deepEqual(await page.locator('.pulse-damage').allTextContents(),['-1','-1']);
      await page.waitForTimeout(200);await capture('battlecry');
      await page.waitForSelector('.cry-label',{state:'detached'});
      assert.equal(await page.locator('.upper .unit').count(),0);
      assert.equal(await stat('.lower .unit .life'),3);
      const area=page.locator('.hit-record[data-look=ghoul]');
      assert.equal(await area.locator('.hit-more').textContent(),'+1');
      await area.click();assert.match(await page.locator('.history .picked-hit').textContent(),/Ravaging Ghoul.*Battlecry/);
      const entries=page.locator('.history-entry');
      assert.equal(await entries.first().locator('.history-kill').count(),2);
      assert.match(await entries.nth(1).locator('.history-title').textContent(),/Sapling.*attacked/);
      assert.equal(await entries.nth(1).locator('.history-left').textContent(),'1 HP left');
      assert.deepEqual(await entries.first().locator('.history-armor').allTextContents(),['0 armor','8 armor']);
      await capture('history');
    }else if(tag==='spiders'){
      await next();await next();await next();
      await gesture(play('infested'),'.lower');
      const wolf=await page.locator('.lower .unit .tile').getAttribute('style');
      await next();
      const spiders=page.locator('.lower .unit[data-look=spider]');
      assert.equal(await spiders.count(),2);
      assert.notEqual(wolf,await spiders.first().locator('.tile').getAttribute('style'));
      await spiders.first().click({button:'right'});
      assert.equal(await page.locator('#modal-heading').textContent(),'Spider');
      assert.deepEqual(await page.locator('.detail .badge-value').allTextContents(),['1','1','1']);
      await capture('detail');
    }else if(tag==='choose'){
      await click(play('idol'));await click('dialog[open] [data-action=branch][data-key=spell]');
      assert.equal(await page.locator('dialog[open] .offers button').count(),3);
      await capture('discover');await click('dialog[open] [data-action=take]');
      await next();
      await click('.self .power.ready');
      if(mobile)await click('dialog[open] [data-confirm]');
      assert.equal(await stat('.self .hero-atk'),1);
      const hp=await stat('.enemy .health');
      await gesture(self,opponent);
      await page.waitForSelector('.self .hero.ready',{state:'detached'});
      assert.equal(await stat('.enemy .health'),hp-1);
      await next();await click(play('rage'));await click('dialog[open] [data-key=attack]');
      assert.equal(await stat('.self .hero-atk'),4);
    }else{
      await next();
      await gesture(play('axe'),self);
      assert.equal(await stat('.self .hero-atk'),3);
      assert.equal(await stat('.self .gear .uses'),2);
      assert.equal(await page.locator('.self .hero.ready').count(),1);
      await capture('equip');
      await gesture(self,opponent,true);
      assert.equal(await stat('.self .gear .uses'),2);
      if(tag==='taunt'){
        await next();
        assert.equal(await stat('.self .gear .uses'),2);
        assert.equal(await stat('.enemy .health'),30);
        await gesture(self,await point(opponent));
        assert.equal(await stat('.self .gear .uses'),2);
        await gesture(self,'.upper .unit.guard');
        await page.waitForSelector('.self .hero.ready',{state:'detached'});
        assert.equal(await stat('.self .health'),28);
        assert.equal(await page.locator('.upper .unit').count(),1);
      }else{
        await gesture(self,opponent);
        await page.waitForSelector('.self .hero.ready',{state:'detached'});
        assert.equal(await stat('.enemy .health'),27);
      }
      assert.equal(await stat('.self .gear .uses'),1);
      assert.equal(await page.locator('.self .hero.ready').count(),0);
      await capture('result');
    }
    assert.deepEqual(errors,[]);console.log(name,'passed');
  }catch(e){await capture('error');console.error(name,errors);throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const mobile of [false,true]){
      const outcomes=await Promise.allSettled(Object.keys(scenarios).map(tag=>run(browser,tag,mobile)));
      const fails=outcomes.filter(t=>t.status==='rejected');
      if(fails.length)throw new AggregateError(fails.map(t=>t.reason),'failed interaction checks');
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
