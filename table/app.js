const $=s=>document.querySelector(s),modal=$('dialog'),article=$('article');
const variants={a:'Original',b:'Valley HTML',c:'Valley Go'};
let mode,frame,start,resolveFrame,rejectFrame,watchdog,live=0,run=null;
const active=()=>frame.contentWindow;
const report=[];
function enableMeter(){
  cancelAnimationFrame(live);
  if(localStorage.getItem('table-meter')!=='1'){$('#meter').textContent='Test';return}
  let n=0,since=performance.now();
  function count(t){
    n++;
    if(t-since>=650){
      $('#meter').textContent=Math.round(1000*n/(t-since))+' fps';
      n=0;since=t;
    }
    live=requestAnimationFrame(count);
  }
  live=requestAnimationFrame(count);
}
function updateButtons() {
  document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===mode));
  for(const b of document.querySelectorAll('header button'))b.disabled=!!run;
  $('main').inert=!!run;
  $('#progress').hidden=!run;
}
function pick(v){
  mode=v;
  updateButtons();
  history.replaceState(null,'','?view='+v);
  $('#load').textContent='Preparing '+variants[v]+'…';$('#load').hidden=false;
  const wait=new Promise((yes,no)=>{resolveFrame=yes;rejectFrame=no});
  clearTimeout(watchdog);watchdog=setTimeout(()=>labError('Could not load '+variants[v]+'. Try another table.'),55000);
  frame=document.createElement('iframe');
  frame.title=variants[v]+' · Warrior vs Shaman';
  frame.src=v==='a'?'classic.html':'felt.html?'+(v==='c'?'go':'dom');
  start=performance.now();
  $('main').replaceChildren(frame);
  return wait;
}
function readyLab(){
  if(!active().lab)return;
  clearTimeout(watchdog);$('#load').hidden=true;
  const info=active().lab;
  info.load=performance.now()-start;
  resolveFrame(info);
}
function labError(message){
  clearTimeout(watchdog);$('#load').textContent=message;$('#load').hidden=false;
  rejectFrame?.(Error(message));
}
function openPanel(title,html){
  article.innerHTML='<h1>'+title+'</h1>'+html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function reset(){modal.close();active().lab?.reset()}
function endLab(){
  if(run)return;
  openPanel('Turn complete','<p>This study covers one turn. Replay it or switch tables to try the same position.</p><button class="primary" id="again">Replay turn</button> <button class="inline" id="log">History</button>');
  $('#again').onclick=reset;$('#log').onclick=log;
}
function log(){
  const g=active().lab?.state();
  if(!g)return;
  openPanel('Turn 21','<p>Warrior vs Shaman</p>'+(g.history.length?'':'<p>Actions will appear here as you play.</p>'));
  for(const row of [...g.history].reverse()){
    const item=document.createElement('li'),sub=document.createElement('small');
    item.textContent=row.msg;
    const v=row.heroes[0],q=row.heroes[1];
    sub.textContent='You '+v.hp+' health · '+v.armor+' armor     /     Shaman '+q.hp+' health';
    item.append(sub);article.append(item);
  }
}
function stats(){
  const here=active().lab;
  const titles=['FPS on drag','Frame p95','Input proxy p95','Pauses >100 ms','Ready','Loaded files','Browser estimate','WebP sheets','Decoded art¹','WASM heap²'];
  const summary=report.length?'<table><thead><tr><th>Median</th>'+report.map(r=>'<th>'+r.mode.toUpperCase()+'</th>').join('')+'</tr></thead><tbody>'+
    titles.map((name,i)=>'<tr><td>'+name+'</td>'+report.map(r=>'<td>'+r.display[i]+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
    '<p>Frame timing uses browser callbacks. Input time ends at the frame after a drawing update. Pauses are totals during drags. Ready and file size describe this load.</p>':
    '<p>Compare the original (A), Valley HTML (B) and Valley Go (C) on this device. Each starts with the same 14 minions and 10 cards.</p>';
  openPanel('Performance',summary+
    '<label><input type="checkbox" id="live"> Show frame rate while playing</label>'+
    '<p>10 rounds per table. Keep this tab visible for about 2 minutes. Running the test restarts the turn. Results stay on this device.</p>'+
    '<button class="primary" id="all">Compare all three</button> <button class="inline" id="single">Test '+variants[mode]+'</button>'+
    (report.length?'<button class="inline" id="save">Save results</button><p>¹ RGBA size of requested paintings. ² Reserved WebAssembly memory. The browser estimate can omit images, graphics memory and other allocations. These numbers overlap. A dash means unavailable.</p>':'')+
    (here?'<h2>Current table</h2><p>'+variants[mode]+' · Ready in '+(here.load/1000).toFixed(2)+' s</p>':''));
  $('#live').checked=localStorage.getItem('table-meter')==='1';
  $('#live').onchange=e=>{localStorage.setItem('table-meter',e.target.checked?'1':'0');enableMeter()};
  $('#all').onclick=()=>compare(['a','b','c']);
  $('#single').onclick=()=>compare([mode]);
  if($('#save'))$('#save').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    a.download='cwmeta-timing.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
}
async function compare(versions,count=10){
  if(run)return;
  modal.close();
  const original=mode;
  run=new AbortController();
  const signal=run.signal;
  report.length=0;
  let error;
  cancelAnimationFrame(live);
  try {
    for(const v of versions){
      signal.throwIfAborted();
      const label=msg=>$('#progress span').textContent=variants[v]+' · '+msg;
      label('Loading');
      const lab=await pick(v);
      const row=await benchmark(active(),lab,v,count,signal,label);
      const {sheets,decoded,wasm}=row.setup;
      row.display.push(sheets??'—',decoded?(decoded/1e6).toFixed(1)+' MB':'—',wasm?(wasm/1e6).toFixed(1)+' MB':'—');
      report.push(row);
    }
  }catch(e){if(!signal.aborted)error=e}
  finally{
    run=null;updateButtons();enableMeter();
    if(mode!==original||signal.aborted||error)await pick(original).catch(()=>{});
    else reset();
  }
  if(error){console.error(error);openPanel('Test interrupted','<p></p>');$('article p').textContent=String(error)}
  else if(!signal.aborted)stats();
  return report;
}
window.compare=compare;
$('#stop').onclick=()=>run?.abort();
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open&&!run)active().lab?.cancel?.();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)run?.abort()});
$('#close').onclick=()=>modal.close();
$('#history').onclick=log;$('#stats').onclick=stats;$('#reset').onclick=reset;
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(!run)pick(b.dataset.v).catch(()=>{})});
enableMeter();
const requested=new URLSearchParams(location.search).get('view');
pick(Object.hasOwn(variants,requested)?requested:'c').catch(()=>{});
