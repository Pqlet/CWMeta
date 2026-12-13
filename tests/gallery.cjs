// Open every historical card at desktop and mobile widths. Run against file: or Pages.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const shots=process.env.CW_SHOTS;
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
    await shot('archive');
    const seen=new Set(),overflow=[];
    for(const [k,num] of Object.entries({warrior:17,hunter:18,druid:18,shaman:17})){
      await pg.locator('.archive-tabs [data-key='+k+']').click();
      const rows=await pg.locator('.gallery-card').evaluateAll(nodes=>nodes.map(el=>{
        const text=el.querySelector('.effect'),title=el.querySelector('strong');
        const range=document.createRange();range.selectNodeContents(text);
        return {key:el.dataset.key,count:Number(el.querySelector('.copies').textContent.slice(1)),
          wide:title.scrollWidth-title.clientWidth,tall:Math.ceil(range.getBoundingClientRect().height-text.clientHeight),
          clipName:title.scrollHeight-title.clientHeight,art:!!getComputedStyle(el.querySelector('.tile')).backgroundImage.startsWith('url')};
      }));
      assert.equal(rows.length,num);
      assert.equal(rows.reduce((n,r)=>n+r.count,0),30);
      for(const row of rows) {
        seen.add(row.key);
        assert.equal(row.art,true);
        if(row.wide>1||row.tall>3||row.clipName>1)overflow.push(row);
      }
    }
    assert.equal(seen.size,66);
    await pg.locator('.archive-tabs [data-key=hunter]').click();
    await pg.locator('.gallery-card[data-key=infested]').click();
    await pg.locator('dialog .linked-card[data-key=spider]').click();
    assert.equal(await pg.locator('#modal-heading').textContent(),'Spider');
    assert.match(await pg.locator('.card-caption').textContent(),/OG_216a/);
    await action('close');
    assert.equal(await pg.locator('#modal-heading').textContent(),'Infested Wolf');
    await action('close');
    await pg.locator('.archive-tabs [data-key=warrior]').click();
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
