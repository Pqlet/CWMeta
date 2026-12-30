// Run against a local Wrangler instance, or pass the URL of the published game.
// Both seats belong to this test. Never log the private invitation or seat keys.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function run(){
  const url=new URL(process.argv[2]||'http://127.0.0.1:8794/play/');
  url.searchParams.set('meta','kc');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const one=await browser.newPage({viewport:{width:1366,height:768}});
    const two=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    for(const page of [one,two]){
      page.setDefaultTimeout(30000);
      page.on('pageerror',error=>errors.push(error.message));
    }
    const act=(page,key)=>page.locator('[data-action='+key+']').first().click();
    await one.goto(url.href,{timeout:60000});
    assert.equal(await one.locator('.variant.chosen').getAttribute('data-deck'),'kc25131');
    await act(one,'friend');
    const invite=new URL(await one.locator('#friend-link').inputValue());
    assert.equal(invite.searchParams.get('meta'),'kc');
    assert.equal(invite.origin+invite.pathname,url.origin+url.pathname);
    await two.goto(invite.href,{timeout:60000});
    await two.locator('[data-deck=kc25071] .variant-pick').click();
    assert.equal(await two.locator('.variant.chosen').getAttribute('data-deck'),'kc25071');
    await act(two,'join');
    for(const page of [one,two])await page.locator('.opening-rival').waitFor();
    for(const page of [one,two])await act(page,'confirm');
    for(const page of [one,two])await page.locator('.hand-card').first().waitFor();
    const [active,other]=await one.locator('.end-turn:not(:disabled)').count()?[one,two]:[two,one];
    await act(active,'end');
    await other.locator('.end-turn:not(:disabled)').waitFor();
    assert.deepEqual(errors,[]);
    await act(other,'leave');
    console.log('December invitation, both Cubelocks, opening hands and turn transfer passed.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(String(e).replace(/[0-9a-f]{32,}/gi,'[redacted]'));process.exitCode=1;});
