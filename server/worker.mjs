import {DurableObject} from 'cloudflare:workers';
import {createSeason,CWData,CWRules,seasons} from '../work/room-rules.mjs';
import {roomRules} from './room.mjs';
import {Inbox,receiveFeedback,manageBacklog} from './feedback.mjs';
// Pin existing and resumed rooms to the host's card set. The invite URL is only a UI hint.
const allDecks={...CWData.decks};
const byDeck=new Map();
const base=roomRules(CWRules,CWData.decks);
for(const meta of Object.keys(seasons)){
  if(meta==='kara')continue;
  const {CWRules,CWData}=createSeason(meta);
  const logic=roomRules(CWRules,CWData.decks);
  Object.assign(allDecks,CWData.decks);
  for(const key of Object.keys(CWData.decks))byDeck.set(key,logic);
}
const rulesFor=(room,fallback)=>byDeck.get(room?.seats[0]?.deck??fallback)||base;

export default {
  fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/play/CWMeta.html'&&['GET','HEAD'].includes(request.method))return download(request,env);
    if(url.pathname==='/health')return Response.json({game:'CWMeta',version:1});
    if(url.pathname==='/v1/backlog'||url.pathname.startsWith('/v1/backlog/'))
      return manageBacklog(request,env,url);
    const origin=request.headers.get('Origin');
    // The local HTML file has a null origin. Room credentials are independent
    // of the origin and are sent inside TLS, never as URL parameters.
    if(origin && origin!=='null' && origin!==url.origin && origin!=='https://pqlet.github.io' &&
        !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
      return new Response('Unsupported origin',{status:403});
    if(url.pathname==='/v1/feedback')return receiveFeedback(request,env,allDecks);
    const id=/^\/v1\/([a-f0-9]{32})$/.exec(url.pathname)?.[1];
    if(!id)return new Response('No such room endpoint',{status:404});
    if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')
      return new Response('WebSocket required',{status:426});
    return env.ROOMS.getByName(id).fetch(request);
  }
};

async function download(request,env){
  const archive=await env.GAME.fetch(new URL('/play/offline.gz',request.url),{
    method:request.method,headers:{'Accept-Encoding':'identity'}
  });
  if(!archive.ok)return new Response('Download unavailable',{status:503});
  return new Response(archive.body,{encodeBody:'manual',headers:{
    'Content-Type':'text/html; charset=utf-8',
    'Content-Disposition':'attachment; filename="CWMeta.html"',
    'Content-Encoding':'gzip',
    'Cache-Control':'no-cache'
  }});
}

export class FeedbackInbox extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.inbox=new Inbox(ctx.storage.sql);
  }
  add(report){return this.inbox.add(report);}
  list(before,all){return this.inbox.list(before,all);}
  setDone(id,done){return this.inbox.setDone(id,done);}
}

function send(ws,packet){
  if(ws.readyState!==1)return;
  // Older downloaded clients require a portrait key. Send only the public class.
  if(packet.game&&!ws.deserializeAttachment()?.heroOnly){
    const opponent=packet.game.players[1];
    opponent.k=opponent.heroClass;
  }
  ws.send(JSON.stringify(packet));
}
function reject(ws,error){
  send(ws,{type:'error',error});ws.close(4003,error);
}
export class MatchRoom extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  }
  fetch(){
    if(this.ctx.getWebSockets().length>=8)return new Response('Room busy',{status:429});
    const [client,server]=Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null,{status:101,webSocket:client});
  }
  peers(room){
    return this.ctx.getWebSockets().filter(ws=>ws.readyState===1).flatMap(ws=>{
      const a=ws.deserializeAttachment();
      return a && room.seats[a.seat]?.token===a.token ? [{ws,seat:a.seat}] : [];
    });
  }
  broadcast(room,change=null){
    const peers=this.peers(room);
    for(const {ws,seat} of peers){
      const packet=rulesFor(room).snapshot(room,seat);
      packet.online=peers.some(p=>p.seat!==seat&&p.seat!==room.left);
      packet.change=change;
      packet.now=Date.now();
      send(ws,packet);
    }
  }
  async save(room){
    this.ctx.storage.kv.put('game',room);
    await this.ctx.storage.setAlarm(room.timer||room.until);
  }
  async clear(){
    this.ctx.storage.kv.delete('game');
    await this.ctx.storage.deleteAlarm();
  }
  async webSocketMessage(ws,raw){
    if(typeof raw!=='string'||raw.length>1024)return reject(ws,'invalid');
    let message;
    try{message=JSON.parse(raw);}catch{return reject(ws,'invalid');}
    if(!message||typeof message!=='object')return reject(ws,'invalid');
    const now=Date.now(),room=this.ctx.storage.kv.get('game');
    const logic=rulesFor(room,message.deck);
    const member=ws.deserializeAttachment();
    if(!member){
      if(message.type!=='hello')return reject(ws,'invalid');
      const entry=logic.enter(room,message,now);
      if(entry.error)return reject(ws,entry.error);
      for(const peer of this.peers(entry.room))if(peer.seat===entry.seat)reject(peer.ws,'replaced');
      ws.serializeAttachment({seat:entry.seat,token:message.token,heroOnly:message.heroOnly===true});
      if(entry.changed)this.ctx.waitUntil(this.save(entry.room));
      this.broadcast(entry.room);return;
    }
    const {seat,token}=member;
    if(!room||room.until<=now||room.seats[seat]?.token!==token)return reject(ws,'expired');
    if(message.type==='leave'){
      ws.serializeAttachment(null);
      ws.close(1000,'left');
      if(!room.game||room.left!=null){await this.clear();return;}
      logic.leave(room,seat);this.ctx.waitUntil(this.save(room));this.broadcast(room);return;
    }
    if(logic.timeout(room,now)){
      this.ctx.waitUntil(this.save(room));this.broadcast(room,'end');return;
    }
    if(!logic.action(room,seat,message,now)){
      send(ws,{...logic.snapshot(room,seat),invalid:true,now:Date.now(),
        online:this.peers(room).some(p=>p.seat!==seat)});return;
    }
    this.ctx.waitUntil(this.save(room));
    this.broadcast(room,message.type==='move'?message.move.type:message.type);
  }
  webSocketClose(ws){
    const member=ws.deserializeAttachment();
    if(!member)return;
    const room=this.ctx.storage.kv.get('game');
    if(!room)return;
    const peers=this.peers(room).filter(p=>p.ws!==ws);
    if(!peers.some(p=>p.seat===member.seat))
      for(const p of peers)send(p.ws,{type:'presence',online:false});
  }
  webSocketError(ws){this.webSocketClose(ws);}
  async alarm(){
    const room=this.ctx.storage.kv.get('game'),now=Date.now();
    if(!room)return;
    if(room.until<=now){
      for(const {ws} of this.peers(room))reject(ws,'expired');
      await this.clear();return;
    }
    if(rulesFor(room).timeout(room,now))this.broadcast(room,'end');
    await this.save(room);
  }
}
