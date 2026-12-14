import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

check('bash bolt kill quick moonfire firebloom fireball frostbolt starfire missiles timepiece','Damage, overload and conditional bonuses',({p,q,put,play},k,d)=>{
  const n={bash:3,bolt:3,kill:3,quick:3,moonfire:1,firebloom:2,fireball:6,frostbolt:3,starfire:5,missiles:3,timepiece:10}[k];
  play(k,d.target?q:undefined);
  is([q.hp,p.nextLock,p.armor,p.hand.length],[30-n,k==='bolt'?1:0,k==='bash'?3:0,['starfire','quick'].includes(k)?1:0]);
  if(k==='frostbolt')ok(q.frozen);
  if(k==='kill'){put('boar');play(k,q);is(q.hp,22);}
  if(k==='quick'){play(k,q);is(p.hand.length,1);}
});
check('holyLight healingTouch','Restore health to target',({play,p},k)=>{p.hp=10;play(k,p);is(p.hp,k==='holyLight'?16:18);});
check('companion wolves forceOfNature mirror','Summon the correct token count and type',({p,play,put},k)=>{
  put('wisp');play(k);
  const a=keys(p.board).slice(1);
  if(k==='companion'){is(a.length,1);ok(['huffer','misha','leokk'].includes(a[0]));}
  if(k==='wolves'){is(a,['wolfToken','wolfToken']);is(p.nextLock,2);ok(p.board[1].guard);}
  if(k==='mirror')is(a,Array(6).fill('mummy'));
  if(k==='forceOfNature')is(a,Array(3).fill('treant'));
});
check('ironforge maelstrom firelandsPortal silvermoonPortal moongladePortal','Primary effect and rightmost summon of the printed cost',({p,q,play,put},k)=>{
  p.hp=10;
  const u=put('wisp'),v=put('chillwindYeti',q);
  play(k,({firelandsPortal:q,silvermoonPortal:u,moongladePortal:p})[k]);
  const n={ironforge:4,maelstrom:1,firelandsPortal:5,silvermoonPortal:2,moongladePortal:6}[k];
  is(cards[p.board[1].key].cost,n);
  is([p.armor,p.hp,q.hp,u.hp,v.hp],[n===4?4:0,n===6?16:10,n===5?25:30,n===2?3:1,n===1?4:5]);
});
check('brawl execute hex storm revenge swipe','Legal targets and survivors on both sides',({q,p,play,put,give,legal},k)=>{
  const a=put('chillwindYeti'),b=put('chillwindYeti',q),c=put('chillwindYeti',q);
  switch(k){
    case 'execute':b.hp--;is(Array.from(legal('play',give(k)),m=>m.target),[b.id]);play(k,b);is(q.board[0].id,c.id);break;
    case 'hex':play(k,b);is([b.key,b.atk,b.hp,b.guard],['frog',0,1,true]);break;
    case 'brawl':play(k);is(p.board.length+q.board.length,1);break;
    case 'storm':play(k);is([p.nextLock,a.hp],[2,5]);ok([2,3].includes(b.hp)&&[2,3].includes(c.hp));break;
    case 'revenge':p.hp=13;play(k);is([a.hp,b.hp],[4,4]);p.hp=12;play(k);is([a.hp,b.hp],[1,1]);break;
    case 'swipe':play(k,b);is([a.hp,b.hp,c.hp,q.hp],[5,1,4,29]);break;
  }
});
check('block excess kingsblood','Draw and armor',({p,play},k)=>{play(k);is([p.hand.length,p.armor],[1,k==='block'?5:0]);});
check('slam savagery','Damage scales with the correct hero stat on either side',({q,p,put,play},k)=>{
  p.armor=3;p.tempAttack=2;
  for(const who of [p,q]){const u=put('chillwindYeti',who);play(k,u);is(u.hp,k==='slam'?2:3);}
});
check('strikeSpell ichor','Bonus only when target survives',({p,q,play,put},k)=>{
  const u=put('chillwindYeti',q);
  play(k,put('wisp',q));is(p.hand.length+p.board.length,0);
  play(k,u);
  if(k==='ichor'){is(u.hp,4);is(keys(p.board),['ichorSlime']);}
  else is([u.hp,p.hand.length],[3,1]);
});
check('coin innervate growth astralCommunion','Current versus permanent mana and discard',({p,play,give,end},k,d)=>{
  give('wisp');p.mana=p.maxMana=4;
  play(k);
  if(k==='astralCommunion'){is([p.maxMana,p.mana,p.hand.length],[10,10,0]);return;}
  if(k==='growth'){is([p.maxMana,p.mana],[5,4-d.cost]);p.maxMana=10;play(k);ok(keys(p.hand).includes('excess'));return;}
  is([p.maxMana,p.mana],[4,k==='coin'?5:6]);end();is(p.maxMana,4);
});
check('claw bite savageRoar','Attack expires at end of turn, armor persists',({p,play,put,end},k)=>{
  const u=put('wisp'),n=k==='bite'?4:2;
  play(k);is([R.heroAttack(p),u.atk],[n,k==='savageRoar'?3:1]);end();
  is([R.heroAttack(p),u.atk,p.armor],[0,1,k==='savageRoar'?0:n]);
});
check('naturalize mulch','Destroy, then draw or generate for the opponent',({q,put,play},k)=>{
  play(k,put('wisp',q));is(q.board.length,0);
  is([q.hand.length,q.deck.length],k==='mulch'?[1,12]:[2,10]);is(cards[q.hand[0].key].type,'Unit');
});
check('markOfTheWild markOfYShaarj bananas briarthorn blessing lantern nightmare','Exact stat changes and additional effects',({play,p,put,turn},k)=>{
  const u=put('boar'),n={bananas:1,briarthorn:3,blessing:4,lantern:10,nightmare:5}[k]||2;
  play(k,u);is(stats(u),[1+n,k==='briarthorn'?1:1+n]);is(u.guard,k==='markOfTheWild');
  is(p.hand.length,k==='markOfYShaarj'?1:0);
  if(k==='nightmare'){turn();is(p.board.length,0);}
});
check('soulOfTheForest','Granted Deathrattle survives until death',({play,p,put,kill})=>{
  const u=put('wisp');play('soulOfTheForest');kill(u);is(keys(p.board),['treant']);
});
check('tracking','Select one of three, discard two, trigger draw effects',({play,p,g,put,deck,take})=>{
  deck(p,'boar','axe','moonfire','wisp');put('chromaggus');play('tracking');
  is(keys(g.offers[0].cards),['boar','axe','moonfire']);take(1);is(keys(p.deck),['wisp']);is(keys(p.hand),['axe','axe']);
});
check('map curse','Shuffle and draw, or automatic damage and replacement draw',({play,p,deck},k)=>{
  deck(p,...(k==='curse'?['curse','boar']:[]));play(k==='curse'?'excess':k);
  is(keys(p.hand),[k==='curse'?'boar':'monkey']);is(p.hp,k==='curse'?23:30);
});
check('dream bloodthistle','Return to owner and apply any discount',({p,q,put,play},k)=>{
  const who=k==='dream'?q:p;play(k,put('chillwindYeti',who));
  is(who.board.length,0);is(cost(who,who.hand[0]),who===p?2:4);
});
check('fadeleaf','Only friendly eligible minions, Stealth expires next turn',({p,q,put,give,legal,use,end})=>{
  const a=put('wisp'),c=give('fadeleaf');put('wisp',q);put('faerieDragon');
  is(Array.from(legal('play',c),m=>m.target),[a.id]);use(c,a);end();ok(a.hidden);end();ok(!a.hidden);
});
check('awakens','Damage all characters except Ysera',({p,q,put,play})=>{
  const a=put('ysera');put('wisp',q);play('awakens');is([p.hp,q.hp,a.hp,q.board.length],[25,25,12,0]);
});
check('cat freezing snake snipe','Secret triggers once on the correct opposing action',({p,q,put,play,hit,end},k)=>{
  const u=put('chillwindYeti',q),a=put('chillwindYeti');
  play(k);is(keys(p.board),['chillwindYeti']);end();
  if(k==='cat'){play('coin');ok(p.board[1].hidden);is(p.board[1].key,'panther');}
  if(k==='snake'){hit(u,a);is(keys(p.board).slice(1),Array(3).fill('snakeToken'));}
  if(k==='freezing'){hit(u,p);is([p.hp,q.board.length,cost(q,q.hand.at(-1))],[30,0,6]);}
  if(k==='snipe'){const b=play('chillwindYeti');is(b.hp,1);}
  is(p.traps.length,0);
});

