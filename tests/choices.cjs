// Seed 227 puts all seven Druid choices in hand on the same live turn.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const pointer=require('./pointer.cjs');
const url=process.argv[2]||pathToFileURL(path.resolve('docs/index.html')).href;
const shots=process.env.CW_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

async function check(browser,mobile,tracking){
  const viewport=mobile?{width:390,height:844}:{width:1203,height:807};
  const ctx=await browser.newContext({viewport,offline:url.startsWith('file:'),hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(8000);
  page.on('pageerror',err=>errors.push(err.message));
  const tag=mobile?'phone':'desk';
  const action=(a,k)=>'[data-action='+a+']'+(k?'[data-key='+k+']':'');
  const use=async sel=>mobile?page.locator(sel).first().tap():page.locator(sel).first().click();
  const act=(a,k)=>use(action(a,k));
  const hand=k=>'.hand-card.playable[data-key='+k+']';
  const mana=async()=>Number(await page.locator('.self .mana b').textContent());
  const modal=page.locator('dialog.choices[open]');
  async function checkLayout(name){
    await modal.waitFor();
    await page.mouse.move(1,1);
    await modal.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished)));
    if(shots)await page.screenshot({path:path.join(shots,tag+'-'+name+'.jpg'),quality:95});
    const faults=await modal.evaluate(el=>{
      const errors=[];
      for(const node of el.querySelectorAll('h2,button,strong,.choice-effect,.choice-effect span,.card-face')){
        const box=node.getBoundingClientRect();
        if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight)errors.push('clipped '+node.textContent);
        if(node.matches('strong,.choice-effect')&&(node.scrollHeight>node.clientHeight+1||node.scrollWidth>node.clientWidth+1))
          errors.push('overflow '+node.textContent);
      }
      const buttons=[...el.querySelectorAll('.branches button,.offers button')].map(e=>e.getBoundingClientRect());
      for(let i=1;i<buttons.length;i++){
        const a=buttons[i-1],b=buttons[i];
        if(a.right>b.left&&a.bottom>b.top)errors.push('overlap');
      }
      return errors;
    });
    assert.deepEqual(faults,[],name+' '+faults.join(', '));
  }
  try{
    await page.addInitScript(seed=>{Math.random=()=>seed/4294967296;},tracking?2:227);
    await page.goto(url,{timeout:40000});await act('sound');
    if(!tracking)await require('./replay-opponent.cjs')(page);
    await act('pick',tracking?'hunter':'druid');
    await act('rivals');await act('set-rival','warrior');
    await act('start');await act('speed');await act('confirm');
    if(tracking){
      await use(hand('tracking'));
      if(mobile)await use('dialog[open] [data-confirm]');
    }else{
      for(let i=0;i<6;i++){
        await act('end');await page.waitForSelector('.end-turn:not([disabled])');
      }
      for(const key of ['ancient','nourish','rage','roots','mire','idol','wrath']){
        await use(hand(key));
        await checkLayout(key);
        const pictures=await modal.locator('.choice-image .tile').evaluateAll(nodes=>nodes.map(el=>{
          const style=getComputedStyle(el);
          return style.backgroundImage==='none'?'':el.className+style.backgroundPosition;
        }));
        assert.equal(pictures.length,2);
        assert.ok(pictures.every(Boolean)&&pictures[0]!==pictures[1]);
        if(key==='wrath'){
          assert.deepEqual(await modal.locator('strong').allTextContents(),['Wrath','Wrath']);
          for(const [width,height] of mobile?[[320,568],[740,360]]:[[1024,600],[1440,900]]){
            await page.setViewportSize({width,height});await checkLayout(key+width);
          }
          await page.setViewportSize(viewport);
        }
        if(!mobile&&key==='rage')await page.keyboard.press('Escape');
        else if(!mobile&&key==='mire')await modal.click({button:'right'});
        else await act('close');
        assert.equal(await modal.count(),0);
        assert.equal(await mana(),7);
        assert.equal(await page.locator('.hand-card').count(),10);
      }
      // The remaining fatigue list has two 2/2 Oracles on this turn.
      const oracle=page.locator('.upper .unit[data-look=oracle]').first();
      const target='.upper .unit[data-id="'+await oracle.getAttribute('data-id')+'"]';
      assert.equal(await page.locator(target+' .life').textContent(),'2');
      if(mobile){
        await use(hand('wrath'));await act('branch','damage');
        await use(target+'.target');
      }else{
        const {gesture}=await pointer(page,false,async()=>{});
        await gesture(hand('wrath'),target,false,null,true);
        await page.keyboard.press('ArrowRight');
        assert.equal(await modal.locator(':focus').getAttribute('data-key'),'cycle');
        await page.keyboard.press('Enter');
      }
      if(mobile)await page.locator(target).waitFor({state:'detached'});
      else assert.equal(await page.locator(target+' .life').textContent(),'1');
      assert.equal(await mana(),5);
      assert.equal(await page.locator('.hand-card').count(),mobile?9:10);
      await use(hand('idol'));await act('branch','spell');
    }
    await checkLayout(tracking?'tracking':'discover');
    assert.equal(await modal.locator('.offers button').count(),3);
    assert.equal(await modal.locator('.choice-cancel').count(),0);
    await page.keyboard.press('Escape');
    assert.equal(await modal.count(),1);
    const chosen=await modal.locator('[data-action=take]').first().getAttribute('data-id');
    await act('take');
    assert.equal(await modal.count(),0);
    assert.equal(await page.locator('.hand-card[data-id="'+chosen+'"]').count(),1);
    assert.deepEqual(errors,[]);
    console.log(tag,tracking?'Tracking':'all branches, Wrath and Discover','passed');
  }catch(err){
    if(shots)await page.screenshot({path:path.join(shots,tag+'-error-'+tracking+'.jpg')});
    throw err;
  }finally{await ctx.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const jobs=[false,true].flatMap(mobile=>[false,true].map(tracking=>check(browser,mobile,tracking)));
    const results=await Promise.allSettled(jobs);
    const failed=results.filter(res=>res.status==='rejected');
    if(failed.length)throw new AggregateError(failed.map(res=>res.reason),'Choice checks failed');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
