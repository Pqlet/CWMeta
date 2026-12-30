// Simulate a bad planner reply. A solo turn must still return to the player.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({offline:true});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(pathToFileURL('CWMeta.html').href+'?meta=kft');
    await page.evaluate(()=>{
      const {create}=CWRules;
      CWRules.create=()=>window.match=create('kft19304','kft19985',1103314091,0);
      window.attempts=0;
      window.Worker=class {
        postMessage({id}){
          ++window.attempts;
          this.onmessage({data:{id,move:{type:'play',id:104,target:106}}});
        }
        terminate(){}
      };
      for(const act of ['sound','start','speed','confirm'])document.querySelector('[data-action='+act+']').click();
    });
    await page.locator('.end-turn').click();
    await page.waitForFunction(()=>attempts===1&&match.active===0&&match.turn===3,null,{timeout:6000});
    await page.waitForSelector('.end-turn:enabled',{timeout:3000});
    assert.deepEqual(errors,[]);
    console.log('Invalid local planner action recovered. The player can act on turn 3.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