check('rage roots nourish idol wrath powerOfTheWild markOfNature starfall wispsOfTheOldGods ancient mire druidOfTheSaber druidOfTheFlame keeperOfTheGrove druidOfTheClaw ancientOfLore cenarius','Each choice separately and both together with Fandral',(_,k,d)=>{
  for(const mode of [...Object.keys(d.choices),undefined]){
    const {p,q,g,put,play,can,take}=table();
    const yes=m=>Number(!mode||mode===m);
    p.heroClass='druid';
    if(!mode)put('fandral');
    const a=put('wisp'),b=put('boulderfistOgre',q),c=put('chillwindYeti',q);
    p.hp=20;p.maxMana=p.mana=Math.max(7,d.cost);
    const target=({roots:yes('damage')?q:null,wrath:b,starfall:yes('damage')?b:null,
      markOfNature:a,keeperOfTheGrove:b,ancientOfLore:yes('heal')?p:null})[k];
    const u=play(k,target,mode);
    const n=key=>keys(p.board).filter(x=>x===key).length;
    switch(k){
      case 'rage':is([p.tempAttack,p.armor],[4*yes('attack'),8*yes('armor')]);break;
      case 'roots':is([q.hp,n('sapling')],[30-2*yes('damage'),2*yes('saplings')]);break;
      case 'nourish':is([p.maxMana,p.mana,p.hand.length],[7+2*yes('grow'),2+2*yes('grow'),3*yes('draw')]);break;
      case 'idol':
        is(g.offers.length,mode?1:2);
        for(const m of ['minion','spell'])if(yes(m)){
          const options=keys(g.offers[0].cards);
          is(new Set(options).size,3);
          ok(options.every(x=>pools.idol[m].includes(cards[x])));
          const chosen=take();is(p.hand.at(-1).key,chosen);
        }break;
      case 'wrath':is([b.hp,p.hand.length],[7-3*yes('damage')-yes('cycle'),yes('cycle')]);break;
      case 'powerOfTheWild':is([a.hp,n('wildPanther')],[1+yes('buff'),yes('panther')]);break;
      case 'markOfNature':is([...stats(a),a.guard],[1+4*yes('attack'),1+4*yes('guard'),!!yes('guard')]);break;
      case 'starfall':is([b.hp,c.hp,a.hp],[7-5*yes('damage')-2*yes('area'),5-2*yes('area'),1]);break;
      case 'wispsOfTheOldGods':is([p.board.length,a.hp],[yes('wisps')?7:1,1+2*yes('buff')]);break;
      case 'ancient':is([...stats(u),u.guard],[5+5*yes('attack'),5+5*yes('guard'),!!yes('guard')]);break;
      case 'mire':is([p.maxMana,n('slime')],[7+yes('grow'),yes('slime')]);break;
      case 'druidOfTheSaber':is([...stats(u),can(u),u.hidden],[2+yes('stealth'),1+yes('stealth'),!!yes('charge'),!!yes('stealth')]);break;
      case 'druidOfTheFlame':is(stats(u),[2+3*yes('attack'),2+3*yes('guard')]);break;
      case 'keeperOfTheGrove':is([b.hp,!!b.silenced],[7-2*yes('damage'),!!yes('silence')]);break;
      case 'druidOfTheClaw':is([u.hp,can(u),u.guard],[4+2*yes('guard'),!!yes('charge'),!!yes('guard')]);break;
      case 'ancientOfLore':is([p.hp,p.hand.length],[20+5*yes('heal'),yes('draw')]);break;
      case 'cenarius':is([a.hp,n('treeGuard')],[1+2*yes('buff'),2*yes('trees')]);break;
    }
  }
});
