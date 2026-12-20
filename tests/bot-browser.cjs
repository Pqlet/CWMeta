// Run against the same embedded Worker used by the game. With --bench,
// compare ordinary states with the widest legal choice set in each matchup
// and a separate stress case with 14 minions and 10 cards.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=process.argv.find(s=>s.startsWith('https://'))||pathToFileURL('CWMeta.html').href;
async function positions(){
  const {data,rules:R,bot}=await import('./load.mjs');
  const {scenario}=await import('./baseline.mjs');
  const keys=Object.keys(data.decks),states=[];
  for(const a of keys)for(const b of keys){
    const g=scenario(a,b,0);
    R.exchange(g,g.players.map(bot.opening));
    const group=[];
    while(g.phase==='play'){
      group.push({g:structuredClone(bot.observe(g)),n:R.legal(g).length});
      assert.ok(R.act(g,bot.choose(g,{nodes:55})));
    }
    for(let i=0;i<6;i++)states.push({...group[Math.floor((i+.5)*group.length/6)],set:'regular'});
    states.push({...group.reduce((x,y)=>x.n>y.n?x:y),set:'busiest'});
    const t=scenario(a,b,1);R.exchange(t);
    for(const p of t.players){
      const ready=p.id===1;
      // Give the defender enough armor to rule out a quick face win.
      p.maxMana=p.mana=10;p.hp=ready?22:30;p.armor=ready?5:55;
      p.board=['ghoul','golem','keeper','hyena','tide','brann','azure'].map(key=>{
        const {atk,hp}=data.cards[key];
        return {key,atk,hp,maxHp:hp,guard:false,shield:false,hidden:false,id:t.nextId++,ready,fresh:false,hits:0};
      });
      if(ready)p.hand=['bash','strikeSpell','slam','moonfire','bolt','wrath','swipe','quick','rage','roots'].map(key=>({key,id:t.nextId++}));
      else p.traps=['cat'];
    }
    states.push({g:bot.observe(t),set:'stress'});
  }
  return states;
}
async function bench(page){
  const cases=await positions();
  const result=await page.evaluate(async cases=>{
    const once=async state=>{
      const start=performance.now(),w=window.testWorker;
      const response=new Promise(resolve=>w.addEventListener('message',e=>resolve(e.data.move),{once:true}));
      w.postMessage({id:-1,state});
      const a=await response,elapsed=performance.now()-start;
      if(!CWRules.legal(state).some(m=>m.id===a.id&&m.type===a.type&&m.mode===a.mode&&m.target===a.target))
        throw Error('Illegal result '+JSON.stringify(a));
      return elapsed;
    };
    for(const {g} of cases.slice(0,16))await once(g);
    const samples={regular:[],busiest:[],stress:[]},blocks=[];
    const observer=new PerformanceObserver(entries=>blocks.push(...entries.getEntries().map(t=>t.duration)));
    observer.observe({type:'longtask'});
    for(let i=0;i<2;i++)for(const {g,set} of cases)samples[set].push(await once(g));
    observer.disconnect();
    const out={blocks};
    for(const [key,a] of Object.entries(samples)){
      a.sort((x,y)=>x-y);
      const q=p=>+a[Math.ceil(p*a.length)-1].toFixed(2);
      out[key]={n:a.length,median:q(.5),p95:q(.95),max:q(1),slowerThanFastMode:a.filter(n=>n>230).length};
    }
    return out;
  },cases);
  console.log('Round trip in milliseconds',JSON.stringify(result));
}
// This replay takes a different line with the learned Shaman weights.
// Check both deployment paths, since the two-Bash win alone also passes on c768078.
async function checkStrategy(page,disabled){
  const {loadSeason}=await import('./season-loader.mjs');
  const {bot,rules:R,strategy}=loadSeason('kara');
  const {planner,scenario}=await import('./baseline.mjs');
  const g=scenario('shaman','shtan',524);
  R.exchange(g,g.players.map(planner.opening));
  for(let i=0;i<11;i++)assert.ok(R.act(g,planner.choose(g)));
  const previous=planner.choose(g);
  assert.equal(g.players[0].hand.find(c=>c.id===previous.id)?.key,'bolt');
  assert.equal(previous.target,1);
  // A slow first search used to stop after Spirit Claws, before testing the power.
  assert.equal(bot.choose(g,{ms:0,nodes:80}).type,'power');
  assert.equal(await page.evaluate(()=>JSON.stringify(CWStrategy)),JSON.stringify(strategy));
  const choose=position=>page.evaluate(async ({disabled,state})=>{
    if(disabled)return CWBot.choose(state,{ms:8,nodes:80});
    const w=window.testWorker;
    return new Promise(resolve=>{
      w.addEventListener('message',e=>resolve(e.data.move),{once:true});
      w.postMessage({id:-2,state});
    });
  },{disabled,state:bot.observe(position)});
  const next=await choose(g);
  assert.equal(next.type,'power');
  assert.ok(R.act(g,next));
  console.log(disabled?'Fallback':'Worker','saves Lightning Bolt and uses Totemic Call');

  const match=R.create('soggoth','shaman',120,1);
  R.exchange(match);
  const [enemy,shaman]=match.players;
  const unit=(key,atk,hp,guard=false)=>({key,id:match.nextId++,atk,hp,maxHp:hp,guard,ready:true});
  enemy.hp=6;enemy.board=[unit('brave',2,6,true)];
  shaman.mana=shaman.maxMana=3;
  shaman.board=[unit('below',5,5,true),unit('fire',1,1),unit('golem',3,4)];
  shaman.hand=['bolt','hex','golem'].map(key=>({id:match.nextId++,key}));
  const first=await choose(match);
  assert.equal(first.id,shaman.hand[1].id);
  assert.ok(R.act(match,first));
  assert.equal(enemy.board[0].key,'frog');
  const clear=await choose(match);
  assert.equal(clear.id,shaman.board[1].id);
  assert.ok(R.act(match,clear));
  for(let i=0;i<2;i++)assert.ok(R.act(match,await choose(match)));
  assert.equal(match.winner,1);
  assert.equal(await page.evaluate(()=>window.leaks),0);
  console.log(disabled?'Fallback':'Worker','uses Hex, clears the Frog with a 1/1 and wins this turn');
}
async function check(browser,disabled){
  const page=await browser.newPage({offline:url.startsWith('file:'),viewport:{width:disabled?390:1366,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7500);
  await page.addInitScript(disabled=>{
    window.replies=0;window.leaks=0;
    if(disabled){window.Worker=undefined;return;}
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args);window.testWorker=this;
        this.addEventListener('message',e=>{if(e.data.id>=0)window.replies++;});
      }
      postMessage(msg){
        const s=msg.state,q=s.players[1-s.active];
        if(s.history.length||s.events.length||q.traps.some(Boolean)||q.hand.some(c=>c.id!==-1)||
          s.players.some(p=>p.deck.some(c=>c.id!==-1)))window.leaks++;
        super.postMessage(msg);
      }
    };
  },disabled);
  try{
    await page.goto(url,{timeout:45000});
    const click=key=>page.locator('[data-action='+key+']').first().click();
    await click('sound');
    await page.locator('.hero-card[data-key=hunter]').click();
    await click('rivals');await page.locator('[data-action=set-rival][data-key=warrior]').click();
    await click('start');await click('speed');
    if(!disabled&&process.argv.includes('--bench'))await bench(page);
    await page.evaluate(()=>{
      const begin=CWRules.exchange;
      window.localCalls=0;
      const original=CWBot.choose;
      CWBot.choose=(...args)=>{window.localCalls++;return original(...args);};
      CWRules.exchange=(g,...args)=>{
        const ok=begin(g,...args),[p,q]=g.players;
        g.active=1;p.hp=6;p.traps=['freezing'];
        q.mana=q.maxMana=10;
        q.hand=['justicar','bash','bash'].map(key=>({key,id:g.nextId++}));
        window.match=g;
        return ok;
      };
    });
    await click('confirm');
    await page.waitForSelector('dialog.outcome[open]');
    const state=await page.evaluate(()=>({
      moves:window.match.history.map(row=>row.key),winner:window.match.winner,
      replies:window.replies,leaks:window.leaks,local:window.localCalls
    }));
    assert.equal(state.winner,1);assert.deepEqual(state.moves,['bash','bash']);
    assert.equal(state.leaks,0);
    if(disabled)assert.equal(state.local,2);
    else {assert.equal(state.local,0);assert.equal(state.replies,2);}
    await checkStrategy(page,disabled);
    assert.deepEqual(errors,[]);
    console.log(disabled?'Fallback':'Worker',state);
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{await check(browser,false);await check(browser,true);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
