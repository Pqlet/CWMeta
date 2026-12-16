// Browser layers for B, the same immutable piece textures uploaded to Go for C.
function domStage() {
  const images=new Map(),root=document.querySelector('#pieces'),hover=document.querySelector('#overlay');
  let items=[];
  function node(s){
    const source=images.get(s.key);
    const canvas=document.createElement('canvas');
    canvas.width=source.width;canvas.height=source.height;
    canvas.getContext('2d').drawImage(source,0,0);
    canvas.dataset.sprite=s.key;
    return canvas;
  }
  function place(box,s){
    const pose=(dx=0,dy=0,k=1)=>'translate3d('+(s.x-s.w/2+dx)+'px,'+(s.y-s.h/2+dy)+'px,0) rotate('+s.angle+'rad) scale('+k+')';
    const t=pose();
    box.style.transform=t;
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
    for(let i=0;i<sprites.length;i++){
      const s=sprites[i];let el=parent.children[i];
      if(!el||el.dataset.sprite!==s.key){
        const next=node(s);
        if(el)el.replaceWith(next);else parent.appendChild(next);
        el=next;
      }else if(parent===root)el.getAnimations().forEach(a=>a.cancel());
      place(el,s);
    }
    while(parent.children.length>sprites.length)parent.lastChild.remove();
  }
  return {
    upload:(k,img)=>images.set(k,img),drop:k=>images.delete(k),
    commit(list){items=list;draw(root,list)},
    overlay(list,stamp){
      draw(hover,list);
      if(stamp)painted(stamp);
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
    hit:(x,y)=>goTable.hit(x,y),
    heap:()=>wasm.instance.exports.mem.buffer.byteLength
  };
}
