// Solo gameplay stays offline. A feedback request is sent only on submit.
// Invitations contain only the room address. The seat key stays in this tab.
const CWOnline=(()=>{
  const endpoint='__CW_ENDPOINT__';
  const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
  const invite=()=>/^#room=([a-f0-9]{32})$/.exec(location.hash)?.[1];
  function remember(id,seat){
    try{
      if(seat)sessionStorage.setItem('cw-room-'+id,JSON.stringify(seat));
      else sessionStorage.removeItem('cw-room-'+id);
    }catch{} // A private browsing context can disable storage.
  }
  function stored(id){
    try{return JSON.parse(sessionStorage.getItem('cw-room-'+id));}catch{return null;}
  }
  function address(id){
    const hash=id?'#room='+id:'';
    if(id&&seasonId!=='kara'&&!location.search.includes('meta=')){
      const here=new URL(location.href);here.searchParams.set('meta',seasonId);
      try{history.replaceState(null,'',here.href);}catch{}
    }
    try{history.replaceState(null,'',location.href.split('#')[0]+hash);}
    catch{location.replace(hash||'#');}
  }
  function invitation(id){
    const site=location.protocol==='file:'&&!endpoint.startsWith('ws:')?
      'https://pqlet.github.io/CWMeta/':location.href.split(/[?#]/)[0];
    const query=new URLSearchParams();
    if(site.startsWith('http'))query.set('play','1');
    if(seasonId!=='kara')query.set('meta',seasonId);
    return site+(query.size?'?'+query:'')+'#room='+id;
  }
  function connect(id,deck,handlers,portrait='classic'){
    const host=!id;
    if(host)id=hex(16);
    const saved=stored(id);
    const token=saved?.token||hex(32);
    let mode=saved?'resume':host?'create':'join';
    let socket,retry,heartbeat,watchdog,stopped=false,attempt=0,lastSeen=0;
    const client={id,url:invitation(id),ready:false,online:false,send,close,reconnect:()=>socket?.close()};
    if(host)address(id);
    function send(data){
      if(!client.ready||socket?.readyState!==WebSocket.OPEN)return false;
      socket.send(JSON.stringify(data));return true;
    }
    function close(leave=true,forget=true){
      if(stopped)return;
      stopped=true;
      if(leave)send({type:'leave'});
      clearTimeout(retry);clearTimeout(watchdog);clearInterval(heartbeat);
      socket?.close();client.ready=false;
      if(forget){remember(id,null);address(null);}
    }
    function fail(code){
      close(false,code!=='replaced');handlers.error(code);
    }
    function dial(){
      if(stopped)return;
      const ws=socket=new WebSocket(endpoint+'/v1/'+id);
      watchdog=setTimeout(()=>ws.close(),12000);
      ws.onopen=()=>ws.send(JSON.stringify({type:'hello',token,deck,mode,portrait,heroOnly:true}));
      ws.onmessage=e=>{
        if(stopped||ws!==socket)return;
        lastSeen=Date.now();
        if(e.data==='pong')return;
        const packet=JSON.parse(e.data);
        if(packet.type==='error')return fail(packet.error);
        if(packet.type==='presence'){
          client.online=packet.online;handlers.presence();return;
        }
        if(packet.type!=='state')return;
        const resumed=!client.ready;
        if(resumed){
          clearTimeout(watchdog);
          client.ready=true;attempt=0;mode='resume';
          remember(id,{token,deck:packet.deck});
          heartbeat=setInterval(()=>{
            if(Date.now()-lastSeen>55000)ws.close();
            else if(ws.readyState===WebSocket.OPEN)ws.send('ping');
          },20000);
        }
        client.online=packet.online;
        handlers.state(packet,resumed);
      };
      ws.onclose=()=>{
        if(stopped||ws!==socket)return;
        clearInterval(heartbeat);clearTimeout(watchdog);
        client.ready=false;
        if(++attempt>3 && mode!=='resume')return fail('unavailable');
        handlers.presence();
        retry=setTimeout(dial,Math.min(8000,500*2**attempt));
      };
    }
    dial();
    return client;
  }
  async function feedback(report){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    const body=JSON.stringify(report);
    async function send(keepalive){
      const response=await fetch(endpoint.replace(/^ws/,'http')+'/v1/feedback',{
        method:'POST',headers:{'Content-Type':'application/json'},body,keepalive,
        credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal
      });
      if(!response.ok)throw Object.assign(new Error('Feedback failed'),{status:response.status});
      const {id}=await response.json();
      if(!Number.isSafeInteger(id)||id<1)throw Error('Missing receipt');
      return id;
    }
    try{
      return await send(true);
    }catch(error){
      // A phone can switch networks after the server saves a report. Reuse
      // its request ID and the original deadline so we only get one receipt.
      if(controller.signal.aborted || !navigator.onLine ||
         !(error instanceof TypeError || error.status>=500))throw error;
      await new Promise(resolve=>setTimeout(resolve,500));
      return await send(false);
    }finally{clearTimeout(timer);}
  }
  return {invite,stored,connect,clear:()=>address(null),feedback,feedbackId:()=>hex(16)};
})();
