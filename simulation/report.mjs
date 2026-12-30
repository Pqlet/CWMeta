import {constants,setPriority} from 'node:os';
import {readFile,writeFile} from 'node:fs/promises';
import {catalog,eras,localPairs,crossPairs,game,limit,revision,checkpoint,compete} from './league.mjs';
import {league} from './stats.mjs';

export const finalStart=200;
const location=new URL('../docs/meta.html',import.meta.url);
export function pairsForFinal(data){
  const leaders=league(data).sorted.slice(0,8).map(r=>r.i);
  const pairs=[...localPairs(data.decks),...crossPairs(data.decks)];
  return pairs.filter(r=>leaders.includes(r.i)&&leaders.includes(r.j)).map(r=>({...r,from:finalStart}));
}
export function combine(decks,local,cross){
  const results=new Map();
  function add(pairs,strings){
    if(strings.length!==pairs.length)throw Error('Missing pairs');
    const games=strings[0].length;
    if(!games||games%2||games>finalStart)throw Error('Invalid game count');
    pairs.forEach(({i,j},k)=>{
      const s=strings[k];
      if(s.length!==games||/[^WLD]/.test(s))throw Error('Incomplete round');
      results.set(i*decks.length+j,s);
    });
    return games;
  }
  const localGames=add(localPairs(decks),local);
  const worldGames=add(crossPairs(decks),cross);
  if(worldGames>localGames)throw Error('Insufficient native games');
  const dates=Object.fromEntries(eras.map(id=>{
    const {label,short}=game(id).seasons[id];
    return [id,{label,short}];
  }));
  return {
    revision,nodes:limit,localGames,worldGames,decks,dates,finalStart,finals:[],
    results:Array.from(results.keys()).sort((a,b)=>a-b).map(k=>results.get(k))
  };
}
export async function collect(){
  const decks=catalog();
  const local=await checkpoint('local',localPairs(decks));
  const cross=await checkpoint('cross',crossPairs(decks));
  return combine(decks,local.results,cross.results);
}
export function validate(data){
  const {results,decks,localGames,worldGames,finals}=data;
  if(new Set(decks.map(d=>d.id)).size!==230||results.length!==26335||worldGames%2||!worldGames||worldGames>localGames||localGames%2||localGames>finalStart)throw Error('Invalid schedule');
  let k=0;
  for(let i=0;i<decks.length;i++)for(let j=i+1;j<decks.length;j++){
    const s=results[k++],count=decks[i].era===decks[j].era?localGames:worldGames;
    if(!s||s.length!==count||/[^WLD]/.test(s))throw Error('Missing match '+i+' '+j);
  }
  const selected=pairsForFinal(data);
  const n=finals[0]?.[2].length;
  if(!n||n%2||finals.length!==28||finals.some(([i,j,s],k)=>
    i!==selected[k].i||j!==selected[k].j||s.length!==n||/[^WLD]/.test(s)))throw Error('Invalid final');
  for(const scope of ['world','leaders',...eras]){
    const {total,sorted}=league(data,scope);
    const count=scope==='leaders'?n:scope==='world'?worldGames:localGames;
    const tally=f=>sorted.reduce((t,r)=>t+r[f],0);
    if(sorted.some(r=>r.games!==(sorted.length-1)*count||r.wins+r.losses+r.draws!==r.games||
        r.firstWins+r.secondWins!==r.wins)||tally('games')!==2*total.games||
        tally('wins')!==tally('losses')||tally('draws')!==2*total.draws||
        total.firstWins+total.secondWins+total.draws!==total.games)throw Error('Inconsistent '+scope);
  }
}
export async function publish(data,file=location){
  validate(data);
  const template=await readFile(new URL('layout.html',import.meta.url),'utf8');
  const json=JSON.stringify(data).replaceAll('<','\\u003c');
  const html=template.replace('/* CALCULATOR */',()=>league.toString()).replace('<!-- SERIES -->',()=>json);
  await writeFile(file,html);
}
export async function readReport(file=location){
  const html=await readFile(file,'utf8');
  return JSON.parse(html.match(/<script type="application\/json" id="series">(.*?)<\/script>/s)[1]);
}
if(import.meta.main){
  setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL);
  if(process.argv.includes('--rebuild')){
    await publish(await readReport());
  }else{
    const data=await collect();
    const pairs=pairsForFinal(data);
    const games=Number(process.argv[2]||100);
    console.table(league(data).sorted.slice(0,8).map(({name,player,era,wins,games})=>({name,player,era,wins,games})));
    await compete('leaders',pairs,games);
    const played=await checkpoint('leaders',pairs);
    data.finals=pairs.map(({i,j},k)=>[i,j,played.results[k]]);
    await publish(data);
    console.log('Verified all schedules and wrote docs/meta.html');
  }
}
