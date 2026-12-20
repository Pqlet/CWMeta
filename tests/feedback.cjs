// Run against the local room build. A supplied Pages URL uses a simulated response
// unless --send-check is passed explicitly for a single deployment receipt.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const out=process.env.CW_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
const url=process.argv[2]||pathToFileURL(path.resolve('work/rooms.html')).href;
const live=!url.startsWith('file:');
const sendCheck=process.argv.includes('--send-check');
const local='http://127.0.0.1:8794';
const headers={Authorization:'Bearer local-cwmeta-test-only'};
async function check(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
  const errors=[],reports=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const tap=sel=>page.locator(sel)[mobile?'tap':'click']();
  const act=key=>tap('[data-action='+key+']');
  const feedback=()=>tap('header [data-action=feedback]');
  const dialog=page.locator('dialog[open]');
  const message=page.locator('#feedback-text');
  const submit='.feedback-form button[type=submit]';
  const send=page.locator(submit);
  const resetKeyboard=()=>page.evaluate(()=>{
    delete visualViewport.height;
    delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event('resize'));
  });
  async function checkSendFits(){
    const visible=await send.evaluate(button=>{
      const rect=button.getBoundingClientRect(),panel=button.closest('dialog').getBoundingClientRect();
      const {height,offsetTop}=visualViewport;
      return rect.top>=Math.max(offsetTop,panel.top) && rect.bottom<=Math.min(offsetTop+height,panel.bottom)
        && rect.left>=0 && rect.right<=innerWidth && rect.height>=44;
    });
    assert.ok(visible,'Send must fit above the keyboard and inside the dialog');
  }
  const shot=async label=>{
    if(!out)return;
    if(!mobile)await page.mouse.move(1,1);
    await page.screenshot({path:path.join(out,'feedback-'+label+'-'+page.viewportSize().width+'.jpg'),quality:92});
  };
  async function fit(stage){
    const bounds=await page.evaluate(()=>{
      const box=sel=>document.querySelector(sel).getBoundingClientRect();
      const b=box('.brand'),n=box('nav'),f=box('header .feedback-btn span');
      return {brand:b.right,nav:n.left,end:n.right,width:innerWidth,label:f.width};
    });
    assert.ok(bounds.brand<=bounds.nav+1&&bounds.end<=bounds.width+1&&bounds.label>0,stage+JSON.stringify(bounds));
  }
  try{
    await page.goto(url,{timeout:55000});
    await act('sound');
    const sizes=mobile?[[320,568],[360,740],[375,800],[390,844],[412,720],[480,800],[491,650],[568,320],[390,844]]:
      [[761,880],[850,680],[966,760],[1024,690],[1121,780],[1366,768]];
    for(const [w,h] of sizes){
      await page.setViewportSize({width:w,height:h});
      await fit('menu');
      if([320,390,1366].includes(w))await shot('menu');
    }
    await feedback();
    assert.ok(await send.isDisabled());
    await message.fill('    ');assert.ok(await send.isDisabled());
    await message.fill('');
    await tap('.feedback-kinds label:has-text("Idea")');
    const text='Improve the turn log. Пример <b>текст</b>';
    await message.fill(text);
    await shot('form');
    if(!mobile)await page.keyboard.press('Escape');
    else await act('close');
    await page.reload({timeout:55000});await act('sound');
    await feedback();
    assert.equal(await message.inputValue(),text);
    assert.equal(await page.locator('input[name=kind]:checked').inputValue(),'idea');
    const endpoint='**/v1/feedback';
    await page.route(endpoint,route=>route.abort('internetdisconnected'));
    await tap(submit);
    await page.getByText('Not sent.',{exact:false}).waitFor();
    assert.equal(await message.inputValue(),text);
    await page.unroute(endpoint);
    if(mobile){
      // Drop the first reply. Retrying one tap must reuse the saved report ID.
      const attempts=[];
      const savedId=await page.evaluate(()=>JSON.parse(localStorage.getItem('cwmeta.feedback.draft')).id);
      await page.route(endpoint,route=>{
        attempts.push(route.request().postDataJSON());
        return attempts.length===1?route.abort('connectionreset'):route.fulfill({status:201,json:{id:42}});
      });
      await tap(submit);
      await dialog.getByText('Feedback sent',{exact:true}).waitFor();
      assert.equal(attempts.length,2);
      assert.equal(attempts[0].id,savedId);
      assert.deepEqual(attempts[0],attempts[1]);
      await tap('.feedback-panel .primary');
      await page.unroute(endpoint);
    }else{
      await message.fill('');
      await act('close');
    }
    await tap('.hero-card[data-key=hunter]');
    await act('rivals');await tap('[data-action=set-rival][data-key=warrior]');
    await page.evaluate(()=>{
      const {create,exchange}=CWRules;
      CWRules.create=(one,two)=>create(one,two,24,0);
      CWRules.exchange=(g,choices)=>{
        exchange(g,choices);
        window.reportGame=g;
      };
    });
    await act('start');
    for(const [width,height] of sizes){await page.setViewportSize({width,height});await fit('opening');}
    await feedback();
    assert.match(await page.locator('.feedback-match small').textContent(),/Opening hand/);
    await act('close');await act('confirm');
    await page.locator('.end-turn:not(:disabled)').waitFor({timeout:20000});
    for(const [width,height] of sizes){await page.setViewportSize({width,height});await fit('game');}
    await shot('game');
    const before=await page.locator('.hand-card').count();
    await page.evaluate(()=>{
      const g=window.reportGame;
      g.turn=3;
      const action={turn:2,side:1,results:[],heroes:g.players.map(({hp,armor})=>({hp,armor}))};
      g.history.push({...action,msg:'The Coin'},{...action,msg:'Armor Up!'},
        {...action,hidden:true,msg:'Hidden Secret'},{...action,side:0,msg:'Player card'});
    });
    await feedback();
    assert.match(await page.locator('.feedback-match small').textContent(),/2 recent bot actions/);
    assert.equal(await page.locator('[name=attach]').isChecked(),false);
    await tap('.feedback-match');
    await message.fill('CWMeta deployment check · in-game feedback');
    await shot('in-game');
    if(mobile){
      for(const [width,height] of [[568,320],[812,375],[390,844]]){
        await page.setViewportSize({width,height});
        await page.waitForFunction(()=>visualViewport.height===innerHeight);
        await checkSendFits();
        if(width>400)await shot('landscape');
        if(width===568)continue;
        await message.tap();
        // Emulate a keyboard panning the page without resizing the layout viewport.
        await page.evaluate(visible=>{
          Object.defineProperties(visualViewport,{
            height:{value:visible,configurable:true},offsetTop:{value:60,configurable:true}
          });
          visualViewport.dispatchEvent(new Event('resize'));
        },width>400?160:360);
        await checkSendFits();
        assert.ok(await message.evaluate(input=>{
          const rect=input.getBoundingClientRect();
          return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===input;
        }),'Text must still be visible while typing');
        await shot('keyboard');
        if(width>400)await resetKeyboard();
      }
      // Some mobile browsers omit click after a drag or keyboard dismissal.
      await send.evaluate(button=>button.addEventListener('touchstart',e=>e.preventDefault(),{once:true,passive:false}));
    }
    page.on('request',req=>{
      if(req.method()==='POST'&&req.url().endsWith('/v1/feedback'))reports.push(req.postDataJSON());
    });
    if(live&&(!sendCheck||mobile))await page.route(endpoint,route=>route.fulfill({status:201,json:{id:42}}));
    await tap(submit);
    await dialog.getByText('Feedback sent',{exact:true}).waitFor({timeout:16000});
    if(mobile)await resetKeyboard();
    assert.equal(reports.length,1);
    const [report]=reports;
    assert.deepEqual(Object.keys(report).sort(),['context','id','kind','message']);
    assert.deepEqual(report.context,{mode:'solo',turn:3,phase:'play',deck:'hunter',opponent:'warrior',
      botActions:[{turn:2,action:'The Coin'},{turn:2,action:'Armor Up!'}]});
    const receipt=Number((await dialog.locator('p').textContent()).match(/#(\d+)/)[1]);
    assert.ok(receipt>0);await shot('sent');
    await tap('.feedback-panel .primary');
    assert.equal(await page.locator('.hand-card').count(),before);
    await feedback();assert.equal(await message.inputValue(),'');
    await act('close');await act('end');
    await page.locator('.end-turn:not(:disabled)').waitFor({timeout:20000});
    if(!live){
      const again=await fetch(local+'/v1/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(report)});
      assert.deepEqual(await again.json(),{id:receipt});
      const backlog=local+'/v1/backlog';
      assert.equal((await fetch(backlog)).status,401);
      const read=async()=>await (await fetch(backlog,{headers})).json();
      const item=(await read()).items.find(r=>r.id===receipt);
      assert.equal(item.message,report.message);assert.deepEqual(item.context,report.context);
      const close=await fetch(backlog+'/'+receipt+'/done',{method:'POST',headers});
      assert.equal(close.status,200);
      assert.ok(!(await read()).items.some(r=>r.id===receipt));
    }
    assert.deepEqual(errors,[]);
    console.log(mobile?'Phone':'Desktop','menu, draft, offline failure, mulligan, match, receipt and resume passed',receipt);
  }catch(err){
    await shot('error');console.error(errors,await dialog.locator('p').allTextContents());throw err;
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [false,true])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
