// Browser verification of the pool catalog and the multi-stage Raven Idol turn.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const url=process.argv[2]||pathToFileURL(path.resolve('CWMeta.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const listings={maelstrom:55,silvermoon:74,ironforge:90,firelands:61,moonglade:55,monkey:89,spells:27,minions:329};
async function visit(browser,mobile){
  const view=mobile?{width:390,height:844}:{width:1400,height:910};
  const ctx=await browser.newContext({viewport:view,hasTouch:mobile,isMobile:mobile,offline:url.startsWith('file:')});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(7500);p.on('pageerror',err=>errors.push(err.message));
  const tag=mobile?'phone':'desk',click=s=>p.locator(s).first().click();
  const act=(name,key)=>click('[data-action='+name+']'+(key?'[data-key='+key+']':''));
  const shot=async n=>{if(shots){await p.mouse.move(2,2);await p.waitForTimeout(140);await p.screenshot({path:path.join(shots,tag+'-'+n+'.jpg'),quality:93});}};
  const {gesture}=await pointer(p,mobile,async()=>{});
  try{
    await p.goto(url,{timeout:55000});await act('sound');
    await shot('menu');await click('.pool-link');
    const seen=new Set(),overflow=[];
    for(const [id,n] of Object.entries(listings)){
      await click('.pool-tabs [data-key='+id+']');
      const cards=p.locator('.gallery-card');
      assert.equal(await cards.count(),n);
      assert.equal(await p.locator('.pool-tabs [aria-pressed=true]').getAttribute('data-key'),id);
      await shot(id);
      const issues=await cards.evaluateAll(els=>{
        for(const e of els)e.style.contentVisibility='visible';
        return els.map(e=>{
          const title=e.querySelector('strong'),text=e.querySelector('.effect'),art=e.querySelector('.tile');
          const printed=CWData.cards[e.dataset.key].text;
          if(text.textContent!==printed||!e.getAttribute('aria-label').endsWith(printed))
            throw Error('Pool description mismatch for '+e.dataset.key);
          const r=document.createRange();r.selectNodeContents(text);
          return [e.dataset.key,getComputedStyle(art).backgroundImage.startsWith('url('),
            Math.max(0,title.scrollHeight-title.clientHeight,title.scrollWidth-title.clientWidth),
            Math.ceil(r.getBoundingClientRect().height-text.clientHeight)];
        });
      });
      for(const [k,art,name,body] of issues){
        seen.add(k);assert.ok(art,k);if(name>1||body>1)overflow.push([k,name,body]);
      }
      assert.equal(await p.locator('dialog').evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
    }
    assert.equal(seen.size,497);assert.deepEqual(overflow,[]);
    await p.fill('#find-card','EX1_014');
    assert.equal(await p.locator('.gallery-card:visible').count(),1);
    await click('.gallery-card:visible');assert.equal(await p.locator('#modal-heading').innerText(),'King Mukla');
    await act('close');assert.equal(await p.locator('#find-card').inputValue(),'EX1_014');
    await act('close');
    await act('pick','druid');await act('rivals');await act('set-rival','warrior');await act('start');
    await p.evaluate(()=>{
      const swap=CWRules.exchange;
      CWRules.exchange=(g,...args)=>{
        CWRules.exchange=swap;
        const done=swap(g,...args),hero=g.players[0];
        g.active=0;hero.hp=17;hero.mana=hero.maxMana=10;
        hero.hand=['idol','markOfNature','nozdormu'].map(key=>({key,id:g.nextId++,free:key==='nozdormu'}));
        // Reproducible first Discover, without changing the engine or the pool.
        const items=CWData.pools.idol.spell;
        const desired=items.findIndex(c=>c.key==='moongladePortal');
        for(let seed=0;seed<10000;seed++){
          if(Math.floor(((Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*items.length)===desired){g.seed=seed;break;}
        }
        return done;
      };
    });
    await act('confirm');
    await click('.hand-card[data-key=idol]');await act('branch','spell');
    await p.waitForSelector('dialog.choices .offers button');await shot('discover');
    assert.equal(await p.locator('.offers button').count(),3);
    await click('.offers button:has-text("Moonglade Portal")');
    await gesture('.hand-card[data-key=moongladePortal]','.self .hero');
    assert.equal(await p.locator('.self .health').textContent(),'23');
    assert.equal(await p.locator('.lower .unit').count(),1);
    assert.ok(await p.locator('.lower .unit').evaluate(el=>CWData.pools.portals[6].some(c=>c.key===el.dataset.look)));
    await shot('portal');
    await click('.hand-card[data-key=markOfNature]');await act('branch','guard');
    await click('.lower .unit.target');
    assert.equal(await p.locator('.lower .unit.guard').count(),1);
    await shot('buff');
    // Advance a local virtual clock to check that the new legendary passes
    // the turn at the limit without waiting for a real turn to expire.
    await p.clock.install();
    await gesture('.hand-card[data-key=nozdormu]','.lower');
    assert.equal(await p.locator('.turn-limit').textContent(),'15s');
    const before=await p.locator('.turn-count').textContent();
    await p.clock.fastForward(15300);
    assert.notEqual(await p.locator('.turn-count').textContent(),before);
    assert.deepEqual(errors,[]);
    console.log(tag,'497 pool cards, Portal + buff OK. Overflow:',JSON.stringify(overflow.slice(0,20)),'total',overflow.length);
  }catch(e){await shot('error');console.log(tag,errors.slice(0,3));throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const results=await Promise.allSettled([visit(browser,false),visit(browser,true)]);
    for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
