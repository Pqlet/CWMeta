// Open every historical card at desktop and mobile widths. Run against file: or Pages.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const shots=process.env.CW_SHOTS;
if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
async function check(browser,width,height){
  const base=process.argv[2]||pathToFileURL(path.resolve('docs/index.html')).href;
  const ctx=await browser.newContext({viewport:{width,height},offline:base.startsWith('file:'),hasTouch:width<700});
  const pg=await ctx.newPage();pg.setDefaultTimeout(5000);
  const errors=[];
  pg.on('pageerror',err=>errors.push(err.message));
  const shot=async n=>{if(shots)await pg.screenshot({path:path.join(shots,n+'-'+width+'.jpg'),quality:95});};
  const action=name=>pg.locator('[data-action="'+name+'"]').first().click();
  try{
    await pg.goto(base+(base.includes('?')?'&':'?')+'list=warrior',{timeout:30000});
    await pg.locator('.gallery-card').first().waitFor();
    // The old public link opens ShtanUdachi; the retired deck has no tab.
    assert.equal(await pg.locator('.archive-tabs [aria-pressed=true]').getAttribute('data-key'),'shtan');
    assert.equal(await pg.locator('.archive-tabs button').count(),16);
    assert.equal(await pg.locator('.archive-tabs [data-key=warrior]').count(),0);
    await shot('archive');
    const rim=await pg.locator('.gallery-card[data-key=justicar] .card-face').evaluate(el=>({
      top:getComputedStyle(el.querySelector('.card-image'),'::after').content,
      frame:getComputedStyle(el).backgroundImage.includes('conic-gradient'),
      edge:getComputedStyle(el,'::before').boxShadow.includes('inset')
    }));
    assert.deepEqual(rim,{top:'none',frame:true,edge:true});
    const seen=new Set(),overflow=[];
    for(const [k,num] of Object.entries({"shaman":17,"druid":18,"hunter":18,"shtan":19,"soggoth":20,"cthun":20,"freeze":18,"tempo":17,"rogue":18,"warlock":16,"nzoth":21,"paladin":20,"dragon":20,"token":19,"face":17,"yogg":19})){
      await pg.locator('.archive-tabs [data-key='+k+']').click();
      if(['cthun','freeze','rogue','dragon','yogg'].includes(k))await shot(k);
      assert.ok(await pg.locator('.archive-tabs button').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)));
      const rows=await pg.locator('.gallery-card').evaluateAll(nodes=>nodes.map(el=>{
        const text=el.querySelector('.effect'),title=el.querySelector('strong');
        const printed=CWData.cards[el.dataset.key].text;
        if(text.textContent!==printed||!el.getAttribute('aria-label').endsWith(printed))
          throw Error('Deck description mismatch for '+el.dataset.key);
        const range=document.createRange();range.selectNodeContents(text);
        return {key:el.dataset.key,count:Number(el.querySelector('.copies').textContent.slice(1)),
          wide:title.scrollWidth-title.clientWidth,tall:Math.ceil(range.getBoundingClientRect().height-text.clientHeight),
          clipName:title.scrollHeight-title.clientHeight,art:!!getComputedStyle(el.querySelector('.tile')).backgroundImage.startsWith('url')};
      }));
      assert.equal(rows.length,num);
      assert.equal(rows.reduce((n,r)=>n+r.count,0),30);
      if(k==='yogg'){
        for(const key of ['malygos','yoggsaronHopesEnd'])assert.equal(rows.find(r=>r.key===key)?.count,1);
      }
      for(const row of rows) {
        seen.add(row.key);
        assert.equal(row.art,true);
        if(row.wide>1||row.tall>3||row.clipName>1)overflow.push(row);
      }
    }
    assert.equal(seen.size,173);
    await pg.locator('.archive-tabs [data-key=soggoth]').click();
    await pg.locator('.gallery-card[data-key=elise]').click();
    await pg.locator('.linked-card[data-key=monkey]').click();
    assert.match(await pg.locator('.card-caption').textContent(),/LOE_019t2/);
    await action('close');await action('close');
    await pg.locator('.archive-tabs [data-key=hunter]').click();
    await pg.locator('.gallery-card[data-key=infested]').click();
    await pg.locator('dialog .linked-card[data-key=spider]').click();
    assert.equal(await pg.locator('#modal-heading').textContent(),'Spider');
    assert.match(await pg.locator('.card-caption').textContent(),/OG_216a/);
    await action('close');
    assert.equal(await pg.locator('#modal-heading').textContent(),'Infested Wolf');
    await action('close');
    await pg.locator('.archive-tabs [data-key=shtan]').click();
    await pg.fill('#find-card','Justicar');
    assert.equal(await pg.locator('.gallery-card:visible').count(),1);
    await pg.locator('.gallery-card[data-key=justicar]').click();
    await shot('justicar');
    assert.equal(await pg.locator('#modal-heading').textContent(),'Justicar Trueheart');
    assert.deepEqual(await pg.locator('.detail .badge-value').allTextContents(),['6','6','3']);
    await action('close');assert.equal(await pg.locator('#find-card').inputValue(),'Justicar');
    await pg.fill('#find-card','');
    await pg.locator('.gallery-card[data-key=brawl]').click();
    await action('next-card');await pg.keyboard.press('ArrowLeft');
    assert.equal(await pg.locator('#modal-heading').textContent(),'Brawl');
    await action('close');
    await action('choose');
    await pg.mouse.move(2,2);
    await shot('menu');
    await action('start');await shot('first');
    await action('confirm');await pg.waitForSelector('.end-turn:not([disabled])',{timeout:12000});
    await shot('game');
    console.log(JSON.stringify({width,unique:seen.size,overflow,errors}));
    assert.deepEqual(errors,[]);
    assert.deepEqual(overflow,[]);
  }catch(e){await shot('error');console.error(errors);throw e;}finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const dims of [[1280,800],[525,750],[390,844],[320,640]])await check(browser,...dims);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
