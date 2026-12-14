const assert=require('node:assert/strict');
// Shared browser pointer gestures. The touch checks use real browser input.
module.exports=async function pointer(page,mobile,capture){
  const touch=mobile?await page.context().newCDPSession(page):null;
  async function point(sel){
    const b=await page.locator(sel).first().boundingBox();assert.ok(b,sel);
    return {x:b.x+b.width/2,y:b.y+b.height/2};
  }
  async function gesture(from,to,cancel=false,hold,expectDialog=false) {
    if(mobile&&from.startsWith('.hand-card'))await page.locator(from).first().scrollIntoViewIfNeeded();
    const a=await point(from),b=typeof to==='string'?await point(to):to;
    const finger=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});
    if(mobile) await finger('touchStart',a.x,a.y);
    else {await page.mouse.move(a.x,a.y);await page.mouse.down();}
    for(let i=1;i<=8;i++){
      const x=a.x+(b.x-a.x)*i/8,y=a.y+(b.y-a.y)*i/8;
      if(mobile) await finger('touchMove',x,y);
      else await page.mouse.move(x,y);
    }
    await page.waitForSelector('.drag-layer');
    if(from==='.self .hero')await page.waitForSelector('.flying-hero');
    if(!cancel && typeof to==='string') {
      await page.waitForSelector('.legal-drop');await capture('drop');
    }
    if(hold)await hold();
    if(mobile) await finger(cancel?'touchCancel':'touchEnd');
    else {if(cancel) await page.keyboard.press('Escape');await page.mouse.up();}
    await page.waitForSelector('.drag-layer',{state:'detached'});
    assert.equal(await page.locator('dialog[open]').count(),expectDialog?1:0);
  }

  return {point,gesture,touch};
};
