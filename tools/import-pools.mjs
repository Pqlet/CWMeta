// Offline importer. Save the dated enUS cards.collectible.json snapshots in the given directory,
// using the filenames below. Only mechanical fields and factual identifiers enter the game.
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {data as base} from '../tests/load.mjs';
const classic=['CORE','EXPERT1'];
const years={
  tgt:['hsSep15',10357,'NAXX GVG BRM TGT PROMO REWARD'],
  kara:['hs16',15181,'BRM TGT LOE OG KARA'],
  gangs:['hsJan',16214,'BRM TGT LOE OG KARA GANGS'],
  ungoro:['hsMay',18336,'OG KARA GANGS UNGORO'],
  kft:['hs17',20457,'OG KARA GANGS UNGORO ICECROWN'],
  // Append earlier snapshots so the existing canonical print and art keys stay stable.
  classic:['hs5506',5506,'PROMO REWARD'],
  naxx:['hs6898',6898,'NAXX PROMO REWARD'],
  gvg:['hs7785',7785,'NAXX GVG PROMO REWARD'],
  brm:['hs8834',8834,'NAXX GVG BRM PROMO REWARD'],
  loe:['hs12051',12051,'NAXX GVG BRM TGT LOE PROMO REWARD'],
  og:['hs13030',13030,'BRM TGT LOE OG'],
  kc:['hs22611',22611,'OG KARA GANGS UNGORO ICECROWN LOOTAPALOOZA']
};
const dest=new URL('../src/season-data.js',import.meta.url);
const [source,...input]=await Promise.all([readFile(dest,'utf8'),...Object.values(years).map(async([name])=>
  JSON.parse(await readFile(join(process.argv[2]||'work/eras',name),'utf8')))]);
const split=source.indexOf('const seasonPrints = [');
if(split<0)throw Error('Missing season data marker');
const old=Object.values(base.cards);
const byId=new Map(old.map(c=>[c.id,c.key]));
const toKey=s=>s.replace(/['’!.,:-]/g,'').split(/[^a-zA-Z0-9]+/).map((w,i)=>w.charAt(0)[i?'toUpperCase':'toLowerCase']()+w.slice(1)).join('');
const prints={},legal={},changes={};
for(const [i,[meta,[,build,sets]]] of Object.entries(years).entries()){
  const allowed=new Set([...classic,...sets.split(' ')]);
  const ids=new Set(),rows=changes[meta]={};
  for(const c of input[i]){
    if(!allowed.has(c.set)||!c.collectible||/^HERO_/.test(c.id))continue;
    // The 2014 snapshots still flag the alpha-only Adrenaline Rush as collectible.
    // Shiv had already replaced it before launch.
    if(c.id==='NEW1_006')continue;
    const type={MINION:'Unit',SPELL:c.mechanics?.includes('SECRET')?'Trap':'Spell',WEAPON:'Weapon',HERO:'Hero'}[c.type];
    if(!type)continue;
    const key=byId.get(c.id)||toKey(c.name);
    byId.set(c.id,key);
    const a=base.cards[key];
    if(ids.has(key)||a&&a.id!==c.id||prints[key]&&prints[key][2]!==c.id)throw Error('ID collision '+key);
    ids.add(key);
    const stats=[c.cost,c.attack??null,type==='Hero'?null:c.health??c.durability??null,c.race||null];
    if(!a&&!prints[key])prints[key]=[key,c.name,c.id,c.cardClass||c.playerClass||'NEUTRAL',type,...stats,c.set,c.rarity,c.mechanics||[],c.overload||0,c.spellDamage||0,c.multiClassGroup||''];
    const previous=a?[a.cost,a.atk??null,a.hp??null,a.race||null]:prints[key].slice(5,9);
    if(JSON.stringify(previous)!==JSON.stringify(stats))rows[key]=stats;
  }
  legal[meta]=[...ids].sort().join(' ');
  console.log(meta,build,ids.size);
}
const render=rows=>rows.map(r=>JSON.stringify(r)).join(',\n');
const output=source.slice(0,split)+'const seasonPrints = [\n'+render(Object.values(prints).sort((a,b)=>a[0].localeCompare(b[0])))+
  '\n];\nconst seasonKeys = '+JSON.stringify(legal,null,2)+';\nconst seasonChanges = '+JSON.stringify(changes)+';\n';
await writeFile(dest,output.replaceAll('\r\n','\n'));
