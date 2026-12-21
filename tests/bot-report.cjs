const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=process.argv[2]||'docs/bots.html';
const link=base.startsWith('http')?new URL(base):pathToFileURL(base);
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of [1366,390,320]){
      const pg=await browser.newPage({offline:link.protocol==='file:',viewport:{width,height:width>500?800:844},hasTouch:width<500,isMobile:width<500});
      const errors=[];
      pg.on('pageerror',e=>errors.push(e.message));
      pg.setDefaultTimeout(7500);
      await pg.goto(link.href);
      const rows=pg.locator('tbody tr');
      assert.equal(await rows.count(),130);
      const check=async()=>{
        const overflow=await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
        assert.equal(overflow,false,'Horizontal overflow at '+width);
      };
      await check();
      assert.equal(await pg.locator('#era option').count(),11);
      await pg.selectOption('#sort','high');
      assert.equal(await pg.evaluate(()=>{const diffs=[...document.querySelectorAll('td:last-child span')].map(n=>Number(n.textContent));return diffs.every((x,i)=>!i||x<=diffs[i-1]);}),true);
      await pg.selectOption('#used','yes');
      const deployed=await rows.count();
      await pg.selectOption('#used','no');
      assert.equal(deployed+await rows.count(),130);
      await pg.selectOption('#used','');
      await pg.fill('#query','mill');
      assert.equal(await rows.count(),5);
      await check();
      if(process.env.CW_SHOTS)await pg.screenshot({path:path.join(process.env.CW_SHOTS,'comparison'+width+'.jpg'),quality:90});
      await pg.selectOption('#era','kft');
      assert.equal(await rows.count(),3);
      await pg.fill('#query','Dog');
      assert.equal(await rows.count(),1);
      assert.match(await rows.locator('a').getAttribute('href'),/list=kft19796/);
      await pg.fill('#query','no such deck');
      assert.equal(await rows.count(),0);
      assert.equal(await pg.locator('#new').textContent(),'—');
      const direct=new URL(link);direct.searchParams.set('q','Mill');
      await pg.goto(direct.href);
      assert.equal(await rows.count(),5);
      assert.deepEqual(errors,[]);
      console.log(width,'checked 130 decks, 5 Mill lists, both filters, links, sorting and zero results');
      await pg.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
