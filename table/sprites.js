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
  const serif="Georgia, 'Times New Roman', serif";
  const colors={
    hp:['#ffb09b','#ce392b','#711308'],atk:['#fff19b','#efac38','#864509'],
    buff:['#c4ef9c','#48a066','#154632'],mana:['#aff3ff','#1b91df','#063579'],
    armor:['#b9e3ee','#587d96','#263852']
  };
  function badge(c,v,x,y,r,t){
    c.save();
    const shade=c.createRadialGradient(x-r*.3,y-r*.55,0,x,y,r);
    colors[t].forEach((tone,i)=>shade.addColorStop([0,.42,1][i],tone));
    c.shadowBlur=5;c.shadowOffsetY=3;c.shadowColor='#1e0c06df';
    dot(c,x,y,r,shade,'#39210c',2);
    c.shadowColor='transparent';
    dot(c,x,y,r-1.8,null,band(c,y-r,r*2,['#ffe9a6','#bb8945','#f5d694']),2.7);
    // Fit and align the visible numeral, as in the classic client's SVG badges.
    c.font='700 100px Cambria, Georgia, serif';
    c.textAlign='left';c.textBaseline='alphabetic';
    const s=String(v),m=c.measureText(s);
    const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    const scale=Math.min(r*1.14/height,r*1.60/width);
    c.translate(x,y);c.scale(scale,scale);
    c.fillStyle='#fff';c.shadowColor='#250e06';c.shadowBlur=3;c.shadowOffsetY=2;
    c.fillText(s,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    c.restore();
  }
  function readyEdge(c,width){
    c.save();
    c.strokeStyle='#85ffcf';c.lineWidth=width;
    c.shadowOffsetY=0;c.shadowBlur=width*1.45;c.shadowColor='#14ff9c';
    c.stroke();c.restore();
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
  function token(p,u,ready=false) {
    const hero=!u,k=u?.key??('hero-'+p.heroClass+'-classic');
    const a=hero?CWRules.heroAttack(p):CWRules.attack(p,u);
    const hp=(u??p).hp,shield=u?.shield,guard=u?.guard;
    const info=CWData.cards[k],legend=info?.rarity==='Legendary';
    return make(['token',k,hp,a,shield,guard,ready,u?.ready,hero?p.armor:0].join('.'),256,256,c=>{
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
      if(ready){
        rim(c,106,guard);readyEdge(c,4.5);
      }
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
  // All card sizes share a 320 x 460 face. The rules have their own box.
  // The stat circles start at y=385, even when the text needs a fourth line.
  const bodyBox={left:24,right:296,top:261,bottom:376};
  function ruleLayout(c,d){
    const raw=CWData.printed(d.rules)|| (d.type==='Weapon'?d.atk+' Attack · '+d.hp+' Durability':'');
    const words=[];
    let bold=false,italic=false,breakBefore=false;
    for(const word of raw.split(/(\n)|[^\S\n]+/).filter(Boolean)){
      if(word==='\n'){breakBefore=true;continue}
      const parts=[];
      for(const token of word.split(/(<\/?[bi]>)/i).filter(Boolean)){
        if(token==='<b>'||token==='</b>')bold=token==='<b>';
        else if(token==='<i>'||token==='</i>')italic=token==='<i>';
        else parts.push({text:token,bold,italic});
      }
      if(parts.length){words.push({parts,breakBefore});breakBefore=false}
    }
    const {left,right,top,bottom}=bodyBox;
    const length=d.text.length;
    const maxPx=length>76?21:length>56?23:length>44?24:27;
    for(let px=maxPx;px>=9;px--){
      const font=(bold,italic)=>(italic?'italic ':'')+(bold?'750 ':'500 ')+px+'px "Segoe UI", Arial, sans-serif';
      c.font=font(false,false);
      const space=c.measureText(' ').width, lines=[];
      let line=null;
      for(const {parts,breakBefore} of words){
        let width=0;
        for(const p of parts){
          c.font=p.font=font(p.bold,p.italic);
          p.width=c.measureText(p.text).width;
          width+=p.width;
        }
        if(breakBefore||!line||line.width+space+width>right-left){
          line={runs:[],width:0};lines.push(line);
        }
        if(line.width)line.width+=space;
        for(const p of parts){
          p.x=line.width;line.runs.push(p);
          line.width+=p.width;
        }
      }
      const leading=px*(length>44?1.12:1.17);
      if(leading*lines.length>bottom-top||lines.some(l=>l.width>right-left))continue;
      for(const [n,l] of lines.entries()){
        const x=(left+right-l.width)/2;
        const y=(top+bottom)/2+(n-(lines.length-1)/2)*leading+px*.335;
        for(const p of l.runs){p.x+=x;p.y=y}
      }
      return lines.flatMap(l=>l.runs);
    }
    throw Error('Rules exceed card bounds for '+d.name);
  }
  function card(key,cost=CWData.cards[key].cost,ready=false,unit=null,owner=null){
    const d=CWData.cards[key];
    const atk=unit&&owner?CWRules.attack(owner,unit):d.atk;
    const hp=unit?.hp??d.hp;
    return make(['card',key,cost,ready,atk,hp].join('.'),320,460,c=>{
      const leg=d.rarity==='Legendary';
      c.beginPath();c.roundRect(11,11,298,438,17);
      c.fillStyle=band(c,10,445,['#fcf3d9','#eddfc2','#fff0c9','#e4c990']);c.fill();
      c.strokeStyle='#261c12';c.lineWidth=9;c.stroke();
      c.strokeStyle=leg?'#f1a237':'#b89558';c.lineWidth=leg?6:3;c.stroke();
      if(ready)readyEdge(c,5.5);
      c.save();c.beginPath();c.roundRect(19,19,282,190,[11,11,3,3]);c.clip();
      image(c,key,19,19,282,190);c.restore();

      const title=c.createRadialGradient(160,211,5,160,219,166);
      title.addColorStop(0,CWData.classes[d.deck]?.ink||'#604122');
      title.addColorStop(1,'#19151d');
      c.beginPath();c.roundRect(10,201,300,50,6);
      c.fillStyle=title;c.fill();
      c.strokeStyle=leg?'#ffb337':'#c59953';c.lineWidth=2.6;c.stroke();
      c.save();c.shadowColor='#160806';c.shadowBlur=4;c.shadowOffsetY=2;
      c.font='700 30px '+serif;
      const titleSize=Math.min(30,30*278/c.measureText(d.name).width);
      type(c,d.name,160,226,titleSize,'#fff4d3','700',serif,278);
      c.restore();
      c.save();c.textAlign='left';c.textBaseline='alphabetic';
      for(const run of ruleLayout(c,d)){
        c.font=run.font;c.fillStyle=run.bold?'#50250c':'#281c13';
        c.fillText(run.text,run.x,run.y);
      }
      c.restore();
      c.save();c.letterSpacing='1.6px';
      type(c,d.type==='Unit'?'MINION':d.type.toUpperCase(),160,418,20,'#735536','700',serif,156);
      c.restore();
      badge(c,cost,41,41,36,'mana');
      if(atk!=null){
        badge(c,atk,40,418,33,atk>d.atk?'buff':'atk');
        badge(c,hp,280,418,33,d.type==='Weapon'?'armor':'hp');
      }
    });
  }
  function power(p,ready=false){
    const used=p.powerUsed;
    return make('power.'+p.id+used+p.upgraded+ready,162,162,c=>{
      c.translate(78,77);
      dot(c,0,0,64,band(c,-64,130,used?['#37433b','#13231e']:p.upgraded?['#447895','#142d47']:['#894022','#3d2216']),used?'#877e62':gold,4);
      if(ready){c.beginPath();c.arc(0,0,67,0,2*Math.PI);readyEdge(c,4)}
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
  return {load,init(s){stage=s;tools()},token,card,mark,power,select,tools,ruleLayout,
    memory:()=>({sheets:loaded.size,decoded:[...loaded].reduce((n,k)=>{const {img}=sheets.get(k);return n+img.naturalWidth*img.naturalHeight*4},0),
      sprites:[...sizes.values()].reduce((sum,n)=>sum+n,0)})};
})();
