// Run against the standalone download or the Pages URL in fresh, isolated profiles.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('CWMeta.html')).href;
const out=process.env.CW_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
const groups={"warrior":["shtan","soggoth","cthun","nzoth","dragon"],"shaman":["shaman","kara8967"],"druid":["druid","token","yogg"],"hunter":["hunter","face","kara8904"],"mage":["freeze","tempo","kara8906"],"rogue":["rogue","kara8993"],"warlock":["warlock"],"paladin":["paladin"]};
const powers={warrior:'Armor Up!',shaman:'Totemic Call',druid:'Shapeshift',hunter:'Steady Shot',mage:'Fireblast',
  rogue:'Dagger Mastery',warlock:'Life Tap',paladin:'Reinforce'};
async function run(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const page=await browser.newPage({viewport,offline:url.startsWith('file:'),isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(9500);
  const tap=sel=>page.locator(sel)[mobile?'tap':'click']();
  const act=key=>tap('[data-action='+key+']');
  const shot=async label=>{if(out)await page.screenshot({path:path.join(out,'roster-'+label+'-'+viewport.width+'.jpg'),quality:90});};
  try{
    await page.goto(url,{timeout:55000});
    await act('sound');
    await page.evaluate(()=>{
      // Test a power on a fixed first turn. Keep the actual deck, draws and app handlers.
      const create=CWRules.create,exchange=CWRules.exchange;
      CWRules.create=(me,other)=>window.matchForTest=create(me,other,1531,0);
      CWRules.exchange=(g,swaps)=>{exchange(g,swaps);g.players[0].mana=g.players[0].maxMana=2;};
    });
    let count=0,layout;
    for(const [h,lists] of Object.entries(groups)){
      const hero='[data-hero='+h+']';
      await tap(hero+' .hero-card');
      const variants=page.locator('.variant:visible');
      assert.deepEqual(await variants.evaluateAll(nodes=>nodes.map(el=>el.dataset.deck)),lists);
      const bounds=await page.evaluate(()=>['.decks','.deck-picker','.setup'].map(sel=>{
        const {x,y,width,height}=document.querySelector(sel).getBoundingClientRect();
        return [x,y,width,height];
      }));
      layout??=bounds;
      assert.deepEqual(bounds,layout,h+' moved the menu');
      assert.equal(await page.locator('.class-lists:not([inert])').count(),1);
      assert.equal(await page.locator('.check').evaluateAll(nodes=>nodes.filter(el=>{
        const style=getComputedStyle(el);
        return style.visibility==='visible'&&Number(style.opacity)>0;
      }).length),2,'One hero and one deck should be checked');
      assert.equal(await page.locator(hero+' .hero-card').getAttribute('aria-expanded'),'true');
      assert.ok(await variants.evaluateAll(nodes=>nodes.every(el=>
        getComputedStyle(el.querySelector('.tile')).backgroundImage.startsWith('url') &&
        el.querySelector('.variant-text').scrollWidth<=el.querySelector('.variant-text').clientWidth+1)));
      assert.equal(await page.locator('.hero-choice.chosen').getAttribute('data-hero'),h);
      await shot(h);
      for(const k of lists){
        await tap('[data-deck='+k+'] .variant-pick');
        assert.equal(await page.locator('.deck.chosen').getAttribute('data-deck'),k);
        await tap(hero+' .inspect');
        assert.equal(await page.locator('.archive-tabs [aria-pressed=true]').getAttribute('data-key'),k);
        assert.equal(await page.locator('.gallery-info b').textContent(),'30 cards');
        await act('choose');
        await act('start');
        const deck=await page.evaluate(()=>{
          const me=window.matchForTest.players[0];
          return [me.k,me.heroClass,me.hand.length+me.deck.length];
        });
        assert.deepEqual(deck,[k,h,30]);
        await act('confirm');
        assert.equal(await page.locator('.self .p-text strong').textContent(),powers[h]);
        await tap('.self .power');
        assert.equal(await page.locator('dialog[open]').count(),0);
        if(h==='mage')await tap('.enemy .hero');
        await page.locator('.self .power.used').waitFor();
        const state=await page.evaluate(()=>{
          const [p,q]=window.matchForTest.players;
          return [p.powerUsed,p.mana,p.hp,q.hp,p.board.length,p.gear?.key||'',p.armor];
        });
        assert.deepEqual(state,[true,0,h==='warlock'?28:30,h==='mage'?29:h==='hunter'?28:30,
          ['paladin','shaman'].includes(h)?1:0,h==='rogue'?'dagger':'',h==='warrior'?2:h==='druid'?1:0]);
        await shot('board-'+k);
        await act('leave');await act('menu');
        assert.equal(await page.locator('.deck.chosen').getAttribute('data-deck'),k);
        count++;
      }
    }
    assert.equal(count,20);
    assert.deepEqual(errors,[]);
    console.log(viewport.width, count, 'decks, 8 classes, selected lists, start, hero powers and return to menu');
  }catch(error){console.error(errors);await shot('failed');throw error;}
  finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await run(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
