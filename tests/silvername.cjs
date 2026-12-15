// Recreate the audited positions in an isolated tab. Only the starting state is
// supplied. The UI, targeting, move validation, combat and history run unchanged.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const url=process.argv[2]||pathToFileURL(path.resolve('CWMeta.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

function preparePosition(name){
  const original=CWRules.exchange;
  CWRules.exchange=(g,...args)=>{
    CWRules.exchange=original;
    const ok=original(g,...args);
    const [p,q]=g.players;
    const instance=key=>({key,id:g.nextId++});
    const add=(side,key,attrs={})=>{
      const c=CWData.cards[key];
      side.board.push({...instance(key),hp:c.hp,maxHp:c.hp,atk:c.atk,ready:true,fresh:false,
        hidden:false,shield:!!c.shield,guard:!!c.guard,...attrs});
    };
    g.active=0;g.turn=19;g.events=[];g.history=[];
    p.mana=p.maxMana=10;q.maxMana=q.mana=0;
    q.hand=[];q.deck=[instance('cthun')];
    const hand=(...keys)=>{p.hand=keys.map(instance);};
    if(name==='steal'){
      hand('sylvanas','slam');p.deck=[];p.armor=9;p.upgraded=true;q.cthunPower=16;
      add(q,'cthun',{atk:16,hp:16,maxHp:16});
    }else if(name==='mirror'){
      hand();add(q,'sylvanas');add(p,'sylvanas');add(p,'wisp');
    }else if(name==='combo'){
      hand('coin','eviscerate','si7Agent','edwinVanCleef','shiv','kidnapper');
    }else if(name==='replay'||name==='mukla'){
      // Seed 23 rolls Justicar in the first slot and seed 354 rolls Mukla.
      g.seed=CWRules.create('soggoth','cthun',name==='replay'?23:354,0).seed;
      if(name==='replay')hand('justicar','monkey','block');
      else hand('monkey','block');
    }else if(name==='freeze'){
      hand('frostNova','iceLance','iceLance','frostbolt','ironbeakOwl');
      add(p,'ghoul');
      for(const key of ['ghoul','brave','chosen','tirionFordring','infestedTauren','azure','soggoth'])add(q,key);
    }else if(name==='taunt'){
      hand('ironbeakOwl');
      add(p,'ghoul');add(p,'brave');add(p,'horserider');
      for(const key of ['ghoul','brave','chosen','tirionFordring','infestedTauren','azure','soggoth'])
        add(q,key,{frozen:key==='soggoth'});
    }else if(name==='divine'){
      hand('argentProtector','ironbeakOwl','ghoul');
      for(const key of ['horserider','thalnos','chosen','infested'])add(p,key);
      for(const key of ['grandmother','chosen','tirionFordring','ghoul','scarletCrusader'])add(q,key);
    }else if(name==='deathrattle'){
      hand('ironbeakOwl','hex','soulOfTheForest');
      for(const key of ['thalnos','infestedTauren','museumCurator','lion','sylvanas','ghoul'])add(p,key);
      for(const key of ['lion','spider','infested','grandmother','brann','thalnos','infestedTauren'])
        add(q,key,{ready:false,fresh:true});
    }else if(name==='full'){
      hand('ironforge','maelstrom');
      for(let i=0;i<7;i++)add(p,'keeper');
      add(q,'brann');
    }else if(name==='friendly'){
      hand('bash','wrath','roots','hex');
      add(p,'grom');add(p,'soggoth');add(q,'soggoth');
    }else if(name==='wrath'){
      hand('wrath','wrath','moonfire','ironbeakOwl');
      add(p,'azure');add(p,'boar');add(q,'brave');
    }else if(name==='spell-values'){
      hand('storm','bash','slam','swipe','healingTouch','ironforge','timepiece','ghoul','savagery','starfall');
      p.armor=3;p.tempAttack=2;
      add(p,'malygos');add(p,'prophetVelen');add(p,'fandral');
      add(q,'azure');
    }else if(name==='nourish'){
      hand('fandral','nourish','growth');
    }else if(name==='cap'){
      hand('coin','innervate','wrath','wrath');add(p,'auctioneer');add(p,'fandral');add(p,'thalnos');
      add(q,'chosen');add(q,'doomcaller');
    }else throw Error(name);
    return ok;
  };
}

