// Two independent browser contexts, one desktop and one touch player.
// Usage: node tests/friends.cjs [URL]. Run the local Worker first.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(path.resolve('work/rooms.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const errors=[];
const click=(pg,name,key)=>pg.locator('[data-action='+name+']'+(key?'[data-key='+key+']':'')).first().click();
const see=(pg,s)=>pg.locator(s).first().waitFor({state:'visible'});
async function shot(pg,label){
  if(!shots)return;
  await pg.mouse.move(2,2);
  await pg.screenshot({path:path.join(shots,label+'.jpg'),quality:92});
}
async function participant(browser,url,mobile=false){
  const pg=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
  pg.setDefaultTimeout(13000);
  pg.on('pageerror',e=>errors.push(e.message));
  pg.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    if(payload==='pong')return;
    const game=JSON.parse(payload).game;
    if(!game)return;
    const other=game.players[1];
    if('k' in other || 'seed' in game || 'nextId' in game || other.hand.some(Boolean) || other.deck.some(Boolean) ||
        other.traps.some(Boolean) || (game.active===1&&game.offers.length))errors.push('Private information leaked.');
  }));
  await pg.goto(url,{timeout:55000});
  await click(pg,'sound');return pg;
}
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  let a,b;
  try{
    a=await participant(browser,url);
    await click(a,'start');await click(a,'speed');
    assert.equal(await a.locator('[data-action=speed]').textContent(),'2×');
    await click(a,'leave');await click(a,'menu');
    await click(a,'pick','cthun');
    await click(a,'portraits');
    await a.locator('[data-action=set-portrait][data-skin=watermelon]').click();
    await shot(a,'game-menu');
    await click(a,'friend');
    await see(a,'#friend-link');
    // Capture only the invitation written by this test, leaving the user's clipboard alone.
    await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async text=>{window.testInvitation=text;}
    }}));
    await click(a,'copy-link');
    const invite=await a.evaluate(()=>window.testInvitation);
    assert.equal(invite,await a.locator('#friend-link').inputValue());
    assert.match(invite,/#room=[0-9a-f]{32}$/);
    await shot(a,'invite');
    b=await participant(browser,invite,true);
    await click(b,'pick','hunter');
    await click(b,'portraits');
    await b.locator('[data-action=set-portrait][data-skin=cowboy]').click();
    await shot(b,'join');
    await click(b,'join');
    await Promise.all([see(a,'.opening-rival'),see(b,'.opening-rival')]);
    for(const pg of [a,b])assert.equal(await pg.locator('[data-action=speed]').count(),0);
    assert.equal(await a.locator('.rival-identity strong').textContent(),'Rexxar');
    assert.equal(await b.locator('.rival-identity strong').textContent(),'Garrosh Hellscream');
    assert.equal(await b.locator('.rival-identity>span').count(),0);
    const skin=(pg,selector)=>pg.locator(selector+' .portrait').getAttribute('data-portrait');
    assert.equal(await skin(a,'.rival-medal'),'cowboy');
    assert.equal(await skin(b,'.rival-medal'),'watermelon');
    const c=await participant(browser,invite);
    await click(c,'join');await see(c,'dialog .window p:has-text("Two players")');await c.close();
    await click(a,'swap');await click(b,'swap');await click(a,'confirm');
    await see(a,'[data-action=confirm]:disabled');
    assert.equal(await b.locator('.opening-card[aria-pressed=true]').count(),1);
    await click(b,'confirm');
    await Promise.all([see(a,'.battle'),see(b,'.battle')]);
    const hand=p=>p.locator('.hand-card').evaluateAll(nodes=>nodes.map(el=>el.dataset.key));
    const before=await hand(b);
    await b.reload({timeout:55000});await see(b,'.battle');
    assert.deepEqual(await hand(b),before);
    for(const [pg,me,other] of [[a,'watermelon','cowboy'],[b,'cowboy','watermelon']]){
      assert.equal(await pg.locator('[data-action=speed]').count(),0);
      assert.equal(await skin(pg,'.self .hero'),me);
      assert.equal(await skin(pg,'.enemy .hero'),other);
    }
    await click(b,'sound');
    assert.equal(await b.locator('.enemy .who strong').textContent(),'Garrosh Hellscream');
    assert.equal(await a.locator('.enemy .who strong').textContent(),'Rexxar');
    assert.equal(await a.locator('.self .ritual').count(),1);
    assert.equal(await b.locator('.enemy .ritual').count(),0);
    await Promise.all([shot(a,'warrior'),shot(b,'hunter')]);
    console.log('Invite, join, full room, both mulligans, private hands and reconnect passed.');
    const ready=pg=>pg.locator('.end-turn:enabled').count();
    // Writing feedback on the waiting seat must survive the other player's move.
    const waiting=await ready(a)?b:a;
    await click(waiting,'feedback');
    await waiting.locator('#feedback-text').fill('Friend match draft');
    assert.match(await waiting.locator('.feedback-match small').textContent(),/Friend · Turn 1/);
    let turn=1,usedArmor=false;
    for(;turn<=42;turn++){
      await Promise.all([a,b].map(pg=>pg.waitForFunction(t=>document.querySelector('.turn-count')?.textContent==='Turn '+t,turn)));
      if(turn===2){
        assert.equal(await waiting.locator('#feedback-text').inputValue(),'Friend match draft');
        await click(waiting,'close');
      }
      assert.equal((await ready(a))+(await ready(b)),1);
      const pg=await ready(a)?a:b;
      if(pg===b&&turn>=3){
        const health=Number(await a.locator('.self .health').textContent());
        await pg.locator('.self .power').tap();
        await see(pg,'.self .power.used');
        await see(a,'.enemy .power.used');
        if(health===2 && !(await a.locator('.self .armor').count()))break;
      }
      if(pg===a&&!usedArmor&&turn>=3){
        await pg.locator('.self .power').click();
        await see(b,'.enemy .armor');
        assert.equal(await b.locator('.enemy .armor').textContent(),'2');usedArmor=true;
      }
      await click(pg,'end');
    }
    await Promise.all([see(a,'dialog.outcome'),see(b,'dialog.outcome')]);
    assert.equal(await a.locator('dialog h2').textContent(),'Defeat');
    assert.equal(await b.locator('dialog h2').textContent(),'Victory');
    assert.ok(usedArmor);
    assert.equal(await skin(a,'.victor'),'cowboy');
    assert.equal(await a.locator('dialog.outcome p').first().textContent(),'Rexxar won this battle.');
    assert.equal(await b.locator('dialog.outcome p').first().textContent(),'You defeated Garrosh Hellscream.');
    await a.locator('dialog.outcome [data-action=feedback]').click();
    await see(a,'#feedback-text');await click(a,'close');
    await see(a,'dialog.outcome');
    assert.equal(await a.locator('dialog h2').textContent(),'Defeat');
    await click(a,'rematch');await see(b,'[data-action=rematch]:has-text("Accept")');
    await click(b,'rematch');await Promise.all([see(a,'.opening-rival'),see(b,'.opening-rival')]);
    for(const pg of [a,b])assert.equal(await pg.locator('[data-action=speed]').count(),0);
    assert.equal(await skin(b,'.rival-medal'),'watermelon');
    await click(a,'leave');await click(a,'menu');
    await see(b,'dialog.outcome');assert.equal(await b.locator('dialog h2').textContent(),'Victory');
    await click(b,'menu');await Promise.all([see(a,'.lobby-inner'),see(b,'.lobby-inner')]);
    assert.deepEqual(errors,[]);
    console.log('Full match, both hero powers, victory, rematch, concession and exit passed. Turns:',turn);
  }catch(e){
    for(const [pg,label] of [[a,'a'],[b,'b']])if(pg)await shot(pg,'error-'+label);
    console.error(errors.slice(0,3));throw e;
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
