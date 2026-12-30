// Check the public entry points on localhost or against a deployed Pages URL.
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile,mkdir}=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function serve(){
  const server=createServer(async(req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    const file=path==='/CWMeta/'?'index.html':path.slice('/CWMeta/'.length);
    if(!path.startsWith('/CWMeta/')||!/^(index\.html|CWMeta\.html|art\/[\w-]+\.webp)$/.test(file)){
      res.writeHead(404).end();return;
    }
    try{
      const data=await readFile('docs/'+file);
      res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':'image/webp','Cache-Control':'public,max-age=600'});
      res.end(data);
    }catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return server;
}
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const server=process.argv[2]?null:await serve();
  const base=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/CWMeta/';
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push([r.status(),r.url()]);});
    const load=async href=>{
      await page.goto(href,{timeout:60000});
      await page.waitForSelector('.hero-card');
      const info=await page.evaluate(()=>{
        const doc=performance.getEntriesByType('navigation')[0];
        const files=performance.getEntriesByType('resource').filter(r=>r.name.includes('/art/'));
        return {era:CWData.seasonId,html:doc.decodedBodySize,totalKB:Math.round((doc.transferSize+files.reduce((s,r)=>s+r.transferSize,0))/1000),
          sheets:files.length,cached:files.filter(r=>!r.transferSize).length,active:document.getAnimations().filter(a=>a.effect.getTiming().iterations===Infinity).length};
      });
      console.log(info);
      assert.ok(info.html<1500000);
      assert.ok(info.sheets>1&&info.sheets<20);
      assert.equal(info.active,0);
      return info;
    };
    assert.equal((await load(base)).era,'kara');
    const later=new URL(base);later.searchParams.set('meta','kft');
    const other=await load(later.href);
    assert.equal(other.era,'kft');
    if(server)assert.ok(other.cached>0);
    const download=new URL(base);download.searchParams.set('download','');
    const [file]=await Promise.all([page.waitForEvent('download',{timeout:75000}),page.goto(download.href)]);
    assert.equal(file.suggestedFilename(),'CWMeta.html');
    await mkdir('work/perf',{recursive:true});
    const path='work/perf/download.html';
    await file.saveAs(path);
    const clean=b=>b.toString().replaceAll('\r\n','\n');
    assert.ok(clean(await readFile(path))===clean(await readFile('docs/CWMeta.html')),'download differs from build');
    const offline=await browser.newPage({offline:true});
    offline.on('pageerror',e=>errors.push(e.message));
    offline.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url().slice(0,100));});
    await offline.goto(pathToFileURL(path).href);
    await offline.locator('[data-action=start]').click();
    await offline.locator('[data-action=confirm]').click();
    await offline.waitForSelector('.end-turn:not(:disabled)');
    assert.deepEqual(errors,[]);
    console.log('Portable download starts offline. No external requests.');
  }finally{if(server)server.close();await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
