// The opponent revealed before a swap must match the one on the board.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('CWMeta.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

async function check(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,offline:url.startsWith('file:')});
  const page=await ctx.newPage(),issues=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>issues.push(e.message));
  const act=(action,key)=>page.locator('[data-action='+action+']'+(key?'[data-key='+key+']':'')).first().click();
  const faces={"warrior":"Garrosh Hellscream","shaman":"Thrall","druid":"Malfurion Stormrage","hunter":"Rexxar","mage":"Jaina Proudmoore","rogue":"Valeera Sanguinar","warlock":"Gul'dan","paladin":"Uther Lightbringer"};
  const sizes=mobile?[[390,844],[320,568],[360,640],[412,720],[568,320],[667,375]]:[[1366,768],[1024,600],[1280,720],[844,390],[1920,1080]];
  try{
    await page.goto(url,{timeout:55000});
    await act('sound');
    const {decks,classes}=await page.evaluate(()=>({decks:CWData.decks,classes:CWData.classes}));
    await page.evaluate(()=>{
      const create=CWRules.create;
      CWRules.create=(me,other,...args)=>{
        window.testGame=create(me,other,...args);
        return window.testGame;
      };
    });
    // Cover all combinations of a hero roll and a separate deck roll.
    const rolls=await page.evaluate(()=>{
      const sample=[];
      const click=k=>document.querySelector('[data-action='+k+']').click();
      const original=Math.random;
      try{
        for(const [i,lists] of Object.values(CWData.byHero).entries())for(let j=0;j<lists.length;j++){
          const rolls=[(i+.5)/8,(j+.5)/lists.length];
          Math.random=()=>rolls.shift()??0.3;
          click('start');sample.push(window.testGame.players[1].k);click('leave');click('menu');
        }
      }finally{Math.random=original;}
      return sample;
    });
    assert.deepEqual(rolls,["shtan","soggoth","cthun","nzoth","dragon","shaman","druid","token","yogg","hunter","face","freeze","tempo","rogue","warlock","paladin"]);
    const hands=new Set();
    for(const [i,key] of ['random',...Object.keys(decks)].entries()){
      // Alternate first and second player, including the default random rival.
      await page.evaluate(n=>{Math.random=()=>n;},i%2 ? 1/4294967296 : 0.42);
      if(i){
        await act('rivals');
        const options=await page.locator('.rival-list button').allTextContents();
        assert.deepEqual(options.map(s=>s.trim()),['Random opponent',...Object.values(faces)]);
        await require('./select-hero.cjs')(page,key);
        assert.equal(await page.locator('.opponent strong').textContent(),faces[decks[key].heroClass]);
      }
      await act('start');
      const rival=page.locator('.opening-rival');
      const selected=await page.evaluate(()=>window.testGame.players[1].k);
      if(key!=='random')assert.equal(selected,key);
      const deck=decks[selected],name=faces[deck.heroClass];
      assert.equal(await rival.locator('.rival-identity>span').count(),0);
      assert.ok(!(await rival.innerText()).includes(deck.name));
      assert.equal(await rival.locator('strong').textContent(),faces[deck.heroClass]);
      assert.equal(await rival.locator('small').textContent(),'Opponent · '+classes[deck.heroClass].tab);
      const portrait=await rival.locator('.portrait').evaluate(el=>el.outerHTML);
      assert.ok(await rival.locator('.portrait').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
      hands.add(await page.locator('.opening-card').count());
      if(i<2){
        for(const [width,height] of sizes){
          await page.setViewportSize({width,height});
          const outside=await page.evaluate(()=>{
            const selectors=['.opening-rival','.rival-medal','.rival-identity','.opening-card','[data-action=confirm]'];
            return [...document.querySelectorAll(selectors.join(','))].filter(el=>{
              const r=el.getBoundingClientRect();
              return !r.width||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1;
            }).map(el=>el.className);
          });
          if(outside.length)issues.push([name,width,height,outside]);
          if(shots)await page.screenshot({path:path.join(shots,key+'-'+width+'.jpg'),quality:93});
        }
        await page.setViewportSize(viewport);
      }
      await act('swap');
      assert.equal(await page.locator('[data-action=confirm]').textContent(),'Swap 1');
      assert.equal(await rival.locator('strong').textContent(),faces[deck.heroClass]);
      await act('confirm');
      assert.equal(await page.locator('.enemy .who strong').textContent(),name);
      assert.equal(await page.locator('.enemy .hero .portrait').evaluate(el=>el.outerHTML),portrait);
      const label=await page.locator('.enemy .hero').getAttribute('aria-label');
      assert.ok(label.includes(name)&&!label.includes(deck.name));
      assert.equal(await page.locator('.enemy .ritual').count(),0);
      assert.equal(await page.locator('.self .who strong').textContent(),decks.shtan.name);
      await act('leave');await act('menu');
    }
    // End the first game by fatigue. Force opposite ends of the draw range
    // so reusing the previous opponent cannot pass by coincidence.
    await act('pick','mage');await act('pick','tempo');
    for(const [setting,nextDeck] of [['random','paladin'],['warrior','dragon']]){
      await act('rivals');await act('set-rival',setting);
      await page.evaluate(()=>{Math.random=()=>0;});
      await act('start');
      assert.equal(await page.evaluate(()=>window.testGame.players[1].k),'shtan');
      await page.evaluate(()=>{
        const player=window.testGame.players[0];
        player.hp=1;player.deck=[];
        Math.random=()=>0.99;
      });
      await act('confirm');
      const again=page.locator('.outcome [data-action=rematch]');
      if(mobile)await again.tap();else await again.click();
      assert.deepEqual(await page.evaluate(()=>window.testGame.players.map(p=>p.k)),['tempo',nextDeck]);
      assert.equal(await page.locator('.opening-rival strong').textContent(),faces[decks[nextDeck].heroClass]);
      await act('leave');await act('menu');
    }
    assert.deepEqual([...hands].sort(),[3,4]);
    assert.deepEqual(issues,[]);
    console.log(mobile?'Phone':'Desktop','all sixteen decks and random rival, both hand sizes, swap, board and solo rerolls passed.');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const results=await Promise.allSettled([check(browser,false),check(browser,true)]);
    for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
