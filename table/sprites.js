// Both renderers use the same native font rasterizer and WebP decoder. Paint
// a piece once for each visual state, never while following the pointer.
const Ink = (() => {
  const tiles=new Map(), sheets=new Map(), loaded=new Set(), sizes=new Map();
  const ink='#2e251b', ivory='#fff4ce', gold='#dec084';
  let stage;
  for (const [sheet,keys] of Object.entries(CWPaintings.sheets)) {
    const cols=keys.length===3?3:Math.sqrt(keys.length);
    keys.forEach((k,i)=>tiles.set(k,{sheet,col:i%cols,row:Math.floor(i/cols),cols,rows:keys.length/cols}));
  }
  async function load(keys) {
    await Promise.all(keys.map(k=>{
      const {sheet}=tiles.get(k);
      if(!sheets.has(sheet)){
        const img=new Image();
        img.src='art/'+sheet+'.webp';
        const promise=img.decode().then(()=>{loaded.add(sheet);});
        sheets.set(sheet,{img,promise});
      }
      return sheets.get(sheet).promise;
    }));
  }
  function image(c,key,x,y,w,h) {
    const {sheet,col,row,cols,rows}=tiles.get(key);
    const img=sheets.get(sheet).img;
    const sw=img.naturalWidth/cols, sh=img.naturalHeight/rows;
    const safe=cols>1?2:0;
    const dh=Math.min(sh-2*safe,(sw-2*safe)*h/w);
    const shift=CWPaintings.windows[key]??(CWData.cards[key]?.type==='Unit'?36:50);
    c.drawImage(img,sw*col+safe,sh*row+safe+(sh-2*safe-dh)*shift/100,sw-2*safe,dh,x,y,w,h);
  }
  function make(key,w,h,fn){
    if(!sizes.has(key)){
      const img=document.createElement('canvas');img.width=w;img.height=h;
      const c=img.getContext('2d',{willReadFrequently:true});
      c.imageSmoothingQuality='high';
      fn(c,w,h);
      stage.upload(key,img);
      sizes.set(key,w*h*4);
    }
    return key;
  }
  function select(active) {
    for(const k of sizes.keys())if(!active.has(k)){stage.drop(k);sizes.delete(k);}
  }
  function band(c,y,h,colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function type(c,value,x,y,px,color,weight='bold',family='Georgia, serif',max=200) {
    c.font=weight+' '+px+'px '+family;c.fillStyle=color;
    c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(value);
    c.fillText(value,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,max);
  }
  function dot(c,x,y,r,fill,stroke,width=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const colors={hp:['#b74e3c','#702620'],atk:['#ca913a','#774316'],buff:['#41835d','#174834'],mana:['#387597','#123c5e'],armor:['#8198a4','#374758']};
  function badge(c,v,x,y,r,t){
    c.save();
    c.shadowBlur=6;c.shadowOffsetY=4;c.shadowColor='#081810bb';
    dot(c,x,y,r,band(c,y-r,r*2,colors[t]),'#211d18',2);
    c.shadowColor='transparent';
    dot(c,x,y,r-2,null,t==='hp'?'#f1b395':t==='mana'||t==='armor'?'#c6dce5':'#ffda89',2.6);
    type(c,v,x,y,r*(String(v).length===1?1.38:1.14),'#fffbee','bold','Georgia, serif',r*1.64);
    c.restore();
  }
  function rim(c,r,guard){
    c.beginPath();
    if(guard){
      c.moveTo(-r,-r*.94);c.lineTo(r,-r*.94);
      c.bezierCurveTo(r,r*.27,r*.89,r*.68,0,r*1.06);
      c.bezierCurveTo(-r*.89,r*.68,-r,r*.27,-r,-r*.94);
      c.closePath();
    }else c.arc(0,0,r,0,Math.PI*2);
  }
  function token(p,u) {
    const hero=!u,k=u?.key??('hero-'+p.heroClass+'-classic');
    const a=hero?CWRules.heroAttack(p):CWRules.attack(p,u);
    const hp=(u??p).hp,shield=u?.shield,guard=u?.guard;
    const info=CWData.cards[k],legend=info?.rarity==='Legendary';
    return make(['token',k,hp,a,shield,guard,u?.ready,hero?p.armor:0].join('.'),256,256,c=>{
      c.translate(128,121);
      c.shadowColor='#00110dda';c.shadowOffsetY=10;c.shadowBlur=14;
      rim(c,105,guard);c.fillStyle='#271d13';c.fill();c.shadowColor='transparent';
      const bevel=band(c,-106,218,legend?['#ffdb89','#d39239','#8b4d1b','#f8b355']:
        guard?['#ebead6','#99b1ac','#506966','#d4e6db']:['#edd099','#baa16c','#74542e','#c7a775']);
      c.fillStyle=bevel;rim(c,102,guard);c.fill();
      if(legend||hero){rim(c,96,guard);c.strokeStyle='#54311b';c.lineWidth=3;c.stroke();}
      c.save();rim(c,legend||hero?92:96,guard);c.clip();
      image(c,k,-105,-105,210,210);
      const v=c.createRadialGradient(0,-8,49,0,0,104);
      v.addColorStop(0,'#100e0500');v.addColorStop(1,'#100c056e');
      c.fillStyle=v;c.fillRect(-108,-108,216,222);
      c.restore();
      if(shield){
        const g=c.createRadialGradient(-4,-4,64,0,0,113);
        g.addColorStop(0,'#fff0a112');g.addColorStop(.8,'#ffe67377');g.addColorStop(1,'#ffdb51a0');
        dot(c,0,0,112,g,'#fff2a8',5); dot(c,0,0,106,null,'#ffcb58',2);
      }
      if(!hero||a)badge(c,a,-73,75,38,info&&a>info.atk?'buff':'atk');
      badge(c,hp,73,75,hero?40:38,'hp');
      if(hero&&p.armor)badge(c,p.armor,-73,a?-68:75,37,'armor');
      if(u?.ready===false && !p.id && info?.type==='Unit'){
        dot(c,0,-87,20,'#132b24','#b5a677',2); type(c,'Z',0,-87,23,ivory);
      }
      if(info?.deathrattle){
        dot(c,0,95,22,'#292820','#c5ac7b');
        dot(c,0,92,12,ivory);c.fillStyle=ivory;c.fillRect(-7,99,14,8);
        for(const x of [-5,5])dot(c,x,93,3.4,ink);
      }
    });
  }
  function card(key,cost=CWData.cards[key].cost){
    const d=CWData.cards[key];
    return make('card.'+key+cost,320,460,(c,w,h)=>{
      const leg=d.rarity==='Legendary';
      const border=leg?'#db933a':'#ad9160';
      c.beginPath();c.roundRect(8,9,304,442,18);
      c.fillStyle=band(c,10,445,['#fcf3d9','#eddfc2','#f6ebcf','#ded0ad']);c.fill();
      c.strokeStyle='#312919';c.lineWidth=9;c.stroke();
      c.strokeStyle=border;c.lineWidth=leg?6:3;c.stroke();
      c.save();c.beginPath();c.roundRect(18,19,284,220,[11,11,3,3]);c.clip();
      image(c,key,18,19,284,220);c.restore();
      c.fillStyle=leg?'#9c652b':'#89724d';c.fillRect(18,239,284,3);
      c.fillStyle='#ad9767';c.fillRect(45,306,230,1.4);
      type(c,d.name,160,274,32,ink,'bold','Georgia, serif',274);
      const text=d.text.replace(/\s+/g,' ').trim();
      let px=26, lines=[];
      do {
        c.font=px+'px Georgia, serif';
        lines=[];
        for(const word of text.split(' ')){
          const last=lines.at(-1);
          if(last&&c.measureText(last+' '+word).width<=274)lines[lines.length-1]+=' '+word;
          else lines.push(word);
        }
        if(lines.length*px*1.12<=98||px<=18)break;
        px--;
      }while(true);
      if(text)lines.forEach((line,j)=>type(c,line,160,359+(j-(lines.length-1)/2)*px*1.12,px,ink,'normal','Georgia, serif',275));
      else type(c,d.atk+' Attack   ·   '+d.hp+' Durability',160,357,24,ink,'normal','Georgia, serif',270);
      type(c,d.type==='Unit'?'MINION':d.type.toUpperCase(),160,422,16,'#735e40','bold','Arial, sans-serif',160);
      badge(c,cost,38,39,35,'mana');
      if(d.atk!=null){badge(c,d.atk,38,417,34,'atk');badge(c,d.hp,282,417,34,d.type==='Weapon'?'armor':'hp')}
    });
  }
  function power(p){
    const used=p.powerUsed;
    return make('power.'+p.id+used+p.upgraded,162,162,c=>{
      c.translate(78,77);
      dot(c,0,0,64,band(c,-64,130,used?['#37433b','#13231e']:p.upgraded?['#447895','#142d47']:['#894022','#3d2216']),used?'#877e62':gold,4);
      dot(c,0,0,56,null,'#bea46d70',2);
      c.fillStyle=used?'#afa88e':ivory;
      const path=p.id?'M4 -35 L-24 5 L-4 5 L-12 36 L26 -8 L5 -8 L16 -35Z':
        'M0 -32 L28 -21 L25 3 Q22 22 0 34 Q-22 22 -25 3 L-28 -21Z M0 -23 L0 24 Q16 15 17 0 L19 -15Z';
      if(p.upgraded){c.save();c.scale(1.34,1.34);c.strokeStyle=gold;c.lineWidth=2;c.stroke(new Path2D(path));c.restore()}
      c.fill(new Path2D(path),'evenodd');
      badge(c,2,48,49,27,'mana');
    });
  }
  function mark(text,kind='hp'){
    return make('mark'+kind+text,192,100,c=>{
      c.shadowColor='#060908';c.shadowBlur=10;c.shadowOffsetY=3;
      type(c,text,96,50,72,kind==='armor'?'#cce9ff':'#fff0c6','bold','Georgia, serif',175);
    });
  }
  function tools(){
    for(const [k,color] of [['line','#ffdb8e'],['active','#c7f7cd']]){
      make(k,32,8,c=>{c.fillStyle=color;c.fillRect(0,0,32,8)});
      make(k+'Ring',256,256,c=>{dot(c,128,121,111,'#ebf99312',color,6)});
      make(k+'Shield',256,256,c=>{c.translate(128,121);rim(c,108,true);c.strokeStyle=color;c.lineWidth=6;c.stroke()});
      make(k+'Dot',48,48,c=>dot(c,24,24,20,'#14362b90',color,4));
    }
  }
  return {load,init(s){stage=s;tools()},token,card,mark,power,select,tools,
    memory:()=>({sheets:loaded.size,decoded:[...loaded].reduce((n,k)=>{const {img}=sheets.get(k);return n+img.naturalWidth*img.naturalHeight*4},0),
      sprites:[...sizes.values()].reduce((sum,n)=>sum+n,0)})};
})();
