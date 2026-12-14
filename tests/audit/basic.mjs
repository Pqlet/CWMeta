import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

// The printed text determines which behavior to exercise. No engine keyword flags
// are used to predict charge, survival, target restrictions or attack counts.
const basic=c=>c.type==='Unit'&&/^(?:Taunt|Charge|Spell Damage \+\d|Divine Shield|Windfury|Enrage: \+\d Attack(?: and Windfury)?|Stealth|Can't be targeted by spells or Hero Powers|Destroy any minion damaged by this minion|Overload: \(\d\)|,|\.|\s)*$/.test(c.text);
for(const {key} of Object.values(cards).filter(basic)){
  check(key,'Printed stats, attack timing, keywords and combat',({p,q,put,play,give,hit,can,legal,end},k,d)=>{
    const opponent=put('chillwindYeti',q);
    const u=play(k);
    is([p.mana,attack(p,u),u.hp,u.maxHp],[10-d.cost,d.atk,d.hp,d.hp]);
    is(can(u),d.text.includes('Charge')&&d.atk>0);
    const locked=Number(d.text.match(/Overload: \((\d)\)/)?.[1]||0);
    is(p.nextLock,locked);
    const bonus=Number(d.text.match(/Spell Damage \+(\d)/)?.[1]||0);
    is(R.magic(p),bonus);
    play('moonfire',q);
    is(q.hp,29-bonus);
    end();
    const hidden=d.text.includes('Stealth');
    is(can(opponent,p),!d.text.includes('Taunt'));
    is(can(opponent,u),!hidden);
    const spell=give('moonfire',q);
    is(legal('play',spell).some(a=>a.target===u.id),!hidden&&!d.text.includes("Can't be targeted"));
    if(d.text.includes('Divine Shield')){
      if(hidden) play('revenge');else play('moonfire',u);
      is([u.hp,u.shield],[d.hp,false]);
    }
    const enrage=Number(d.text.match(/Enrage: \+(\d)/)?.[1]||0);
    if(enrage){
      if(u.hp===1)play('bananas',u);
      play('moonfire',u);
      is(attack(p,u),u.atk+enrage);
    }
    end();
    is(p.mana,10-locked);
    is(can(u),d.atk>0);
    if(d.text.includes('Destroy any minion')){
      hit(u,opponent);
      is(q.board.length,0);
    }else if(d.atk){
      hit(u);
      ok(!u.hidden);
      is(can(u),d.text.includes('Windfury'));
      if(can(u)){hit(u);ok(!can(u));}
    }
  });
}

check('reaper bow axe bane gorehowl claws staff ash bloodFury battleAxe hook dagger','Equip, attack, durability and weapon effect',({p,q,play,hit,can,put,end},k,d)=>{
  const u=put('wisp',q);
  play(k);
  is([R.gearAttack(p),p.gear.uses,p.mana],[d.atk,d.hp,10-d.cost]);
  if(k==='claws'){put('air');is(R.gearAttack(p),3);}
  if(k==='staff'){
    play('bananas',u);
    is([p.gear.uses,cards[p.board[0].key].cost],[d.hp-1,1]);
  }
  if(k==='bow'){
    play('cat');end();play('coin');
    is(p.gear.uses,d.hp+1);return;
  }
  if(k==='bane'){
    ok(!can(p));hit(p,u);hit(p,put('wisp',q));
    is(p.gear.uses,d.hp-2);return;
  }
  if(k==='gorehowl'){hit(p,u);is([p.gear.atk,p.gear.uses],[d.atk-1,d.hp]);return;}
  const n=R.gearAttack(p),uses=p.gear.uses;
  hit(p);
  is([q.hp,p.gear?.uses||0,can(p)],[30-n,uses-1,false]);
});

check('hpWarrior hpShaman hpHunter hpDruid hpMage hpPriest hpWarlock hpRogue hpPaladin hpDemon hpFire','Base hero power and its upgraded version where available',(_,k)=>{
  for(const up of ['hpDemon','hpFire'].includes(k)?[0]:[0,1]){
    const {p,q,power,legal,g,take}=table();
    p.powerClass=k.slice(2).toLowerCase();p.upgraded=!!up;p.hp=20;
    power(k==='hpPriest'?p:k==='hpMage'?q:undefined);
    if(g.offers.length){is(g.offers[0].cards.length,4);take();}
    is(p.mana,8);is(legal('power').length,0);
    switch(k){
      case 'hpWarrior':is(p.armor,2+up*2);break;
      case 'hpShaman':ok(['stone','heal','air','fire'].includes(p.board[0].key));break;
      case 'hpHunter':is(q.hp,28-up);break;
      case 'hpDruid':is([R.heroAttack(p),p.armor],[1+up,1+up]);break;
      case 'hpMage':is(q.hp,29-up);break;
      case 'hpPriest':is(p.hp,22+up*2);break;
      case 'hpWarlock':is([p.hp,p.hand.length],[18+2*up,1]);break;
      case 'hpRogue':is([p.gear.atk,p.gear.uses],[1+up,2]);break;
      case 'hpPaladin':is(keys(p.board),Array(1+up).fill('recruit'));break;
      case 'hpDemon':is(keys(p.board),['infernal']);break;
      case 'hpFire':is(q.hp,22);break;
    }
  }
});
