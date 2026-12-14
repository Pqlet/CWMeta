// Drive the public interface with real cards and seeded shuffles. No board fixtures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const url=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||pathToFileURL(path.resolve('docs/index.html')).href;
const hands={
  right:['warrior','hunter',2463],
  flame:['druid','shaman',311],
  hyenas:['warrior','hunter',1988],
  placement:['shaman','warrior',324],
  targeted:['cthun','warrior',28],
  full:['shaman','warrior',106],
  ironforge:['warrior','warrior',10156],
  maelstrom:['shaman','warrior',110]
};
async function run(browser,scenario,mobile,side=''){
  const [deck,rival,seed]=hands[scenario];
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));
  const tag=scenario+(mobile?'-phone':'-desk')+(side?'-'+side:'');
  const capture=async name=>{if(shots)await page.screenshot({path:path.join(shots,tag+'-'+name+'.jpg'),quality:94});};
  const {gesture}=await pointer(page,mobile,async()=>{});
  const click=selector=>page.locator(selector).first().click();
  const act=key=>click('[data-action='+key+']');
  const next=async()=>{await act('end');await page.waitForSelector('.end-turn:not([disabled])');};
  const power=async()=>{await click('.self .power.ready');if(mobile)await click('dialog[open] [data-confirm]');};
  const hand=k=>'.hand-card.playable[data-key='+k+']';
  const unit=k=>'.lower .unit[data-look='+k+']';
  const order=()=>page.locator('.lower .unit').evaluateAll(els=>els.map(u=>u.dataset.look));
  const drop=async(k,to,cancel=false,hold)=>{
    await page.locator(hand(k)).first().scrollIntoViewIfNeeded();
    const box=await page.locator('.lower').boundingBox();
    if(['left','right','middle'].includes(to)){
      const ratio={left:.08,middle:.5,right:.92}[to];
      to={x:box.x+box.width*ratio,y:box.y+box.height/2};
    }
    await gesture(hand(k),to,cancel,hold);
  };
  async function centered(){
    // Newly summoned minions briefly scale in. Measure them at their final size.
    await page.locator('.row .unit').evaluateAll(els=>Promise.allSettled(
      els.flatMap(el=>el.getAnimations().map(anim=>anim.finished))));
    const problems=await page.evaluate(()=>{
      const issues=[];
      for(const row of document.querySelectorAll('.battle .row')){
        const box=row.getBoundingClientRect();
        const units=[...row.querySelectorAll('.unit,.placement')].map(e=>e.getBoundingClientRect());
        if(!units.length)continue;
        if(Math.abs((units[0].left+units.at(-1).right)/2-innerWidth/2)>1)issues.push('not centered');
        if(units[0].left<box.left-1 || units.at(-1).right>box.right+1)issues.push('outside row');
        for(let i=1;i<units.length;i++)if(units[i].left<units[i-1].right+2)issues.push('overlap');
      }
      return issues;
    });
    assert.deepEqual(problems,[]);
  }
  try{
    await page.addInitScript(s=>{Math.random=()=>s/4294967296;},seed);
    await page.goto(url,{timeout:40000});await act('sound');
    if(scenario==='right'||scenario==='flame'){
      // Prescribe the rival's choices. Both sides use the normal shuffle and rules.
      const script=scenario==='flame'?
        [...Array(7).fill('end'),'flameTotem','kobold','end','firelord','end']:
        ['end','grandmother','end','snipe','end','end','houndmaster','hit','end'];
      await page.evaluate(steps=>{
        window.Worker=undefined;
        const normal=CWBot.choose;
        CWBot.choose=g=>{
          if(!steps.length)return normal(g);
          const step=steps.shift(),rival=g.players[1],ally=g.players[0].board[0];
          const move=CWRules.legal(g).find(a=>a.type==='play'?
            rival.hand.find(c=>c.id===a.id)?.key===step:
            a.type===step && (step!=='hit'||a.target===ally.id));
          if(!move)throw Error('Missing rival move '+step);
          return move;
        };
      },script);
    }else{
      await require('./replay-opponent.cjs')(page);
    }
    await click('[data-action=pick][data-key='+deck+']');
    await act('rivals');await click('[data-action=set-rival][data-key='+rival+']');
    await act('start');await act('speed');await act('confirm');
    if(scenario==='flame'){
      for(let turn=1;turn<=9;turn++){
        if(turn===3){await click(hand('rage'));await click('dialog[open] [data-key=armor]');}
        if(turn===5||turn===7)await drop('innervate','middle');
        if(turn===8)await drop('fandral','right');
        if(turn===9)await drop('arcaneGiant','left');
        await next();
      }
      const kobold='.upper .unit[data-look=kobold]',firelord='.upper .unit[data-look=firelord]';
      const upperStats=()=>page.locator('.upper .unit .stat').allTextContents();
      assert.deepEqual(await order(),['arcaneGiant','fandral']);
      assert.deepEqual(await upperStats(),['0','3','4','2','8','8']);
      assert.equal(await page.locator(kobold+' .flame-bonus').textContent(),'+2');
      assert.equal(await page.locator(kobold+' .unit-tag').textContent(),'+1');
      if(shots)await page.waitForSelector('.float',{state:'detached'});
      await page.mouse.move(2,2);await centered();await capture('board');
      if(!mobile){
        await page.locator(kobold).hover();await page.waitForSelector('#peek .attack-source');
        assert.equal(await page.locator('#peek .atk').textContent(),'4');
        await capture('hover');
        await page.locator(kobold).click({button:'right'});
      }else await page.locator(kobold).tap();
      await page.waitForSelector('dialog[open] .detail');
      assert.deepEqual(await page.locator('dialog[open] .detail .stat').allTextContents(),['4','2']);
      assert.match(await page.locator('dialog[open] .attack-source').textContent(),/Flametongue Totem.*\+2 Attack/);
      await capture('detail');await act('close');
      await gesture(unit('fandral'),kobold);
      await page.waitForSelector(kobold,{state:'detached'});
      assert.equal(await page.locator(unit('fandral')+' .life').textContent(),'1');
      assert.deepEqual(await upperStats(),['0','3','10','8']);
      assert.equal(await page.locator(firelord+' .flame-bonus').textContent(),'+2');
      await capture('retaliation');
      await drop('swipe','.upper .unit[data-look=flameTotem]');
      assert.deepEqual(await upperStats(),['8','7']);
      assert.equal(await page.locator('.flame-bonus').count(),0);
    }else if(scenario==='right'){
      for(let i=0;i<4;i++)await next();
      await drop('ironforge','middle');await next();await centered();
      const attacker=unit('fandral'),right='.upper .unit:last-child[data-look=houndmaster]';
      const upper=()=>page.locator('.upper .unit').evaluateAll(nodes=>nodes.map(el=>el.dataset.look));
      assert.deepEqual(await upper(),['wolf','houndmaster']);
      assert.deepEqual(await page.locator(attacker+' .stat').allTextContents(),['3','2']);
      assert.deepEqual(await page.locator(right+' .stat').allTextContents(),['4','3']);
      assert.equal(await page.locator('.upper .guard').count(),0);
      assert.equal(await page.locator('.enemy .traps button').count(),1);
      const checkAim=async()=>{
        assert.equal(await page.locator('.upper .unit.target').count(),2);
        assert.equal(await page.locator(right+'.under-pointer').count(),1);
        assert.equal(await page.locator('.divider').innerText(),'Attack Houndmaster');
      };
      if(side==='click'){
        await click(attacker);await click(right+'.target');
      }else{
        await gesture(attacker,right,true,checkAim);
        assert.equal(await page.locator('.upper .target').count(),0);
        assert.equal(await page.locator(attacker+'.ready').count(),1);
        await gesture(attacker,right,false,async()=>{await checkAim();await capture('aim');});
      }
      await page.waitForSelector(right,{state:'detached'});
      assert.deepEqual(await order(),[]);
      assert.deepEqual(await upper(),['wolf']);
      assert.deepEqual(await page.locator('.upper .unit .stat').allTextContents(),['3','2']);
      await act('log');
      const hit=page.locator('.history-entry').first();
      assert.match(await hit.textContent(),/Fandral Staghelm.*attacked.*Houndmaster/s);
      assert.equal(await hit.locator('.history-kill').count(),2);
      await capture('trade');
    }else if(scenario==='ironforge'||scenario==='maelstrom'){
      const iron=scenario==='ironforge';
      if(iron){await next();await next();}
      await drop(iron?'brann':'trogg','middle');await next();
      await drop(iron?'oracle':'kobold','right');await next();
      const before=await order();
      assert.equal(before.length,2);
      await drop(scenario,side,false,async()=>{
        assert.equal(await page.locator('.placement,.gap-guide,.target').count(),0);
        assert.deepEqual(await order(),before);
        assert.equal(await page.locator('.divider').innerText(),'Summons on the right');
        if(side==='left')await capture('cast');
      });
      const after=await order();
      assert.equal(after.length,before.length+1);
      assert.deepEqual(after.slice(0,-1),before);
      assert.ok(await page.evaluate(({key,cost})=>CWData.pools.portals[cost].some(c=>c.key===key),
        {key:after.at(-1),cost:iron?4:1}));
      assert.equal(await page.locator('.lower .unit:last-child.summoned').count(),1);
      if(iron)assert.equal(await page.locator('.self .armor').textContent(),'4');
      await centered();
      if(side==='left')await capture('result');
    }else if(scenario==='hyenas'){
      for(let turn=1;turn<=5;turn++){if(turn>1)await power();await next();}
      await drop('emperor','middle');await next();
      await drop('bash','.upper .unit[data-look=lion]');
      await drop('execute','.upper .unit[data-look=lion]');
      assert.equal(await page.locator('.upper .unit[data-look=hyena]').count(),2);
      assert.equal(await page.locator('.upper .guard').count(),0);
      await centered();
      await gesture(unit('emperor'),'.enemy .hero',false,async()=>{
        assert.ok(await page.locator('.enemy .hero.target.under-pointer').isVisible());
        await capture('attack');
      });
      await page.waitForSelector('.enemy .health:has-text("25")');
      assert.equal(await page.locator('.upper .unit[data-look=hyena]').count(),2);
      await capture('result');
    }else if(scenario==='placement'){
      await drop('trogg','right');await next();await centered();
      await drop('kobold','left');assert.deepEqual(await order(),['kobold','trogg']);
      await next();await centered();
      const preview=async()=>{
        await page.waitForTimeout(170);
        assert.equal(await page.locator('.placement').getAttribute('data-position'),'1');
        await centered();await capture('preview');
      };
      await drop('flameTotem','middle',true,preview);
      assert.equal(await page.locator('.placement').count(),0);
      assert.deepEqual(await order(),['kobold','trogg']);
      await drop('flameTotem','middle',false,preview);
      assert.deepEqual(await order(),['kobold','flameTotem','trogg']);
      assert.deepEqual(await page.locator('.lower .unit .atk').allTextContents(),['4','0','3']);
      await page.waitForTimeout(300);await centered();await capture('between');
      await next();await drop('horserider','right');
      assert.deepEqual(await order(),['kobold','trogg','horserider']);
    }else if(scenario==='targeted'){
      await next();await drop('beckoner','middle');await next();
      await drop('disciple','left');
      assert.equal(await page.locator('.placement').getAttribute('data-position'),'0');
      assert.equal(await page.locator('.self .mana b').textContent(),'3');
      await act('cancel');assert.deepEqual(await order(),['beckoner']);
      await drop('disciple','left');await click('.enemy .hero.target');
      assert.deepEqual(await order(),['disciple','beckoner']);
      assert.equal(await page.locator('.enemy .health').textContent(),'28');
    }else{
      for(const key of ['trogg','kobold','wolves','golem','power','valiant']){
        if(key==='power')await power();else await drop(key,'right');
        await next();
      }
      await drop('wolves','right');await drop('flameTotem','right');await power();
      assert.equal((await order()).length,7);
      await page.waitForTimeout(300);
      for(const width of mobile?[390,320,525]:[1366,1024,761]){
        await page.setViewportSize({...viewport,width});
        await centered();await capture(String(width));
      }
    }
    assert.deepEqual(errors,[]);console.log(tag,'passed');
  }catch(e){await capture('error');console.error(tag,errors);throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const mobile of [false,true]){
      const groups=process.argv.includes('--flame')?[[['flame']]]:[[['right'],['right','click']]];
      if(!process.argv.includes('--right')&&!process.argv.includes('--flame'))groups.push(
        [['flame']],
        [['hyenas'],['placement'],['targeted'],['full']],
        [['ironforge','left'],['ironforge','middle'],['ironforge','right'],['maelstrom','left']]
      );
      for(const group of groups){
        const outcomes=await Promise.allSettled(group.map(([k,side])=>run(browser,k,mobile,side)));
        const fails=outcomes.filter(t=>t.status==='rejected');
        if(fails.length)throw new AggregateError(fails.map(t=>t.reason),'Attack and placement checks');
      }
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
