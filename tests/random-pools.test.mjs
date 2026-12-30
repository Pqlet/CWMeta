import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadSeason} from './season-loader.mjs';
import {view} from '../server/room.mjs';

// Independent checksums of sorted, newline-separated collectible IDs from the
// dated enUS snapshots. Apply the set rotation and drop starting portraits.
// Do not derive these from the generated JS, the selected decks or their names.
// Exclude NEW1_006 from 2014. It was retired in alpha.
const manifests={
  classic:[5506,382,219,36,151,12,'05c2c185099e160aedeb947d4793d5c39f1fd82f3e429d0fa889199f10b919c7'],
  naxx:[6898,412,244,42,155,13,'6195ba0055cb3f6d2e23e084294dbbd581769bb29924b9b86b7218b919cd52d4'],
  gvg:[7785,535,339,62,178,18,'324528564ce6f4aa6436eb5109ff59ca2922a95c0dd78dcd72aa0d60bf187b4e'],
  brm:[8834,566,362,67,186,18,'1dc620430089619a0a34d5599dd8b41298087fc16e323c0d7aec80cdffd8ce67'],
  loe:[12051,743,496,92,224,23,'a573da15083cf41f85fed7ec30a7ab7b0567243ebdf9ffd2ef9be7c80c4162e6'],
  og:[13030,720,474,84,226,20,'9d1e1ebe0e8bdab0d0a3493f25089aff45d53d0cda09c20970f2be81480879b5'],
  tgt:[10357,698,462,87,214,22,'d164b6603b783bc28b5890ea31abdfe2d354991e634065b0270469f98b3ed437'],
  kara:[15181,765,508,89,235,22,'1ce5d785e8abf54c5996db3286712ea095697f59e6f94ed9641a13f510362117'],
  gangs:[16214,897,607,109,265,25,'f7f2e07d3e31b6273491f923b2344f37807620051008e9df705fa3cc62a18650'],
  ungoro:[18336,818,539,91,247,23,'7b6c7134e0b663b520a5d2b49136d0adb383652d8043d4b1af3fce446492f47c'],
  kft:[20457,953,630,105,278,27,'a36122efcd9fde5e735b8fb794d891a77283c7767c3b8b4cf87fe460bc535aaf'],
  kc:[22611,1088,714,119,317,39,'1e3c15164c809434a5fb2f040b3d8bc1378d02b77bb4824bc4c925ac10e646c0']
};
const games=Object.fromEntries(Object.keys(manifests).map(id=>[id,loadSeason(id)]));
const keys=list=>list.map(c=>c.key).sort();
const has=(list,key)=>list.some(c=>c.key===key);

