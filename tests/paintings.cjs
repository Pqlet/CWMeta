// Check every sprite in the single-file download or the Pages build.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL('CWMeta.html').href;

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({offline:url.startsWith('file:')});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(url,{timeout:60000});
    const result=await page.evaluate(async()=>{
      const frame=document.createElement('div');
      frame.style.cssText='position:fixed;left:-600px;top:0;width:120px;height:120px';
      document.body.append(frame);
      const failures=[],seen=new Set();
      const background=new Image();
      background.src=getComputedStyle(document.querySelector('.sky')).backgroundImage.match(/url\("([^"]+)"\)/)[1];
      const embedded=background.src.startsWith('data:image/webp;base64,');
      await background.decode();
      if(background.naturalWidth!==1672||background.naturalHeight!==941)failures.push('valley dimensions');
      for(const [sheet,keys] of Object.entries(CWPaintings.sheets)){
        const uri=key=>{
          if(key==='hero-preview-bandages')return CWArt.paintedPortrait('bandages');
          if(key.startsWith('hero-')&&CWData.classes[key.split('-')[1]])return CWArt.portrait(...key.split('-').slice(1));
          return CWArt.tile(key);
        };
        const cells=[...keys.entries()].filter(([,key])=>key!==null);
        frame.innerHTML=cells.map(([,key])=>uri(key)).join('');
        const img=new Image();
        img.src=getComputedStyle(frame.firstElementChild).backgroundImage.slice(5,-2);
        if(embedded?!img.src.startsWith('data:image/webp;base64,'):!new URL(img.src).pathname.endsWith('/art/'+sheet+'.webp'))throw Error('Wrong image '+sheet);
        await img.decode();
        const cols=keys.length===3?3:Math.sqrt(keys.length),rows=keys.length/cols;
        if(Math.abs(img.naturalWidth/cols-img.naturalHeight/rows)>1)failures.push(sheet+' shape');
        const cellSize=sheet.startsWith('heroes-')?(keys.length===1?1024:512):
          ({1:512,4:384,16:256,25:220})[keys.length];
        if(img.naturalWidth!==cols*cellSize||img.naturalHeight!==rows*cellSize)failures.push(sheet+' resolution');
        for(const [j,el] of [...frame.children].entries()){
          const style=getComputedStyle(el),[i,key]=cells[j];
          if(el.dataset.art!==key||!el.classList.contains('oil-'+sheet))failures.push(key+' mapping');
          const h=parseFloat(style.backgroundSize.split(' ')[1])/100;
          const x=parseFloat(style.backgroundPositionX)/100;
          const y=parseFloat(style.backgroundPositionY)/100;
          // The centre of the visible window must match the centre of its cell.
          const cell=(pos,len)=>((len-1)*pos+.5)/len;
          if(!Number.isFinite(h+x+y)||Math.abs(cell(x,h*cols/rows)*cols-(i%cols+.5))>.002||
             Math.abs(cell(y,h)*rows-(Math.floor(i/cols)+.5))>.002)failures.push(key+' coordinates');
          seen.add(sheet+':'+x+','+y);
        }
      }
      frame.remove();
      return {unique:seen.size,expected:Object.values(CWPaintings.sheets).flat().filter(k=>k!==null).length,
        cards:Object.keys(CWData.cards).length,sheets:Object.keys(CWPaintings.sheets).length,failures};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(result.failures,[]);
    assert.equal(result.unique,result.expected);
    console.log(result);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
