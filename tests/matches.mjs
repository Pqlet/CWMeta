import assert from 'node:assert/strict';
import {data,rules,bot} from './load.mjs';

export function simulate(n=12){
  const keys=Object.keys(data.decks), stats={};
  for(const a of keys) {
    stats[a]={};
    for(const b of keys) {
      let wins=0, draws=0,turns=0,fatigue=0;
      for(let m=0;m<n;m++){
        const g=rules.create(a,b,17039+Math.imul(8191,m),m%2);
        rules.exchange(g,g.players.map(bot.opening));
        let steps=0;
        while(g.phase==='play') {
          const move=bot.choose(g);
          const first=g.history.length;
          assert.ok(rules.act(g,move),JSON.stringify(move));
          const latest=g.history.at(-1);
          if(latest)for(const p of g.players){
            assert.equal(latest.heroes[p.id].hp,Math.max(0,p.hp));
            assert.equal(latest.heroes[p.id].armor,p.armor);
          }
          for(const e of g.events)if(e.type==='exit'){
            const kills=g.history.slice(first).flatMap(row=>row.results).filter(r=>r.id===e.id && r.hp===0);
            assert.equal(kills.length,1,'Each defeated minion must be identified once');
          }
          assert.ok(++steps<1000,'Loop in '+a+' vs '+b);
          for(const p of g.players) {
            assert.ok(p.mana>=0 && p.mana<=10 && p.maxMana<=10 && p.armor>=0);
            assert.ok(p.hand.length<=10 && p.board.length<=rules.LIMIT);
            assert.ok(p.board.every(u=>u.hp>0));
          }
        }
        assert.ok(g.players.some(p=>p.hp<=0));
        wins+=Number(g.winner===0);
        draws+=Number(g.winner===-1);
        turns+=g.turn;
        fatigue+=Number(g.players.some(p=>p.fatigue>0));
      }
      stats[a][b]={wins,draws,turns:+(turns/n).toFixed(1),fatigue};
    }
  }
  return stats;
}
if(import.meta.main) {
  const n=Number(process.argv[2]||12);
  const results=simulate(n);
  console.log(n+' games per pairing. Wins, draws, mean turns, games that hit fatigue.');
  for(const [name,row] of Object.entries(results)) console.log(name,row);
}