function start(meta,hero){
  const {data,rules:R}=games[meta];
  const k=hero?data.byHero[hero][0]:data.season.feature;
  const g=R.create(k,k,45,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  function play(key,mode,onCast){
    const c={key,id:g.nextId++};
    p.hand.push(c);p.mana=10;
    const move=R.legal(g).find(v=>v.type==='play'&&v.id===c.id&&(!mode||v.mode===mode));
    assert.ok(move,meta+' '+key+' must be playable');
    assert.ok(R.act(g,move,onCast));
  }
  return {R,g,p,q,play,pools:data.pools,cards:data.cards};
}

test('Full collectible ID manifests, excluding Quests from ordinary generation only',()=>{
  const union=new Set();
  for(const [id,[build,total,minions,legendary,spells,weapons,sha]] of Object.entries(manifests)){
    const {season,pools:p}=games[id].data;
    const ids=p.collectible.map(c=>c.id).sort();
    assert.equal(season.patch,build);
    assert.equal(new Set(ids).size,total);
    assert.equal(createHash('sha256').update(ids.join('\n')).digest('hex'),sha,id);
    ids.forEach(x=>union.add(x));
    assert.deepEqual([p.minions.length,p.legendary.length,p.spells.length,p.weapons.length],[minions,legendary,spells,weapons]);
    assert.ok(p.collectible.every(c=>!c.token&&!c.retired));
    assert.deepEqual(keys(p.available),keys(p.collectible.filter(c=>!c.quest)));
    assert.ok(p.spells.some(c=>c.type==='Trap'));
    assert.ok(p.spells.every(c=>!c.quest&&['Spell','Trap'].includes(c.type)));
    assert.equal(p.available.filter(c=>c.type==='Hero').length,['kc','kft'].includes(id)?9:0);
    for(const [n,pool] of Object.entries(p.portals))
      assert.deepEqual(keys(pool),keys(p.collectible.filter(c=>c.type==='Unit'&&c.cost===Number(n))));
  }
  assert.equal(union.size,1459);
});

test('Tri-class membership, historical Discover weight and off-class exclusions',()=>{
  const {pools:p,cards}=games.gangs.data;
  for(const [key,allowed] of [['kazakus',['mage','priest','warlock']],['jadeSpirit',['druid','rogue','shaman']],['donHanCho',['hunter','paladin','warrior']]]){
    assert.equal(p.weight(cards[key]),4);
    for(const h of 'mage priest warlock druid rogue shaman hunter paladin warrior'.split(' ')){
      assert.equal(has(p.classCards(h),key),allowed.includes(h));
      assert.equal(has(p.choices(h),key),allowed.includes(h));
    }
  }
  assert.equal(p.weight(cards.chillwindYeti),1);
  assert.ok(has(p.idol.minion,'jadeSpirit'));
  assert.ok(!has(p.idol.minion,'kazakus'));
  assert.equal(p.potionSpells.length,10);
  assert.ok(has(p.overload,'bolt')&&has(p.overload,'wolves'));
  assert.ok(has(p.minions,'azure')&&!has(games.ungoro.data.pools.minions,'azure'));
});

test('Class Discover returns three distinct legal choices, including non-deck spells',()=>{
  for(const era of ['ungoro','kft']){
    const seen=new Set(),pool=games[era].data.pools.classSpells('mage');
    for(let i=0;i<220;i++){
      const {g,play}=start(era,'mage');g.seed=Math.imul(i,2654435761)>>>0;
      play('primordialGlyph');
      const offer=g.offers[0].cards;
      assert.equal(new Set(keys(offer)).size,3);
      assert.ok(offer.every(c=>c.delta===-2&&c.createdBy==='primordialGlyph'));
      offer.forEach(c=>seen.add(c.key));
    }
    assert.deepEqual([...seen].sort(),keys(pool));
    assert.ok(!seen.has('openTheWaygate'));
  }
});

// Invert one step of the local replay RNG and select the middle of bucket i.
// Exercise every actual Portal roll without random sampling or changing the engine.
function seed(i,n){
  let inv=1;
  for(let j=0;j<5;j++)inv=Math.imul(inv,2-Math.imul(1664525,inv));
  return Math.imul(inv,Math.floor((i+.5)*4294967296/n)-1013904223)>>>0;
}
test('Every eligible minion can enter play through its actual Karazhan Portal in each era',()=>{
  for(const era of ['kara','gangs','ungoro','kft']){
    for(const [cost,spell] of Object.entries({1:'maelstrom',2:'silvermoonPortal',4:'ironforge',5:'firelandsPortal',6:'moongladePortal'})){
      const pool=games[era].data.pools.portals[cost];
      for(const [i,c] of pool.entries()){
        const {g,p,play}=start(era);
        play('chillwindYeti');
        g.seed=seed(i,pool.length);
        play(spell);
        assert.equal(p.board[1]?.key,c.key,era+' '+spell+' '+c.key);
        assert.equal(p.board[1].createdBy,spell);
        assert.equal(g.offers.length,0,'Summons skip Battlecries');
      }
    }
  }
});

test('An Arfus summoned by Ironforge Portal can generate a Death Knight card on death',()=>{
  const {g,p,play,pools}=start('kft');
  const list=pools.portals[4];
  g.seed=seed(list.findIndex(c=>c.key==='arfus'),list.length);
  play('ironforge');
  assert.equal(p.board[0].key,'arfus');
  play('whirlwind');play('whirlwind');
  assert.ok(p.hand.some(c=>c.createdBy==='arfus'&&!has(pools.collectible,c.key)));
});

test('Un’Goro packs, Beast halves and hidden choices obey source-specific rules',()=>{
  for(const era of ['ungoro','kft']){
    for(let i=0;i<30;i++){
      const {g,play,p,pools,cards}=start(era);g.seed=i;
      play('unGoroPack');assert.equal(p.hand.length,5);
      assert.ok(p.hand.every(c=>has(pools.fromPack,c.key)&&!cards[c.key].quest));
      assert.ok(p.hand.some(c=>['Epic','Legendary'].includes(cards[c.key].rarity)));
    }
  }
  const {g,play,p,pools}=start('kft');
  const a=pools.buildBeast(true),b=pools.buildBeast(false);
  assert.ok(has(a,'jeweledMacaw')&&has(b,'stubbornGastropod'));
  assert.ok(has(a,'tundraRhino')&&has(a,'nestingRoc')&&has(b,'emperorCobra'));
  assert.ok(!a.some(c=>b.includes(c)));
  assert.ok([...a,...b].every(c=>c.cost<=5&&c.race==='BEAST'&&pools.eligible(c,'hunter')));
  play('fatespinner','harm');
  assert.equal(view(g,1).players[1].board[0].fate,undefined);
  assert.equal(view(g,0).players[0].board[0].fate,'harm');
  assert.equal(p.board[0].fate,'harm');
});

test('Unstable Portal can generate every September 2015 minion with a three-mana discount',()=>{
  const pool=games.tgt.data.pools.minions;
  for(const [i,c] of pool.entries()){
    const {g,p,play}=start('tgt');
    g.seed=seed(i,pool.length);
    play('unstablePortal');
    assert.equal(p.hand[0].key,c.key);
    assert.equal(p.hand[0].delta,-3);
  }
});

test('Yogg can roll every eligible spell and automatically resolves generated choices',()=>{
  for(const era of ['kara','gangs','ungoro','kft']){
    const spells=games[era].data.pools.spells;
    for(const [i,c] of spells.entries()){
      const {g,p,q,play,cards}=start(era);
      for(const side of [p,q]){
        for(const [key,atk] of [['lootHoarder',2],['bloodfenRaptor',3],['voidwalker',1],['chillwindYeti',5]])
          side.board.push({key,atk,hp:2,maxHp:4,id:g.nextId++,frozen:true});
      }
      p.hand=[{key:'chillwindYeti',id:g.nextId++}];
      p.gear={key:'axe',atk:3,uses:1};
      p.spells=1;g.seed=seed(i,spells.length);
      const casts=[];
      try{
        play('yoggsaronHopesEnd',undefined,d=>casts.push(d.key));
        assert.deepEqual(casts,[c.key]);
        assert.equal(g.offers.length,0);
        for(const side of [p,q]){
          assert.ok(side.hand.every(v=>cards[v.key]&&!cards[v.key].retired));
          assert.ok(side.board.every(v=>cards[v.key]&&Number.isFinite(v.atk+v.hp)));
        }
      }catch(e){throw Error(era+' '+c.key,{cause:e});}
    }
  }
});

test('Off-class Discover still offers legal Secrets or Overload cards',()=>{
  for(const [key,hero,expected] of [['hydrologist','warrior','paladin'],['hydrologist','mage','mage'],['findersKeepers','warrior','shaman']]){
    const {g,play,cards}=start('kft',hero);
    play(key);
    const picks=g.offers[0].cards.map(c=>cards[c.key]);
    assert.equal(picks.length,3);
    assert.ok(picks.every(d=>d.deck===expected));
  }
});
