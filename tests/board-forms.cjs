// Run the actual rules and input handlers with a reproducible late-game board.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {mkdir}=require('node:fs/promises');
const pointer=require('./pointer.cjs');

function setup(){
  const R=CWRules,{create,exchange}=R;
  R.create=()=>create('kft20000','kft20065',411,0);
  R.exchange=(g,...args)=>{
    exchange(g,...args);
    const [p,q]=g.players;
    const card=key=>({id:g.nextId++,key});
    function play(owner,key,mode){
      const c=card(key);
      g.active=owner.id;owner.mana=owner.maxMana=10;owner.hand=[c];
      const a=R.legal(g).find(m=>m.id===c.id&&(!mode||m.mode===mode));
      if(!a||!R.act(g,a))throw Error(key);
    }
    play(q,'bloodreaverGuldan');
    for(const n of [1,5,12,19,30]){
      p.jade=n-1;
      play(p,'jadeIdol','jade');
    }
    play(q,'fishRecruit');
    play(q,'murlocTidecaller');
    p.hand=['scourgelordGarrosh','innervate','jadeIdol'].map(card);
    p.mana=10;g.active=0;g.events=[];
    return true;
  };
}

async function check(browser,mobile){
  const width=mobile?390:1366;
  const url=new URL(process.argv[2]||pathToFileURL('CWMeta.html'));
  url.searchParams.set('meta','kft');
  const page=await browser.newPage({viewport:{width,height:mobile?844:768},hasTouch:mobile,isMobile:mobile,offline:url.protocol==='file:'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const act=key=>page.locator('[data-action='+key+']').first()[mobile?'tap':'click']();
  const {gesture}=await pointer(page,mobile,async()=>{});
  const capture=name=>page.screenshot({path:'work/cw-fixes/'+name+'-'+width+'.png'});
  try{
    await page.goto(url.href,{timeout:60000});
    await page.evaluate(setup);
    await act('sound');await act('start');await act('confirm');
    const portrait=side=>page.locator('.'+side+' .hero .portrait').getAttribute('data-art');
    assert.match(await portrait('self'),/^hero-warrior-/);
    assert.equal(await portrait('enemy'),'bloodreaverGuldan');
    const art=selector=>page.locator(selector+' .unit-frame .tile').evaluateAll(nodes=>nodes.map(n=>n.dataset.art));
    assert.deepEqual(await art('.lower'),['jadeGolem','jadeGolem5','jadeGolem12','jadeGolem19','jadeGolem30']);
    assert.deepEqual(await art('.upper'),['fishRecruit','murlocTidecaller']);
    assert.match(await page.locator('.hand-card[data-key=innervate]').getAttribute('aria-label'),/10 mana limit/);
    assert.match(await page.locator('.hand-card[data-key=jadeIdol]').getAttribute('aria-label'),/30\/30/);
    await gesture('.hand-card[data-key=scourgelordGarrosh]','.lower');
    await page.locator('.self .hero.ready .hero-form').waitFor();
    assert.equal(await portrait('self'),'scourgelordGarrosh');
    assert.doesNotMatch(await page.locator('.hand-card[data-key=innervate]').getAttribute('aria-label'),/limit/);
    assert.equal(await page.locator('.self .armor').textContent(),'5');
    for(const frame of await page.locator('.hero,.hero .portrait').evaluateAll(nodes=>nodes.map(el=>{
      const s=getComputedStyle(el);return [s.borderTopLeftRadius,s.borderBottomLeftRadius];
    })))assert.notEqual(frame[0],frame[1]);
    await page.evaluate(async()=>Promise.all(Array.from(document.querySelectorAll('.portrait,.unit-frame .tile'),el=>{
      const url=getComputedStyle(el).backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
      if(!url)throw Error('Missing artwork');
      const img=new Image();img.src=url;return img.decode();
    })));
    await page.waitForTimeout(500);
    await capture('board');
    await gesture('.self .hero','.enemy .hero');
    await page.locator('.enemy .armor',{hasText:'1'}).waitFor();
    if(!mobile){
      await page.locator('.unit[data-look=jadeGolem12]').hover();
      await page.locator('#peek [data-art=jadeGolem12]').waitFor();
      await capture('preview');
    }
    assert.deepEqual(errors,[]);
    console.log(width,'hero replacement, attack, art, live mana and Jade preview passed');
  }catch(e){console.error(errors);await capture('failed');throw e;}
  finally{await page.close();}
}
(async()=>{
  await mkdir('work/cw-fixes',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
