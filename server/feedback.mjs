// Public writes and authenticated triage share one inbox, independent of room expiry.
export function validReport(data,decks){
  if(!data || typeof data.id!=='string' || !/^[0-9a-f]{32}$/.test(data.id) ||
     !['bug','idea','other'].includes(data.kind) || typeof data.message!=='string' ||
     !data.message.trim() || data.message.length>1500 || data.message.includes('\0'))return null;
  const report={id:data.id,kind:data.kind,message:data.message.trim(),context:null};
  if(data.context!=null){
    const {mode,phase,turn,deck,opponent}=data.context;
    if(!['solo','friend'].includes(mode)||!['play','swap','over'].includes(phase)||
       !Number.isSafeInteger(turn)||turn<0||typeof deck!=='string'||!Object.hasOwn(decks,deck)||
       typeof opponent!=='string'||!Object.values(decks).some(d=>d.heroClass===opponent))return null;
    report.context={mode,phase,turn,deck,opponent};
    const actions=data.context.botActions;
    if(mode==='solo'&&phase!=='swap'&&actions!=null){
      if(!Array.isArray(actions)||!actions.length||actions.length>8||!actions.every(a=>
        Number.isSafeInteger(a?.turn)&&a.turn>=1&&a.turn<=turn&&
        typeof a.action==='string'&&a.action.trim()&&a.action.length<=160&&!a.action.includes('\0')))return null;
      report.context.botActions=actions.map(({turn,action})=>({turn,action}));
    }
  }
  return report;
}

export class Inbox {
  constructor(sql){
    this.sql=sql;
    sql.exec('CREATE TABLE IF NOT EXISTS reports ('+
      'id INTEGER PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP,'+
      'kind TEXT NOT NULL, message TEXT NOT NULL, context TEXT, done INTEGER NOT NULL DEFAULT 0)');
    sql.exec('CREATE INDEX IF NOT EXISTS by_status ON reports(done,id)');
  }
  add({id,kind,message,context}){
    // Retrying after a lost reply must return the original receipt.
    const [existing]=this.sql.exec('SELECT id FROM reports WHERE request_id=?',id);
    if(existing)return existing.id;
    const [saved]=this.sql.exec('INSERT INTO reports(request_id,kind,message,context) VALUES (?,?,?,?) RETURNING id',
      id,kind,message,context?JSON.stringify(context):null);
    return saved.id;
  }
  list(before,all){
    const rows=[...this.sql.exec('SELECT id, created, kind, message, context, done FROM reports WHERE id < ? '+
      (all?'':'AND done=0 ')+'ORDER BY id DESC LIMIT 50',before)];
    return rows.map(row=>({...row,context:JSON.parse(row.context),done:!!row.done}));
  }
  setDone(id,done){
    return [...this.sql.exec('UPDATE reports SET done=? WHERE id=? RETURNING id',Number(done),id)].length===1;
  }
}

export async function receiveFeedback(request,env,decks){
  const origin=request.headers.get('Origin');
  const headers={'Cache-Control':'no-store','Vary':'Origin'};
  if(origin)headers['Access-Control-Allow-Origin']=origin;
  const reply=(status,data)=>Response.json(data,{status,headers});
  if(request.method==='OPTIONS'){
    return new Response(null,{status:204,headers:{...headers,
      'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Max-Age':'600'}});
  }
  if(request.method!=='POST')return reply(405,{error:'method'});
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return reply(415,{error:'format'});
  const {success}=await env.FEEDBACK_RATE.limit({key:request.headers.get('CF-Connecting-IP')||'local'});
  if(!success)return reply(429,{error:'slow-down'});
  const limit=12000;
  if(Number(request.headers.get('content-length'))>limit)return reply(413,{error:'size'});
  let report;
  try{
    const chunks=[];
    let size=0;
    for await(const chunk of request.body){
      size+=chunk.byteLength;
      if(size>limit)return reply(413,{error:'size'});
      chunks.push(chunk);
    }
    report=validReport(JSON.parse(await new Blob(chunks).text()),decks);
  }catch{return reply(400,{error:'invalid'});}
  if(!report)return reply(400,{error:'invalid'});
  const id=await env.FEEDBACK.getByName('inbox').add(report);
  return reply(201,{id});
}

// No browser route or game bundle carries the maintainer credential.
export async function manageBacklog(request,env,url){
  const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  const encoder=new TextEncoder();
  const supplied=encoder.encode(request.headers.get('Authorization')||'');
  const expected=encoder.encode('Bearer '+env.FEEDBACK_ADMIN);
  if(!env.FEEDBACK_ADMIN||supplied.length!==expected.length||
      !crypto.subtle.timingSafeEqual(supplied,expected))return reply(401,{error:'unauthorized'});
  const inbox=env.FEEDBACK.getByName('inbox');
  if(request.method==='GET' && url.pathname==='/v1/backlog'){
    const before=Number(url.searchParams.get('before')??Number.MAX_SAFE_INTEGER);
    if(!Number.isSafeInteger(before)||before<1)return reply(400,{error:'invalid'});
    return reply(200,{items:await inbox.list(before,url.searchParams.has('all'))});
  }
  const action=/^\/v1\/backlog\/([1-9]\d*)\/(done|reopen)$/.exec(url.pathname);
  if(request.method==='POST' && action && Number.isSafeInteger(Number(action[1]))){
    const updated=await inbox.setDone(Number(action[1]),action[2]==='done');
    return updated?reply(200,{id:Number(action[1]),done:action[2]==='done'}):reply(404,{error:'missing'});
  }
  return reply(404,{error:'route'});
}
