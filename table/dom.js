// Browser layers for B, the same immutable piece textures uploaded to Go for C.
function domStage() {
  const images=new Map(),root=document.querySelector('#pieces'),hover=document.querySelector('#overlay');
  let items=[];
  const pixelScale=2;
  // Keep a surface for each visible copy. Moving a piece to the front, or
  // crossing targets, must not recreate the rest of the board by index.
  function surface(s,onBoard,copy){
    const record=images.get(s.key), source=record.canvas;
    const slots=onBoard?record.board:record.overlays;
    const width=onBoard?Math.max(1,Math.round(s.w*pixelScale)):source.width;
    const height=onBoard?Math.max(1,Math.round(s.h*pixelScale)):source.height;
    const current=slots[copy];
    if(current?.width===width&&current.height===height)return current;
    // The first overlay can use the full-resolution artwork directly.
    const el=!onBoard&&!copy?source:document.createElement('canvas');
    if(el!==source){
      el.width=width;el.height=height;
      const c=el.getContext('2d',{willReadFrequently:true});
      c.imageSmoothingQuality='high';
      c.drawImage(source,0,0,width,height);
    }
    el.dataset.sprite=s.key;
    slots[copy]=el;
    return el;
  }
  function place(box,s){
    const pose=(dx=0,dy=0,k=1)=>'translate3d('+(s.x-s.w/2+dx)+'px,'+(s.y-s.h/2+dy)+'px,0) rotate('+s.angle+'rad) scale('+k+')';
    const t=pose();
    box.style.transform=t;
    box.style.translate='';box.style.zIndex='';
    box.style.filter=s.light&&s.light!==1?'brightness('+s.light+')':'';
    box.style.width=s.w+'px';box.style.height=s.h+'px';box.style.opacity=s.alpha;
    if(!s.ms)return;
    let frames=[{transform:pose(s.dx,s.dy)},{transform:t}], easing='cubic-bezier(.22,.8,.4,1)';
    switch(s.effect){
      case 'enter':frames=[{transform:pose(0,0,.7),opacity:0},{transform:t,opacity:1}];break;
      case 'rise':frames=[{transform:t,opacity:1},{transform:pose(0,-s.dy*.5),opacity:.75,offset:.5},{transform:pose(0,-s.dy),opacity:0}];easing='linear';break;
      case 'fall':frames=[{opacity:1},{opacity:0,transform:pose(0,0,.76)}];break;
      case 'attack':frames=[{transform:t},{transform:pose(s.dx,s.dy,1.08)},{transform:t}];easing='ease-in-out';break;
    }
    box.animate(frames,{duration:s.ms,easing,fill:'forwards'});
  }
  function draw(parent,sprites) {
    const used=new Map();
    for(const [i,piece] of sprites.entries()){
      const s=piece.frameW?{...piece,w:piece.frameW,h:piece.frameH}:piece;
      const count=used.get(s.key)||0;
      used.set(s.key,count+1);
      const el=surface(s,parent===root,count);
      const slot=parent.children[i];
      if(slot!==el)parent.insertBefore(el,slot||null);
      if(parent===root)el.getAnimations().forEach(a=>a.cancel());
      place(el,s);
    }
    while(parent.children.length>sprites.length)parent.lastChild.remove();
  }
  return {
    upload:(k,canvas)=>images.set(k,{canvas,board:[],overlays:[]}),drop:k=>images.delete(k),
    commit(list){items=list;draw(root,list)},
    overlay(list,stamp){
      draw(hover,list);
      if(stamp)painted(stamp);
    },
    lift(id,dy,front,light){
      const i=items.findIndex(s=>s.id===id);
      if(i<0)return;
      const el=root.children[i];
      el.style.translate=dy?'0 '+(-dy)+'px':'';
      el.style.zIndex=front?'1':'';
      el.style.filter='brightness('+light+')';
    },
    hit(x,y){
      for(let i=items.length-1;i>=0;i--){
        const s=items[i];if(!s.id)continue;
        const sn=Math.sin(s.angle),cs=Math.cos(s.angle),dx=x-s.x,dy=y-s.y;
        if(Math.abs(dx*cs+dy*sn)<=s.w/2&&Math.abs(dy*cs-dx*sn)<=s.h/2)return s.id;
      }
      return 0;
    }
  };
}

async function wasmStage(){
  let init;
  const ready=new Promise(r=>{init=r});
  window.engineReady=init;
  const go=new Go();
  const wasm=await WebAssembly.instantiateStreaming(fetch('table.wasm'),go.importObject);
  go.run(wasm.instance).catch(e=>parent.labError(String(e)));
  await ready;
  return {
    upload(k,c){goTable.upload(k,c.width,c.height,c.getContext('2d').getImageData(0,0,c.width,c.height).data)},
    drop:k=>goTable.drop(k),
    commit:list=>goTable.commit(JSON.stringify(list)),
    overlay:(list,stamp)=>goTable.overlay(JSON.stringify(list),stamp||0),
    lift:(id,dy,front,light)=>goTable.lift(id,dy,front,light),
    hit:(x,y)=>goTable.hit(x,y),
    heap:()=>wasm.instance.exports.mem.buffer.byteLength
  };
}
