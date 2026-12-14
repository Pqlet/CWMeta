import {data,rules as R} from '../load.mjs';
import assert from 'node:assert/strict';
const {cards}=data;
const all=Object.values(cards).filter(c=>c.type!=='Power'&&c.key!=='curse');
const units=all.filter(c=>c.type==='Unit'&&c.text);
const sample=(rng,list)=>list[Math.floor(rng()*list.length)];
// Generate dense combinations that ordinary deck lists rarely produce.
// This checks game state after each legal action, independently of card scenarios.
const seeds=Number(process.argv[2]||2000);
assert.ok(Number.isInteger(seeds)&&seeds>0);
let moves=0;
for(let seed=1;seed<=seeds;seed++){
  let n=seed;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const g=R.create('shaman','warrior',seed,0);R.exchange(g);
  const card=c=>({key:c.key,id:g.nextId++});
  for(const p of g.players){
    p.hand=[];p.deck=Array.from({length:15},()=>card(sample(rng,all)));
    p.maxMana=10;
  }
  const recent=[];
  try{
    for(let i=0;i<60&&g.phase==='play';i++){
      const p=g.players[g.active];
      while(p.hand.length<7)p.hand.push(card(sample(rng,p.board.length<3?units:all)));
      const opts=R.legal(g),nonEnd=opts.filter(a=>a.type!=='end'),a=sample(rng,nonEnd.length?nonEnd:opts);
      const k=p.hand.find(c=>c.id===a.id)?.key||a.type;
      recent.push(k);moves++;
      const size=g.history.length;
      assert.ok(R.act(g,a));
      for(const player of g.players){
        assert.ok(player.mana>=0&&player.mana<=10,'mana: '+player.mana);
        assert.ok(player.hp<=player.maxHp,'hero hp');
        if(g.history.length>size){
          const {hp,armor}=g.history.at(-1).heroes[player.id];
          assert.deepEqual([hp,armor],[Math.max(0,player.hp),player.armor],'history '+g.history.at(-1).msg);
        }
        assert.ok(player.board.length<=7&&player.hand.length<=10,'zones');
        for(const u of player.board){
          assert.ok(u.hp>0&&u.hp<=u.maxHp,'hp: '+u.key+' '+u.hp+'/'+u.maxHp);
          assert.ok(Number.isFinite(R.attack(player,u)),'attack');
        }
      }
      const ids=g.players.flatMap(p=>[...p.deck,...p.hand,...p.board]).map(c=>c.id);
      assert.equal(new Set(ids).size,ids.length);
    }
  }catch(e){
    console.error('Reproduce with seed',seed,'after',recent.slice(-10).join(' '));
    throw e;
  }
}
console.log({moves,seeds});