async function run(browser,mobile){
  const tag=mobile?'phone':'desk';
  const ctx=await browser.newContext({hasTouch:mobile,isMobile:mobile,offline:url.startsWith('file:'),
    viewport:mobile?{width:390,height:844}:{width:1440,height:900}});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  const {gesture}=await pointer(page,mobile,async()=>{});
  const use=sel=>mobile?page.locator(sel).first().tap():page.locator(sel).first().click();
  const act=key=>use('[data-action='+key+']');
  const hand=k=>'.hand-card.playable[data-key='+k+']';
  const mine=k=>'.lower .unit[data-look='+k+']';
  const foe=k=>'.upper .unit[data-look='+k+']';
  const read=sel=>page.locator(sel).first().textContent();
  const hasRim=sel=>page.locator(sel+' .unit-frame').evaluate(el=>{
    const rim=getComputedStyle(el,'::after');
    return rim.content!=='none' && rim.clipPath.includes('#taunt-rim') &&
      !!document.querySelector('#taunt-rim path');
  });
  const mana=()=>read('.self .mana b');
  const confirm=()=>use('dialog[open] [data-confirm]');
  const power=()=>use('.self .power.ready');
  const shot=async label=>{
    if(!shots)return;
    if(!mobile && label!=='aim')await page.mouse.move(5,5);
    await page.waitForTimeout(330);
    await page.screenshot({path:path.join(shots,'rules-'+tag+'-'+label+'.jpg'),quality:93});
  };
  const drag=async (key,to,hold,dialog=false)=>{
    await page.locator(hand(key)).first().scrollIntoViewIfNeeded();
    await gesture(hand(key),to,false,hold,dialog);
  };
  const start=async (scene,deck='soggoth')=>{
    if(await page.locator('.battle').count()){await act('leave');await act('menu');}
    const hero=await page.evaluate(key=>CWData.decks[key].heroClass,deck);
    await use('.hero-card[data-key='+hero+']');
    await use('[data-deck='+deck+'] [data-action=pick]');
    await act('rivals');await require('./select-hero.cjs')(page,'cthun');
    await act('start');await page.evaluate(preparePosition,scene);await act('confirm');
    assert.equal(await mana(),'10');
  };
  try{
    await page.goto(url,{timeout:45000});await act('sound');
    await start('steal');
    await drag('sylvanas','.lower');
    if(mobile){
      await use(hand('slam'));await confirm();
      await use(mine('sylvanas')+'.target');
    }else{
      await drag('slam',mine('sylvanas'),async()=>{
        assert.equal(await page.locator('.unit.target').count(),2);
        assert.equal(await page.locator('.hero.target').count(),0);
        assert.match(await read('.divider span'),/Your Sylvanas/);
        await shot('aim');
      });
    }
    assert.equal(await page.locator('.upper .unit').count(),0);
    assert.deepEqual(await page.locator(mine('cthun')+' .stat').allTextContents(),['16','16']);
    assert.equal(await page.locator(mine('cthun')+'.ready').count(),0);
    assert.equal(await read('.self .armor'),'9');
    await power();assert.equal(await read('.self .armor'),'13');assert.equal(await mana(),'1');
    await shot('steal');await act('log');
    const history=await read('.history');
    assert.match(history,/Your C'Thun.*Changed sides.*16 HP left/s);
    assert.match(history,/Your Sylvanas.*9 damage.*Killed/s);
    await shot('history');await act('close');

    await start('mirror','druid');
    await gesture(mine('sylvanas'),foe('sylvanas'));
    await page.locator(mine('sylvanas')).waitFor({state:'detached'});
    assert.equal(await page.locator('.upper .unit').count(),0);
    assert.equal(await page.locator(mine('wisp')).count(),1);
    await act('log');
    assert.equal((await read('.history')).match(/Changed sides/g).length,2);
    await shot('mirror');await act('close');

    await start('combo','rogue');
    const glowing=()=>page.locator('.hand-card.combo-ready').evaluateAll(nodes=>nodes.map(el=>el.dataset.key));
    const glow=k=>page.locator(hand(k)+' .card-face').evaluate(el=>getComputedStyle(el).boxShadow);
    const ordinary=await glow('eviscerate');
    await power();assert.deepEqual(await glowing(),[]);
    await drag('coin','.lower');
    assert.deepEqual(await glowing(),['eviscerate','si7Agent','edwinVanCleef','kidnapper']);
    assert.match(await page.locator(hand('si7Agent')).getAttribute('aria-label'),/Combo active/);
    assert.notEqual(await glow('eviscerate'),ordinary);
    assert.equal(await glow('shiv'),ordinary);
    await shot('combo');
    await drag('eviscerate','.enemy .hero');
    assert.equal(await read('.enemy .health'),'26');
    await drag('edwinVanCleef','.lower');
    assert.deepEqual(await glowing(),['si7Agent']);
    await act('end');assert.deepEqual(await glowing(),[]);
    await page.waitForSelector('.end-turn:enabled');
    assert.deepEqual(await glowing(),[]);
    assert.equal(await glow('si7Agent'),ordinary);

    await start('replay');await act('speed');
    await drag('justicar','.lower');await drag('monkey','.lower');
    await act('end');await page.waitForSelector('.end-turn:not([disabled])');
    await power();assert.equal(await read('.self .armor'),'4');
    assert.equal(await page.locator('.self .power.used').count(),1);
    await drag('justicar','.lower');
    assert.equal(await mana(),'2');assert.equal(await read('.self .power.ready strong'),'Tank Up!');
    assert.equal(await page.locator(mine('justicar')).count(),2);
    await shot('refreshed');await power();
    assert.equal(await read('.self .armor'),'8');assert.equal(await mana(),'0');
    assert.equal(await page.locator('.self .power.used').count(),1);
    await shot('twice');

    await start('mukla');await drag('monkey','.lower');
    await drag('mukla','.lower');assert.equal(await read('.enemy .hand-count'),'2');
    assert.deepEqual(await page.locator(mine('mukla')+' .stat').allTextContents(),['5','5']);
    await shot('mukla');

    await start('full');
    for(const k of ['ironforge','maelstrom']){
      await drag(k,'.upper',async()=>assert.match(await read('.divider span'),/Row full/));
      assert.equal(await page.locator('.lower .unit').count(),7);
    }
    assert.equal(await read('.self .armor'),'4');assert.equal(await read(foe('brann')+' .life'),'3');
    await start('friendly');
    if(mobile)await drag('bash',mine('grom'));
    else{
      await use(hand('bash'));assert.equal(await page.locator('.unit.guard.target').count(),0);
      await use(mine('grom')+'.target');
    }
    assert.equal(await read(mine('grom')+' .atk'),'10');
    await drag('wrath',mine('grom'),null,true);
    await use('[data-action=branch][data-key=cycle]');
    assert.equal(await read(mine('grom')+' .life'),'5');
    await drag('roots','.self .hero');assert.equal(await read('.self .armor'),'1');
    await drag('hex',mine('grom'));assert.equal(await page.locator(mine('frog')+'.guard').count(),1);
    assert.ok(await hasRim(mine('frog')));
    await start('taunt');
    assert.ok(await hasRim(mine('brave')));
    assert.equal(await hasRim(foe('ghoul')),false);
    assert.ok(await hasRim(foe('brave')));
    assert.ok(await hasRim(foe('soggoth')));
    assert.equal(await read(foe('soggoth')+' .unit-tag'),'');
    assert.equal(await page.locator(foe('soggoth')+'.frozen .frost-shell').count(),1);
    const inset=sel=>page.locator(sel+' .unit-frame .tile').evaluate(el=>parseFloat(getComputedStyle(el).left));
    const [round,shield]=await Promise.all([inset(foe('ghoul')),inset(foe('brave'))]);
    assert.ok(round>0 && round<=2.5);
    assert.equal(shield,round);
    assert.equal(await page.locator('.unit.guard .unit-tag .icon').count(),0);
    await shot('taunt');
    await drag('ironbeakOwl',foe('brave'));
    assert.equal(await hasRim(foe('brave')),false);
    // Exercise the real freeze and thaw transitions, including a full enemy row.
    await start('freeze','freeze');
    const ice='.frozen .frost-shell';
    await drag('frostNova','.lower');
    assert.equal(await page.locator('.upper '+ice).count(),7);
    assert.equal(await page.locator('.lower '+ice).count(),0);
    assert.equal(await page.locator('.frost-shell.icing').count(),7);
    assert.equal(await page.locator(foe('tirionFordring')+'.shielded.guard.frozen .deathrattle').count(),1);
    assert.equal(await read(foe('azure')+' .unit-tag'),'+1');
    assert.ok(await page.locator(ice).evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).pointerEvents==='none')));
    await use(mine('ghoul'));
    assert.equal(await page.locator('.frost-shell.icing').count(),0);
    assert.equal(await page.locator('.upper .guard.frozen.target').count(),4);
    await act('cancel');
    await drag('iceLance','.enemy .hero');
    assert.equal(await page.locator('.enemy .hero.frozen .frost-shell.icing').count(),1);
    await drag('iceLance','.enemy .hero');
    assert.equal(await read('.enemy .health'),'26');
    assert.equal(await page.locator('.frost-shell.icing').count(),0);
    await drag('frostbolt','.self .hero');
    assert.equal(await page.locator('.hero.frozen').count(),2);
    assert.equal(await page.locator('.frozen .ice-state').count(),0);
    assert.equal(await page.locator('.frozen[aria-label*="Frozen"]').count(),9);
    await shot('frozen');
    await drag('ironbeakOwl',foe('brave'));
    assert.equal(await page.locator(foe('brave')+'.frozen').count(),0);
    await page.waitForSelector(foe('brave')+' .frost-shell',{state:'detached'});
    await act('end');
    await page.waitForSelector('.end-turn:not([disabled])');
    await page.waitForSelector('.frost-shell',{state:'detached'});
    assert.equal(await page.locator('.frozen').count(),0);

    await page.emulateMedia({reducedMotion:'reduce'});
    await start('freeze','freeze');
    await drag('frostNova','.lower');
    assert.equal(await page.locator(ice).count(),7);
    assert.equal(await page.locator('.frost-shell.icing').count(),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await start('deathrattle','druid');
    const marked=row=>page.locator(row+' .unit .deathrattle').evaluateAll(
      marks=>marks.map(m=>m.closest('.unit').dataset.look));
    assert.deepEqual(await marked('.lower'),['thalnos','infestedTauren','lion','sylvanas']);
    assert.deepEqual(await marked('.upper'),['lion','infested','grandmother','thalnos','infestedTauren']);
    assert.equal(await read(mine('thalnos')+' .unit-tag'),'+1');
    assert.equal(await read(foe('grandmother')+' .unit-tag'),'z');
    await shot('deathrattle');
    await drag('ironbeakOwl',foe('lion'));
    assert.equal(await read(foe('lion')+' .unit-tag'),'×');
    await drag('hex',foe('infested'));
    assert.deepEqual(await marked('.upper'),['grandmother','thalnos','infestedTauren']);
    await drag('soulOfTheForest','.lower');
    assert.equal(new Set(await marked('.lower')).size,7);
    assert.equal((await marked('.lower')).length,7);
    await shot('granted');
    await start('divine');
    const bubbles=page.locator('.unit .divine-shield');
    const rider=mine('horserider'),taunt=foe('tirionFordring');
    assert.equal(await bubbles.count(),5);
    assert.ok(await hasRim(taunt));
    assert.equal(await hasRim(rider),false);
    assert.equal(await page.locator(taunt+' .unit-tag .icon').count(),0);
    assert.equal(await page.locator(taunt+' .deathrattle').count(),1);
    await shot('divine');
    await drag('argentProtector',mine('thalnos'));
    assert.equal(await page.locator(mine('thalnos')+' .divine-shield').count(),1);
    assert.equal(await read(mine('thalnos')+' .unit-tag'),'+1');
    await gesture(rider,taunt);
    await page.waitForSelector(taunt+' .shield-burst');
    assert.equal(await bubbles.count(),4);
    assert.ok(await hasRim(taunt)); // Losing Divine Shield keeps Taunt.
    assert.equal(await read(taunt+' .life'),'6');
    assert.equal(await read(rider+' .life'),'1');
    await drag('ironbeakOwl',foe('chosen'));
    assert.equal(await bubbles.count(),3);
    await drag('ghoul','.lower');
    assert.equal(await page.locator('.pulse-shield').count(),3);
    assert.equal(await bubbles.count(),0);
    await page.waitForSelector('.cry-active',{state:'detached'});
    assert.equal(await read(mine('thalnos')+' .life'),'1');
    assert.equal(await read(foe('chosen')+' .life'),'1');
    assert.equal(await bubbles.count(),0);
    await start('wrath','druid');
    const card=k=>'.hand-card[data-key='+k+']';
    const gains=sel=>page.locator(sel+' .spell-gain').allTextContents();
    const wrath=page.locator(card('wrath')).first();
    const description='Choose One - Deal 4 damage to a minion; or 2 damage and draw a card.';
    assert.equal(await wrath.locator('.effect').textContent(),description);
    assert.ok((await wrath.getAttribute('aria-label')).includes(description));
    if(!mobile){
      await wrath.hover();await page.waitForSelector('#peek .spell-gain');
      assert.equal(await read('#peek .effect'),description);
      assert.deepEqual(await gains('#peek'),['4','2']);
      assert.match(await read('#peek .hint'),/Spell Damage \+1/);
      if(shots)await page.screenshot({path:path.join(shots,'wrath-preview.jpg'),quality:95});
    }else{
      await use(card('moonfire'));assert.deepEqual(await gains('dialog[open]'),['2']);await act('close');
    }
    await drag('wrath',foe('brave'),async()=>{
      assert.deepEqual(await gains('.flying-card'),['4','2']);
    },true);
    assert.deepEqual(await gains('.branches'),['4','2']);
    assert.deepEqual(await page.locator('.choice-effect').allTextContents(),['Deal 4 damage to a minion.','Deal 2 damage to a minion. Draw a card.']);
    await shot('wrath-choices');
    await use('[data-action=branch][data-key='+(mobile?'cycle':'damage')+']');
    assert.equal(await read(foe('brave')+' .life'),mobile?'4':'2');
    await drag('ironbeakOwl',mine('azure'));
    assert.deepEqual(await gains(card('wrath')),[]);
    assert.equal(await read(card('wrath')+' .effect'),'Choose One - Deal 3 damage to a minion; or 1 damage and draw a card.');
    await start('spell-values','druid');
    for(const [key,expected] of Object.entries({storm:['14','16'],bash:['16'],slam:['16'],swipe:['18','12'],
      healingTouch:[],ironforge:[],timepiece:['30'],ghoul:[],savagery:['14'],starfall:['24','20','14']})){
      assert.deepEqual(await gains(card(key)),expected,key);
    }
    assert.match(await read(card('storm')+' .effect'),/14-16 damage.*Overload: \(2\)/);
    assert.match(await read(card('bash')+' .effect'),/Gain 3 Armor/);
    assert.match(await read(card('slam')+' .effect'),/Deal 1 damage.*\n\(16 damage\)/);
    assert.deepEqual(await page.locator('.hand-card .effect').evaluateAll(nodes=>nodes.filter(n=>
      n.scrollHeight>n.clientHeight+1||n.scrollWidth>n.clientWidth+1).map(n=>n.textContent)),[]);
    await start('nourish','yogg');
    await drag('fandral','.lower');
    await drag('nourish','.lower');
    assert.equal(await mana(),'3');
    assert.equal(await page.locator('.hand-card').count(),4);
    await drag('growth','.lower');
    assert.equal(await mana(),'1');
    assert.equal(await page.locator('.hand-card[data-key=excess]').count(),1);
    await start('cap','druid');
    assert.deepEqual(await gains(card('wrath')),['5','5']);
    for(const k of ['coin','innervate']){
      await drag(k,'.lower');assert.equal(await mana(),'10');
      assert.equal(await page.locator('.hand-card').count(),4);
    }
    await drag('wrath',foe('chosen'));assert.equal(await read(foe('chosen')+' .life'),'2');
    assert.equal(await page.locator(foe('chosen')+'.shielded').count(),0);
    await drag('wrath',foe('doomcaller'));assert.equal(await read(foe('doomcaller')+' .life'),'4');
    assert.equal(await page.locator('.hand-card').count(),6);
    assert.deepEqual(errors,[]);
    console.log(tag,'passed the steal, double Sylvanas, Combo glow, Justicar replay, Mukla, full board, Deathrattle icons, Freeze, Divine Shield, friendly casts, mana cap and live Spell Damage.');
  }catch(e){await shot('error');console.error(tag,errors);throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const results=await Promise.allSettled([run(browser,false),run(browser,true)]);
    for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
