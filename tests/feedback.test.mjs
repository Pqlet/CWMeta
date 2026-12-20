import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Inbox,validReport,receiveFeedback,manageBacklog} from '../server/feedback.mjs';
import {data} from './load.mjs';

const context={mode:'friend',phase:'play',deck:'cthun',opponent:'hunter',turn:8};
const report={id:'a'.repeat(32),kind:'bug',message:'Сила героя не обновилась.',context};
const endpoint='https://test.invalid/v1/feedback';

function memoryInbox(){
  const db=new DatabaseSync(':memory:');
  return new Inbox({exec:(q,...args)=>db.prepare(q).all(...args)});
}

test('feedback accepts known details only, no seat, hand, room link or opposing deck',()=>{
  const noisy={...report,player:'private',context:{...context,hand:['hidden'],url:'#room=hidden',token:'hidden'}};
  assert.deepEqual(validReport(noisy,data.decks),report);
  assert.equal(validReport({...report,context:null},data.decks).context,null);
  assert.equal(validReport({...report,context:{...context,opponent:'warrior'}},data.decks).context.opponent,'warrior');
  assert.equal(validReport({...report,context:{...context,deck:'warrior'}},data.decks),null);
  for(const change of [{opponent:'soggoth'},{deck:'__proto__'},{turn:-1},{phase:'test'},{mode:'staff'}])
    assert.equal(validReport({...report,context:{...context,...change}},data.decks),null);
  for(const change of [{id:1},{id:'invalid'},{kind:'done'},{message:[]},{message:'   '},{message:'a'.repeat(1501)}])
    assert.equal(validReport({...report,...change},data.decks),null);
});

test('only solo reports can include a bounded, public bot action log',()=>{
  const action={turn:2,action:'Shapeshift'};
  const check=(botActions,mode='solo',phase='play')=>
    validReport({...report,context:{...context,mode,phase,botActions}},data.decks);
  assert.deepEqual(check([{...action,hand:['hidden'],deck:'private'}]).context.botActions,[action]);
  assert.equal(check([action],'friend').context.botActions,undefined);
  assert.equal(check([action],'solo','swap').context.botActions,undefined);
  for(const rows of [[],[null],Array(9).fill(action),[{...action,turn:9}],[{...action,action:'x'.repeat(161)}]])
    assert.equal(check(rows),null);
  const inbox=memoryInbox();
  inbox.add(check([action]));
  assert.deepEqual(inbox.list(999,false)[0].context.botActions,[action]);
});

test('one receipt per draft, independent of status, with paginated private history',()=>{
  const inbox=memoryInbox();
  const id=inbox.add(report);
  assert.equal(inbox.add(report),id);
  assert.equal(inbox.setDone(id,true),true);
  assert.equal(inbox.add(report),id);
  assert.equal(inbox.list(999,false).length,0);
  assert.equal(inbox.list(999,true)[0].done,true);
  assert.equal(inbox.setDone(id,false),true);
  assert.equal(inbox.setDone(900,true),false);
  for(let n=0;n<50;n++)inbox.add({...report,id:String(n).padStart(32,'0'),context:null});
  const first=inbox.list(999,false);
  assert.equal(first.length,50);
  assert.equal(first[0].context,null);
  const [last]=inbox.list(first.at(-1).id,false);
  assert.deepEqual(last.context,context);
  assert.equal(last.message,report.message);
  assert.equal(last.id,id);
});

test('write endpoint has a small size cap, rate limiting, preflight and receipt only',async()=>{
  const inbox=memoryInbox();
  const env={FEEDBACK_RATE:{limit:async()=>({success:true})},FEEDBACK:{getByName:()=>inbox}};
  const request=(body,method='POST',type='application/json')=>receiveFeedback(
    new Request(endpoint,{method,headers:{'Content-Type':type,Origin:'null'},body}),env,data.decks);
  assert.equal((await request(null,'GET')).status,405);
  const preflight=await request(null,'OPTIONS');
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),'null');
  assert.equal((await request('bad','POST','text/plain')).status,415);
  assert.equal((await request('{invalid')).status,400);
  assert.equal((await request('x'.repeat(12001))).status,413);
  assert.equal((await request('{}')).status,400);
  assert.deepEqual(await (await request(JSON.stringify(report))).json(),{id:1});
  env.FEEDBACK_RATE.limit=async()=>({success:false});
  assert.equal((await request(JSON.stringify(report))).status,429);
  const url=new URL('/v1/backlog',endpoint);
  assert.equal((await manageBacklog(new Request(url),env,url)).status,401);
  assert.equal(inbox.list(99,true).length,1);
});
