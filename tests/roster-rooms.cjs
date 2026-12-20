// Create only throwaway invitations, using two isolated browser profiles.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('work/rooms.html')).href;
const pairs=[['tgt2778','tgt2788','tgt'],['gangs11030','gangsSilver','gangs'],['ungoro15430','ungoro14985','ungoro'],['kft19690','kft20326','kft'],['freeze','rogue'],['tempo','paladin'],['warlock','nzoth'],['dragon','token'],['face','shtan'],['yogg','druid']];
async function check(browser,left,right,meta){
  const [a,b]=await Promise.all([browser.newPage(),browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})]);
  const errors=[];
  for(const pg of [a,b]){
    pg.on('pageerror',err=>errors.push(err.message));
    pg.setDefaultTimeout(15500);
  }
  async function pick(pg,address,key){
    await pg.goto(address,{timeout:55000});
    const {name,heroClass,hero}=await pg.evaluate(k=>CWData.decks[k],key);
    await pg.locator('.hero-card[data-key='+heroClass+']').click();
    const card=pg.locator('.variant[data-deck='+key+'] .variant-pick');
    if(await card.count())await card.click();
    assert.equal(await pg.locator('.deck.chosen').getAttribute('data-deck'),key);
    return {name,hero};
  }
  const act=(pg,action)=>pg.locator('[data-action='+action+']').first().click();
  try{
    const addressForHost=new URL(url);
    if(meta)addressForHost.searchParams.set('meta',meta);
    const host=await pick(a,addressForHost.href,left);
    await act(a,'friend');
    const address=await a.locator('#friend-link').inputValue();
    assert.equal(new URL(address).searchParams.get('meta'),meta||null);
    const guest=await pick(b,address,right);
    await act(b,'join');
    for(const [pg,other] of [[a,guest],[b,host]]){
      assert.equal(await pg.locator('.rival-identity strong').textContent(),other.hero);
      assert.ok(!(await pg.locator('.opening-rival').innerText()).includes(other.name));
    }
    await Promise.all([act(a,'confirm'),act(b,'confirm')]);
    for(const [pg,me,other] of [[a,host,guest],[b,guest,host]]){
      assert.equal(await pg.locator('.self .who strong').textContent(),me.name);
      assert.equal(await pg.locator('.enemy .who strong').textContent(),other.hero);
    }
    const first=await a.locator('.end-turn:enabled').count()?a:b;
    await act(first,'end');
    await (first===a?b:a).locator('.end-turn:enabled').waitFor();
    await act(a,'leave');await act(a,'menu');
    await b.locator('dialog.outcome').waitFor();await act(b,'menu');
    assert.deepEqual(errors,[]);
    console.log(left,right,'invite, decks, rival privacy, turn and exit');
  }finally{await Promise.all([a.close(),b.close()]);}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const pair of pairs)await check(browser,...pair);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
