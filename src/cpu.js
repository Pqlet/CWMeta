const CWBot=(()=>{
  const {cards}=CWData,R=CWRules;
  const plans={
    warrior:{face:0.66,control:1.26,life:1.04,fill:1},
    shtan:{face:0.54,control:1.28,life:1.14,fill:1},
    soggoth:{face:0.77,control:1.19,life:1.02,fill:1.06},
    cthun:{face:0.88,control:1.13,life:0.98,fill:1.05},
    shaman:{face:0.94,control:1.10,life:0.58,fill:1.13},
    druid:{face:0.85,control:1.07,life:0.77,fill:0.99},
    hunter:{face:1.24,control:0.96,life:0.56,fill:1.01}
  };
  function opening(p){
    const seen=new Set();
    return p.hand.filter(c=>{
      const twice=seen.has(c.key);seen.add(c.key);
      if(c.key==='justicar')return false;
      return twice||cards[c.key].cost>3||['execute','slam','moonfire','wrath','hex','revenge'].includes(c.key);
    }).map(c=>c.id);
  }
  const life=p=>p.hp+p.armor;
  const threat=p=>p.board.reduce((s,u)=>s+R.attack(p,u),0)+R.gearAttack(p);
  function value(p,u){
    return R.attack(p,u)*1.13+u.hp*.8+(u.guard ? .7 : 0)+(u.shield?1.4:0)+
      (cards[u.key].magic||0)*1.3+(['tide','huntress','auctioneer','emperor','brann','firelord'].includes(u.key)?2:0);
  }
  function position(p,q){
    const open=!q.board.some(v=>v.guard&&!v.hidden);
    return p.board.reduce((s,u)=>s+value(p,u)+(open?R.attack(p,u)*.26:0),0);
  }
  // Score one proposed move from public information and the bot's own hand.
  function choose(g){
    if(g.phase!=='play')return null;
    const i=g.active,j=1-i,p=g.players[i],q=g.players[j],s=plans[p.k];
    if(g.offers.length){
      const quality=c=>{
        const d=cards[c.key],wait=Math.max(0,d.cost-p.maxMana-1);
        return (d.atk||0)+(d.hp||0)*.62+d.cost*.48+(d.type==='Spell'?2:0)-wait*2.7;
      };
      const best=[...g.offers[0].cards].sort((a,b)=>quality(b)-quality(a))[0];
      return {type:'take',id:best.id};
    }
    const risk=life(p)<=threat(q)+5,race=life(q)<=threat(p)+3;
    let best={type:'end'},top=0;
    for(const move of R.legal(g)){
      if(move.type==='end')continue;
      const gaps=R.positions(g,move);
      // Compare placements for adjacency. Prefer the right end on a tie.
      for(const gap of gaps.length?gaps.reverse():[undefined]){
        const a=gap===undefined?move:{...move,position:gap};
        const view=R.preview(g,a),me=view.players[i],foe=view.players[j];
        if(view.winner===i)return a;
        if(view.winner===j)continue;
        let score=(position(me,foe)-position(p,q))*s.fill+(position(q,p)-position(foe,me))*(s.control+(risk ? .46 : 0));
        score+=(life(me)-life(p))*(s.life+(risk ? .7 : 0));
        score+=(life(q)-life(foe))*(s.face+(race ? .66 : 0));
        score+=(me.hand.length-p.hand.length)*(p.deck.length>3?1.6:.25);
        // A nonlethal preview should never encourage attacking our own hero.
        if(a.type==='play' && a.target===p.id)continue;
        if(a.type==='hit'){
          if(a.target!==q.id&&me.board.some(u=>u.id===a.id)&&!foe.board.some(u=>u.id===a.target))score+=2;
          if(a.id===p.id){
            // Preserve a charge for removal when playing a slow fatigue game.
            if(a.target===q.id && !race && p.heroClass==='warrior' && p.gear?.key!=='reaper')score-=2.2;
            if(a.target!==q.id && !foe.board.some(u=>u.id===a.target))score+=1.3;
          }else if(a.target===q.id&&q.traps.length)score+=1.4-.5*p.board.find(u=>u.id===a.id).atk;
        }else if(a.type==='play'){
          const card=p.hand.find(c=>c.id===a.id),{key}=card,d=cards[key];
          score+=R.cost(p,card)*.18;
          if(d.type==='Trap')score+=4.4+(me.mana===p.mana?1:0);
          if(d.type==='Weapon'){
            const defenders=q.board.filter(u=>!u.hidden);
            if(key==='bane'&&!defenders.length)continue;
            if(p.gear && !p.heroHits && R.heroAttack(p)>0 && key!=='bane')continue;
            if(p.gear && p.gear.uses>1 && p.gear.atk>=d.atk && key!=='bane')continue;
            score+=R.gearAttack(me)*1.3+Math.min(d.hp,3)+
             (defenders.length?(defenders.some(u=>u.hp<=R.gearAttack(me))?3:1.8):(race?4:0));
            if(key==='bane')score+=Math.min(4,defenders.reduce((n,u)=>n+Math.ceil(u.hp/3),0))*2;
            if(p.gear)score-=R.gearAttack(p)+p.gear.uses;
          }
          if(p.k==='shtan' && !risk){
            const brann=p.board.some(u=>u.key==='brann');
            if(key==='oracle')score+=q.deck.length<=3||q.hand.length>=9||brann?6:-8;
            if(key==='brann' && !p.hand.some(c=>c.key==='oracle'&&R.cost(p,c)<=me.mana))score-=8;
            if(key==='violet')score+=p.deck.length<4?12:-4;
          }
          if(p.k==='soggoth'){
            if(key==='harrison')score+=q.gear?4:-2;
            if(key==='elise'||key==='map')score+=3;
            if(key==='monkey')score+=p.hand.some(c=>c.key==='justicar')?-24:p.deck.length<12?4:-5;
            if(key==='geddon' && foe.board.length<q.board.length)score+=3;
          }
          if(p.k==='cthun'){
            if(me.cthunPower>p.cthunPower)score+=p.cthunPower<10?5:2;
            if(!risk && p.cthunPower<10 && (key==='shieldbearer'||key==='twins'||key==='cthun'))score-=18;
            if(!risk && key==='doomcaller')score+=p.cthunDied?8:-22;
          }
          if((key==='ichor'||key==='strikeSpell')&&p.board.some(u=>u.id===a.target && u.key==='acolyte'))score+=2;
          if(key==='coin'||key==='innervate'){
            const unlock=me.hand.filter(c=>R.cost(me,c)>p.mana && !R.blocked(me,foe,c));
            if(unlock.length)score=Math.max(...unlock.map(c=>R.cost(me,c)))+2;
            else if(p.board.some(u=>u.key==='auctioneer') && p.deck.length)score+=1.5;
            else continue;
          }
          if(key==='justicar')score+=12;
          if(key==='rage' && me.tempAttack>p.tempAttack && !p.heroHits)score+=race?14:5;
          if(key==='violet' && p.gear && !p.heroHits && q.board.length)score+=5;
          if(['growth','mire','nourish'].includes(key))score+=(me.maxMana-p.maxMana)*6.5;
          if(['idol','tracking'].includes(key)&&p.deck.length>5)score+=2.1;
          if(key==='moonfire'&&R.magic(p)<2&&a.target===q.id&&!race)score-=4;
          if(key==='malygos'&&p.hand.some(c=>c.key==='moonfire'))score+=10;
          if(key==='brawl'){
            const n=p.board.length+q.board.length;
            const theirs=q.board.reduce((z,u)=>z+value(q,u),0);
            const ours=p.board.reduce((z,u)=>z+value(p,u),0);
            score=n>1?(theirs*s.control-ours)*(1-1/n)-2:0;
          }
          if(['revenge','storm'].includes(key)&&q.board.length<2&&!risk)score-=3;
          if(key==='oracle'&&p.deck.length<q.deck.length&&p.deck.length<6)score-=5;
        }else if(a.type==='power'){
          if(p.k==='druid'&&!p.heroHits)score+=1.8;
          if(p.heroClass==='warrior' && p.board.length<R.LIMIT &&
            p.hand.some(c=>c.key==='justicar' && R.cost(p,c)+4<=p.mana))score+=40;
          else score-=.5;
        }
        if(score>top){top=score;best=a;}
      }
    }
    return best;
  }
  return {choose,opening};
})();
