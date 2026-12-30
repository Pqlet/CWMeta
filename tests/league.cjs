// Run against the portable results file or a live Pages link.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {mkdir,readFile}=require('node:fs/promises');
const assert=require('node:assert/strict');

(async()=>{
  const url=process.argv[2]||pathToFileURL('docs/meta.html').href;
  await mkdir('work/league',{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of [1366,390,320]){
      const page=await browser.newPage({viewport:{width,height:width>400?800:844},offline:url.startsWith('file:'),hasTouch:width<400});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',r=>errors.push(r.url()));
      const click=sel=>page.locator(sel)[width<400?'tap':'click']();
      const count=async(id,n)=>assert.equal(await page.locator('#'+id+' tr:not(:has(.empty))').count(),n);
      const csv=async(id,n)=>{
        const [file]=await Promise.all([page.waitForEvent('download'),click('#'+id)]);
        const lines=(await readFile(await file.path(),'utf8')).split(/\r?\n/);
        assert.equal(lines.length,n+1);
        assert.ok(lines[0].includes('win_pct'));
      };
      const fit=async()=>{
        const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('nav,.scroll,.head,.bar,.metrics')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.tagName,el.className,el.scrollWidth,el.clientWidth]));
        assert.deepEqual(overflow,[],String(width)+' px '+JSON.stringify(overflow));
      };
      await page.goto(url,{timeout:60000});
      await page.waitForSelector('#rankings .active',{timeout:6000});
      await count('rankings',230);
      await count('versus',229);
      await fit();
      await page.screenshot({path:'work/league/world-'+width+'.png',fullPage:true});
      if(width>400){
        await csv('rankingCsv',230);
        await csv('matchCsv',26335);
      }
      await page.selectOption('#hero','warrior');
      await page.fill('#find','mill');
      assert.ok(await page.locator('#rankings button').count()>0);
      await click('#rankings tr:first-child button');
      assert.match(await page.textContent('#chosen'),/mill/i);
      const list=new URL(await page.getAttribute('#open','href'),page.url()).searchParams.get('list');
      assert.equal(new URL(page.url()).searchParams.get('deck'),list);
      await page.reload();
      assert.match(await page.textContent('#chosen'),/mill/i);
      await page.selectOption('#by','era');
      await count('versus',11);
      await page.selectOption('#by','hero');
      await count('versus',9);
      await page.selectOption('#order','1');
      await page.fill('#rival','mage');
      await count('versus',1);
      await page.selectOption('#era','kft');
      assert.equal(new URL(page.url()).searchParams.get('scope'),'kft');
      const n=await page.locator('#rankings button').count();
      assert.ok(n>=20&&n<230);
      await count('versus',n-1);
      await click('[data-mode=leaders]');
      await count('rankings',8);
      await count('versus',7);
      await fit();
      if(width>400)await csv('matchCsv',28);
      await page.screenshot({path:'work/league/leaders-'+width+'.png',fullPage:true});
      await click('[data-mode=native]');
      assert.equal(await page.inputValue('#era'),'kft');
      await count('rankings',n);
      await page.selectOption('#era','kc');
      await count('rankings',20);await count('versus',19);
      await page.fill('#find','Cubelock');
      await count('rankings',2);await click('#rankings tr:first-child button');
      assert.match(await page.textContent('#subtitle'),/760 games/);
      await fit();
      if(width>400)await csv('matchCsv',190);
      await page.screenshot({path:'work/league/kc-'+width+'.png',fullPage:true});
      assert.deepEqual(errors,[]);
      console.log(width+'px. Rankings, matchups, saved deck, grouping and era switch passed.');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
