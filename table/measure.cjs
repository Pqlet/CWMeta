// Run each renderer in its own Chrome process. Keep GPU sampling outside
// gameplay. Windows counters include Chrome's compositor and driver allocations.
const {chromium}=require('playwright');
const {mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const url=process.argv[2]||'http://127.0.0.1:8937/';
const repeats=Number(process.argv[3]||10);
const dest=path.join(__dirname,'../work/measurements');
async function footprint(cdp){
  if(process.platform!=='win32')return null;
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const ids=processInfo.map(p=>Number(p.id)).filter(Number.isInteger);
  const script=[
    '$ErrorActionPreference="Stop"',
    '$ids=@('+ids.join(',')+')',
    '$p=Get-Process -Id $ids -ErrorAction SilentlyContinue',
    '$gpu=@()',
    'try { $gpu=Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory | Where-Object { $_.Name -match "^pid_([0-9]+)_" -and $ids -contains [int]$Matches[1] }} catch {}',
    '[pscustomobject]@{privateBytes=($p|Measure-Object PrivateMemorySize64 -Sum).Sum;workingSet=($p|Measure-Object WorkingSet64 -Sum).Sum;dedicated=($gpu|Measure-Object DedicatedUsage -Sum).Sum;shared=($gpu|Measure-Object SharedUsage -Sum).Sum}|ConvertTo-Json -Compress'
  ].join(';');
  return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],
    {encoding:'utf8',windowsHide:true,timeout:30000}));
}
async function measure(v,mobile){
  const name=(mobile?'phone':'desktop')+'-'+v;
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-blink-features=ForceEagerMeasureMemory']});
  try {
    const cdp=await browser.newBrowserCDPSession();
    const profile={viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1};
    const pg=await browser.newPage(profile);
    const errors=[];
    pg.on('pageerror',e=>errors.push(e.message));
    pg.setDefaultTimeout(45000);
    const dev=await pg.context().newCDPSession(pg);
    await dev.send('Network.setCacheDisabled',{cacheDisabled:true});
    await dev.send('Performance.enable');
    const snapshot=async()=>{
      const {metrics}=await dev.send('Performance.getMetrics');
      return Object.fromEntries(metrics.map(m=>[m.name,m.value]));
    };
    const address=new URL('?view='+v,url).href;
    await pg.goto(address);
    await pg.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.lab?.load);
    const before=await footprint(cdp);
    const m1=await snapshot();
    const result=await pg.evaluate(async ({v,repeats})=>{
      const w=document.querySelector('iframe').contentWindow;
      return benchmark(w,w.lab,v,repeats,new AbortController().signal,()=>{});
    },{v,repeats});
    const m2=await snapshot();
    const after=await footprint(cdp);
    const times=[result.setup.ready];
    for(let i=1;i<repeats;i++){
      await pg.goto(address);
      await pg.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.lab?.load);
      times.push(await pg.evaluate(()=>document.querySelector('iframe').contentWindow.lab.load));
    }
    const costs={};
    for(const k of ['TaskDuration','LayoutCount','LayoutDuration','RecalcStyleCount','ScriptDuration'])costs[k]=m2[k]-m1[k];
    const driver=(await cdp.send('SystemInfo.getInfo')).gpu.devices[0]?.deviceString;
    if(errors.length)throw Error(errors.join(', '));
    const data={name,profile,driver,browser:browser.version(),before,after,costs,times,...result};
    await writeFile(path.join(dest,name+'.json'),JSON.stringify(data,null,2)+'\n');
    console.log(name,JSON.stringify({display:data.display,before,after,costs}));
  }finally{await browser.close()}
}
(async()=>{
  await mkdir(dest,{recursive:true});
  for(const mobile of [false,true])for(const v of ['a','b','c']){
    if(process.argv[4]&&!process.argv[4].includes((mobile?'m':'d')+v))continue;
    await measure(v,mobile);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
