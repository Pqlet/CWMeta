import assert from 'node:assert/strict';
import {data,rules as R} from '../load.mjs';

export const {cards,pools}=data;
export const cases=new Map();
export const is=(actual,expected,msg)=>assert.deepEqual(actual,expected,msg);
export const ok=assert.ok;
export const keys=list=>Array.from(list,c=>c.key);
export const stats=u=>[u.atk,u.hp];
export const attack=R.attack;
export const cost=R.cost;

export function check(names,description,fn){
  for(const name of names.split(' ')){
    assert.ok(cards[name],'Unknown key '+name);
    if(!cases.has(name))cases.set(name,[]);
    cases.get(name).push({description,run:()=>fn(table(),name,cards[name])});
  }
}

// A fixed draw pile and the real move validator keep each scenario reproducible.
// Only setup cards are placed directly. Effects under test enter through act().
export function table(seed=144){
  const g=R.create('warrior','hunter',seed,0);
  R.exchange(g);
  const [p,q]=g.players;
  const card=key=>({id:g.nextId++,key});
  const deck=(who,...names)=>who.deck=names.map(card);
  for(const who of [p,q]){
    who.hand=[];
    who.maxMana=who.mana=10;
    deck(who,...Array(12).fill('wisp'));
  }
  g.seed=seed;
  const give=(key,who=p)=>{const c=card(key);who.hand.push(c);return c;};
  const put=(key,who=p,props={})=>{
    const d=cards[key];
    const u={...card(key),atk:d.atk,hp:d.hp,maxHp:d.hp,guard:!!d.guard,
      shield:!!d.shield,hidden:!!d.hidden,ready:true,hits:0,...props};
    who.board.push(u);
    return u;
  };
  const act=a=>assert.ok(R.act(g,a),'Rejected '+JSON.stringify(a));
  const legal=(type,u)=>R.legal(g).filter(a=>a.type===type&&(!u||a.id===u.id));
  const can=(u,t=q)=>legal('hit',u).some(a=>a.target===t.id);
  const hit=(u,t=q)=>act({type:'hit',id:u.id,target:t.id});
  const use=(c,t,mode,position)=>act({type:'play',id:c.id,target:t?.id,mode,position});
  const play=(key,t,mode,position)=>{
    const who=g.players[g.active],c=give(key,who);
    use(c,t,mode,position);
    return who.board.findLast(u=>u.key===key);
  };
  const power=t=>act({type:'power',target:t?.id});
  const take=(i=0)=>{const c=g.offers[0].cards[i];act({type:'take',id:c.id});return c.key;};
  const end=()=>act({type:'end'});
  const turn=()=>{end();end();};
  const kill=u=>{p.armor=40;p.mana=10;play('slam',u);};
  return {g,p,q,card,deck,give,put,act,legal,can,hit,use,play,power,take,end,turn,kill};
}
