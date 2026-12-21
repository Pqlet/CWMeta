// Time the real browser Worker on identical positions from the original 100
// lists or use --history to compare the next 130 against fc42368a.
// Optional second argument is a previous standalone file. Network stays off.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {gameFor} from '../training/season-arena.mjs';
import {rosters as original} from '../training/train-seasons.mjs';
import {byEra,previous,roster} from '../training/train-history.mjs';
import {loadSeason} from './season-loader.mjs';

const history=process.argv.includes('--history');
const rosters=history?byEra:original;
const eras=Object.keys(rosters);
function examples(id){
  const {R,make,base}=gameFor(id),bot=make(history?previous:base);
  const rows=[],ids=rosters[id],opponents=history?roster[id]:ids;
  for(const [i,k] of ids.entries()){
    const g=R.create(k,opponents[(i+7)%opponents.length],389017+i*71,i%2);
    R.exchange(g,g.players.map(bot.opening));
    const states=[];
    for(let n=0;g.phase==='play';n++){
      assert.ok(n<1000);
      if(g.active===0&&R.legal(g).length>1)states.push(bot.observe(g));
      assert.ok(R.act(g,bot.choose(g,{nodes:32})));
    }
    assert.ok(states.length,k);
    for(const f of [.15,.5,.85])rows.push(states[Math.floor(states.length*f)]);
    rows.push(states.reduce((a,b)=>R.legal(a).length>R.legal(b).length?a:b));
  }
  return rows;
}
async function bench(browser,file,id,rows,current){
  const page=await browser.newPage({offline:true});
  try{
    await page.addInitScript(()=>{
      window.Worker=class extends Worker{
        constructor(...args){super(...args);window.plannerForTest=this;}
      };
    });
    const address=pathToFileURL(file);
    address.searchParams.set('meta',id);
    await page.goto(address.href,{timeout:60000});
    assert.equal(await page.evaluate(()=>CWData.seasonId),id);
    if(current)assert.deepEqual(await page.evaluate(()=>CWStrategy),loadSeason(id).strategy);
    await page.locator('[data-action=start]').first().click();
    return await page.evaluate(async rows=>{
      const w=window.plannerForTest;
      async function time(state){
        const id=-1;
        const start=performance.now();
        const move=await new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('No Worker response')),4000);
          w.addEventListener('message',e=>{clearTimeout(timeout);resolve(e.data.move);},{once:true});
          w.postMessage({id,state});
        });
        const elapsed=performance.now()-start;
        if(!CWRules.legal(state).some(m=>m.id===move.id&&m.type===move.type&&m.mode===move.mode&&m.target===move.target))
          throw Error('Illegal action '+JSON.stringify(move));
        return elapsed;
      }
      for(const row of rows.slice(0,12))await time(row);
      const samples=[];
      for(const row of rows)samples.push(await time(row));
      return samples;
    },rows);
  }finally{await page.close();}
}
const files=process.argv.slice(2).filter(s=>s!=='--history');
if(!files.length)files.push('CWMeta.html');
const samples=files.map(()=>[]);
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  for(const [i,id] of eras.entries()){
    const rows=examples(id),order=files.map((_,j)=>j);
    if(i%2)order.reverse();
    for(const j of order)samples[j].push(...await bench(browser,files[j],id,rows,j===0));
  }
}finally{await browser.close();}
for(const [i,list] of samples.entries()){
  list.sort((a,b)=>a-b);
  const percentile=p=>+list[Math.ceil(list.length*p)-1].toFixed(2);
  console.log(files[i],JSON.stringify({samples:list.length,medianMs:percentile(.5),
    p95Ms:percentile(.95),maxMs:percentile(1),over230ms:list.filter(n=>n>230).length}));
}
