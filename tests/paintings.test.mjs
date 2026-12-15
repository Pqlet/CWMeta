import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {data} from './load.mjs';

const root=new URL('../assets/oil/',import.meta.url);
const {sheets,windows}=JSON.parse(await readFile(new URL('index.json',root),'utf8'));

test('All cards, choices and heroes have their own painting',()=>{
  const keys=Object.values(sheets).flat();
  const expected=['medal-fireblast','medal-fireblast-upgraded','hero-preview-bandages'];
  for(const [key,c] of Object.entries(data.cards)){
    expected.push(key);
    for(const mode of Object.keys(c.choices||{}))expected.push('choice-'+key+'-'+mode);
  }
  for(const [hero,d] of Object.entries(data.classes)){
    for(const id of Object.keys(d.portraits))expected.push('hero-'+hero+'-'+id);
  }
  assert.equal(new Set(keys).size,keys.length,'Duplicate artwork ID');
  assert.deepEqual(keys.sort(),expected.sort());
  for(const [key,y] of Object.entries(windows)){
    assert.ok(data.cards[key]&&y>=35&&y<=65,'Check the card window for '+key);
  }
});

test('All artwork files are distinct WebP sheets with supported layouts',async()=>{
  const seen=new Set();
  await Promise.all(Object.entries(sheets).map(async ([name,keys])=>{
    assert.match(name,/^[a-z0-9-]+$/);
    assert.ok([1,3,4,16].includes(keys.length),name);
    const file=await readFile(new URL(name+'.webp',root));
    assert.equal(file.toString('ascii',8,12),'WEBP',name);
    const digest=createHash('sha256').update(file).digest('hex');
    assert.ok(!seen.has(digest),name);
    seen.add(digest);
  }));
});
