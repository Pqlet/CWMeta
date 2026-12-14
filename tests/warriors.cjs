// Play the three Warrior variants from fixed shuffles via their normal controls.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const url=process.argv[2]||pathToFileURL(path.resolve('docs/index.html')).href;
const hands={shtan:[6,'soggoth'],soggoth:[3089,'warrior'],cthun:[10874,'warrior']};

async function run(browser,k,mobile){
  const [seed,rival]=hands[k];
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const base=new URL(url);base.searchParams.set('list',k);
  const ctx=await browser.newContext({viewport,offline:base.protocol==='file:',hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  const tag=k+(mobile?'-phone':'-desk');
  const capture=async name=>{if(shots)await page.screenshot({path:path.join(shots,tag+'-'+name+'.jpg'),quality:94});};
  const {gesture}=await pointer(page,mobile,capture);
  const act=key=>page.locator('[data-action='+key+']').first().click();
  const next=async()=>{await act('end');await page.waitForSelector('.end-turn:not([disabled])');};
  const card=key=>'.hand-card[data-key='+key+']';
  const play=async(key,dest='.lower')=>{
    const from=card(key)+'.playable';
    await page.locator(from).first().scrollIntoViewIfNeeded();
    await gesture(from,dest);
  };
  try{
    await page.addInitScript(s=>{Math.random=()=>s/4294967296;},seed);
    await page.goto(base.href,{timeout:35000});
    if(k==='shtan')await require('./replay-opponent.cjs')(page);
    assert.equal(await page.locator('.archive-tabs [aria-pressed=true]').getAttribute('data-key'),k);
    assert.equal(await page.locator('.gallery-info b').textContent(),'30 cards');
    assert.equal(await page.locator('.gallery-card[data-key=justicar] .copies').textContent(),'×1');
    await act('choose');await act('sound');
    assert.equal(await page.locator('.deck.chosen').getAttribute('data-deck'),k);
    const art=await page.locator('[data-deck=warrior] .portrait').evaluate(async el=>{
      const image=new Image();
      image.src=getComputedStyle(el).backgroundImage.slice(5,-2);
      await image.decode();
      return image.src;
    });
    assert.ok(art.startsWith('data:image/webp;base64,'));
    await capture('menu');
    await act('rivals');assert.equal(await page.locator('.rival-list button').count(),8);
    await capture('rivals');
    await page.locator('[data-action=set-rival][data-key='+rival+']').click();
    await act('start');await act('speed');await act('confirm');
    assert.match(await page.locator('.self .power').getAttribute('aria-label'),/Armor Up!/);
    // All four Warrior lists share the lobby portrait on both sides of the board.
    const portraits=await page.locator('.fighter .hero .portrait').evaluateAll((els,src)=>
      els.map(el=>getComputedStyle(el).backgroundImage.includes(src)),art);
    assert.deepEqual(portraits,[true,true]);
    if(k==='cthun'){
      const stats=async n=>{
        assert.equal((await page.locator('.self .ritual').innerText()).trim(),n+'/'+n);
        assert.deepEqual(await page.locator(card('cthun')+' .badge-value').allTextContents(),['10',String(n),String(n)]);
      };
      await next();await stats(6);await play('beckoner');await stats(8);
      await next();await play('disciple','.enemy .hero');await stats(10);
      await page.locator('.self .ritual').click();
      assert.deepEqual(await page.locator('dialog .detail .badge-value').allTextContents(),['10','10','10']);
      await act('close');
      for(let i=0;i<7;i++){
        await next();
        if(i<6){
          await page.locator('.self .power').click();
          if(mobile)await page.locator('dialog[open] [data-confirm]').click();
        }
      }
      await play('cthun');
      await page.waitForSelector('.volley .cry-label');
      assert.match(await page.locator('.cry-label').textContent(),/10 hits on 6 targets/);
      assert.equal(await page.locator('.pulse-damage').count(),6);
      await page.waitForTimeout(170);await capture('volley');
      await page.waitForSelector('.volley',{state:'detached'});
      assert.equal(await page.locator('.lower .unit[data-look=cthun] .life').textContent(),'10');
      await act('log');
      assert.equal(await page.locator('.history-entry').first().locator('.history-result').count(),6);
      await capture('log');
    }else if(k==='shtan'){
      await next();await next();await play('acolyte');await next();
      const before=await page.locator('.hand-card').count();
      await play('ichor','.lower .unit[data-look=acolyte]');
      assert.equal(await page.locator('.lower .unit[data-look=ichorSlime]').count(),1);
      assert.equal(await page.locator('.hand-card').count(),before);
      await capture('slime');
    }else{
      await next();await next();await next();await play('elise');await next();
      await play('map');await next();await play('monkey');
      assert.equal(await page.locator('.lower .unit.guard[data-look=monkey]').count(),1);
      const hand=await page.locator('.hand-card').count();
      assert.ok(hand>0);assert.equal(await page.locator('.hand-card .legendary').count(),hand);
      await capture('treasure');
    }
    assert.deepEqual(errors,[]);console.log(tag,'passed');
  }catch(e){await capture('error');console.error(tag,errors);throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const mobile of [false,true]){
      const outcomes=await Promise.allSettled(Object.keys(hands).map(k=>run(browser,k,mobile)));
      const fails=outcomes.filter(t=>t.status==='rejected');
      if(fails.length)throw new AggregateError(fails.map(t=>t.reason),'Warrior deck checks');
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
