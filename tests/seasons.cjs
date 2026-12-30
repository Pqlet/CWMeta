// Standalone HTML with the network disabled, or the same checks against a Pages URL.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;
const eras=['classic','naxx','gvg','brm','tgt','loe','og','gangs','ungoro','kft','kc','kara'];
async function run(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const page=await browser.newPage({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.stack));
  const click=selector=>page.locator(selector).first()[mobile?'tap':'click']();
  const act=key=>click('[data-action='+key+']');
  page.setDefaultTimeout(7500);
  try{
    await page.goto(url,{timeout:60000});
    for(const id of eras){
      await act('seasons');
      assert.equal(await page.locator('.season-list button').count(),eras.length);
      await click('[data-action=select-season][data-key='+id+']');
      await page.waitForURL(u=>u.searchParams.get('meta')===id,{timeout:55000});
      await page.waitForFunction(meta=>typeof CWData!=='undefined'&&CWData.seasonId===meta,id);
      const result=await page.evaluate(()=>{
        const tap=sel=>document.querySelector(sel).click();
        const errors=[],check=(v,why)=>{if(!v)errors.push(why);};
        const chosen=document.querySelector('.variant.chosen').dataset.deck;
        check(chosen===season.feature,'featured deck');
        for(const [key,d] of Object.entries(CWData.decks)){
          tap('[data-hero="'+d.heroClass+'"] .hero-card');
          const item=document.querySelector('[data-deck="'+key+'"]');
          check(item.offsetWidth>0&&item.offsetHeight>0,'hidden variant '+key);
          tap('[data-deck="'+key+'"] .variant-pick');
          check(item.classList.contains('chosen'),'selection '+key);
          tap('[data-deck="'+key+'"] .view-variant');
          const cards=[...document.querySelectorAll('.gallery-card')];
          check(cards.length===new Set(d.list).size,'gallery '+key);
          check(cards.every(b=>getComputedStyle(b.querySelector('.tile')).backgroundImage.startsWith('url')),'art '+key);
          check(document.querySelector('.gallery-meta a').href===deckHistory[key].source,'citation '+key);
          check(document.querySelector('.deck-note').textContent===d.tip,'tip '+key);
          const field=document.querySelector('.field-count');
          check(d.entriesInField?field?.textContent.includes(d.familyName+' · '+d.entriesInField+'/'+season.sample):!field,'tournament figures '+key);
          tap('[data-action=choose]');
        }
        tap('[data-hero="'+CWData.decks[chosen].heroClass+'"] .hero-card');
        tap('[data-deck="'+chosen+'"] .variant-pick');
        check(document.documentElement.scrollWidth<=innerWidth+2,'horizontal overflow');
        for(const card of Object.values(CWData.cards))if(!card.retired)CWArt.tile(card.key);
        return {count:Object.keys(CWData.decks).length,pool:CWData.pools.collectible.length,errors};
      });
      assert.deepEqual(result.errors,[]);
      assert.equal(result.count,({brm:21,loe:21,kara:21,gangs:21,ungoro:21,kft:25})[id]||20);
      await act('pool');
      assert.equal(await page.locator('.gallery-card').count(),result.pool);
      await page.fill('#find-card','Open the Waygate');
      assert.equal(await page.locator('.gallery-card:visible').count(),['ungoro','kft','kc'].includes(id)?1:0);
      const effects=page.locator('#pool-effect');
      if(id==='tgt'){
        await effects.selectOption('effect-unstablePortal');
        assert.equal(await page.locator('.gallery-card').count(),462);
      }else if(id==='kc'){
        for(const [key,n] of [['wanderingMonster',3],['hungryEttin',2]]){
          const expected=await page.evaluate(n=>CWData.pools.minions.filter(c=>c.cost===n).length,n);
          await effects.selectOption('effect-'+key);
          assert.equal(await page.locator('.gallery-card').count(),expected);
        }
        await effects.selectOption('effect-deckOfWonders');
        assert.equal(await page.locator('.gallery-card').count(),317);
      }else if(id==='kft'){
        await effects.selectOption('effect-stonehillDefender');
        await page.locator('#pool-hero').selectOption('paladin');
        assert.equal(await page.locator('.gallery-card').count(),45);
        assert.equal(await page.locator('.gallery-card[data-key=righteousProtector] .pool-class').textContent(),'Paladin · 4×');
        await effects.selectOption('effect-primordialGlyph');
        await page.locator('#pool-hero').selectOption('mage');
        assert.equal(await page.locator('.gallery-card[data-key=openTheWaygate]').count(),0);
        await effects.selectOption('ironforge');
        assert.equal(await page.locator('.gallery-card').count(),111);
        await page.fill('#find-card','Arfus');
        await click('.gallery-card[data-key=arfus]');
        await page.locator('dialog .detail [data-art=arfus]').waitFor();
        await click('[data-action=list][data-restore=yes]');
        assert.equal(await page.locator('#find-card').inputValue(),'Arfus');
      }
      await click('dialog .close');
      await page.evaluate(()=>{
        const create=CWRules.create;
        CWRules.create=(me,other)=>window.matchForTest=create(me,other,1531,0);
      });
      await act('start');
      assert.equal(await page.locator('.opening-rival').count(),1);
      await act('confirm');
      await page.locator('.end-turn:not(:disabled)').waitFor();
      if(id==='ungoro'){
        const card='.hand-card[data-key=openTheWaygate]';
        await click(card);
        if(mobile)await click('[data-confirm=yes]');
        await page.locator('.quest-progress').waitFor();
        assert.equal(await page.locator('.quest-progress').first().textContent().then(s=>s.trim()),'0/6');
      }
      await act('end');
      await page.waitForFunction(()=>window.matchForTest.turn>=3,null,{timeout:30000});
      assert.deepEqual(errors,[]);
      console.log(viewport.width,id,result.count,'decks',result.pool,'cards, bot returned turn');
      await act('leave');await act('menu');
    }
    await page.reload({timeout:55000});
    assert.equal(await page.locator('.meta-plaque time').textContent(),'October 2016');
  }catch(e){console.error(errors);throw e;}finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{await Promise.all([run(browser,false),run(browser,true)]);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
