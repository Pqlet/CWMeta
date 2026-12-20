// An era has one catalogue. Random rolls, Discover and the browser derive their
// candidates from the same printed cards, independently of the selected deck.
function historicalPools(collectible){
  const isSpell=c=>c.type==='Spell'||c.type==='Trap';
  const neutral=c=>c.deck==='neutral'&&!c.family;
  const belongs=(c,h)=>c.family?c.family.includes(h):c.deck===h;
  const eligible=(c,h)=>neutral(c)||belongs(c,h);
  const weight=c=>neutral(c)?1:4;
  const available=collectible.filter(c=>!c.quest);
  const minions=available.filter(c=>c.type==='Unit');
  const legendary=minions.filter(c=>c.rarity==='Legendary');
  const weapons=available.filter(c=>c.type==='Weapon');
  const spells=available.filter(isSpell);
  const portals=Object.fromEntries([1,2,4,5,6].map(n=>[n,minions.filter(c=>c.cost===n)]));
  const classCards=h=>available.filter(c=>belongs(c,h));
  const classSpells=h=>spells.filter(c=>belongs(c,h));
  const byTribe=tribe=>minions.filter(c=>c.race===tribe);
  const choices=(h,filter=()=>true)=>available.filter(c=>eligible(c,h)&&filter(c));
  // A class-specific Discover falls back to the source class when the
  // current class has no candidates, e.g. a Warrior playing Hydrologist.
  const secretsFor=h=>{
    const own=classSpells(h).filter(c=>c.type==='Trap');
    return own.length?own:classSpells('paladin').filter(c=>c.type==='Trap');
  };
  const fromPack=available.filter(c=>c.set==='Un’Goro');
  const potionSpells=spells.filter(c=>c.set==='Gadgetzan'&&c.name.includes('Potion'));
  const overload=available.filter(c=>c.overload||['bolt','storm','wolves','golem'].includes(c.key));
  const taunt=c=>c.type==='Unit'&&c.guard;
  const idol={spell:classSpells('druid'),minion:minions.filter(c=>eligible(c,'druid'))};
  // The text half and keyword half are separate, uniformly sampled Beast pools.
  const beasts=byTribe('BEAST').filter(c=>c.cost<=5&&eligible(c,'hunter'));
  // Keywords in rules about *other* Beasts do not disqualify Tundra Rhino.
  // Nesting Roc gets Taunt conditionally. Emperor Cobra has inherent Poisonous.
  const intrinsic=['guard','swift','shield','hidden','windfury','poison','lifesteal'];
  const buildBeast=first=>beasts.filter(c=>{
    const keyword=intrinsic.some(flag=>c[flag]);
    if(!keyword)return first===!!c.text;
    const rest=c.text.replace(/Taunt|Charge|Divine Shield|Stealth|Windfury|Poisonous|Lifesteal|[.,\s]/g,'');
    return !first&&(!rest||c.key==='emperorCobra');
  });
  return {collectible,available,minions,legendary,weapons,spells,portals,idol,
    eligible,belongs,neutral,weight,classCards,classSpells,byTribe,choices,buildBeast,fromPack,potionSpells,overload,taunt,secretsFor};
}
