// Reproducible UI playthrough. Only the shuffle seed is fixed.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
  const base=new URL(process.argv[2]||pathToFileURL(path.resolve('docs/index.html')));
  base.searchParams.set('list','warrior');
  base.searchParams.set('card','AT_132');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const context=await browser.newContext({viewport:{width:1440,height:900},offline:base.protocol==='file:'});
    const pg=await context.newPage(),errors=[];
    pg.setDefaultTimeout(7500);
    pg.on('pageerror',e=>errors.push(e.message));
    await pg.addInitScript(()=>{Math.random=()=>2688/4294967296;});
    const click=sel=>pg.locator(sel).first().click();
    const act=name=>click('[data-action="'+name+'"]');
    const capture=async name=>{
      if(!process.env.CW_SHOTS)return;
      await pg.mouse.move(8,8);
      await pg.waitForTimeout(300);
      await pg.screenshot({path:path.join(process.env.CW_SHOTS,name+'.jpg'),quality:95});
    };
    const next=async()=>{
      await act('end');
      await pg.waitForSelector('.end-turn:not([disabled])');
    };
    const playOnBoard=async(key)=>{
      const card=pg.locator('.hand-card.playable[data-key='+key+']').first();
      const dest=pg.locator('.lower');
      await card.dragTo(dest);
    };
    await pg.goto(base.href,{timeout:30000});
    assert.equal(await pg.locator('#modal-heading').textContent(),'Justicar Trueheart');
    assert.match(await pg.locator('.card-caption').textContent(),/AT_132/);
    const printed=await pg.locator('.detail .effect').textContent();
    assert.match(printed,/^Battlecry: Replace your starting Hero Power/);
    assert.match(await pg.locator('.also').textContent(),/Tank Up! grants 4 Armor/);
    await act('close');
    assert.equal(await pg.locator('.gallery-card[data-key=justicar] .effect').textContent(),printed);
    await act('choose');await act('sound');
    await act('rivals');await click('[data-action="set-rival"][data-key="warrior"]');
    await act('start');await act('speed');await act('confirm');
    assert.equal(await pg.locator('.hand-card[data-key=justicar]').count(),1);
    assert.equal(await pg.locator('.hand-card[data-key=justicar] .effect').textContent(),printed);
    await click('.self [data-action=remaining]');
    assert.equal(await pg.locator('.gallery-card[data-key=justicar]').count(),0);
    await act('close');
    await next();
    await playOnBoard('axe');
    const gear=pg.locator('.self .gear');
    assert.deepEqual(await gear.locator('.badge-value').allTextContents(),['3','2']);
    const image=await gear.locator('.tile').boundingBox(), box=await gear.boundingBox();
    assert.ok(image.width<box.width && image.height<box.height);
    await capture('warrior-gear');
    await next();
    assert.deepEqual(await gear.locator('.badge-value').allTextContents(),['3','2']);
    for(let turn=3;turn<10;turn++){
      if(await pg.locator('.hand-card.playable[data-key=block]').count())await click('.hand-card.playable[data-key=block]');
      if(await pg.locator('.self .power.ready').count())await click('.self .power.ready');
      await next();
    }
    const mana=async()=>Number(await pg.locator('.self .mana b').textContent());
    const armor=async()=>Number(await pg.locator('.self .armor').count()?await pg.locator('.self .armor').textContent():0);
    assert.equal(await mana(),10);
    const initial=await armor();
    const sigil=()=>pg.locator('.self .power-medal .icon').innerHTML();
    const basic=await sigil();
    assert.equal(await pg.locator('.self .power strong').textContent(),'Armor Up!');
    await click('.self .power.ready');
    assert.equal(await armor(),initial+2);
    await playOnBoard('justicar');
    assert.equal(await pg.locator('.lower .unit[data-look=justicar]').count(),1);
    assert.equal(await pg.locator('.self .power.ready strong').textContent(),'Tank Up!');
    const tank=await sigil();
    assert.notEqual(tank,basic);
    assert.equal(await pg.locator('.enemy .power.upgraded').count(),0);
    assert.equal(await pg.locator('.self .power.upgraded .cost').textContent(),'2');
    await capture('warrior-tank-ready');
    await click('.self .power.ready');
    assert.equal(await armor(),initial+6);
    assert.equal(await mana(),0);
    assert.equal(await sigil(),tank);
    assert.equal(await pg.locator('.self .power.upgraded.used').count(),1);
    await capture('warrior-upgrade');
    await pg.setViewportSize({width:390,height:844});
    await capture('warrior-tank-phone');
    assert.equal(await sigil(),tank);
    await act('leave');await act('menu');await act('start');await act('confirm');
    assert.equal(await sigil(),basic);
    assert.deepEqual(errors,[]);
    console.log(base.href,'Justicar Trueheart: one copy, 10 mana, 2 + 4 armor, ready on the same turn.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
