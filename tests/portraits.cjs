// Check the standalone build or pass a Pages URL. Use fresh isolated browser storage.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('CWMeta.html')).href;
const out=process.env.CW_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
async function check(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
    offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const tap=sel=>page.locator(sel).first()[mobile?'tap':'click']();
  const act=name=>tap('[data-action='+name+']');
  const skin=sel=>page.locator(sel+' .portrait').first().getAttribute('data-portrait');
  const pick=id=>tap('[data-action=set-portrait][data-skin='+id+']');
  const checkSquare=async selector=>{
    const artwork=await page.locator(selector+' .portrait').evaluate(async el=>{
      const img=new Image();
      img.src=getComputedStyle(el).backgroundImage.slice(5,-2);
      await img.decode();
      return img.naturalWidth===img.naturalHeight&&img.naturalWidth>=1024;
    });
    assert.ok(artwork);
  };
  const shoot=async name=>{
    if(!out)return;
    if(!mobile)await page.mouse.move(5,5);
    await page.screenshot({path:path.join(out,'portrait-'+name+'-'+page.viewportSize().width+'.jpg'),quality:94});
  };
  try{
    await page.goto(url,{timeout:55000});
    await act('sound');
    const card='[data-hero=warrior]';
    assert.deepEqual(await page.locator('.hero-card').evaluateAll(nodes=>nodes.map(el=>el.dataset.key)),["warrior","shaman","druid","hunter","mage","rogue","warlock","paladin"]);
    assert.equal(await page.locator('.meta-plaque time').textContent(),'October 2016');
    assert.equal(await page.locator('.meta-plaque span').textContent(),'Karazhan');
    assert.equal(await page.locator('[data-deck=warrior]').count(),0);
    assert.equal(await skin(card),'classic');
    const sizes=mobile?[[320,568],[520,320],[568,320],[561,586],[540,760],[320,640],[360,740],[390,844]]:
      [[761,880],[844,390],[850,586],[1020,640],[850,680],[1000,700],[1366,768]];
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      assert.ok(await page.locator('.portrait-link .portrait').isVisible());
      await shoot('menu');
      const fit=await page.evaluate(()=>{
        const nav=document.querySelector('nav').getBoundingClientRect();
        const brand=document.querySelector('.brand').getBoundingClientRect();
        return nav.left>=brand.right-1&&nav.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
      });
      assert.ok(fit,'Header at '+width);
      const menuFits=await page.locator('.meta-plaque,.hero-card,.variant-pick:visible,.setup button').evaluateAll(nodes=>
        nodes.length===18&&nodes.every(el=>{
          const box=el.getBoundingClientRect();
          return box.width>0&&box.height>0&&box.top>=0&&box.bottom<=innerHeight+1;
        }));
      assert.ok(menuFits,'Menu at '+width+'x'+height);
      assert.ok(await page.locator('.variant:visible .variant-text').evaluateAll(nodes=>
        nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Deck labels at '+width+'x'+height);
      if(height<640)continue;
      await act('portraits');await shoot('picker');
      const fits=await page.locator('.portrait-option,.portrait-classes button').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1));
      assert.ok(fits,'Portrait labels at '+width);
      assert.deepEqual(await page.locator('.portrait-option').evaluateAll(nodes=>nodes.map(el=>el.dataset.skin)),
        ['classic','swim','watermelon','lion','leather','banya']);
      assert.equal(await page.locator('[data-skin=classic] .portrait-name').textContent(),'Classic');
      assert.equal(await page.locator('dialog.portraits').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
      await act('close');
    }
    await tap('[data-action=pick][data-key=soggoth]');
    for(const hero of ['shaman','druid','hunter']){
      await tap('[data-action=pick][data-key='+hero+']');
      assert.equal(await page.locator('#warrior-lists').isVisible(),false);
      assert.equal(await page.locator('.deck.chosen').getAttribute('data-deck'),hero);
      assert.equal(await page.locator(card+' .hero-card').getAttribute('aria-expanded'),'false');
    }
    await shoot('hunter-only');
    await tap(card+' .hero-card');
    assert.equal(await page.locator('.variant:visible').count(),6);
    assert.equal(await page.locator('.variant.chosen').getAttribute('data-deck'),'soggoth');
    assert.equal(await page.locator(card+' .tagline').textContent(),'Soggoth');
    await tap(card+' .inspect');
    assert.equal(await page.locator('.archive-tabs [aria-pressed=true]').getAttribute('data-key'),'soggoth');
    await act('close');
    await act('portraits');await pick('swim');
    assert.equal(await skin(card),'swim');
    assert.equal(await skin('.portrait-link'),'swim');
    assert.equal(await page.locator('.deck.chosen').getAttribute('data-deck'),'soggoth');
    await checkSquare(card);
    await act('portraits');
    await tap('[data-action=portrait-class][data-key=preview]');
    assert.equal(await page.locator('[data-action=set-portrait]').count(),0);

    assert.equal(await skin('[data-class=unassigned]'),'bandages');
    await shoot('preview');
    await tap('[data-action=portrait-class][data-key=warlock]');
    await checkSquare('[data-skin=classic]');
    await checkSquare('[data-skin=shaved]');
    await shoot('warlock');
    await pick('shaved');
    assert.equal(await skin('[data-hero=warlock]'),'shaved');
    await checkSquare('[data-hero=mage]');
    await act('portraits');
    await tap('[data-action=portrait-class][data-key=warrior]');
    await pick('watermelon');
    assert.equal(await skin(card),'watermelon');
    assert.equal(await skin('.portrait-link'),'watermelon');
    const strip=await page.locator(card+' .portrait').evaluate(async el=>{
      const img=new Image();
      img.src=getComputedStyle(el).backgroundImage.slice(5,-2);
      await img.decode();
      return img.naturalWidth===3*img.naturalHeight&&img.naturalHeight>=500;
    });
    assert.ok(strip);
    for(const [k,id] of [['shaman','tempest'],['druid','oak'],['hunter','snow'],['hunter','cowboy']]){
      await act('portraits');
      await tap('[data-action=portrait-class][data-key='+k+']');
      assert.equal(await page.locator('.portrait-option').count(),k==='hunter'?3:2);
      await pick(id);
      assert.equal(await skin('[data-hero='+k+']'),id);
    }
    await checkSquare('[data-hero=hunter]');
    await page.reload({timeout:55000});await act('sound');await shoot('saved');
    for(const [k,id] of [['shaman','tempest'],['druid','oak'],['hunter','cowboy']]){
      assert.equal(await skin('[data-hero='+k+']'),id);
    }
    assert.equal(await skin(card),'watermelon');
    await act('portraits');
    assert.equal(await page.locator('.portrait-option[aria-pressed=true]').getAttribute('data-skin'),'watermelon');
    await shoot('chosen');await act('close');
    await tap('[data-action=pick][data-key=cthun]');
    await act('rivals');await tap('[data-action=set-rival][data-key=warrior]');
    await act('start');
    assert.equal(await skin('.rival-medal'),'watermelon');
    await act('confirm');
    assert.equal(await skin('.self .hero'),'watermelon');
    assert.equal(await skin('.enemy .hero'),'watermelon');
    assert.equal(await page.locator('.enemy .who strong').textContent(),'Garrosh Hellscream');
    await shoot('game');
    await act('leave');await act('menu');
    for(const id of ['leather','banya']){
      await act('portraits');await pick(id);
      await checkSquare(card);
      assert.equal(await skin('.portrait-link'),id);
      await page.reload({timeout:55000});await act('sound');
      assert.equal(await skin(card),id);
      await tap('[data-action=pick][data-key=cthun]');
      await act('rivals');await tap('[data-action=set-rival][data-key=warrior]');
      await act('start');
      assert.equal(await skin('.rival-medal'),id);
      await act('confirm');
      for(const side of ['.self','.enemy'])assert.equal(await skin(side+' .hero'),id);
      await shoot(id+'-game');
      await act('leave');await act('menu');
    }
    await act('portraits');await pick('lion');
    assert.equal(await skin(card),'lion');
    await act('portraits');await pick('classic');
    assert.equal(await skin(card),'classic');
    assert.equal(await skin('[data-hero=druid]'),'oak');
    const direct=new URL(url);direct.searchParams.set('portraits','warrior');
    await page.goto(direct.href,{timeout:55000});
    assert.ok(await page.locator('dialog.portraits[open]').isVisible());
    assert.equal(await page.locator('.portrait-classes button[aria-pressed=true]').getAttribute('data-key'),'warrior');
    await act('close');
    direct.searchParams.set('portraits','hunter');
    await page.goto(direct.href,{timeout:55000});
    assert.equal(await page.locator('.portrait-option[aria-pressed=true]').getAttribute('data-skin'),'cowboy');
    await shoot('hunter-choice');await act('close');
    await tap('[data-action=pick][data-key=hunter]');
    await act('rivals');await tap('[data-action=set-rival][data-key=hunter]');
    await act('start');
    assert.equal(await skin('.rival-medal'),'cowboy');
    await act('confirm');
    assert.equal(await skin('.self .hero'),'cowboy');
    assert.equal(await skin('.enemy .hero'),'cowboy');
    assert.equal(await page.locator('.hero .cowboy-portrait.still-portrait').count(),2);
    await shoot('hunter-game');
    direct.searchParams.set('portraits','preview');
    await page.goto(direct.href,{timeout:55000});
    assert.equal(await skin('[data-hero=warlock]'),'shaved');
    assert.equal(await page.locator('.deck').count(),21);
    await act('close');
    assert.equal(await skin(card),'classic');
    // Priest first appears outside the default roster. Its former sheet also
    // contains choice cards and power icons, so check the standalone image.
    const priest=new URL(url);
    priest.searchParams.set('meta','kft');
    priest.searchParams.set('portraits','priest');
    await page.goto(priest.href,{timeout:55000});
    const portrait='.oil-heroes-priest[data-art=hero-priest-classic]';
    assert.equal(await page.locator('.hero-card').count(),9);
    assert.ok(await page.locator('.portrait-option '+portrait).isVisible());
    await checkSquare('.portrait-option');
    await shoot('priest');
    await pick('classic');
    await tap('[data-hero=priest] .hero-card');
    assert.ok(await page.locator('.portrait-link '+portrait).isVisible());
    await shoot('nine');
    await act('rivals');await tap('[data-action=set-rival][data-key=warrior]');
    await act('start');await act('confirm');
    assert.ok(await page.locator('.self .hero '+portrait).isVisible());
    assert.equal(await skin('.enemy .hero'),'classic');
    await shoot('priest-game');
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}}));
    await page.goto(url,{timeout:55000});
    await act('portraits');await pick('swim');assert.equal(await skin(card),'swim');
    assert.deepEqual(errors,[]);
    console.log(mobile?'Phone':'Desktop','all classes, choices, reload, storage fallback and match passed');
  }catch(e){await shoot('error');console.error(errors);throw e;}
  finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
