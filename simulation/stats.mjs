// Shared by the Node report builder, tests and offline report. The compact
// strings record real games from the lower-indexed deck's point of view.
export function league(data,scope='world'){
  if(scope==='kc'&&data.december)return league(data.december);
  const {decks,results,worldGames,finals}=data;
  const final=scope==='leaders';
  const empty=()=>({games:0,wins:0,losses:0,draws:0,firstWins:0,secondWins:0});
  const rows=decks.map((d,i)=>({...d,i,...empty(),matchups:[]}));
  const sum=(target,r)=>{
    for(const k of ['wins','losses','draws','firstWins','secondWins','games'])target[k]+=r[k];
    target.rate=target.wins/target.games;
    return target;
  };
  const total=empty();
  function pair(i,j,series){
    const a=rows[i],b=rows[j];
    const left=empty(),right=empty();
    for(let n=0;n<series.length;n++){
      const sign=series[n];
      if(sign==='D'){left.draws++;right.draws++;}
      else{
        const winner=sign==='W'?left:right,loser=sign==='W'?right:left;
        winner.wins++;loser.losses++;
        const opened=winner===(n%2?right:left);
        winner[opened?'firstWins':'secondWins']++;
      }
    }
    for(const [side,rival,result] of [[a,b,left],[b,a,right]]){
      result.games=series.length;
      result.rate=result.wins/series.length;
      side.matchups.push({i:rival.i,name:rival.name,player:rival.player,id:rival.id,era:rival.era,hero:rival.hero,...result});
      sum(side,result);
    }
    total.games+=left.games;
    total.firstWins+=left.firstWins+right.firstWins;
    total.secondWins+=left.secondWins+right.secondWins;
    total.draws+=left.draws;
  }
  if(final){
    for(const [i,j,series] of finals)pair(i,j,series);
  }else{
    let index=0;
    for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
      const s=results[index++];
      if(scope==='world')pair(i,j,s.slice(0,worldGames));
      else if(rows[i].era===scope&&rows[j].era===scope)pair(i,j,s);
    }
  }
  // Each entrant faces the same number of opponents, with the same number
  // of deals per opponent. Ties in win rate share a rank.
  const sorted=rows.filter(r=>r.games).sort((a,b)=>b.rate-a.rate||a.i-b.i);
  sorted.forEach((r,i)=>{
    r.rank=sorted[i-1]?.rate===r.rate?sorted[i-1].rank:i+1;
    r.matchups.sort((a,b)=>b.rate-a.rate||a.i-b.i);
  });
  const group=(row,key)=>{
    if(key==='deck')return row.matchups;
    const groups=new Map();
    for(const r of row.matchups){
      if(!groups.has(r[key]))groups.set(r[key],{name:r[key],...empty()});
      sum(groups.get(r[key]),r);
    }
    return [...groups.values()].sort((a,b)=>b.rate-a.rate);
  };
  return {sorted,total,group};
}
