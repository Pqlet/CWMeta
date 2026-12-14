// Real, seeded hands. Never inspect a hidden card to verify its count.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('docs/index.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

async function run(browser,seed,rival,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  const tag=rival+'-'+seed+'-'+(mobile?'touch':'desktop');
  const get=sel=>page.locator('.enemy '+sel);
  const act=key=>page.locator('[data-action='+key+']').first().click();
  const next=async()=>{await act('end');await page.waitForSelector('.end-turn:not([disabled])');};
  async function check(hand,deck,used){
    assert.equal(await get('.hand-count').innerText(),String(hand));
    assert.equal(await get('.deck-count').innerText(),String(deck));
    assert.equal(await get('.backs i').count(),hand);
    assert.equal(await get('.power-status').isVisible(),true);
    assert.equal((await get('.power-status').innerText()).split(/\s/)[0],used?'Used':'Unused');
    assert.equal(await get('.power.used').count(),Number(used));
    assert.equal(await get('.enemy-cards [data-key]').count(),0);
  }
  async function layout(stage){
    const sizes=mobile?[[320,640],[390,844],[525,750],[760,920]]:[[761,980],[960,660],[1100,800],[1280,1024],[1366,768]];
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const issues=await page.locator('.enemy').evaluate(el=>{
        const labels=['.hand-count','.deck-count','.power-status'];
        const nodes=[...labels,'.hero','.power-medal','.mana','.gear','.who','.traps'];
        const entries=nodes.map(k=>[k,el.querySelector(k)?.getBoundingClientRect()]).filter(([,b])=>b?.width);
        const issues=[];
        const hero=el.querySelector('.hero').getBoundingClientRect();
        if(Math.abs(hero.left+hero.width/2-innerWidth/2)>1)issues.push('hero shifted');
        for(const sel of labels){
          const rect=el.querySelector(sel).getBoundingClientRect();
          if(!rect.width||rect.left<0||rect.right>innerWidth)issues.push(sel+' clipped');
          for(const [k,b] of entries){
            if(k!==sel&&Math.min(rect.right,b.right)>Math.max(rect.left,b.left)+1 &&
              Math.min(rect.bottom,b.bottom)>Math.max(rect.top,b.top)+1)issues.push(sel+' overlaps '+k);
          }
        }
        return issues;
      });
      if(shots && (issues.length||[320,390,761,1366].includes(width)))await page.screenshot({path:path.join(shots,tag+'-'+stage+'-'+width+'.jpg'),quality:90});
      assert.deepEqual(issues,[],tag+' '+stage+' '+width+' '+issues.join(', '));
    }
    await page.setViewportSize(viewport);
  }
  try{
    await page.addInitScript(s=>{Math.random=()=>s/4294967296;},seed);
    await page.goto(url,{timeout:35000});
    if(seed!==1||rival!=='warrior')await require('./replay-opponent.cjs')(page);
    await act('sound');await act('rivals');await page.locator('[data-action=set-rival][data-key='+rival+']').click();
    await act('start');await act('speed');await act('confirm');
    await check(5,26,false);
    if(seed===1&&rival==='warrior'){
      await layout('start');
      await next();await check(4,25,false);
      await next();await check(5,24,true);
      assert.match(await get('.power').getAttribute('aria-label'),/Used last turn/);
      await layout('used');
      await get('.power').click();assert.match(await page.locator('#notice').textContent(),/Used last turn/);
      await get('.enemy-cards').click();assert.match(await page.locator('#notice').textContent(),/5 in hand.*24 in deck/);
      await next();await check(5,23,false);
      assert.match(await get('.power').getAttribute('aria-label'),/Unused last turn/);
    }else if(rival==='hunter'){
      for(let i=0;i<3;i++)await next();
      await check(4,23,false);
      assert.equal(await get('.traps button').count(),2);
      await layout('secrets');
    }else{
      for(let i=0;i<4;i++)await next();
      await check(10,17,false);
      await layout('full');
    }
    assert.deepEqual(errors,[]);
    console.log(tag,'passed');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const results=await Promise.allSettled([[1,'warrior'],[1,'hunter'],[10,'warrior']].flatMap(([seed,k])=>[true,false].map(t=>run(browser,seed,k,t))));
    const errors=results.filter(t=>t.status==='rejected');
    if(errors.length)throw new AggregateError(errors.map(t=>t.reason),'Opponent display checks');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
