// Both input methods go through the public chooser, targeting and hero attack UI.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const {mkdir}=require('node:fs/promises');

function opening(){
  const {create,exchange}=CWRules;
  CWRules.create=(one,two)=>create(one,two,371,0);
  CWRules.exchange=(g,...args)=>{
    exchange(g,...args);
    const p=g.players[0];
    const card=key=>({id:g.nextId++,key});
    p.mana=p.maxMana=10;p.hp=16;
    p.hand=['carnivorousCube','darkPact','lesserAmethystSpellstone'].map(card);
    p.hand.at(-1).tier=2;
    p.board=[{...card('doomguard'),hp:7,maxHp:7,atk:5,ready:true,fresh:true}];
    window.cubeGame=g;
    return true;
  };
}

async function check(browser,mobile){
  const u=new URL(process.argv[2]||pathToFileURL('CWMeta.html'));
  const id=mobile?'kc25071':'kc25131';
  u.searchParams.set('meta','kc');u.searchParams.set('list',id);
  const width=mobile?390:1366;
  const page=await browser.newPage({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile,offline:u.protocol==='file:'});
  page.setDefaultTimeout(14000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const select=key=>page.locator('[data-action='+key+']').first()[mobile?'tap':'click']();
  const hand=k=>'.hand-card[data-key='+k+']',unit=k=>'.unit[data-look='+k+']';
  const {gesture}=await pointer(page,mobile,async()=>{});
  const shot=scene=>page.screenshot({path:'work/kc/'+scene+'-'+width+'.png'});
  try{
    await page.goto(u.href,{timeout:60000});
    const button=page.locator('.select-list');
    assert.equal(await button.getAttribute('data-key'),id);
    await page.locator('.gallery-card[data-key=carnivorousCube]').scrollIntoViewIfNeeded();
    await shot('deck');
    await select('choose');
    assert.equal(await page.locator('.variant.chosen').getAttribute('data-deck'),id);
    await page.evaluate(opening);
    await select('sound');await select('start');await select('confirm');
    assert.match(await page.locator(hand('lesserAmethystSpellstone')).getAttribute('aria-label'),/Greater Amethyst Spellstone.*7 Health/);
    const go=unit('doomguard')+'.ready';
    await gesture(go,'.enemy .hero');
    await page.locator('.enemy .health',{hasText:'25'}).waitFor();
    await gesture(hand('carnivorousCube'),unit('doomguard'));
    await page.locator(unit('carnivorousCube')).waitFor();
    await shot('cube');
    await gesture(hand('darkPact'),unit('carnivorousCube'));
    await page.locator(go).nth(1).waitFor();
    await gesture(go,'.enemy .hero');
    await page.locator('.enemy .health',{hasText:'20'}).waitFor();
    await gesture(go,'.enemy .hero');
    await page.locator('.enemy .health',{hasText:'15'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>[cubeGame.players[0].hp,cubeGame.players[0].mana,cubeGame.players[1].hp]),[24,4,15]);
    assert.deepEqual(errors,[]);
    console.log(id,width,'Cube, Pact and three attacks passed');
  }catch(e){console.error(errors);await shot('failed');throw e;}
  finally{await page.close();}
}
(async()=>{
  await mkdir('work/kc',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
