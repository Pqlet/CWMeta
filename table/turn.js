// Both front ends get a fresh, deterministic position from the shipping rules.
// Keep IDs and deck contents legal, including when Acolyte draws mid-turn.
function startingTurn() {
  const game = CWRules.create('shtan', 'shaman', 164217, 0);
  CWRules.exchange(game);
  Object.assign(game, {turn: 21, events: [], history: []});
  const [me, them] = game.players;
  function deal(p, minions, hand, hp, armor) {
    const pile = [...p.hand, ...p.deck].filter(c => c.key !== 'coin');
    const take = key => {
      const i = pile.findIndex(c => c.key === key);
      if (i < 0) throw Error('Card missing from ' + p.k + ' / ' + key);
      return pile.splice(i, 1)[0];
    };
    Object.assign(p, {maxMana: 10, mana: p.id ? 2 : 10, hp, armor});
    p.board = minions.split(' ').map(key => {
      take(key);
      const c = CWData.cards[key];
      return {key, id: game.nextId++, atk:c.atk, hp:c.hp, maxHp:c.hp, guard:!!c.guard,
        shield:!!c.shield, hidden:false, ready:!p.id, fresh:false, hits:0};
    });
    p.hand = hand.split(' ').map(take);
    p.deck = pile;
  }
  deal(me, 'brave ghoul violet acolyte emperor oracle sylvanas',
    'bash slam ghoul execute justicar axe ichor brave revenge strikeSpell', 22, 6);
  deal(them, 'below horserider flameTotem golem tide trogg valiant', 'bolt storm hex wolves claws', 27, 0);
  them.totems = 4;
  them.powerUsed = true;
  them.powerUses = 1;
  return game;
}
