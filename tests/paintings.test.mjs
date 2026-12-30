import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {loadSeason} from './season-loader.mjs';
const games=Object.keys(loadSeason().seasons).map(meta=>loadSeason(meta).data);

const root=new URL('../assets/oil/',import.meta.url);
const compact=new URL('../assets/compact/',import.meta.url);
const {sheets,windows}=JSON.parse(await readFile(new URL('index.json',root),'utf8'));
const digest=file=>createHash('sha256').update(file).digest('hex');

test('All cards, choices and heroes have their own painting',()=>{
  const keys=Object.values(sheets).flat().filter(k=>k!==null);
  assert.deepEqual(sheets['heroes-priest'],['hero-priest-classic']);
  assert.equal(sheets['era-36'][20],null);
  const expected=['medal-fireblast','medal-fireblast-upgraded','hero-preview-bandages'];
  for(const data of games){
    for(const [key,c] of Object.entries(data.cards)){
      expected.push(key);
      for(const mode of Object.keys(c.choices||{}))expected.push('choice-'+key+'-'+mode);
    }
    for(const [hero,d] of Object.entries(data.classes)){
      for(const id of Object.keys(d.portraits))expected.push('hero-'+hero+'-'+id);
    }
  }
  for(const power of ['frostLichJaina','bloodreaverGuldan','shadowreaperAnduin','thrallDeathseer','utherOfTheEbonBlade',
    'malfurionThePestilent','deathstalkerRexxar','valeeraTheHollow','scourgelordGarrosh','chargedHammer','shadowform','mindShatter','dinomancy'])
    expected.push('medal-'+power);
  assert.equal(new Set(keys).size,keys.length,'Duplicate artwork ID');
  assert.deepEqual(keys.sort(),[...new Set(expected)].sort());
  for(const [key,y] of Object.entries(windows)){
    assert.ok(games.some(d=>d.cards[key])&&y>=35&&y<=65,'Check the card window for '+key);
  }
});

test('All artwork files are distinct WebP sheets with supported layouts',async()=>{
  const seen=new Set();
  await Promise.all(Object.entries(sheets).map(async ([name,keys])=>{
    assert.match(name,/^[a-z0-9-]+$/);
    assert.ok([1,3,4,16,25].includes(keys.length),name);
    const file=await readFile(new URL(name+'.webp',root));
    assert.equal(file.toString('ascii',8,12),'WEBP',name);
    const hash=digest(file);
    assert.ok(!seen.has(hash),name);
    seen.add(hash);
  }));
});

test('All 1,795 illustrations have distinct colour patterns within their frames',async()=>{
  // Read each cell in place. Compare coarse colour patterns as well as sprite coordinates.
  const seen=new Map();
  for(const [sheet,keys] of Object.entries(sheets)){
    const {data,info}=await sharp(await readFile(new URL(sheet+'.webp',compact))).removeAlpha().raw().toBuffer({resolveWithObject:true});
    const cols=keys.length===3?3:Math.sqrt(keys.length),size=info.width/cols;
    assert.equal(info.height,size*keys.length/cols,sheet);
    for(const [i,key] of keys.entries()){
      const x0=i%cols*size,y0=Math.floor(i/cols)*size;
      if(key===null){
        // A retired painting should not still ship in the compact sheet.
        // Leave the outer compression blocks out of the color check.
        for(let y=y0+16;y<y0+size-16;y++){
          const row=data.subarray((y*info.width+x0+16)*3,(y*info.width+x0+size-16)*3);
          assert.ok(row.every(c=>c<8),'Unused cell '+i+' in '+sheet);
        }
        continue;
      }
      const bins=new Uint32Array(8*8*3);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const src=((y+y0)*info.width+x+x0)*3,dst=3*(Math.floor(y*8/size)*8+Math.floor(x*8/size));
        bins[dst]+=data[src];bins[dst+1]+=data[src+1];bins[dst+2]+=data[src+2];
      }
      const signature=digest(Uint8Array.from(bins,v=>Math.round(v*8/size/size)));
      assert.ok(!seen.has(signature),key+' matches '+seen.get(signature));
      seen.set(signature,key);
    }
  }
  assert.equal(seen.size,1795);
});

test('The portable download embeds every compact sheet once, Pages loads the same bytes on demand',async()=>{
  const names=['valley',...Object.keys(sheets)].map(name=>name+'.webp');
  const [files,html,online,expected]=await Promise.all([
    readdir(compact),
    readFile(new URL('../docs/CWMeta.html',import.meta.url),'utf8'),
    readFile(new URL('../docs/index.html',import.meta.url),'utf8'),
    Promise.all(names.map(async name=>{
      const [source,small,published]=await Promise.all([
        readFile(new URL(name==='valley.webp'?'../valley.webp':name,root)),
        readFile(new URL(name,compact)),
        readFile(new URL('../docs/art/'+name,import.meta.url))
      ]);
      assert.equal(digest(small),digest(published),name);
      assert.equal(small.toString('ascii',8,12),'WEBP',name);
      assert.ok(small.length<source.length,name+' should be smaller than its original');
      return digest(small);
    }))
  ]);
  assert.deepEqual(files.filter(f=>f.endsWith('.webp')).sort(),[...names].sort());
  const embedded=Array.from(html.matchAll(/data:image\/webp;base64,([\w+/=]+)/g),
    match=>digest(Buffer.from(match[1],'base64')));
  assert.equal(new Set(embedded).size,names.length);
  assert.deepEqual(embedded,expected);
  assert.ok(!online.includes('data:image/webp'));
  const urls=Array.from(online.matchAll(/url\("(\.\/art\/[^"]+)"\)/g),m=>m[1]);
  assert.deepEqual(urls,names.map((name,i)=>'./art/'+name+'?v='+expected[i].slice(0,12)));
  const scripts=s=>s.slice(s.indexOf('<script id="cw-rules">'));
  assert.equal(digest(scripts(online)),digest(scripts(html)),'same client and rules');
});
