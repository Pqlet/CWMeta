const CWBot = (() => {
  const {cards} = CWData;
  const {cost, legal, preview, magic} = CWRules;
  const plan = {
    warrior:{face:0.62,control:1.28,life:1.00,fill:1.00},
    shaman:{face:0.94,control:1.11,life:0.64,fill:1.16},
    druid:{face:0.84,control:1.12,life:0.79,fill:0.94},
    hunter:{face:1.14,control:1.12,life:0.56,fill:1.04}
  };
  function opening(p){
    let seen=new Set();
    return p.hand.filter(c=>{
      const duplicate=seen.has(c.key);
      seen.add(c.key);
      if(c.key==='citadel') return false;
      return duplicate || cards[c.key].cost>3 ||
        ['fracture','rebuke','comet','ash','orbit','stampede','chain'].includes(c.key);
    }).map(c=>c.id);
  }
  function value(u) {
    return 1.16*u.atk+0.78*u.hp+(cards[u.key].guard?0.75:0)
      +(cards[u.key].magic||0)*1.6+(u.key==='idol'?2.3:u.key==='ranger'?1.25:0);
  }
  const life = p=>p.hp+p.armor;
  const board = p=>p.board.reduce((s,u)=>s+value(u),0);
  const attack = p=>p.board.reduce((s,u)=>s+u.atk,0);
  function choose(g){
    if(g.phase!=='play') return null;
    const i=g.active,j=1-i,p=g.players[i],q=g.players[j],s=plan[p.k];
    const moves=legal(g);
    const aggressive = life(q)<=10 || life(q)<=attack(p)+4;
    const risk=life(p)<=attack(q)+5;
    let best={type:'end'}, top=0;
    for(const a of moves) {
      if(a.type==='end') continue;
      const view=preview(g,a), me=view.players[i], foe=view.players[j];
      if(view.winner===i) return a;
      if(view.winner===j) continue;
      const ownDelta=board(me)-board(p), foeDelta=board(q)-board(foe);
      let score=ownDelta*s.fill+foeDelta*(s.control+(risk?0.48:0));
      score+=(life(me)-life(p))*(s.life+(risk?0.73:0));
      score+=(life(q)-life(foe))*(s.face+(aggressive?0.6:0)-(p.k==='hunter' && !aggressive && q.board.length?0.28:0));
      score+=(me.hand.length-p.hand.length)*(p.deck.length>3?1.86:0.2);
      if(a.type==='hit') {
        if(a.target!==q.id && me.board.some(u=>u.id===a.id) && !foe.board.some(u=>u.id===a.target)) score+=2.1;
        if(a.target===q.id && q.traps.length) score+=1.8-0.65*p.board.find(u=>u.id===a.id).atk;
      } else if(a.type==='play') {
        const {key}=p.hand.find(c=>c.id===a.id);
        score+=cost(p,key)*0.20;
        if(cards[key].type==='Trap') score+=(key==='ward' && q.board.length>=2?15:6.7)+(me.mana===p.mana?1:0);
        if(['gift','prism'].includes(key)){
          const unlock=me.hand.filter(c=>cost(me,c.key)>p.mana && cost(me,c.key)<=me.mana &&
            !CWRules.blocked(me,foe,c.key));
          if(!unlock.length) continue;
          score=Math.max(...unlock.map(c=>cost(me,c.key)))+1.6;
        }
        if(key==='citadel') score+=12;
        if(key==='sprout' || key==='stag') score+=(me.maxMana-p.maxMana)*6.5;
        if(key==='camp' && p.deck.length>4) score+=1.4;
        if(key==='comet' && magic(p)<2 && a.target===q.id && !aggressive) score-=4;
        if(key==='wyrm' && p.hand.some(c=>c.key==='comet')) score+=12;
        if(key==='collapse') {
          // The survivor is random. Score the average outcome.
          const all=p.board.length+q.board.length;
          score=all<=1?-1:(board(q)*s.control-board(p))*(1-1/all)-1;
        }
        if(['ash','eruption','wave'].includes(key) && q.board.length<2 && !risk) score-=4;
        if(key==='beacon' && p.board.length===1 && !aggressive) score-=4;
      } else if(a.type==='power'){
        if(p.k==='warrior' && p.mana===10 && !p.upgraded && p.hand.some(c=>c.key==='citadel')) score+=35;
        else score-=0.5;
      }
      if(score>top) {top=score;best=a;}
    }
    return best;
  }
  return {choose,opening};
})();
