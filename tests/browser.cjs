// Optional end-to-end check. Requires Playwright and local Chrome.
// Run node tests/browser.cjs [remote-url] from the repository root.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const remote=process.argv[2];
const url=remote || pathToFileURL(resolve('docs/index.html')).href;
const offline=url.startsWith('file:');
const images=process.env.CW_SHOTS;
if(images) fs.mkdirSync(images,{recursive:true});
async function play(browser,k,opp,width,height){
 const ctx=await browser.newContext({offline,viewport:{width,height},hasTouch:width<761});
 const pg=await ctx.newPage();
 pg.setDefaultTimeout(4500);
 const errors=[];
 pg.on('pageerror',e=>errors.push(e.message));
 pg.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
 const click=sel=>pg.locator(sel).first().click();
 const move=()=>pg.mouse.move(4,4);
 const available=async sel=>(await pg.locator(sel).count())>0;
 const action=act=>click('[data-action="'+act+'"]');
 const shot=async n=>{if(images){await move();await pg.waitForTimeout(300);await pg.screenshot({path:images+'/'+k+'-'+n+'.jpg',quality:90});}};
 try {
  await pg.goto(url,{waitUntil:'load',timeout:30000});
  await action('sound');
  const hero=await pg.evaluate(key=>CWData.decks[key].heroClass,k);
  await click('.hero-card[data-key="'+hero+'"]');
  if(hero!==k)await click('.variant-pick[data-key="'+k+'"]');
  await click('[data-action="list"][data-key="'+k+'"]');
  assert.equal(await pg.locator('.list-grid button').count(),({"shaman":17,"druid":18,"hunter":18,"shtan":19,"soggoth":20,"cthun":20,"freeze":18,"tempo":17,"rogue":18,"warlock":16,"nzoth":21,"paladin":20,"dragon":20,"token":19,"face":17,"yogg":19})[k]);
  await click('.list-grid button');
  await click('dialog [data-action="list"]');await action('choose');
  await action('rivals');await require('./select-hero.cjs')(pg,opp);
  await action('start');await action('swap');await shot('start');
  const opponent=await pg.locator('.opening-rival').innerText();
  assert.equal(await pg.locator('[data-action="confirm"]').innerText(),'Swap 1');
  await action('speed');await action('confirm');
  let i=0,steps=0,attacks=0,turns=0,upgrade=false,shown=false;
  while(++i<=360) {
    await pg.waitForSelector('dialog.outcome[open],dialog[open] [data-action=take],.end-turn:not([disabled])',{timeout:14000});
    if(await available('.outcome[open]')) break;
    // Discover and Tracking open after the spell animation has finished.
    if(await available('dialog[open] [data-action=take]')){await action('take');continue;}
    if(!steps){await action('remaining');await action('close');await action('log');await action('close');}
    if(!shown && (await pg.locator('.unit').count())>=3){
      shown=true;await shot('board');
    }
    // The battle container stays mounted to preserve hand scrolling. The field is redrawn.
    let before=await pg.locator('.field').elementHandle();
    let command=await pg.evaluate(()=>{
      if(document.querySelector('.playable[data-key=justicar]'))return '.playable[data-key=justicar]';
      if(document.querySelector('.self .hero.ready'))return '.self .hero.ready';
      if(document.querySelector('.lower .unit.ready'))return '.lower .unit.ready';
      const playable=[...document.querySelectorAll('.playable')].sort((a,b)=>Number(b.dataset.price)-Number(a.dataset.price));
      if(playable.length)return '.playable[data-id="'+playable[0].dataset.id+'"]';
      if(document.querySelector('.self .power.ready'))return '.self .power.ready';
      return '.end-turn';
    });
    if(command==='.end-turn') turns++;
    if(command.includes('justicar'))upgrade=true;
    if(command.includes('unit')||command.includes('hero'))attacks++;
    await click(command);
    if(await available('dialog[open] [data-confirm]')) await click('dialog[open] [data-confirm]');
    if(await available('dialog[open] [data-action=branch]'))await action('branch');
    if(await available('.target')){
      await before.dispose();before=await pg.locator('.field').elementHandle();
      await click((await available('.hero.target'))?'.hero.target':'.unit.target');
    }
    await pg.waitForFunction(el=>!el.isConnected,before,{timeout:3500});
    await before.dispose();steps++;
  }
  assert.ok(i<360);
  assert.ok(turns>1);
  assert.equal(errors.length,0,errors.join(', '));
  console.log({k,opp,width,turns,steps,attacks,upgrade,result:await pg.locator('dialog h2').textContent(),errors});
  assert.ok(await pg.locator('dialog.outcome').getByRole('button',{name:'Main menu',exact:true}).isVisible());
  await shot('end');
  const outcome=await pg.locator('dialog h2').textContent();
  await click('dialog.outcome [data-action=log]');
  assert.ok(await available('.history-kill'));
  assert.ok((await pg.locator('.history-entry').first().locator('.history-hp').allTextContents()).includes('0 health'));
  await shot('history');
  await action('close');
  assert.equal(await pg.locator('.outcome h2').textContent(),outcome);
  await action('rematch');
  await pg.waitForSelector('.opening-card');
  assert.equal(await pg.locator('.opening-rival').innerText(),opponent);
  await action('leave');await action('menu');
  assert.equal(await pg.locator('.deck').count(),16);
 } catch(e) {console.error(k,'page errors',errors);await shot('error');throw e;}
 finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const matches=[['shtan','shaman',1366,768],['druid','soggoth',1440,900],
      ['shaman','hunter',390,844],['hunter','druid',1280,720]];
    const warriors=[['shtan','soggoth',1366,768],['soggoth','cthun',390,844],['cthun','shtan',1280,720]];
    const october=[['freeze','rogue',1366,768],['tempo','paladin',390,844],['warlock','nzoth',1280,720],
      ['dragon','token',1440,900],['face','shtan',390,844],['yogg','token',1366,768]];
    const selected=process.env.CW_OCTOBER?october:process.env.CW_WARRIORS?warriors:matches;
    const results=await Promise.allSettled(selected.map(args=>play(browser,...args)));
    const fails=results.filter(s=>s.status==='rejected');
    if(fails.length) throw new AggregateError(fails.map(s=>s.reason),'failed browser tests');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
