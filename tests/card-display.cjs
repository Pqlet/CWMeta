// Browser checks for instance labels, mobile hand anchoring and notification position.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;
async function check(browser,mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:url.startsWith('file:')});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const select=sel=>page.locator(sel).first()[mobile?'tap':'click']();
  const act=name=>select('[data-action='+name+']');
  const bar=page.locator('#hand');
  const offset=()=>bar.evaluate(el=>el.scrollLeft);
  const right=()=>bar.evaluate(el=>el.scrollWidth-el.clientWidth-el.scrollLeft);
  const count=async n=>{
    assert.equal(await page.locator('.self .hand-count').innerText(),String(n));
    assert.equal(await page.locator('.hand-card').count(),n);
    assert.equal(await page.locator('.self .deck-count').innerText(),String(await page.evaluate(()=>window.game.players[0].deck.length)));
  };
  async function begin(keys,gear=false){
    await page.evaluate(spec=>window.spec=spec,{keys,gear});
    await act('start');await act('confirm');
    await bar.waitFor();
    await count(keys.length);
  }
  async function back(){await act('leave');await act('menu');}
  async function play(key){
    await select('.hand-card[data-key='+key+']');
    if(mobile && key!=='idol')await select('[data-confirm=yes]');
  }
  async function inspect(sel,source){
    const target=page.locator(sel).first();
    if(mobile)await target.tap();
    else await target.hover();
    const label=page.locator((mobile?'dialog[open]':'#peek')+' .card-origin');
    await label.waitFor();
    assert.equal(await label.innerText(),'Created by '+source);
    if(mobile)await act('close');
    else await page.mouse.move(1,1);
  }
  async function checkLayout(){
    for(const [width,height] of [[320,568],[360,740],[390,844],[540,760],[640,360],[761,620],[1000,800],[1366,768]]){
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(()=>{
        const result=[],box=el=>el.getBoundingClientRect();
        const hero=box(document.querySelector('.self .hero'));
        if(Math.abs(hero.left+hero.width/2-innerWidth/2)>1)result.push('hero shifted');
        for(const el of document.querySelectorAll('.self .card-counts>span')){
          const a=box(el);
          if(!a.width||a.left<0||a.right>innerWidth)result.push(el.innerText+' clipped');
          for(const node of document.querySelectorAll('.self .hero,.self .who,.self .gear')){
            const b=box(node);
            if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 &&
              Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)result.push('overlap '+node.className);
          }
        }
        const hand=document.querySelector('#hand');
        for(const node of hand.querySelectorAll('.card-origin')){
          if(box(node).bottom>box(hand).bottom+1||node.scrollWidth>node.clientWidth+1)result.push('source clipped '+node.innerText);
        }
        return result;
      });
      assert.deepEqual(issues,[],width+'px '+issues.join(', '));
    }
    await page.setViewportSize(viewport);
  }
  try{
    await page.goto(url,{timeout:50000});
    await act('sound');
    await page.evaluate(()=>{
      const {create,exchange}=CWRules;
      window.Worker=undefined;
      CWBot.choose=g=>CWRules.legal(g).find(a=>a.type==='play')||{type:'end'};
      CWRules.create=()=>create('shtan','hunter',9,0);
      CWRules.exchange=g=>{
        exchange(g);window.game=g;
        const [p,q]=g.players;
        p.mana=p.maxMana=10;q.maxMana=9;
        const card=key=>({key,id:g.nextId++});
        p.hand=window.spec.keys.map(k=>typeof k==='string'?card(k):{...card(k[0]),createdBy:k[1]});
        if(window.spec.gear)p.gear={key:'axe',atk:3,uses:2};
        q.hand=[card('brave')];q.deck=[card('coin')];
      };
    });
    if(mobile){
      await begin(['brave','brann','violet','idol']);
      await bar.evaluate(el=>{el.scrollLeft=el.scrollWidth;window.bar=el;});
      assert.ok(await offset()>0);
      await play('idol');await select('[data-action=branch][data-key=minion]');
      await count(3);await act('take');await count(4);
      assert.equal(await right(),0);
      assert.ok(await bar.evaluate(el=>el===window.bar));
      assert.equal(await page.locator('.hand-card:last-child .card-origin').textContent(),'Created by Raven Idol');
      await back();
    }
    await begin(['brave',['brave','monkey'],['brann','facelessManipulator'],'ghoul','azure','acolyte','lion','justicar','ironforge'],true);
    assert.equal(await offset(),0);
    assert.equal(await page.locator('.hand-card:first-child .card-origin').count(),0);
    await inspect('.hand-card:nth-child(2)','Golden Monkey');
    await checkLayout();
    if(mobile){
      await bar.evaluate(el=>el.scrollLeft=532);
      await page.waitForFunction(()=>document.querySelector('#hand').scrollLeft===532);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await page.setViewportSize({width:844,height:390});
      await select('.self .power');
      await page.setViewportSize(viewport);
      assert.equal(await offset(),532);
      await bar.evaluate(el=>el.scrollLeft=el.scrollWidth);
    }
    await play('ironforge');
    const locate=selector=>page.locator(selector).evaluate(el=>[el.offsetLeft,el.offsetTop]);
    const spell=await locate('.spell-cast');
    await count(8);
    await inspect('.lower .unit','Ironforge Portal');
    if(mobile){
      await page.setViewportSize({width:320,height:568});
      const icon=await page.locator('.lower .deathrattle').boundingBox();
      const field=await page.locator('.field').boundingBox();
      assert.ok(icon.y+icon.height<field.y+field.height-7);
      await page.setViewportSize(viewport);
    }
    if(mobile)await bar.evaluate(el=>el.scrollLeft=215);
    await act('end');
    await page.waitForSelector('.cpu-card',{state:'attached'});
    assert.deepEqual(await locate('.cpu-card'),spell);
    if(mobile)assert.equal(await offset(),215);
    await page.waitForSelector('.end-turn:enabled');
    await count(9);
    if(mobile)assert.equal(await offset(),215);
    await back();
    await begin([]);await checkLayout();await back();
    await begin(Array(10).fill('brave'));await checkLayout();
    assert.deepEqual(errors,[]);
    console.log(mobile?'Touch':'Desktop','hand counts and scroll, origin labels, spell and minion position passed.');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const mobile of [true,false])await check(browser,mobile);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
