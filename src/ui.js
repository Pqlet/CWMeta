(() => {
  const {classes,decks,cards,glossary,byHero}=CWData, R=CWRules;
  const {icon,crest,ornament,corners,tile,number}=CWArt;
  const $ = sel=>document.querySelector(sel);
  const stage=$('#stage'), modal=$('#modal'), peek=$('#peek');
  document.title='CWMeta · '+season.short+' · '+season.label;
  const keys=Object.keys(decks);
  const heroes=Object.keys(classes);
  // Each browser keeps its own choices. Local storage can be disabled on file: URLs.
  const portraitKey=k=>'cwmeta.portrait.'+k;
  const preferred=Object.fromEntries(heroes.map(k=>{
    let id;
    try{id=localStorage.getItem(portraitKey(k));}catch{}
    return [k,Object.hasOwn(classes[k].portraits,id)?id:'classic'];
  }));
  const portrait=(key,id=preferred[(classes[key]||decks[key]).heroClass])=>CWArt.portrait(key,id);
  const playerPortrait=(p,form=R.heroCard(p))=>form?CWArt.heroPortrait(form):portrait(p.heroClass,p.portrait);
  const cardType=d=>({Unit:'Minion',Trap:'Secret',Spell:'Spell',Weapon:'Weapon',Power:'Hero Power',Hero:'Hero'})[d.type];
  const lastDeck=Object.fromEntries(heroes.map(h=>[h,byHero[h][0]]));
  let picked=season.feature, rival='random', g=null, selected=null, discards=new Set();
  let modalKind='', busy=false, botTimer=0, noticeTimer=0, sound=true, soloFast=false, audio, moves=[];
  let previewTimer=0, hovering=null;
  let clock=null;
  function stopClock(){
    if(clock)clearInterval(clock.timer);
    clock=null;
  }
  // The rules give the active limit. Keep wall time outside match state so a
  // simulation, replay or bot preview never starts a real countdown.
  function syncClock(){
    const limit=R.turnLimit(g);
    if(!limit)return stopClock();
    if(clock?.turn!==g.turn){
      stopClock();
      clock={turn:g.turn,left:limit*1000,last:performance.now(),timer:setInterval(tick,100)};
    }
    $('.turn-limit').textContent=Math.max(0,Math.ceil(clock.left/1000))+'s';
  }
  function tick(){
    if(!clock||!g||g.phase!=='play')return stopClock();
    const now=performance.now(),elapsed=now-clock.last;
    clock.last=now;
    if(document.hidden||busy||clock.turn!==g.turn)return;
    if(modal.open&&!['branch','tap','offer'].includes(modalKind))return;
    clock.left=link?roomDeadline-Date.now():clock.left-elapsed;
    const label=Math.max(0,Math.ceil(clock.left/1000))+'s';
    const indicator=$('.turn-limit');
    if(indicator&&indicator.textContent!==label)indicator.textContent=label;
    if(link||clock.left>0)return;
    endDrag();
    if(modal.open)dismiss();
    // Complete a pending choice before passing. Its first option is random.
    if(g.offers.length)doMove(R.legal(g)[0]);
    else doMove({type:'end'});
  }
  let previousCard=null;
  const setTheme=k=>{
    const d=classes[k]||decks[k];
    return d?'--tone:'+d.tone+';--ink:'+d.ink+';':'--tone:#e8bc73;--ink:#74532d;';
  };
  const label=i=>i?'Rival':'You';
  const compact = ()=>matchMedia('(max-width:760px), (pointer:coarse)').matches;
  const utility = (action,symbol,title,extra='')=>`<button class="round ${extra}" data-action="${action}" title="${title}" aria-label="${title}">${icon(symbol)}</button>`;
  function soundFX(kind) {
    if(!sound) return;
    try {
      audio ??= new AudioContext();
      if(audio.state==='suspended') audio.resume();
      const long=kind==='hit'||kind==='play', duration=long?.22:.085;
      const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*duration),audio.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*Math.pow(1-i/samples.length,3);
      const src=audio.createBufferSource(), gain=audio.createGain(), filter=audio.createBiquadFilter();
      src.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='hit'?470:kind==='play'?1700:2500;
      gain.gain.value=kind==='hit'?.65:long?.17:.09;
      src.connect(filter).connect(gain).connect(audio.destination);src.start();
    } catch { sound=false; }
  }
  function showNotice(message) {
    const n=$('#notice');
    n.textContent=message;
    n.classList.add('on');
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>n.classList.remove('on'),1900);
  }
  // A room is authoritative. Both browsers receive their own bottom seat.
  let link=null,remote=null,roomDeadline=0,replyTimer=0;
  const fastMode=()=>!link && soloFast;
  function roomStatus(){
    if(!link)return '';
    const status=!link.ready?'Reconnecting':remote?.left?'Friend left':link.online?'Connected':'Friend offline';
    return `<span class="room-status ${link.ready&&link.online?'connected':''}" role="status">${status}</span>`;
  }
  function waitForFriend(){
    const ready=link.ready && remote;
    openPanel('room',ready?'Invite a friend':'Connecting…',`
      <div class="room-host">${portrait(picked,remote?.portrait)}</div>
      <strong class="host-deck">${decks[picked].name}</strong>
      ${ready?`<p>Send this private link to one friend. Keep this tab open.</p>
        <input id="friend-link" aria-label="Private invitation link" readonly>
        <button class="primary small" data-action="copy-link">${icon('copy')}Copy link</button>
        <p class="waiting" role="status">Waiting for your friend…</p>`:'<p>Opening your match…</p>'}
      <button class="text-btn" data-action="close">Cancel</button>`,'narrow invite-room');
    if(ready)$('#friend-link').value=link.url;
  }
  async function copyInvite(button){
    const field=$('#friend-link');
    try{
      await navigator.clipboard.writeText(field.value);
      button.innerHTML=icon('tick')+'Copied';
      setTimeout(()=>{if(button.isConnected)button.innerHTML=icon('copy')+'Copy link';},1700);
    }catch{
      field.focus();field.select();
      $('.waiting').textContent='Copy the selected link and send it to your friend.';
    }
  }
  function exitRoom(){
    clearTimeout(replyTimer);clearTimeout(botTimer);
    const prev=link;link=remote=null;
    prev?.close();
    if(modal.open)dismiss();
    renderMenu();
  }
  function startRoom(id){
    if(link)return;
    const saved=id&&CWOnline.stored(id);
    if(saved&&decks[saved.deck])picked=saved.deck;
    selected=null;discards=new Set();previousCard=null;
    link=CWOnline.connect(id,picked,{
      state:receiveRoom,
      presence(){
        if(!link)return;
        if(!link.ready){clearTimeout(replyTimer);busy=false;}
        if(g)topbar();
        else if(modalKind==='room')waitForFriend();
      },
      error(code){
        const errors={full:'Two players have already joined this room.',expired:'This invitation has expired or was cancelled.',
          left:'You already left this room.',replaced:'Your seat is open in another tab.',invalid:'This invitation is invalid.'};
        exitRoom();
        openPanel('room-error','Cannot connect',`<p>${errors[code]||'The match server is unavailable. Check your connection and try again.'}</p>
          <button class="primary small" data-action="close">Main menu</button>`,'narrow');
      }
    },preferred[decks[picked].heroClass]);
    waitForFriend();
  }
  function roomSend(packet){
    if(!link.send(packet)){showNotice('Reconnecting…');return false;}
    busy=true;
    // A socket can appear open after Wi-Fi is lost. A fresh snapshot is the
    // acknowledgement: never replay a move with a possibly stale result.
    clearTimeout(replyTimer);
    replyTimer=setTimeout(()=>{if(link)link.reconnect();},9000);
    return true;
  }
  function receiveRoom(packet,resumed){
    if(!link)return;
    const prior=remote,old=g;
    if(!resumed && prior?.v===packet.v && !packet.invalid){
      link.online=packet.online;
      if(g)topbar();
      return;
    }
    clearTimeout(replyTimer);clearTimeout(botTimer);
    clearCasts();
    endDrag();selected=null;busy=false;
    remote=packet;picked=packet.deck;
    roomDeadline=packet.until?Date.now()+packet.until-packet.now:0;
    if(!packet.game){waitForFriend();return;}
    if(modal.open && modalKind!=='feedback' && (['room','offer','branch','tap','finish'].includes(modalKind) ||
        packet.game.phase!=='play'||old?.phase==='swap'))dismiss();
    g=packet.game;
    // Some rooms still send generated Secrets by name, including on reconnect.
    for(const row of g.history){
      if(row.side===1 && cards[row.key]?.type==='Trap' && row.msg===cards[row.key].name){
        row.key=null;row.hidden=true;row.msg='Played a Secret.';
      }
    }
    if(packet.invalid)showNotice('Position updated. Please try again.');
    if(g.phase==='swap'){
      if(old?.phase!=='swap')discards=new Set();
      previousCard=null;showOpening();
      for(const b of document.querySelectorAll('.opening-card')){
        b.setAttribute('aria-pressed',String(discards.has(Number(b.dataset.id))));
        b.disabled=packet.swapped;
      }
      const confirm=$('[data-action=confirm]');
      confirm.disabled=packet.swapped;
      confirm.textContent=packet.swapped?'Waiting…':discards.size?'Swap '+discards.size:'Keep all';
      if(packet.swapped)$('.opening-inner p').textContent='Waiting for your friend to choose cards…';
      return;
    }
    document.body.className='playing';topbar();
    const spells=packet.change==='play' && old && !resumed && !packet.invalid?roomSpells(old):[];
    if(g.history.length!==(old?.history.length||0)){
      previousCard=actionCaption(old?.history.length||0);
    }else if(packet.change==='end')previousCard=null;
    if(!packet.change||resumed||packet.invalid)g.events=[];
    if(packet.change&&!packet.invalid)soundFX(packet.change);
    if(spells.length && !modal.open)return showSpells(spells);
    const cry=g.events.find(ev=>ev.type==='battlecry'&&['ghoul','cthun'].includes(ev.key));
    if(cry && $('.field') && g.phase==='play' && !modal.open){
      busy=true;
      const snapshot=g, flashed=battlecryPulse(cry);
      setTimeout(()=>{if(g===snapshot)afterMove(flashed);},950);
    }else{
      afterMove();
      // Only a published play can be shown to the other seat. In particular,
      // an unrevealed Secret has no public key in the history.
      if(packet.change==='play' && old?.active===1 && !resumed && !packet.invalid && g.phase==='play'){
        const first=g.history[old.history.length];
        if(first?.key&&!first.hidden)showRivalPlay(cardFace(first.key,cards[first.key].cost,false,old.players[1],null,first.createdBy));
      }
    }
  }
  function topbar(){
    const fast=fastMode();
    $('#header').innerHTML=`<div class="brand">${crest}<strong>CW<span>Meta</span></strong></div>
      <nav aria-label="Game controls">
      ${CWFeedback.button}
      ${g?'':`<button class="text-btn portrait-link" data-action="portraits" aria-label="Hero portraits" title="Hero portraits" aria-haspopup="dialog"><span class="portrait-slot">${portrait(picked)}</span>${icon('pencil')}<span class="portrait-label">Portraits</span></button>
        <button class="text-btn archive-link" data-action="archive" aria-label="${season.label} deck lists" title="${season.label} deck lists">${icon('cards')}<span>Decks</span></button><button class="text-btn pool-link" data-action="pool" aria-label="Card pools" title="Card pools">${icon('dice')}<span>Card pools</span></button>`}
      ${g?`<button class="text-btn" data-action="log" title="Battle history">${icon('log')}<span>History</span></button>
        ${link?roomStatus():`<button class="text-btn ${fast?'fast':''}" data-action="speed" title="Change opponent and spell speed" aria-label="Opponent and spell speed ${fast?'fast':'normal'}">${icon('speed')}${fast?'2×':'1×'}</button>`}`:''}
      <button class="text-btn" data-action="help" aria-label="How to play">${icon('help')}<span>How to play</span></button>
      ${utility('sound',sound?'volume':'mute',sound?'Mute game sounds':'Turn on game sounds')}
      ${document.fullscreenEnabled?utility('full',document.fullscreenElement?'exitfull':'full',document.fullscreenElement?'Exit full screen':'Full screen'):''}
      ${g?utility('leave','flag','Leave battle'):''}</nav>`;
  }
  function renderMenu() {
    clearCasts();
    stopPlanner();
    stopClock();busy=false;g=null;selected=null;previousCard=null;
    document.body.className='lobby';topbar();
    const invited=CWOnline.invite();
    stage.innerHTML=`<section class="lobby-inner">
      <div class="heading">
        <button class="meta-plaque" data-action="seasons" aria-haspopup="dialog"
            aria-label="Change meta. ${season.label}, ${season.title}" title="${invited?'Set by the room host':'Change meta'}" ${invited?'disabled':''}>
          <span>${season.short}</span><i aria-hidden="true"></i><time datetime="${season.date}">${season.label}</time>${invited?'':icon('down')}
        </button>
        <h1>${invited?'Friend Match':'Choose Your Hero'}</h1>
      </div>
      <div class="decks ${heroes.length===9?'nine-heroes':heroes.length===7?'seven-heroes':''}" role="group" aria-label="Your hero">
        ${heroes.map(k=>{
          const multi=byHero[k].length>1,d=classes[k];
          return `<div class="hero-choice" style="${setTheme(k)}" data-hero="${k}">
          <button class="hero-card" data-action="pick" data-key="${k}" aria-controls="${k}-lists" aria-label="${d.tab}. ${multi?'Choose a deck below.':d.tip}">
            <span class="inner">${portrait(k)}<span class="mist"></span>
              <span class="deck-title"><span class="badge-row"><i></i><b>${icon(d.icon)}</b><i></i></span>
                <strong>${d.tab}</strong><span class="tagline"></span>
              </span>
            </span>
            ${corners}
            <span class="check">${icon('tick')}</span>
          </button>
          <button class="inspect" data-action="list" data-key="${k}" aria-label="View ${d.name} cards">${icon('cards')} View deck</button>
        </div>`;
        }).join('')}
      </div>
      <div class="deck-picker">
      ${heroes.map(h=>`
      <section id="${h}-lists" class="class-lists" aria-labelledby="${h}-heading" inert>
        <h2 id="${h}-heading">${classes[h].tab} ${byHero[h].length===1?'deck':'decks'}</h2>
        <div class="deck-options">
          ${byHero[h].map(k=>{
            const d=decks[k];
            const duplicate=byHero[h].some(id=>id!==k&&decks[id].tab===d.tab);
            return `<div class="deck variant${duplicate?' same-type':''}" style="${setTheme(k)}" data-deck="${k}">
              <button class="variant-pick" data-action="pick" data-key="${k}" aria-label="${deckHistory[k].name}. ${d.tagline}. ${escapeText(d.tip)}">
                ${tile(d.feature)}
                <span class="variant-text"><strong>${d.tab}</strong><span>${d.tagline}</span></span>
                <span class="check">${icon('tick')}</span>
              </button>
              <button class="view-variant" data-action="list" data-key="${k}" aria-label="View ${d.name} cards by ${d.tagline}">${icon('cards')} View deck</button>
            </div>`;
          }).join('')}
        </div>
      </section>`).join('')}
      </div>
      <div class="setup">
        ${invited?`<button class="text-btn" data-action="cancel-invite">${icon('back')}Main menu</button>
          <div class="cta">${ornament}<button class="primary" data-action="join">${icon('friends')}Join match</button>${ornament}</div>`:`
          <button class="opponent" data-action="rivals">
            <span>Opponent</span>${icon(rival==='random'?'dice':classes[rival].icon)}
            <strong>${rival==='random'?'Random':classes[rival].hero}</strong>${icon('down')}
          </button>
          <div class="cta game-modes">${ornament}
            <button class="primary" data-action="start">${icon('battle')}Battle</button>
            <button class="friend-btn" data-action="friend">${icon('friends')}Play a friend</button>
          ${ornament}</div>`}
      </div>
    </section>
    ${location.protocol.startsWith('http')?`<button class="savegame text-btn" data-action="download">${icon('download')}<span>Offline game</span></button>`:''}`;
    activate(picked);
  }
  function chooseSeason(){
    const artwork={classic:'auctioneer',naxx:'undertaker',gvg:'goblinBlastmage',brm:'warsongCommander',
      tgt:'grimPatron',loe:'mysteriousChallenger',og:'cthun',kara:'brave',gangs:'renoJackson',
      ungoro:'archmageAntonidas',kft:'deadMansHand',kc:'carnivorousCube'};
    const total=Object.values(seasons).reduce((n,s)=>n+s.deckCount,0);
    openPanel('seasons','Choose a meta',`
      <p class="season-intro">${total} decks across ${Object.keys(seasons).length} eras. Both players use the same era.</p>
      <div class="season-list">${Object.entries(seasons).map(([id,s])=>`
        <button data-action="select-season" data-key="${id}" aria-pressed="${seasonId===id}">
          <span class="season-image">${tile(artwork[id])}</span>
          <span><time datetime="${s.date}">${s.label}</time><span class="era-count">${s.deckCount} decks</span>
            <strong>${s.title}</strong><small>${s.focus}</small></span>
          ${icon(id===seasonId?'tick':'next')}
        </button>`).join('')}</div>`,'season-menu');
    modal.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
  }
  function selectSeason(id){
    if(g||CWOnline.invite()||!Object.hasOwn(seasons,id))return;
    try{localStorage.setItem('cwmeta.season',id);}catch{}
    if(id===seasonId)return dismiss();
    // Reload the rules for the new era and discard the old planner worker.
    const dest=new URL(location.href);
    dest.hash='';dest.search='?meta='+id;location.assign(dest.href);
  }
  function showModal(kind,cl,html){
    peek.hidden=true;peek.replaceChildren();modalKind=kind;
    modal.className=cl;
    modal.innerHTML=html;
    if(!modal.open) modal.showModal();
    modal.scrollTop=0;
  }
  function openPanel(kind,title,html,cl=''){
    showModal(kind,cl,`<div class="window">${corners}${utility('close','close','Close','close')}
      <h2 id="modal-heading">${title}</h2>${html}</div>`);
  }
  function dismiss(){
    pendingChoice=null;
    modal.close();modalKind='';
    if(g?.phase==='play' && g.active===1 && !busy) planBot();
  }
  // Keep the reserved portraits outside the deck roster and the multiplayer allowlist.
  const previewPortraits=[
    {id:'bandages',name:'Bandages',heroClass:null}
  ];
  function portraitPreviews(){
    return previewPortraits.map(({id,name,heroClass})=>{
      const label=heroClass?heroClass[0].toUpperCase()+heroClass.slice(1):'Unassigned';
      return `<figure class="portrait-option portrait-preview" data-class="${heroClass||'unassigned'}">
        <span class="portrait-art">${CWArt.paintedPortrait(id)}</span>
        <figcaption class="portrait-name">${name}<small>${label}</small></figcaption>
      </figure>`;
    }).join('');
  }
  function choosePortrait(k=decks[picked].heroClass){
    const preview=k==='preview';
    const d=classes[k];
    const tabs=heroes.map(key=>{
      const hero=classes[key];
      return `<button data-action="portrait-class" data-key="${key}" aria-pressed="${key===k}">${icon(hero.icon)}${hero.tab}</button>`;
    }).join('')+`<button data-action="portrait-class" data-key="preview" aria-pressed="${preview}">${icon('eye')}Preview</button>`;
    const choices=preview?portraitPreviews():Object.entries(d.portraits).map(([id,name])=>{
      const active=preferred[k]===id;
      return `<button class="portrait-option" data-action="set-portrait" data-key="${k}" data-skin="${id}" aria-pressed="${active}">
        <span class="portrait-art">${portrait(k,id)}</span>
        <span class="portrait-name">${name}</span>
        ${active?`<span class="portrait-tick">${icon('tick')}</span>`:''}
      </button>`;
    }).join('');
    const note=preview?'This portrait has no assigned class yet.':
      byHero[k].length>1?'Your portrait applies to all '+d.tab+' decks.':'Your '+d.tab+' portrait.';
    openPanel('portraits','Hero Portraits',`
      <div class="portrait-picker" style="${setTheme(k)}">
        <div class="portrait-classes" role="group" aria-label="Hero class">${tabs}</div>
        <div class="portrait-options portraits-${k}" role="group" aria-label="${preview?'Preview':d.tab} portraits">${choices}</div>
        <p>${note}</p>
      </div>`,'portraits');
  }
  function selectPortrait(key,id){
    if(!heroes.includes(key)||!Object.hasOwn(classes[key].portraits,id))return;
    preferred[key]=id;
    let saved=true;
    try{localStorage.setItem(portraitKey(key),id);}catch{saved=false;}
    dismiss();
    const card=stage.querySelector('[data-hero="'+key+'"] .inner');
    card.querySelector('.portrait').outerHTML=portrait(key);
    updatePortraitButton();
    $('.portrait-link').focus({preventScroll:true});
    if(!saved)showNotice('Portrait set for this page only. Browser storage is off.');
  }
  function updatePortraitButton(){
    const mini=$('.portrait-link .portrait-slot');
    if(mini)mini.innerHTML=portrait(picked);
  }
  function chooseRival(){
    openPanel('rivals','Choose Opponent',`<p>Random gives each hero a ${+(100/heroes.length).toFixed(1)}% chance. Each of that hero’s decks is equally likely.</p>
      <div class="rival-list">${['random',...heroes].map(k=>`<button data-action="set-rival" data-key="${k}" aria-pressed="${rival===k}" class="${rival===k?'current':''}">
        <span class="mini">${k==='random'?icon('dice'):portrait(k)}</span>${k==='random'?'Random opponent':classes[k].hero}${rival===k?icon('tick'):''}</button>`).join('')}</div>`,'narrow');
  }
  function help(){
    openPanel('help','How to Play',`<div class="rules">
      <h3>Bring your rival to 0 health</h3>
      <p>Select a hero. Their decks appear below the portraits. The gold checkmark shows your selection. Battle starts a solo game. Play a friend creates a private invitation. Your friend opens the link, chooses a deck and presses Join match. Reload the same tab to reconnect.</p>
      <p>Choose any opening cards to replace. The second player gets one extra card and The Coin for temporary mana.</p>
      <p>At the top, Hand counts the opponent’s hidden cards. Deck counts their remaining draws. Used or Unused shows their hero power this turn, or their last turn while you play.</p>
      <p>In recent hits, the arrow points from the source to the target. A skull marks a kill. Select a hit to see its damage and both heroes’ remaining health and armor in History.</p>
      <h3>${season.label} · ${season.title}</h3>
      <p>Click the date to switch eras. This one has ${keys.length} decks. View deck shows the player, source and tips. Tournament counts refer to published lists for that event. Open Card pools to see the cards available at the time.</p>
      <p><b>${decks[picked].name}</b> · ${decks[picked].tip}</p>
      <h3>Spells and combos</h3>
      <p>Drag Fireblast to a character. Frost around a portrait means the character is Frozen and cannot attack. Ice Block stops a lethal hit during your opponent’s turn. Play a card to activate Combo. Playable Combo cards glow gold for the rest of your turn.</p>
      <p>With Discard Zoo, put Malchezaar’s Imp in play before discarding. With Anyfin Paladin, let your Murlocs die before bringing them back.</p>
      <h3>Play the glowing cards</h3>
      <p>Drag a glowing card onto the field. Drop targeted cards on a highlighted character. You can also click a card, then its target. Drag back to your hand or press Escape to cancel.</p>
      <p>Shield Slam, Hex and Wrath can target your own minions. Shield Slam keeps your armor. You can use it on your own Sylvanas to steal an enemy minion. Execute and Swipe still require enemies.</p>
      <p>When minions die together, the one summoned first triggers its Deathrattle first.</p>
      <p>The golden bubble is <b>Divine Shield</b>. It blocks one hit and then breaks.</p>
      <p>${season.warsongCharge?warsongTip:season.preStandard?
        'Force of Nature summons three Treants that can attack immediately. They die at the end of the turn.':R.splitFandral?
        'With Fandral, Wrath hits for 3 then 1. Starfall hits a minion for 5, then all enemy minions for 2. Spell Damage applies to each hit.':
        'With Fandral, Wrath hits once for 4 and draws a card. Starfall hits the target once for 7 and other enemy minions for 2. Spell Damage applies once per minion.'}</p>
      <p>Portals still grant armor, boost a minion, deal damage or heal when your row is full. In these eras you can hold 10 mana at once. Spend some before using The Coin or Innervate. Both still count as spells at 10.</p>
      <p>Blue shows mana cost. Gold shows attack. Red shows health. Hover or right-click to inspect a card. On a phone, swipe sideways through your hand. Drag up to play.</p>
      <h3>Spend your mana</h3>
      <p>Your mana refills each turn and grows up to 10. Tap the round button beside your hero to use your power. It normally costs 2 mana. For Armor Up!, release on the button to use it or slide off to cancel. Armor absorbs damage before health. A full hand holds 10 cards. Extra draws are lost.</p>
      <h3>Place your minions</h3>
      <p>Drag a minion to either end of your row or between allies. The glowing preview shows where it will go. Release to place it. A click adds it on the right. Each row holds seven minions.</p>
      <p>For a targeted Battlecry, drop onto a target to play at once. To pick a position first, drop in an empty gap in your row, then choose the target.</p>
      <h3>Attack with your hero</h3>
      <p>Play a weapon, then drag your glowing portrait onto a highlighted enemy. You can also click your portrait and then a target. A visible Taunt must be attacked first. Minions hit back. Armor absorbs this damage.</p>
      <p>Normally your hero can attack once per turn, even if you change weapons. The grey number shows durability. You may save it by ending your turn without attacking.</p>
      <h3>Read the keywords</h3>
      <p><b>Battlecry</b> triggers when a minion is played from hand. A skull ${icon('deathrattle')} between Attack and Health marks a <b>Deathrattle</b>. It triggers when the minion dies. Open the card to read its keyword definitions.</p>
      <h3>Attack with your minions</h3>
      <p>Drag a ready ally to the enemy hero or any visible enemy minion. When minions fight, both deal damage at once.</p>
      <p>If any enemy has visible <b>Taunt</b>, you must attack a Taunt minion first. Spells ignore Taunt. Minions with <b>Charge</b> can attack right away. Others wait one turn. <b>Secrets</b> stay hidden until triggered.</p>
      <h3>Think ahead</h3>
      <p>End Turn lets the computer play. A draw from an empty deck deals 1 damage, then 2, then 3 and so on. Justicar upgrades Armor Up! to Tank Up! Every time you play her, you can use the power again for 2 mana.</p>
      </div><button class="primary small" data-action="close">Got it</button>`);
  }
  let gallery=null;
  function showArchive(k){showList(k);}
  const byPrice=(a,b)=>cards[a].cost-cards[b].cost||cards[a].name.localeCompare(cards[b].name);
  const {pools}=CWData;
  const poolLists={
    catalog:{name:season.short+' cards',tab:'All cards',source:decks[season.feature].feature,items:pools.collectible,tag:'Collectible cards',theme:decks[season.feature].heroClass},
    maelstrom:{name:'Maelstrom Portal',tab:'Maelstrom',source:'maelstrom',items:pools.portals[1],tag:'1-mana minions',theme:'shaman'},
    silvermoon:{name:'Silvermoon Portal',tab:'Silvermoon',source:'silvermoonPortal',items:pools.portals[2],tag:'2-mana minions',theme:'druid'},
    ironforge:{name:'Ironforge Portal',tab:'Ironforge',source:'ironforge',items:pools.portals[4],tag:'4-mana minions',theme:'warrior'},
    firelands:{name:'Firelands Portal',tab:'Firelands',source:'firelandsPortal',items:pools.portals[5],tag:'5-mana minions',theme:'warrior'},
    moonglade:{name:'Moonglade Portal',tab:'Moonglade',source:'moongladePortal',items:pools.portals[6],tag:'6-mana minions',theme:'druid'},
    monkey:{name:'Golden Monkey',tab:'Golden Monkey',source:'monkey',items:pools.legendary,tag:'Legendary minions',theme:'warrior'},
    spells:{name:'Raven Idol · Spells',tab:'Idol spells',source:'idol',items:pools.idol.spell,tag:'Druid spells',theme:'druid'},
    minions:{name:'Raven Idol · Minions',tab:'Idol minions',source:'idol',items:pools.idol.minion,tag:'Druid and neutral minions',theme:'druid'}
  };
  for(const [id,pool] of Object.entries(poolLists)){
    const source=id==='monkey'?'elise':pool.source;
    if(cards[source]?.retired)delete poolLists[id];
  }
  const primaryPools=Object.keys(poolLists);
  let poolHero=decks[picked].heroClass,listedHero=null;
  const classOptions=['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior'];
  function effectLists(){
    if(listedHero===poolHero)return;
    listedHero=poolHero;
    const available=new Set(pools.collectible.map(c=>c.key));
    const all=(id,title,items,source=null,weighted=false,tag='Random results',classFilter=weighted)=>{
      if(source&&!available.has(source))return;
      poolLists[id]={name:title,tab:title,items,source,weighted,tag,theme:poolHero,classFilter};
    };
    const discover=(source,filter)=>all('effect-'+source,cards[source]?.name,pools.choices(poolHero,filter),source,true,'Discover');
    const tribe=(source,race)=>all('effect-'+source,cards[source]?.name,pools.byTribe(race),source);
    all('randomMinions','Random minions',pools.minions);
    all('randomSpells','Random spells',pools.spells);
    all('randomWeapons','Random weapons',pools.weapons);
    all('randomLegendary','Legendary minions',pools.legendary);
    all('classCards','Class cards',pools.classCards(poolHero),null,false,'Class cards',true);
    all('classSpells','Class spells',pools.classSpells(poolHero),null,false,'Class spells',true);
    all('allDiscover','Discover a card',pools.choices(poolHero),null,true,'Class and neutral cards');
    for(const n of [...new Set(pools.minions.map(c=>c.cost))].sort((a,b)=>a-b))
      all('cost'+n,n+'-mana summons',pools.minions.filter(c=>c.cost===n));
    for(const source of ['primordialGlyph','etherealConjurer','ivoryKnight','tortollanPrimalist','chitteringTunneler'])
      all('effect-'+source,cards[source]?.name,pools.classSpells(poolHero),source,false,'Discover a spell',true);
    for(const source of ['yoggsaronHopesEnd','servantOfYoggSaron'])
      all('effect-'+source,cards[source]?.name,pools.spells.filter(c=>source==='yoggsaronHopesEnd'||c.cost<=5),source);
    for(const source of ['stonehillDefender','iKnowAGuy'])discover(source,pools.taunt);
    discover('darkPeddler',c=>c.cost===1);
    discover('jeweledScarab',c=>c.cost===3);
    discover('aLightInTheDarkness',c=>c.type==='Unit');
    discover('journeyBelow',c=>c.deathrattle);
    discover('museumCurator',c=>c.type==='Unit'&&c.deathrattle);
    discover('freeFromAmber',c=>c.type==='Unit'&&c.cost>=8);
    all('effect-findersKeepers','Finders Keepers',pools.overload,'findersKeepers',false,'Discover an Overload card');
    all('effect-hydrologist','Hydrologist',pools.secretsFor(poolHero),'hydrologist',false,'Discover a Secret',true);
    all('effect-kabalChemist','Kabal Chemist',pools.potionSpells,'kabalChemist');
    all('effect-eliseTheTrailblazer','Un’Goro Pack',pools.fromPack,'eliseTheTrailblazer');
    if(seasonId==='kc'){
      for(const [k,n] of Object.entries({shriekingShroom:1,gravelsnoutKnight:1,hungryEttin:2,wanderingMonster:3}))
        all('effect-'+k,cards[k].name,pools.minions.filter(d=>d.cost===n),k);
      for(const [k,h] of Object.entries({rhokdelar:'hunter',shiftingScroll:'mage',lesserRubySpellstone:'mage',theRunespear:'shaman'}))
        all('effect-'+k,cards[k].name,pools.classSpells(h),k,false,h==='mage'?'Mage spells':h==='hunter'?'Hunter spells':'Discover a Shaman spell');
      all('effect-deckOfWonders',cards.deckOfWonders.name,pools.spells,'deckOfWonders');
      all('effect-geosculptorYip',cards.geosculptorYip.name,pools.minions.filter(d=>d.cost<=10),'geosculptorYip',false,'Cost matches Armor, up to 10');
    }
    all('effect-unstablePortal','Unstable Portal',pools.minions,'unstablePortal');
    all('effect-malkorok','Malkorok',pools.weapons,'malkorok');
    all('effect-shallowGravedigger','Shallow Gravedigger',pools.minions.filter(c=>c.deathrattle),'shallowGravedigger');
    all('effect-tortollanForager','Tortollan Forager',pools.minions.filter(c=>c.atk>=5),'tortollanForager');
    for(const [k,race] of Object.entries({primalfinLookout:'MURLOC',servantOfKalimos:'ELEMENTAL',tombSpider:'BEAST',netherspiteHistorian:'DRAGON',gorillabotA3:'MECHANICAL'}))
      discover(k,c=>c.type==='Unit'&&c.race===race);
    for(const [k,race] of Object.entries({jeweledMacaw:'BEAST',webspinner:'BEAST',boneDrake:'DRAGON',baneOfDoom:'DEMON',neptulon:'MURLOC',kabalTrafficker:'DEMON'}))tribe(k,race);
    for(const k of ['cabalistsTome','babblingBook','shimmeringTempest','lyraTheSunshard'])
      all('effect-'+k,cards[k]?.name,pools.classSpells(k==='lyraTheSunshard'?'priest':'mage'),k);
    all('beastOne','Build-A-Beast · First',pools.buildBeast(true),'deathstalkerRexxar');
    all('beastTwo','Build-A-Beast · Second',pools.buildBeast(false),'deathstalkerRexxar');
  }
  function showPool(k,restore=false){
    effectLists();
    const pool=poolLists[k],weighted=k==='minions'||pool.weighted;
    const items=pool.items.map(c=>c.key).sort(byPrice);
    if(!restore)gallery={k,y:0,filter:''};
    const hint=k==='catalog'?'All collectible cards for this date. Quests appear here, but ordinary random rolls cannot produce them.':
      weighted?'Three distinct choices when available. Class cards have four times the weight of neutral cards.':
      k==='effect-hydrologist'?'Discover a Secret from your class. Classes without Secrets get Paladin options.':
      k==='effect-eliseTheTrailblazer'?'Five cards from this set. At least one is Epic or Legendary.':
      !primaryPools.includes(k)?'Each eligible card has the same chance per draw.':
      k==='spells'?'Three distinct Druid spells. Raven Idol can offer another copy of itself.':
      k==='monkey'?'One independent roll per card in hand and deck. Duplicates are possible.':
      'Each minion has an equal chance. Summons go on the right and skip Battlecry.';
    const tabs=Object.entries(poolLists).filter(([id])=>primaryPools.includes(id)).map(([id,group])=>`<button data-action="pool" data-key="${id}" aria-pressed="${id===k}">
        <span class="tile-wrap">${tile(group.source)}</span>
        <span>${group.tab}</span><b>${group.items.length}</b></button>`).join('');
    openPanel('archive',pool.name,`
      <div class="archive pool-catalog" style="${setTheme(pool.theme)}">
        <div class="gallery-info"><b>${items.length} cards</b><span>${pool.tag}</span><span>${season.label}</span></div>
        <div class="pool-tabs" role="group" aria-label="Random effects">${tabs}</div>
        <div class="pool-selectors">
          <label>Effect<select id="pool-effect">${Object.entries(poolLists).map(([id,v])=>`<option value="${id}" ${k===id?'selected':''}>${v.name}</option>`).join('')}</select></label>
          <label>Class<select id="pool-hero" ${pool.classFilter?'':'disabled'}>${classOptions.map(id=>`<option value="${id}" ${id===poolHero?'selected':''}>${id[0].toUpperCase()+id.slice(1)}</option>`).join('')}</select></label>
        </div><div class="pool-note">${hint}</div>
        <div class="gallery-tools">
          <input type="search" id="find-card" maxlength="64" autocomplete="off" placeholder="Name, class, tribe or ID" aria-label="Find a card">
          <span class="pool-count" aria-live="polite"></span>
          <button class="select-list" data-action="archive" data-key="${picked}">${icon('cards')} Decks</button>
        </div>
        <div class="list-grid gallery-grid">${items.map(key=>{
          const c=cards[key],weight=pools.weight(c);
          return `<button class="gallery-card" data-action="detail" data-key="${key}" data-return="${k}"
            aria-label="${c.name}. ${c.cost} mana. ${c.cls}. ${escapeText(c.text)}">
            ${cardFace(key,c.cost,true)}
            <span class="pool-class">${c.cls}${weighted?' · '+weight+'×':''}</span></button>`;
        }).join('')}</div>
        <p id="no-results" hidden>No matching cards.</p>
      </div>`,'gallery');
    $('#pool-effect').onchange=e=>showPool(e.target.value);
    $('#pool-hero').onchange=e=>{poolHero=e.target.value;showPool(k);};
    setupFilter(true,restore);
  }
  const termPattern=new RegExp('\\b('+Object.keys(glossary).join('|')+')\\b','g');
  const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  // Only marked damage values scale. Keep the marker until rendering so
  // visual and accessible descriptions can share the same numbers.
  const combined=p=>p?.board.some(u=>u.key==='fandral'&&u.hp>0&&!u.silenced);
  function cardRules(c,owner,mode){
    let raw=mode?c.choiceRules[mode]:c.rules;
    if(owner&&raw.includes('a Jade Golem')){
      const size=Math.min(30,(owner.jade||0)+1);
      raw=raw.replace('a Jade Golem','a '+size+'/'+size+' Jade Golem');
    }
    if(!owner||(c.type!=='Spell'&&c.type!=='Trap'))return CWData.printed(raw);
    if(c.key==='coin'||c.key==='innervate'){
      const gain=R.temporaryMana(c.key),room=10-owner.mana;
      if(room<=0)return 'At the 10 mana limit. Spend mana first to gain '+gain+' this turn.';
      if(room<gain)return 'Gain '+room+' mana now. Spend '+(gain-room)+' first to gain '+gain+' this turn.';
    }
    const power=R.spellPower(owner);
    const value=n=>{
      const amount=power.damage(n,c.key==='arcaneBlast'?2:1);
      return amount===n?String(n):'$'+amount;
    };
    if(!mode&&c.choices&&combined(owner)){
      if(c.key==='wrath')return R.splitFandral?
        'Deal '+value(3)+' damage to a minion, then '+value(1)+' more. Draw a card.':
        'Deal '+value(4)+' damage to a minion. Draw a card.';
      if(c.key==='roots')return 'Deal '+value(2)+' damage. Summon two 1/1 Saplings.';
      if(c.key==='starfall')return R.splitFandral?
        'Deal '+value(5)+' damage to a minion, then '+value(2)+' to all enemy minions.':
        'Deal '+value(7)+' damage to a minion in one hit and '+value(2)+' to all other enemy minions.';
    }
    if(!power.bonus&&power.multiplier===1)return CWData.printed(raw);
    if(c.key==='slam'||c.key==='savagery'){
      const base=c.key==='slam'?owner.armor:R.heroAttack(owner);
      if(power.damage(base)!==base)return c.text+'\n('+value(base)+' damage)';
    }
    return CWData.printed(raw,value);
  }
  // Apply the archive's limited formatting only after escaping all input.
  const ruleMarkup=(rules,choice=false)=>escapeText(rules)
    .replace(/&lt;(\/?[bi])&gt;/g,'<$1>').replaceAll('\u00a0','\u00a0<wbr>')
    .replace(/(\$)?(\+?\d+(?:\/\d+)?)/g,(_,gain,n)=>
      gain?'<b class="spell-gain">'+n+'</b>':choice?'<b>'+n+'</b>':n);
  function definitions(card){
    const words=new Set(card.text.match(termPattern)||[]);
    if(card.key==='brann')words.add('Battlecry');
    return [...words].map(term=>`<p class="definition"><b>${term}</b>: ${glossary[term]}</p>`).join('');
  }
  // Only an actual board piece has live stats. Cards in hand, history or
  // a deck may share its key, but must never inherit its enchantments.
  function inspection(button){
    if(button.closest('.record'))return {owner:null,unit:null};
    const owner=g.players[button.closest('.enemy,.upper')?1:0];
    const unit=owner.board.find(u=>u.id===Number(button.dataset.entity));
    const instance=button.matches('.hand-card')?owner.hand.find(c=>c.id===Number(button.dataset.id)):
      button.matches('.gear')?owner.gear:unit;
    const createdBy=button.closest('.traps')?owner.trapOrigins?.[button.dataset.look]:instance?.createdBy;
    return {owner,unit,createdBy,instance};
  }
  function originLabel(key){
    return cards[key]?`<span class="card-origin">Created by <b>${escapeText(cards[key].name)}</b></span>`:'';
  }
  function originText(key){
    return cards[key]?'Created by '+escapeText(cards[key].name)+'. ':'';
  }
  function inspectCard(button){
    const {owner,unit,createdBy,instance}=inspection(button);
    detail(button.dataset.look,null,null,null,owner,unit,createdBy,instance);
  }
  function auraNote(owner,unit){
    const bonus=unit && R.flametongueBonus(owner,unit);
    if(!bonus)return '';
    const c=cards.flameTotem;
    return `<span class="attack-source"><span class="tile-wrap">${tile(c.key)}</span>
      <span>${c.name}<b>+${bonus} Attack</b></span></span>`;
  }
  const warsongTip='Play Warsong Commander before Frothing Berserker. Minions already in play gain no Charge.';
  function battleNote(c,owner,unit){
    const hero=owner?R.powerKind(owner):decks[gallery?.k]?.heroClass;
    if(c.key==='justicar'&&hero==='warrior')return 'Tank Up! grants 4 Armor. Playing Justicar refreshes your Hero Power.';
    if(season.warsongCharge){
      if(unit?.swift&&!c.swift)return 'Charge granted by Warsong Commander.';
      if(c.key==='warsongCommander'||c.key==='frothingBerserker'&&hero==='warrior')return warsongTip;
    }
    if((c.key==='wrath'||c.key==='starfall')&&combined(owner)){
      if(R.splitFandral)return c.key==='wrath'?
        'Two hits. Divine Shield blocks only the first.':
        'An enemy target takes two hits. Divine Shield blocks only the first.';
      if(c.key==='starfall')return 'Divine Shield absorbs all '+R.spellPower(owner).damage(7)+' damage to the target.';
      return 'Fandral combines both choices into one hit for '+R.spellPower(owner).damage(4)+' damage. Draw a card.';
    }
    if(owner&&cardRules(c,owner).includes('$')){
      const {bonus,multiplier}=R.spellPower(owner);
      return [bonus?'Spell Damage +'+bonus:'',multiplier>1?'Damage ×'+multiplier:''].filter(Boolean).join(' · ');
    }
    return '';
  }
  function cardFace(key,price=cards[key].cost,baseStats=false,owner=g?.players[0],unit=null,createdBy=unit?.createdBy,instance=unit){
    const c=seasonId==='kc'&&instance?koboldFace(cards[key],instance):cards[key],weapon=c.type==='Weapon';
    const second=cards[instance?.beast];
    const rules=cardRules(c,baseStats?null:owner)+(second?' '+second.rules:''),value=CWData.plain(rules);
    const power=key==='cthun' && !baseStats?owner?.cthunPower:null;
    const core=instance&&!unit&&owner?.core&&c.type==='Unit';
    const atk=unit?R.attack(owner,unit):core?5:power??(c.atk+(second?.atk||0)+(instance?.boost||0)+(instance?.extraAttack||0));
    const hp=unit?unit.hp:core?5:power??(c.hp+(second?.hp||0)+(instance?.boost||0));
    return `<span class="card-face ${c.rarity==='Legendary'?'legendary':''}" style="${setTheme(c.deck)}">
      <span class="card-image">${tile(c.key)}</span>
      <span class="cost ${price<c.cost?'less':''}" title="Mana">${number(price)}</span>
      <strong class="${c.name.length>14?'long-title':''}">${c.name}</strong>
      <span class="effect ${value.length>44?'dense':''} ${value.length>56?'long-effect':''} ${value.length>76?'extra-long':''}"><span>${ruleMarkup(rules)}</span></span>
      <span class="kind">${c.race==='MECHANICAL'?'Mech':c.race||cardType(c)}</span>
      ${c.atk!=null?`<b class="stat atk ${unit && atk>c.atk?'buffed':''}" title="Attack">${number(atk)}</b><b class="stat life ${weapon?'uses':''}" title="${weapon?'Durability':'Health'}">${number(hp)}</b>`:''}
    </span>${originLabel(createdBy)}`;
  }
  // Compare copies, not just distinct names. Taking a second copy uses a slot.
  function variants(k){
    const chosen=decks[k];
    const others=byHero[chosen.heroClass].filter(key=>key!==k&&decks[key].tab===chosen.tab);
    if(!others.length)return '';
    const changes=others.map(key=>{
      const extra=decks[key].list.slice(),missing=[];
      for(const card of chosen.list){
        const i=extra.indexOf(card);
        if(i<0)missing.push(card);
        else extra.splice(i,1);
      }
      return {key,extra,missing};
    }).sort((a,b)=>a.extra.length-b.extra.length);
    const names=list=>[...new Set(list)].sort(byPrice).map(key=>
      (list.indexOf(key)===list.lastIndexOf(key)?'':'2× ')+cards[key].name).join(', ');
    return `<details class="variant-diff">
      <summary>Compare versions · ${changes.length+1} players</summary>
      ${changes.map(({key,extra,missing})=>`<section>
        <button data-action="archive" data-key="${key}">${decks[key].tagline} ${icon('next')}</button>
        <span>${30-extra.length} cards in common</span>
        <p><b>${chosen.tagline}</b> · ${names(missing)}</p>
        <p><b>${decks[key].tagline}</b> · ${names(extra)}</p>
      </section>`).join('')}
    </details>`;
  }
  function showList(k,remaining=false,restore=false){
    if(Object.hasOwn(poolLists,k))return showPool(k,restore);
    const item=deckHistory[k],list=remaining?g.players[0].deck.map(c=>c.key):decks[k].list;
    const items=[...new Set(list)].sort(byPrice);
    if(!restore)gallery={k,remaining,y:0,filter:''};
    const duplicate=key=>byHero[decks[key].heroClass].some(other=>other!==key&&decks[key].tab===decks[other].tab);
    const tabs=`<div class="archive-tabs" role="group" aria-label="Deck">
      ${heroes.flatMap(h=>byHero[h]).map(key=>`
        <button data-action="archive" data-key="${key}" aria-pressed="${key===k}" style="${setTheme(key)}" title="${deckHistory[key].name} · ${decks[key].tagline}" aria-label="${deckHistory[key].name} · ${decks[key].tagline}">${icon(decks[key].icon)}<span>${decks[key].tab}${duplicate(key)?' · '+decks[key].tagline:''}</span></button>`).join('')}
    </div>`;
    openPanel('archive',remaining?'Cards left':item.name,`
      <div class="archive" style="${setTheme(k)}">
        <div class="gallery-info"><b>${list.length} ${list.length===1?'card':'cards'}</b>
          <span>${item.hero}</span><span>${item.power}</span>
        </div>
        ${remaining?'':tabs}
        <div class="gallery-tools">
          <input type="search" id="find-card" placeholder="Find a card" aria-label="Find a card" maxlength="64" autocomplete="off">
          ${!g?`<button class="select-list" data-action="choose" data-key="${k}">${picked===k?icon('tick'):''}Use deck</button>`:''}
        </div>
        <div class="gallery-meta">${item.date&&!remaining?'':season.label+' · '}${remaining?'Draw order hidden':`${item.by}${item.date?' · '+item.date:''} · <a target="_blank" rel="noopener noreferrer" href="${item.source}">Source ↗</a>`}</div>
        ${!remaining&&decks[k].entriesInField?`<div class="field-count">${decks[k].familyName} · ${decks[k].entriesInField}/${season.sample} published lists at ${season.event}</div>`:''}
        ${remaining?'':`<p class="deck-note">${decks[k].tip}</p>${variants(k)}`}
        ${!g?'<button class="text-btn browse-pools" data-action="pool">Browse card pools →</button>':''}
        <div class="list-grid gallery-grid">${items.map(key=>{
          const c=cards[key],count=list.filter(n=>n===key).length;
          return `<button class="gallery-card" data-action="detail" data-key="${key}" data-return="${k}" data-left="${remaining?1:0}"
            aria-label="${c.name}. ${c.cost} mana. ${count} ${count===1?'copy':'copies'}. ${escapeText(CWData.plain(cardRules(c,g?.players[0])))}">
            ${cardFace(key,c.cost,!g)}
            <span class="copies">×${count}</span></button>`;
        }).join('')}</div>
        <p id="no-results" hidden>${items.length?'No matching cards.':'Your next draw causes fatigue.'}</p>
      </div>`,'gallery');
    setupFilter(false,restore);
  }
  function setupFilter(pool,restore){
    const filter=$('#find-card');
    filter.value=gallery.filter;
    function update(){
      gallery.filter=filter.value;
      const normalize=text=>text.toLowerCase().replace(/[’']/g,'').trim();
      const term=normalize(filter.value);
      gallery.filtered=[];
      for(const b of modal.querySelectorAll('.gallery-card')){
        const c=cards[b.dataset.key];
        b.hidden=!normalize(pool?[c.name,c.cls,c.race,c.id,c.set,c.type,cardType(c)].join(' '):c.name).includes(term);
        if(!b.hidden)gallery.filtered.push(b.dataset.key);
      }
      $('#no-results').hidden=!!gallery.filtered.length;
      if(pool)modal.querySelector('.pool-count').textContent=gallery.filtered.length+' / '+poolLists[gallery.k].items.length;
    }
    filter.addEventListener('input',update);update();
    if(restore){
      modal.scrollTop=gallery.y;
      if(gallery.focus)modal.querySelector('.gallery-card[data-key="'+gallery.focus+'"]')?.focus({preventScroll:true});
    }
  }
  function detail(key,back,left,parent=null,owner=g?.players[0],unit=null,createdBy=unit?.createdBy,instance=unit){
    const c=cards[key];
    const inside=!!back && gallery?.k===back;
    if(inside){
      if(modalKind==='archive')gallery.y=modal.scrollTop;
      gallery.focus=parent||key;
    }
    const group=inside && !parent?gallery.filtered:[key],index=group.indexOf(key);
    const note=battleNote(c,owner,unit);
    const nav=`data-return="${back||''}" data-left="${left||0}"`;
    const links=(c.related||[]).map(k=>{
      const token=cards[k];
      return `<button class="linked-card" data-action="detail" data-key="${k}" data-parent="${key}" ${nav}>
        <span class="tile-wrap">${tile(token.key)}</span><span>${token.name}</span>
        ${token.atk!=null?`<b>${token.atk}/${token.hp}</b>`:''}${icon('next')}</button>`;
    }).join('');
    const extras=[c.cls,c.rarity,c.race,c.set,c.id].filter(Boolean).join(' · ');
    effectLists();
    const sources=Object.entries(poolLists).filter(([id,p])=>id!=='catalog'&&p.source===key);
    openPanel('detail',c.name,`
      <div class="card-inspector">
      ${group.length>1?utility('previous-card','back','Previous card'):''}
      <div class="detail">${cardFace(key,instance&&!unit&&instance.id?R.cost(owner,instance):c.cost,!g,owner,unit,createdBy,instance)}</div>
      ${group.length>1?utility('next-card','next','Next card'):''}</div>
      ${auraNote(owner,unit)}
      <p class="card-caption">${season.label}${extras?' · '+extras:''}</p>
      ${note?`<p class="also"><b>In play</b> ${note}</p>`:''}
      ${links?`<div class="related-cards">${links}</div>`:''}
      ${!g?sources.map(([k,p])=>`<button class="text-btn browse-pools" data-action="pool" data-key="${k}">${p.tag} · ${p.items.length} cards →</button>`).join(''):''}
      ${definitions(c)}
      ${parent?`<button class="text-btn to-parent" data-action="detail" data-key="${parent}" ${nav}>${icon('back')} ${cards[parent].name}</button>`:inside?`<button class="text-btn" data-action="list" data-key="${back}" data-left="${left}" data-restore="yes">${icon('back')} Back to ${poolLists[back]?'pool':'deck'} · ${index+1}/${group.length}</button>`:''}`,inside && !parent?'focus-card browsing':'focus-card');
  }
  function flipCard(step){
    if(modalKind!=='detail'||!modal.classList.contains('browsing'))return;
    const group=gallery.filtered,i=group.indexOf(gallery.focus);
    detail(group[(i+step+group.length)%group.length],gallery.k,gallery.remaining?'1':'0');
  }
  function feedback(){
    const match=g?{mode:link?'friend':'solo',phase:g.phase,turn:g.turn,
      deck:picked,opponent:g.players[1].heroClass}:null;
    // Keep only visible entries from the battle log. No hand, deck order,
    // hidden Secrets, session keys or private-match actions go in a report.
    if(match?.mode==='solo'&&match.turn){
      const recent=g.history.filter(row=>row.side===1&&!row.hidden&&row.turn>0).slice(-8);
      if(recent.length)match.botActions=recent.map(row=>{
        const hit=row.results.find(r=>isImpact(r)&&r.id!==row.attackerId);
        const target=hit&&row.attackerId==null&&!row.msg.includes('→')?' → '+targetName(hit):'';
        return {turn:row.turn,action:(row.msg+target).slice(0,160)};
      });
    }
    CWFeedback.open(modal,openPanel,showNotice,match);
  }
  function closePanel(){
    if(modalKind==='feedback'){
      if(g?.phase==='over')return finishScreen();
      if(g?.active===0&&g.offers.length)return showOffer();
    }
    if(modalKind==='room')return exitRoom();
    if(modalKind==='offer')return;
    if(modalKind==='log' && g?.phase==='over')return finishScreen();
    if(modalKind==='detail' && modal.querySelector('.to-parent')){
      const {key,return:back,left}=modal.querySelector('.to-parent').dataset;
      return detail(key,back,left);
    }
    if(modalKind==='detail'&&modal.classList.contains('browsing'))showList(gallery.k,gallery.remaining,true);
    else dismiss();
  }
  function openingRival(player){
    const {heroClass}=player;
    const {hero,tab,icon:symbol}=classes[heroClass];
    return `<div class="opening-rival" style="${setTheme(heroClass)}">
      <span class="rival-medal" aria-hidden="true">${playerPortrait(player)}<span>${icon(symbol)}</span></span>
      <div class="rival-identity">
        <small>Opponent · ${tab}</small>
        <strong>${hero}</strong>
      </div>
    </div>`;
  }
  function begin(){
    preparePlanner();
    clearTimeout(botTimer);busy=false;selected=null;discards=new Set();previousCard=null;
    g=R.create(picked,CWData.opponentDeck(rival));
    showOpening();
  }
  function showOpening(){
    clearCasts();
    document.body.className='opening';
    topbar();
    stage.innerHTML=`<section class="opening-inner">
      <div class="opening-title">${ornament}<h1>Opening Hand</h1>${ornament}</div>
      ${openingRival(g.players[1])}
      <p>Choose any cards to swap. <strong>${g.first===0?'You go first.':'You go second and get The Coin.'}</strong></p>
      <div class="opening-cards">${g.players[0].hand.map(c=>`<button data-action="swap" class="opening-card" data-id="${c.id}" aria-pressed="false">
        ${cardFace(c.key)}<span class="swap-cover">${icon('replay')} Swap</span></button>`).join('')}</div>
      <div class="cta">${ornament}<button class="primary" data-action="confirm">Keep all</button>${ornament}</div>
    </section>`;
  }
  function toggleSwap(el,id) {
    if(discards.has(id)) discards.delete(id);else discards.add(id);
    el.setAttribute('aria-pressed',discards.has(id));
    $('[data-action="confirm"]').textContent=discards.size?'Swap '+discards.size:'Keep all';
  }
  const isImpact=r=>['damage','shield','immune','destroy'].includes(r.type);
  const targetName=r=>(r.side?'Rival’s ':'Your ')+(r.key?cards[r.key].name:'hero');
  const targetArt=r=>r.key?tile(r.key):playerPortrait(g.players[r.side],r.heroCard||null);
  // A minion may be dead, transformed or on the other side by the time the
  // player reads this. Only use the target recorded when the hit landed.
  function hitSummary(row){
    if(row.hidden||row.cancelled)return null;
    const hits=row.results.filter(r=>isImpact(r)&&r.id!==row.attackerId);
    if(!hits.length)return null;
    const first=hits[0],count=new Set(hits.map(r=>r.id)).size;
    const source=row.source||(row.key?cards[row.key].name:row.msg);
    const start=label(row.side)+' · '+source+' → ';
    if(count>1)return {first,count,caption:start+count+' targets'};
    const damage=hits.reduce((sum,r)=>sum+r.amount,0);
    const killed=hits.at(-1).hp===0;
    const outcome=damage?damage+' damage':first.type==='shield'?'Divine Shield broke':first.type==='immune'?'Immune':'';
    const caption=start+targetName(first)+(first.slot?' (#'+first.slot+')':'')+
      (outcome?' · '+outcome:'')+(killed?' · Killed':'');
    return {first,count,damage,killed,caption};
  }
  function actionCaption(from){
    // A hit can cause a Deathrattle or a draw which adds a later log entry.
    const rows=g.history.slice(from);
    for(const row of rows){
      const hit=hitSummary(row);
      if(hit)return hit.caption;
    }
    const last=rows.at(-1);
    return last?label(last.side)+' · '+last.msg:null;
  }
  function historyArt(row){
    if(row.hidden)return icon('trap');
    if(row.key)return tile(row.key);
    return row.attackerId!=null?playerPortrait(g.players[row.side],row.heroCard||null):icon(classes[g.players[row.side].heroClass].icon);
  }
  function recentAction(row,i,end){
    const hit=hitSummary(row),side=row.side?'foe':'ally';
    const card=row.key&&!row.hidden?`data-look="${row.key}" data-key="${row.key}"`:'';
    const source=`<span class="log-portrait ${side}">${historyArt(row)}</span>`;
    if(!hit)return `<button class="record ${side}" data-action="${card?'detail':'log'}" ${card}
      aria-label="${label(row.side)} · ${row.msg}">${source}</button>`;
    const {first,count,damage,killed}=hit;
    const amount=damage?'−'+damage:first.type==='destroy'||count>1?'':'0';
    return `<button class="record hit-record ${side}" data-action="log" data-record="${end-1-i}" ${card}
        aria-label="${hit.caption}. Open battle history.">
      ${source}<span class="hit-arrow">${amount}${icon('next')}</span>
      <span class="log-portrait ${first.side?'foe':'ally'}">${targetArt(first)}</span>
      ${count>1?`<b class="hit-more">+${count-1}</b>`:killed?`<b class="hit-kill">${icon('skull')}</b>`:''}
    </button>`;
  }
  function historyTotals(heroes){
    return `<div class="history-totals">${heroes.map(({hp,armor},side)=>`
      <div class="history-hero">
        <b class="${side?'red':'aqua'}">${label(side)}</b>
        <span class="history-hp">${icon('heart')}${hp}<span class="sr"> health</span></span>
        <span class="history-armor">${icon('shield')}${armor}<span class="sr"> armor</span></span>
      </div>`).join('')}</div>`;
  }
  function historyResult(r,row){
    const who=targetName(r);
    const slot=r.slot?' (#'+r.slot+' from left)':'';
    const counter=row.attackerId===r.id;
    const unhurt=counter && r.type==='damage' && r.amount===0;
    const gone=r.type==='returned'||r.type==='discarded';
    const effect={
      damage:unhurt?'':r.amount+' damage'+(counter?' in return':''),
      shield:'Divine Shield broke',immune:'Immune',survived:'Survived',
      armor:'+'+r.amount+' armor',heal:'+'+r.amount+' health',
      returned:'Returned to hand',discarded:'Hand full',stolen:'Changed sides',buff:'+'+r.amount+'/+'+r.amount,transform:'Transformed'
    }[r.type];
    // Both hits can land before a lethal Choose One spell removes its target.
    const end=r.hp===0&&row.results.findLast(hit=>hit.id===r.id)!==r?'':
      r.hp===0?`<strong class="history-kill">${icon('skull')}Killed</strong>`:
      r.key&&!gone?`<span class="history-left">${r.hp} HP left</span>`:'';
    const marker=counter?'reply':row.attackerId!=null||isImpact(r)?'next':'';
    return `<div class="history-result">
      ${marker?icon(marker):''}<span class="history-subject">${marker?`<span class="log-portrait ${r.side?'foe':'ally'}">${targetArt(r)}</span>`:''}${who}${slot}</span>
      ${effect?`<span class="history-effect">${effect}</span>`:''}
      ${r.absorbed?`<span class="history-blocked">(${r.absorbed} absorbed by armor)</span>`:''}${end}
    </div>`;
  }
  function historyEntry(row,limit=Infinity){
    const attack=row.attackerId!=null;
    const art=historyArt(row);
    return `<article class="history-entry">
      <div class="history-action">
        <span class="tile-wrap">${art}</span>
        <div class="history-heading">
          <div class="history-meta"><span>Turn ${row.turn}</span><b class="${row.side?'red':'aqua'}">${label(row.side)}</b>
            ${row.cancelled?'<strong>Attack stopped</strong>':''}</div>
          <div class="history-title">${attack?`${row.source} <span>${icon('battle')} attacked</span>`:row.msg}</div>
          ${row.hidden?'':originLabel(row.createdBy)}
        </div>
        ${row.results.length?`<div class="history-results">${row.results.slice(0,limit).map(r=>historyResult(r,row)).join('')}
          ${row.results.length>limit?`<small>+${row.results.length-limit} more in History</small>`:''}</div>`:''}
      </div>
      ${historyTotals(row.heroes)}
    </article>`;
  }
  function logView(index){
    const items=g.history.slice().reverse();
    openPanel('log','Battle History',`
      <div class="history-key">After each action <span>${icon('heart')} Health</span><span>${icon('shield')} Armor</span></div>
      <div class="history" role="region" aria-label="Actions, newest first" tabindex="0">${items.map(row=>historyEntry(row)).join('') || '<p>Play a card to start your battle history.</p>'}</div>`,'battle-history');
    if(index!==undefined){
      const entry=$('.history').children[items.length-1-index];
      if(entry){
        entry.classList.add('picked-hit');
        entry.scrollIntoView({block:'nearest'});
      }
    }
  }
  function manaDisplay(p) {
    return `<div class="mana" aria-label="${p.mana} available mana, ${p.maxMana} maximum">
      <span class="crystals">${Array.from({length:Math.max(p.maxMana,p.mana)},(_,i)=>`<i class="${i<p.mana?'lit':i>=p.maxMana-p.locked?'locked':''}"></i>`).join('')}</span>
      <span>${icon('drop')} <b>${p.mana}</b><small>/${p.maxMana}</small></span>
      ${p.nextLock?`<em>−${p.nextLock} next turn</em>`:''}
      </div>`;
  }
  function cardTotals(p){
    return p.hand.length+' in hand · '+p.deck.length+' in deck'+(!p.deck.length?' · Next fatigue '+(p.fatigue+1):'');
  }
  function cardCounts(p){
    const labels=`<span class="card-counts">
      <span>Hand <b class="hand-count">${p.hand.length}</b></span>
      <span>Deck <b class="deck-count">${p.deck.length}</b></span>
    </span>`;
    if(!p.id)return `<button data-action="remaining" class="pile" title="${p.deck.length} cards left · View remaining cards" aria-label="You · ${cardTotals(p)} · View remaining cards">
      ${labels}${p.fatigue?`<small>−${p.fatigue+1}</small>`:''}</button>`;
    return `<button data-action="enemy-deck" class="enemy-cards" aria-label="Opponent · ${cardTotals(p)}">
      <span class="backs" aria-hidden="true">${'<i></i>'.repeat(p.hand.length)}</span>
      ${labels}
    </button>`;
  }
  function powerStatus(p){
    if(p.dk==='valeeraTheHollow')return {label:'Passive',when:'',used:false,detail:'Passive'};
    const used=p.powerUses>0;
    const label=used?(p.powerUses>1?'Used ×'+p.powerUses:'Used'):'Unused';
    const when=p.id===g.active?'this turn':p.maxMana?'last turn':'';
    const refreshed=used && !p.powerUsed;
    return {label:refreshed?'Refreshed':label,when,used:p.powerUsed,
      detail:[label,when].filter(Boolean).join(' ')+(refreshed?' · Refreshed':'')};
  }
  function valid(id){return selected?.options.some(a=>a.target===id)?'target':'';}
  function equipment(p){
    const item=p.gear;
    if(!item)return '';
    const c=cards[item.key],caption=c.name+' · '+R.gearAttack(p)+' attack · '+item.uses+' durability';
    return `<button class="gear" data-action="detail" data-key="${item.key}" data-look="${item.key}" aria-label="${caption}" title="${caption}">
      <span class="tile-wrap">${tile(c.key)}</span>
      <b class="stat atk">${number(R.gearAttack(p))}</b><b class="stat uses">${number(item.uses)}</b>
    </button>`;
  }
  const heroReady=()=>moves.some(a=>a.type==='hit' && a.id===0);
  function ritual(p){
    if(p.quest){
      const {key,n,total}=p.quest;
      return `<button class="ritual quest-progress" data-action="detail" data-key="${key}" data-look="${key}"
          title="${cards[key].name} · ${n}/${total}" aria-label="${cards[key].name} · ${n} of ${total}">
          <span class="tile-wrap">${tile(key)}</span>${n}/${total}</button>`;
    }
    // The initial 6/6 badge identifies a private deck. Only show public buffs to rivals.
    if(p.cthunPower===cards.cthun.atk && (p.id===1 || p.k!=='cthun'))return '';
    const n=p.cthunPower;
    return `<button class="ritual ${n>=10?'awakened':''}" data-action="ritual" data-id="${p.id}" data-look="cthun" title="C’Thun · ${n} attack · ${n} health" aria-label="${label(p.id)} · C’Thun · ${n} attack · ${n} health">
      <span class="tile-wrap">${tile('cthun')}</span>${n}/${n}</button>`;
  }
  function portraitRow(p){
    const d=classes[p.heroClass], power=R.power(p), them=p.id===1;
    const name=them||R.heroCard(p)?R.heroName(p):decks[p.k].name;
    const atk=p.id===g.active?R.heroAttack(p):0;
    const ready=!them && heroReady();
    const powerMove=them?null:moves.find(a=>a.type==='power');
    const status=them?powerStatus(p):null;
    const kind=R.powerKind(p);
    const emblem=p.dk?tile('medal-'+p.dk):kind==='mage'?tile(p.upgraded?'medal-fireblast-upgraded':'medal-fireblast'):icon(p.upgraded&&kind==='warrior'?'tankUp':classes[kind]?.icon||(p.powerClass?'bolt':d.icon));
    const hint=them?status.detail+' · '+power.text:power.text;
    return `<div class="fighter ${them?'enemy':'self'} ${p.id===g.active?'active':''} ${p.gear?'equipped':''}" style="${setTheme(p.heroClass)}">
      <div class="fighter-left">
      ${cardCounts(p)}
      <div class="who"><small>${them?'Opponent':'You'}</small><strong>${name}</strong></div>
      ${equipment(p)}
      </div>
      <div class="hero-anchor">
        <button class="hero ${p.frozen?'frozen':''} ${p.iceImmune?'immune':''} ${valid(p.id)} ${ready?'ready':''} ${selected?.type==='hit' && selected.id===p.id?'armed':''}" data-action="hero" data-id="${p.id}" data-entity="${p.id}" aria-label="${label(p.id)} · ${name}, ${p.hp} health, ${p.armor} armor, ${atk} attack${p.frozen?'. Frozen':''}${p.iceImmune?'. Immune':''}${ready?'. Drag your hero to attack.':''}">
          ${playerPortrait(p)}
          ${p.iceImmune?`<span class="ice-state" title="Immune">${icon('shield')}</span>`:''}
          ${atk?`<span class="hero-atk">${number(atk)}</span>`:''}
          <span class="health">${icon('heart')}${number(Math.max(0,p.hp))}</span>
          ${p.armor?`<span class="armor">${icon('shield')}${number(p.armor)}</span>`:''}
        </button>
        ${ritual(p)}
        <div class="traps ${p.heroClass}">${p.traps.map(k=>`<button data-action="${them?'hidden':'detail'}" ${them?'':`data-key="${k}" data-look="${k}"`} aria-label="${them?'Secret':cards[k].name}">${icon('trap')}</button>`).join('')}</div>
      </div>
      <div class="fighter-right">
        <button class="power ${p.upgraded?'upgraded':''} ${powerMove?'ready':''} ${powerMove?.target!==undefined?'aimed':''} ${!them && selected?.type==='power'?'armed':''} ${p.powerUsed&&!powerMove?'used':''}" data-action="power" data-id="${p.id}" data-hint="${hint}" aria-label="${power.name}. ${hint}">
          <span class="power-medal">${emblem}${p.dk==='valeeraTheHollow'?'':`<b class="cost">${number(R.powerCost(p))}</b>`}</span>
          <span class="p-text"><strong>${power.name}</strong><small>${power.text}</small>
            ${them?`<span class="power-status ${status.used?'spent':''}">${status.used?icon('tick'):''}${status.label}<span class="power-time"> ${status.when}</span></span>`:''}
          </span>
        </button>
        ${manaDisplay(p)}
      </div>
    </div>`;
  }
  function fieldRow(p) {
    const them=!!p.id;
    return `<div class="row ${them?'upper':'lower'}" style="${setTheme(p.heroClass)}" aria-label="${them?'Opponent':'Your'} minions">
      ${p.board.map(u=>{
        const c=cards[u.key],atk=R.attack(p,u),bonus=R.flametongueBonus(p,u);
        const source=bonus?`+${bonus} Attack from ${cards.flameTotem.name}. `:'';
        const ready=!them && moves.some(m=>m.type==='hit' && m.id===u.id);
        const deathrattle=R.hasDeath(u);
        const granted=(u.trees?'Deathrattle from '+cards.soulOfTheForest.name+'. ':'')+
          (u.swift&&!c.swift&&season.warsongCharge?'Charge from Warsong Commander. ':'');
        const taunt=u.guard&&(!c.guard||u.silenced)?'Taunt. ':'';
        const shield=u.shield&&!c.shield?'Divine Shield. ':'';
        const text=u.silenced?'Silenced.':c.shield&&!u.shield?c.text.replace('Divine Shield','Divine Shield spent'):c.text;
        const tag=u.silenced?'×':u.hidden?'◌':c.magic?'+'+c.magic:!u.frozen&&!u.ready&&u.fresh?'z':'';
        return `<button class="unit ${u.frozen?'frozen':''} ${ready?'ready':''} ${u.guard?'guard':''} ${u.shield?'shielded':''} ${u.hidden?'veiled':''} ${selected?.id===u.id?'armed':''} ${valid(u.id)}" data-action="unit" data-id="${u.id}" data-entity="${u.id}" data-look="${u.key}" aria-label="${c.name}, ${atk} attack, ${u.hp} health. ${u.frozen?'Frozen. ':''}${originText(u.createdBy)}${source}${granted}${taunt}${shield}${escapeText(text)}">
          <span class="unit-frame">${tile(c.key)}</span>
          ${u.shield?CWArt.divineShield:''}
          <span class="unit-tag${c.jadeSize?' jade-tag':''}">${tag}</span>
          ${deathrattle?icon('deathrattle','deathrattle'):''}
          ${bonus?`<span class="flame-bonus" aria-hidden="true">+${bonus}</span>`:''}
          <b class="stat atk ${atk>c.atk?'buffed':''}">${number(atk)}</b><b class="stat life ${u.hp<u.maxHp?'hurt':''}">${number(u.hp)}</b>
        </button>`;
      }).join('')}
    </div>`;
  }
  function placement(key){
    const ghost=document.createElement('span');
    ghost.className='placement';
    ghost.setAttribute('aria-hidden','true');
    ghost.innerHTML=`<span class="unit-frame">${tile(key)}</span>`;
    return ghost;
  }
  function showPosition(ghost,position){
    if(ghost.isConnected && ghost.dataset.position===String(position))return;
    const row=$('.lower');
    const units=[...row.querySelectorAll('.unit')];
    const animate=ghost.isConnected && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=animate?units.map(el=>el.getBoundingClientRect().left):[];
    ghost.dataset.position=position;
    row.insertBefore(ghost,units[position]||null);
    if(animate)units.forEach((el,i)=>{
      const dx=before[i]-el.offsetLeft-row.getBoundingClientRect().left;
      if(Math.abs(dx)>1)el.animate([{translate:dx+'px 0'},{translate:'0px 0'}],{duration:120,easing:'ease-out'});
    });
  }
  // Keep the scroll container alive across actions, including a bot turn.
  // Remember a physical card (two copies can share a name) or the right edge.
  let handAnchor=null,handWidth=0,handMarkup='';
  function rememberHand(bar){
    const max=bar.scrollWidth-bar.clientWidth;
    // A choice or landscape layout can temporarily fit the entire hand.
    if(max<=0 || bar.clientWidth!==handWidth)return;
    const x=Math.min(max,Math.max(0,bar.scrollLeft));
    const list=Array.from(bar.querySelectorAll('.hand-card'));
    const index=list.findIndex(c=>c.offsetLeft+c.offsetWidth/2>=x);
    const card=list[index];
    if(card)handAnchor={right:max-x<=1,id:card.dataset.id,index,offset:(card.offsetLeft-x)/card.offsetWidth};
  }
  function restoreHand(bar){
    handWidth=bar.clientWidth;
    const max=bar.scrollWidth-handWidth;
    if(!handAnchor || max<=0)return;
    const {right,id,index,offset}=handAnchor;
    const list=Array.from(bar.querySelectorAll('.hand-card'));
    const card=list.find(c=>c.dataset.id===id)||list[Math.min(index,list.length-1)];
    if(card)bar.scrollLeft=right?max:card.offsetLeft-card.offsetWidth*offset;
  }
  window.addEventListener('resize',()=>{
    const bar=$('#hand');
    if(bar)restoreHand(bar);
  });
  function updateHand(p){
    const bar=$('#hand'),markup=hand(p);
    if(handMarkup===markup)return;
    rememberHand(bar);
    bar.style.setProperty('--count',Math.max(p.hand.length,1));
    bar.innerHTML=markup;
    handMarkup=markup;
    if(!p.hand.length&&!g.offers.length)handAnchor=null;
    restoreHand(bar);
  }
  function hand(p) {
    return p.hand.map((c,i)=>{
      const ready=moves.some(a=>a.type==='play' && a.id===c.id);
      const combo=ready&&R.comboActive(p,cards[c.key]);
      const price=R.cost(p,c),face=seasonId==='kc'?koboldFace(cards[c.key],c):cards[c.key];
      return `<button class="hand-card ${ready?'playable':''} ${combo?'combo-ready':''} ${selected?.id===c.id?'armed':''}" data-action="play" data-key="${c.key}" data-id="${c.id}" data-look="${c.key}" data-price="${price}" style="--place:${i-(p.hand.length-1)/2}" aria-label="${face.name}, ${price} mana. ${combo?'Combo active. ':''}${originText(c.createdBy)}${escapeText(CWData.plain(cardRules(face,p)))}">${cardFace(c.key,price,false,p,null,c.createdBy,c)}</button>`;
    }).join('')||'<span class="empty-hand">Your hand is empty</span>';
  }
  function attackPrompt(options,over){
    if(over)return over.dataset.look?'Attack '+cards[over.dataset.look].name:'Attack enemy hero';
    if(options.some(m=>m.target===1))return 'Choose an enemy';
    return g.players[1].board.some(u=>u.guard&&!u.hidden)?'Attack a Taunt minion first':'Choose an enemy minion';
  }
  function instruction(){
    if(g.phase==='over') return 'Battle ended';
    if(g.active===1) return 'Opponent’s turn';
    if(selected?.type==='hit')return attackPrompt(selected.options);
    if(selected?.options.some(a=>a.target===0))return 'Choose any highlighted character';
    if(selected?.options.some(a=>g.players[0].board.some(u=>u.id===a.target)))return 'Choose a highlighted minion';
    if(selected) return selected.options.some(a=>a.target===1)?'Choose an enemy':'Choose an enemy minion';
    if(moves.length===1) return 'No moves left';
    if(heroReady())return 'Drag your hero to attack';
    if(moves.some(a=>a.type==='hit')) return 'Drag a glowing ally to attack';
    if(g.turn<=4) return moves.some(a=>a.type==='play')?'Drag a glowing card to play':'Use your hero power';
    return 'Your turn';
  }
  // Keep the table, unchanged minion rows and unchanged hero panels mounted.
  // An animation or a temporary edit to a row must never survive in the cache.
  const lastPaint=new WeakMap();
  function paintRow(name,html){
    const el=$('.battle-state .'+name);
    if(lastPaint.get(el)===html && !el.querySelector('.hit,.power-flash,.summoned,.float,.shield-burst,.placement,.struck,.cry-source,.thawing,[data-entity][style]'))return;
    el.outerHTML=html;
    lastPaint.set($('.battle-state .'+name),html);
  }
  function renderFrost(previous){
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    for(const slot of stage.querySelectorAll('[data-entity]')){
      const frozen=slot.classList.contains('frozen'),was=previous.has(slot.dataset.entity);
      if(slot.querySelector('.frost-shell') || (!frozen && !(was && motion)))continue;
      const face=slot.querySelector('.unit-frame,.portrait');
      face.insertAdjacentHTML('afterend',CWArt.frostShell);
      const shell=face.nextElementSibling;
      if(frozen && !was && motion)shell.classList.add('icing');
      if(!frozen){
        shell.classList.add('thawing');
        setTimeout(()=>shell.remove(),400);
      }
    }
  }
  function board(frame){
    const frozenBefore=new Set(Array.from(stage.querySelectorAll('.frozen[data-entity]'),el=>el.dataset.entity));
    peek.hidden=true;
    moves=!busy && g.active===0?R.legal(g):[];
    const [p,q]=frame?.players??g.players, canEnd=g.active===0 && g.phase==='play' && !busy;
    const n=frame?.history??g.history.length;
    const last=g.history.slice(Math.max(0,n-4),n).reverse();
    const latest=frame?null:previousCard;
    const hint=casting?.blocking?'Casting…':instruction();
    if(!$('#hand')){
      stage.innerHTML=`<section class="battle">
        <div class="battle-state">
          <div class="enemy"></div>
          <div class="field">${corners}
            <div class="sigil"><i></i><b></b></div>
            <div class="battle-rows">
              <div class="upper"></div><div class="divider"></div><div class="lower"></div>
            </div>
            <div class="side-log"></div>
            <div class="end-area"></div>
          </div>
          <div class="self"></div>
        </div>
        <div id="hand" class="hand"></div>
        <div class="last-action"></div>
      </section>`;
      handAnchor=null;handWidth=0;handMarkup='';
      const bar=$('#hand');
      bar.addEventListener('scroll',()=>rememberHand(bar),{passive:true});
    }
    $('.battle-state .cpu-card')?.remove();
    $('.field').classList.remove('cry-active','volley');
    paintRow('enemy',portraitRow(q));
    paintRow('upper',fieldRow(q));
    paintRow('lower',fieldRow(p));
    paintRow('self',portraitRow(p));
    $('.divider').innerHTML=`<span>${hint}</span>${selected?`<button class="cancel" data-action="cancel" title="Cancel">${icon('close')}</button>`:''}`;
    $('.side-log').innerHTML=`<button data-action="log" class="turn-count">Turn ${g.turn}</button>
      ${last.map((row,i)=>recentAction(row,i,n)).join('')}`;
    $('.end-area').innerHTML=`${R.turnLimit(g)?'<span class="turn-limit" role="timer" title="Nozdormu"></span>':''}<button data-action="end" class="end-turn ${canEnd && moves.length===1?'urge':''}" ${canEnd?'':'disabled'}>${canEnd?'End Turn':g.phase==='over'&&!frame?'Finished':'Waiting'}${canEnd?icon('next'):''}</button>
      ${canEnd && heroReady()?'<small>Hero ready</small>':canEnd && moves.some(a=>a.type==='hit')?'<small>Minions ready</small>':''}`;
    updateHand(p);
    $('.last-action').innerHTML=latest?`<span>${latest}</span>`:'';
    renderFrost(frozenBefore);
    if(selected?.position!==undefined)showPosition(placement(selected.key),selected.position);
    if(!frame)syncClock();
    $('#announce').textContent='Turn '+g.turn+'. '+hint+(latest?' · '+latest:'');
  }
  function shieldBurst(slot){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const burst=document.createElement('span');
    burst.className='shield-burst';
    burst.setAttribute('aria-hidden','true');
    burst.innerHTML=Array.from({length:10},(_,i)=>`<i style="--angle:${i*36+12}deg"></i>`).join('');
    slot.querySelector('.unit-frame').after(burst);
    setTimeout(()=>burst.remove(),520);
  }
  // Show the pulse on the original positions, including any minions that
  // have just died. Only then replace them with their Deathrattle summons.
  function battlecryPulse(cry){
    const field=$('.field');
    moves=[]; // The hand is updated immediately. Nothing is playable during the pulse.
    // Keep the original defenders in position until the pulse finishes.
    const actor=g.players[g.active],side=actor.id?'enemy':'self',row=actor.id?'upper':'lower';
    lastPaint.delete($('.'+side));
    const preview=document.createElement('template');
    preview.innerHTML=fieldRow(actor);
    const source=preview.content.querySelector('[data-entity="'+cry.id+'"]');
    if(source){
      const original=$('.'+row);
      source.classList.add('summoned','cry-source');
      original.insertBefore(source,original.children[cry.position]||null);
    }
    $('.'+side+' .mana').outerHTML=manaDisplay(actor);
    $(actor.id?'.enemy-cards':'.self .pile').outerHTML=cardCounts(actor);
    if(!actor.id)updateHand(actor);
    field.classList.add('cry-active');
    const end=$('.end-turn');end.disabled=true;
    const label='Battlecry'+(cry.n>1?' ×'+cry.n:'');
    const volley=cry.key==='cthun';
    if(volley)field.classList.add('volley');
    const hitsTotal=cry.results.reduce((n,r)=>n+(r.type==='shield'?1:r.amount),0);
    const targets=new Set(cry.results.map(r=>r.id)).size;
    const summary=volley?hitsTotal+' hits on '+targets+(targets===1?' target':' targets'):
      cry.count?'1 damage to '+cry.count+' other minion'+(cry.count===1?'':'s'):'No other minions';
    $('.divider').innerHTML=`<div class="cry-label" role="status">
      <div class="tile-wrap">${tile(cry.key)}</div><div><b>${label}</b><small>${summary}</small></div>
    </div>`;
    $('#announce').textContent=cards[cry.key].name+'. '+label+'. '+summary;
    const hits=new Map();
    for(const ev of cry.results){
      if(!['damage','shield'].includes(ev.type))continue;
      const slot=$('[data-entity="'+ev.id+'"]');
      if(!slot)continue;
      const count=hits.get(ev.id)||0;
      const tag=document.createElement('span');
      tag.className='pulse-damage'+(ev.type==='shield'?' pulse-shield':'');
      if(ev.type==='shield'){
        // These slots still show the board from before the Battlecry.
        slot.classList.remove('shielded');
        slot.querySelector('.divine-shield')?.remove();
        shieldBurst(slot);
      }
      tag.textContent=ev.type==='shield'?'0':String(-ev.amount);
      tag.style.setProperty('--step',count);
      slot.append(tag);slot.classList.add('struck');
      hits.set(ev.id,count+1);
    }
    return new Set(hits.keys());
  }
  function effects(skip=null,events=g.events) {
    const seen=new Set();
    for(const ev of events) {
      const el=$('[data-entity="'+ev.id+'"]');
      if(!el || skip?.has(ev.id)) continue;
      if(ev.type==='enter') el.classList.add('summoned');
      if(ev.type==='shield')shieldBurst(el);
      if(ev.type==='upgrade')$('.power[data-id="'+ev.id+'"] .power-medal').classList.add('power-flash');
      if(ev.type==='hp' || ev.type==='armor') {
        const tag=document.createElement('span');
        tag.className='float '+(ev.type==='armor'?'blue':ev.n<0?'negative':'positive')+(seen.has(ev.id)?' alt':'');
        tag.textContent=(ev.n>0?'+':'')+ev.n;
        el.append(tag);seen.add(ev.id);setTimeout(()=>tag.remove(),1000);
        if(ev.n<0){
          const impact=el.querySelector('.still-portrait')?el.querySelector(ev.type==='armor'?'.armor':'.health'):el;
          impact?.classList.add('hit');
        }
      }
    }
  }
  // Compute during the existing animation delay. The worker sees only the
  // public board and the bot's own cards. Never give it the network client.
  let planner=null,request=0;
  function stopPlanner(){
    clearTimeout(botTimer);
    request++;
    planner?.terminate();
    planner=null;
  }
  function preparePlanner(){
    if(planner||!globalThis.Worker)return;
    const run='\nself.onmessage=({data})=>self.postMessage({id:data.id,move:CWBot.choose(data.state,{ms:25})});';
    let url;
    try{
      url=URL.createObjectURL(new Blob(['"use strict";const CWSeasonOverride='+JSON.stringify(seasonId)+';\n',$('#cw-rules').textContent,run],{type:'text/javascript'}));
      const worker=new Worker(url);
      planner=worker;
      worker.onerror=()=>{
        worker.terminate();
        if(planner===worker)planner=null;
      };
    }catch{planner=null;}finally{if(url)URL.revokeObjectURL(url);}
  }
  function planBot(){
    clearTimeout(botTimer);
    const id=++request;
    if(link||modal.open||g?.phase!=='play'||g.active!==1||busy)return;
    const snapshot=g,turn=g.turn;
    let choice=null;
    if(planner){
      planner.onmessage=({data})=>{if(data.id===id&&id===request)choice=data.move;};
      try{planner.postMessage({id,state:CWBot.observe(g)});}
      catch{planner.terminate();planner=null;}
    }
    botTimer=setTimeout(()=>{
      if(id!==request||link||g!==snapshot||g.turn!==turn||g.phase!=='play'||g.active!==1||busy||modal.open)return;
      // Browsers that disallow blob workers still have a bounded offline bot.
      doMove(choice??CWBot.choose(g,{ms:8,nodes:80}),true);
    },fastMode()?230:1050);
  }
  function finishScreen(){
    const won=g.winner===0, tied=g.winner===-1;
    const rematchText=!link?'Play again':remote?.again?'Waiting…':remote?.invitedAgain?'Accept rematch':'Rematch';
    const heading=tied?'Draw':won?'Victory':'Defeat';
    const winner=g.players[tied?0:g.winner];
    const rivalHero=R.heroName(g.players[1]);
    openPanel('finish',heading,`<div class="victor" style="${setTheme(winner.heroClass)}">${playerPortrait(winner)}</div>
      <p>${remote?.conceded?'Your friend left the match.':remote?.left?'Your friend has left.':tied?'Both heroes fell.':won?'You defeated '+rivalHero+'.':rivalHero+' won this battle.'}</p>
      <div class="tally"><span>Turns <b>${g.turn}</b></span><span>Armor left <b>${g.players[0].armor}</b></span><span>Cards left <b>${g.players[0].deck.length}</b></span></div>
      ${remote?.left?'':`<button class="primary small" data-action="rematch" ${remote?.again?'disabled':''}>${icon('replay')}${rematchText}</button>`}
      ${CWFeedback.button}
      <div class="outcome-links">
        <button class="text-btn" data-action="log">${icon('log')}History</button>
        <button class="text-btn" data-action="menu">${icon('back')}Main menu</button>
      </div>`,'narrow outcome');
  }
  // A Choose One decision precedes the play. Discover and Tracking choices
  // follow a committed play, so cancelling can never reveal future draws.
  let pendingChoice=null;
  // The two illustrations belong to the choice, not to additional cards in a deck.
  const branchNames={
    rage:{attack:'Evolve Spines',armor:'Evolve Scales'},
    mire:{grow:"Yogg-Saron’s Magic",slime:"Y’Shaarj’s Strength"},
    ancient:{attack:'Uproot',guard:'Rooted'}
  };
  function branchCard(c,mode){
    const art='choice-'+c.key+'-'+mode;
    const name=branchNames[c.key]?.[mode]||c.name;
    const rules=cardRules(c,g.players[0],mode);
    const text=escapeText(CWData.plain(rules));
    const effect=ruleMarkup(rules,true);
    return `<button data-action="branch" data-key="${mode}" aria-label="${name}. ${text}">
      <span class="choice-face">
        <span class="choice-image">${tile(art)}</span>
        <strong class="${name.length>14?'long-title':''}">${name}</strong>
        <span class="choice-effect"><span>${effect}</span></span>
        <span class="choice-seal" aria-hidden="true"><i></i>${icon('moon')}<i></i></span>
      </span>
    </button>`;
  }
  function showChoices(kind,heading,content,caption=''){
    const branch=kind==='branch';
    showModal(kind,'choices',`
      <h2 id="modal-heading" class="choice-heading">${CWArt.choiceBanner}<span>${heading}</span></h2>
      ${caption?`<p class="choice-caption">${caption}</p>`:''}
      <div class="${branch?'branches':'offers'}">${content}</div>
      ${branch?'<button class="choice-cancel" data-action="close">Cancel</button>':''}`);
  }
  function chooseBranch(options,drop=null){
    const id=options[0].id;
    const c=cards[g.players[0].hand.find(card=>card.id===id).key];
    pendingChoice={id,options,drop};
    const modes=[...new Set(options.map(a=>a.mode))];
    showChoices('branch','Choose One',modes.map(mode=>branchCard(c,mode)).join(''));
  }
  function showOffer(){
    const offer=g.offers[0],tracking=offer.key==='tracking';
    const totem=offer.key==='hpShaman';
    const prompt={freeFromAmber:'Choose a minion to summon.',tortollanPrimalist:'Choose a spell to cast at random.',kazakus:'Build a potion. Choose the cost, then two ingredients.',eternalServitude:'Choose a minion to summon.',malfurionThePestilent:'Choose a power.',kalimosPrimalLord:'Choose an Invocation.',curiousGlimmerroot:'Which card started in the opposing deck?',deathstalkerRexxar:'Choose a Beast for your creation.'};
    const hint=offer.cards[0].adapt?'Choose an adaptation.':prompt[offer.key]|| (totem?'Summon one basic Totem.':offer.cards[0].power?'Choose your new hero power.':tracking?'Keep one card. The others are discarded.':'Choose a card to add to your hand.');
    const content=offer.cards.map(c=>`<button data-action="take" data-id="${c.id}" aria-label="Take ${cards[c.key].name}. ${escapeText(CWData.plain(cardRules(cards[c.key],g.players[0])))}">${cardFace(c.key)}</button>`).join('');
    showChoices('offer',offer.cards[0].adapt?'Adapt':prompt[offer.key]?cards[offer.key].name:totem?'Totemic Slam':tracking?'Tracking':'Discover',content,hint);
  }
  // Keep the text and target as they were when the spell was cast. A spell
  // can remove its own Spell Damage source, transform the target or end play.
  function spellCue(owner,spell,target,mode,source){
    const hidden=!spell || (owner.id===1 && spell.type==='Trap');
    const branch=!combined(owner)&&spell?.choiceRules?.[mode]?mode:undefined;
    return {
      side:owner.id,source,key:hidden?null:spell.key,
      rules:hidden?'Revealed when triggered.':cardRules(spell,owner,branch),
      target:target?.id,
      aim:!source && target && spellPoint($('[data-entity="'+target.id+'"]')),
      targetName:target && (target.key?cards[target.key].name:R.heroName(target))
    };
  }
  // Friends receive a public action log, never a replay of private draws.
  // Ignore incidental entries such as a discard, burn or triggered Secret.
  function roomSpells(old){
    const rows=g.history.slice(old.history.length),first=rows[0];
    if(!first)return [];
    const source=['yoggsaronHopesEnd','servantOfYoggSaron'].includes(first.key)?first.key:null;
    const mine=g.players[0].traps.filter(key=>!old.players[0].traps.includes(key));
    const steps=[];
    for(const row of source?rows.slice(1):[first]){
      const spell=cards[row.hidden && row.side===0?mine.shift():row.key];
      const secret=row.hidden || (spell?.type==='Trap' && row.msg===spell.name);
      if(!secret && (spell?.type!=='Spell' || !row.msg.startsWith(spell.name)))continue;
      const hit=row.results.find(r=>isImpact(r)||r.type==='heal'||r.type==='transform');
      const target=spell?.target && hit && (hit.key?hit:old.players[hit.id]);
      steps.push(spellCue(old.players[row.side],spell,target,row.branch,source));
    }
    return steps;
  }
  function spellPoint(node){
    if(!node)return null;
    const r=node.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2,r:Math.min(r.width,r.height)/2};
  }
  function traceSpell(step,ms){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const source=step.source && g.events.find(e=>e.type==='battlecry' && e.key===step.source);
    const entity=id=>$('[data-entity="'+id+'"]');
    const from=spellPoint(entity(source?.id))||spellPoint(entity(step.side));
    const to=step.aim||spellPoint(entity(step.target))||spellPoint($('.field'));
    if(!from||!to)return;
    const arc=document.createElementNS('http://www.w3.org/2000/svg','svg');
    arc.setAttribute('class','spell-trace');
    arc.setAttribute('aria-hidden','true');
    arc.style.setProperty('--flight',ms+'ms');
    const x=(from.x+to.x)/2+(to.y-from.y)*.19;
    const y=(from.y+to.y)/2-(to.x-from.x)*.19;
    const path=`M${from.x} ${from.y} Q${x} ${y} ${to.x} ${to.y}`;
    arc.innerHTML=`<path pathLength="1" d="${path}"/><path class="spark" pathLength="1" d="${path}"/>
      <circle cx="${to.x}" cy="${to.y}" r="${Math.min(40,to.r)}"/>`;
    stage.append(arc);
    return arc;
  }
  let casting=null;
  function clearCasts(){
    if(!casting)return;
    clearTimeout(casting.timer);
    casting.panel.remove();
    casting.trace?.remove();
    casting.target?.classList.remove('spell-target');
    casting=null;
  }
  function finishCasts(){
    const run=casting;
    clearCasts();
    if(run?.blocking && run.game===g)afterMove(null,[]);
  }
  function showSpells(steps){
    const first=steps[0],chain=!!first.source;
    const panel=document.createElement('aside');
    panel.className='spell-cast'+(chain?' chain':'')+(first.side?' foe':' ally');
    panel.innerHTML='<div role="status" aria-atomic="true"></div>'+
      (steps.length>1?'<button data-action="skip-casts" aria-label="Skip spell animations">Skip'+(link?'':' '+icon('speed'))+'</button>':'');
    // Only staged impacts need to own the board. A hand spell or a room
    // snapshot already contains its result, including any pending choice.
    const run=casting={game:g,panel,blocking:!!first.frame||g.phase==='over',timer:0};
    const ms=chain?(fastMode()?750:1150):(fastMode()?550:950);
    if(run.blocking){
      busy=true;selected=null;
      board(first.frame);
      effects(null,first.frame?g.events.slice(0,first.frame.event):g.events);
    }else afterMove();
    const choosing=modalKind==='offer';
    (choosing?modal:document.body).append(panel);
    function show(i){
      if(casting!==run || g!==run.game)return;
      if(i===steps.length)return finishCasts();
      const step=steps[i],spell=cards[step.key];
      if(!steps[i+1] && g.phase==='play')panel.querySelector('button')?.remove();
      const source=step.source?cards[step.source].name.split(',')[0]:'';
      const count=chain?`<span class="cast-count">${i+1} / ${steps.length}</span>`:'';
      panel.style.setProperty('--cast-ms',ms+'ms');
      panel.setAttribute('aria-label',CWData.plain(step.rules));
      panel.firstElementChild.innerHTML=`<div class="cast-note">
        <span class="cast-art" aria-hidden="true">${spell?tile(spell.key):icon('trap')}</span>
        <div class="cast-copy">
          <div class="cast-source">${source||(step.side?'Opponent':'You')} ${count}</div>
          <strong>${spell?spell.name:'Secret'}</strong>
          ${step.targetName?`<div class="cast-target">${icon('next')}${step.targetName}</div>`:''}
        </div>
      </div>`;
      const impact=Math.round(ms*.36);
      run.target=$('[data-entity="'+step.target+'"]');
      run.target?.classList.add('spell-target');
      if(!choosing)run.trace=traceSpell(step,impact);
      const next=()=>{
        run.target?.classList.remove('spell-target');
        run.trace?.remove();
        show(i+1);
      };
      if(!step.frame){
        run.timer=setTimeout(next,ms);
        return;
      }
      // Show the cast first, then its actual impacts. Only the final action
      // state is playable. Skipping never resolves or samples spells twice.
      run.timer=setTimeout(()=>{
        if(casting!==run || g!==run.game)return;
        const frame=steps[i+1]?.frame;
        const events=g.events.slice(step.frame.event,frame?.event);
        if(!frame && g.phase==='play'){
          // The last effect has landed. Expiring the notice must not
          // redraw the board or disturb a selection made in the meantime.
          run.blocking=false;
          afterMove(null,events);
        }else{
          board(frame);
          effects(null,events);
        }
        run.timer=setTimeout(next,ms-impact);
      },impact);
    }
    show(0);
  }
  function afterMove(skip=null,events=g.events){
    busy=false;selected=null;board();effects(skip,events);
    if(modalKind==='feedback')return;
    if(g.phase==='over')finishScreen();
    else if(g.active===0 && g.offers.length)showOffer();
    else planBot();
  }
  function showRivalPlay(face){
    const popup=document.createElement('div');popup.className='cpu-card';
    popup.innerHTML=face;$('.battle-state').append(popup);
  }
  function doMove(a,fromBot=false){
    if(busy || modal.open || g?.phase!=='play') return;
    const legal=R.legal(g);
    if(!a || !legal.some(m=>m.id===a.id && m.type===a.type && m.target===a.target && m.mode===a.mode) ||
       (a.position!==undefined&&!R.positions(g,a).includes(a.position))){
      // Only a local bot can fall back to ending the turn or taking a required offer.
      if(fromBot!==true||link||g.active!==1||!legal.length)return;
      a=legal.find(m=>m.type==='end')??legal[0];
    }
    peek.hidden=true;
    clearCasts();
    const actor=g.active,fast=fastMode();
    busy=true;
    const run=()=>{
      if(link){
        if(!roomSend({type:'move',move:a,v:remote.v}))busy=false;
        return;
      }
      const before=g.history.length;
      const played=a.type==='play'?g.players[actor].hand.find(c=>c.id===a.id):null;
      const rivalFace=actor===1&&played&&!fast&&!['Spell','Trap'].includes(cards[played.key].type)?
        cardFace(played.key,cards[played.key].cost,false,g.players[1],null,played.createdBy):null;
      const spells=[];
      const record=(spell,target,mode,source)=>{
        const step=spellCue(g.players[actor],spell,target,mode,source);
        if(source)step.frame={players:structuredClone(g.players),event:g.events.length,history:g.history.length};
        spells.push(step);
      };
      if(!R.act(g,a,record)){busy=false;return;}
      soundFX(a.type);
      if(g.history.length>before)previousCard=actionCaption(before);
      else if(a.type==='end')previousCard=null;
      if(spells.length)return showSpells(spells);
      const cry=g.events.find(ev=>ev.type==='battlecry' && ['ghoul','cthun'].includes(ev.key));
      if(cry){
        const flashed=battlecryPulse(cry);
        setTimeout(()=>afterMove(flashed),(fast?730:1190)+(cry.n-1)*180);
        return;
      }
      afterMove();
      if(rivalFace&&g.phase!=='over')showRivalPlay(rivalFace);
    };
    if(a.type==='hit' && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const source=$('[data-entity="'+a.id+'"]'), to=$('[data-entity="'+a.target+'"]');
      // Move only the attack badge for static portraits.
      const el=source?.querySelector('.still-portrait ~ .hero-atk')||source;
      if(el && to && el.animate) {
        const n=el.getBoundingClientRect(),m=to.getBoundingClientRect();
        source.style.zIndex='15';
        el.animate([{transform:'translate(0,0)'},{transform:'translate('+(m.left-n.left)*.8+'px,'+(m.top-n.top)*.8+'px) scale(1.09)'},{transform:'translate(0,0)'}],{duration:fast?125:230,easing:'ease-in-out'});
        const current=g;
        setTimeout(()=>{if(g===current)run();},fast?112:215);return;
      }
    }
    run();
  }
  function prepare(type,id){
    clearCasts();
    const p=g.players[0], q=g.players[1], card=p.hand.find(c=>c.id===id);
    if(selected?.type===type && selected.id===id){selected=null;board();return;}
    const options=moves.filter(m=>m.type===type && m.id===id);
    if(!options.length){
      if(card) return showNotice(R.blocked(p,q,card));
      if(type==='power') return showNotice(p.powerUsed?'Power already used.':p.mana<R.powerCost(p)?'You need '+R.powerCost(p)+' mana.':'Your field is full.');
      if(type==='hit' && id===0)return showNotice(R.heroBlocked(p,q));
      return showNotice('This minion must wait until your next turn.');
    }
    if(options[0].mode)return chooseBranch(options);
    if(options[0].target===undefined) return doMove(options[0]);
    selected={type,id,options};board();
  }
  function target(id){
    const move=selected?.options.find(m=>m.target===id);
    if(move) doMove(move);
    else if(selected?.type==='hit')showNotice(attackPrompt(selected.options));
    else showNotice(selected?'Choose a highlighted target.':'Choose an attacker or a card first.');
  }
  function activate(key){
    picked=key;
    const hero=decks[picked].heroClass;
    poolHero=hero;
    lastDeck[hero]=picked;
    updatePortraitButton();
    for(const el of stage.querySelectorAll('.hero-choice,.variant')){
      const h=el.dataset.hero;
      const on=h?h===hero:el.dataset.deck===picked;
      el.classList.toggle('chosen',on);
      const button=el.querySelector('[data-action=pick]');
      button.setAttribute('aria-pressed',String(on));
      if(!h)continue;
      const deck=lastDeck[h];
      el.querySelector('.tagline').textContent=byHero[h].length===1||on?decks[deck].tab:byHero[h].length+' decks';
      el.querySelector('.inspect').setAttribute('aria-label','View '+deckHistory[deck].name+' cards');
      button.setAttribute('aria-expanded',String(on));
      $('#'+h+'-lists').toggleAttribute('inert',!on);
    }
  }
  function showPreview(button) {
    if(modal.open || busy || selected || drag?.live || compact() || !button) return;
    if(button.dataset.record!==undefined){
      peek.innerHTML=historyEntry(g.history[button.dataset.record],3);
    }else if(button.dataset.look) {
      const key=button.dataset.look;
      const {owner,unit,createdBy,instance}=inspection(button);
      const note=battleNote(cards[key],owner,unit);
      peek.innerHTML=cardFace(key,button.dataset.price??cards[key].cost,false,owner,unit,createdBy,instance)+auraNote(owner,unit)+
        (note?`<span class="hint">${note}</span>`:'');
    } else if(button.dataset.hint) {
      peek.innerHTML='<span class="hint">'+button.dataset.hint+'</span>';
    } else return;
    peek.hidden=false;
    const rect=button.getBoundingClientRect(),width=peek.offsetWidth,height=peek.offsetHeight;
    let x=rect.right+15,y=rect.top+(rect.height-height)/2;
    if(button.classList.contains('hand-card')){
      x=rect.left+(rect.width-width)/2;
      y=rect.top-height-8;
    } else if(x+width>innerWidth-5) x=rect.left-width-15;
    peek.style.left=Math.max(7,Math.min(innerWidth-width-7,x))+'px';
    peek.style.top=Math.max(7,Math.min(innerHeight-height-7,y))+'px';
  }
  function download(){
    // Let the browser stream the portable version straight to disk.
    const link=document.createElement('a');
    link.download='CWMeta.html';link.href='./CWMeta.html';
    link.click();
  }
  function leave() {
    if(g.phase==='over'){exitRoom();return;}
    openPanel('leave','Leave Battle?',`<p>${link?'Leaving concedes this match to your friend.':'This game will end and your hand will be lost.'}</p>
      <button class="primary small" data-action="close">Keep playing</button>
      <button class="text-btn" data-action="menu">Leave battle</button>`,'narrow');
  }
  function route(b){
    const {action,key,left}=b.dataset, id=Number(b.dataset.id);
    if(action==='speed' && link)return;
    if(action==='skip-casts')return finishCasts();
    if(action==='feedback' && casting?.blocking)finishCasts();
    if(busy && !['sound','full','speed','feedback'].includes(action) &&
       !(action==='close'&&modalKind==='feedback'))return;
    peek.hidden=true;
    if(action!=='sound') soundFX('click');
    if(link&&!link.ready && ['play','hero','power','confirm','swap','rematch','take','branch','end'].includes(action))
      return showNotice('Reconnecting…');
    switch(action){
      case 'seasons':chooseSeason();break;
      case 'select-season':selectSeason(key);break;
      case 'pick': activate(b.classList.contains('hero-card')?lastDeck[key]:key);break;
      case 'list': showList(b.classList.contains('inspect')?lastDeck[key]:key,left==='1',b.dataset.restore==='yes');break;
      case 'next-card':flipCard(1);break;
      case 'previous-card':flipCard(-1);break;
      case 'archive': showArchive(key||picked);break;
      case 'pool':showPool(key||'catalog');break;
      case 'choose': dismiss();activate(key);break;
      case 'portraits':choosePortrait();break;
      case 'portrait-class':
        choosePortrait(key);
        modal.querySelector('[data-action=portrait-class][aria-pressed=true]').focus({preventScroll:true});
        break;
      case 'set-portrait':selectPortrait(key,b.dataset.skin);break;
      case 'rivals': chooseRival();break;
      case 'set-rival': rival=key;dismiss();renderMenu();break;
      case 'detail':
        if(b.matches('.gear,.traps button'))inspectCard(b);
        else detail(key,b.dataset.return,left,b.dataset.parent,b.closest('.record')?null:g?.players[b.closest('.enemy,.upper')?1:0]);
        break;
      case 'friend':startRoom();break;
      case 'join':startRoom(CWOnline.invite());break;
      case 'copy-link':copyInvite(b);break;
      case 'cancel-invite':CWOnline.clear();renderMenu();break;
      case 'start':begin();break;
      case 'swap':toggleSwap(b,id);break;
      case 'confirm':
        if(link){roomSend({type:'swap',ids:[...discards]});break;}
        R.exchange(g,[[...discards],CWBot.opening(g.players[1])]);
        document.body.className='playing';afterMove();break;
      case 'log':logView(b.dataset.record);break;
      case 'leave':leave();break;
      case 'menu':exitRoom();break;
      case 'rematch':{
        if(link){roomSend({type:'rematch'});break;}
        dismiss();begin();break;
      }
      case 'branch':{
        const {id,options,drop}=pendingChoice;
        const chosen=options.filter(a=>a.mode===key);
        dismiss();
        const aimed=chosen.find(a=>a.target===drop?.target)||chosen.find(a=>a.target===undefined);
        if(aimed)doMove(drop?.position===undefined?aimed:{...aimed,position:drop.position});
        else{
          const position=drop?.position;
          selected={type:'play',id,key:g.players[0].hand.find(c=>c.id===id).key,position,
            options:position===undefined?chosen:chosen.map(a=>({...a,position}))};
          board();
        }
        break;
      }
      case 'take':dismiss();doMove({type:'take',id});break;
      case 'ritual':detail('cthun',null,null,null,g.players[id]);break;
      case 'remaining':showList(picked,true);break;
      case 'enemy-deck':showNotice('Opponent · '+cardTotals(g.players[1]));break;
      case 'hidden':showNotice('A Secret. It will reveal itself when triggered.');break;
      case 'close':closePanel();break;
      case 'help':help();break;
      case 'feedback':feedback();break;
      case 'sound':sound=!sound;soundFX('click');topbar();break;
      case 'speed':soloFast=!soloFast;topbar();planBot();break;
      case 'full':
        (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
          .catch(()=>showNotice('Full screen is unavailable here.'));break;
      case 'download':download();break;
      default:{
        if(g?.phase!=='play') return;
        if(action==='power' && (id===1||g.players[0].dk==='valeeraTheHollow')){
          const owner=g.players[id],ability=R.power(owner);
          return showNotice(ability.name+' · '+powerStatus(owner).detail+' · '+ability.text);
        }
        if(g.active!==0){
          if(compact() && (action==='unit'||action==='play'))return inspectCard(b);
          return showNotice('Wait for your turn.');
        }
        if(action==='cancel') {selected=null;board();}
        if(action==='end') doMove({type:'end'});
        if(action==='play'){
          const instance=g.players[0].hand.find(c=>c.id===id);
          const options=moves.filter(m=>m.id===id && m.type==='play');
          if(compact() && !b.dataset.confirm && !options[0]?.mode){
            openPanel('tap',cards[key].name,`<div class="detail">${cardFace(key,R.cost(g.players[0],instance),false,g.players[0],null,instance.createdBy,instance)}</div>
            ${options.length?`<button class="primary small" data-action="play" data-confirm="yes" data-id="${id}" data-key="${key}">${options[0].target===undefined?'Play card':'Choose target'}</button>`:`<p>${R.blocked(g.players[0],g.players[1],instance)}</p>`}`,'narrow');
          } else {
            if(modal.open) dismiss();
            prepare('play',id);
          }
        }
        if(action==='power')prepare('power');
        if(action==='hero'){
          if(id===1 || selected?.options.some(m=>m.target===id)) target(id);
          else prepare('hit',id);
        }
        if(action==='unit'){
          if(selected?.options.some(a=>a.target===id)) target(id);
          else if(!selected && compact() && b.closest('.lower') && !b.matches('.ready'))inspectCard(b);
          else if(g.players[0].board.some(u=>u.id===id)) prepare('hit',id);
          else if(!selected && compact()) inspectCard(b);
          else target(id);
        }
      }
    }
  }
  // Use one gesture for mouse, touch and pen. The same legal move is used by
  // dragging, click targeting and the bot. A preview never changes match state.
  let drag=null, ignoreClick=false;
  const pointTarget=(x,y)=>document.elementFromPoint(x,y);
  function armDrag(e){
    if(!e.isPrimary || e.button!==0) return;
    ignoreClick=false;
    if(drag || busy || modal.open || g?.phase!=='play' || g.active!==0 || (link&&!link.ready)) return;
    const source=e.target.closest('.hand-card,.lower .unit,.self .hero,.self .power');
    if(!source) return;
    const type=source.matches('.unit,.hero')?'hit':source.dataset.action;
    const id=type==='power'?undefined:Number(source.dataset.id);
    const options=moves.filter(m=>m.type===type && m.id===id);
    const origin=source.getBoundingClientRect();
    drag={source,type,options,match:g,pointer:e.pointerId,x:e.clientX,y:e.clientY,
      fromX:origin.left+origin.width/2,fromY:origin.top+origin.height/2,
      aimed:options.some(a=>a.target!==undefined),live:false};
    source.setPointerCapture(e.pointerId);
  }
  function startDrag(d){
    clearCasts();
    d.live=true;
    ignoreClick=true;
    if(selected){
      for(const row of stage.querySelectorAll('.row,.fighter'))lastPaint.delete(row);
      handMarkup='';
    }
    selected=null;
    clearTimeout(previewTimer);hovering=null;peek.hidden=true;
    $('#notice').classList.remove('on');
    document.body.classList.add('carrying');
    stage.querySelectorAll('.armed,.target').forEach(el=>el.classList.remove('armed','target'));
    d.source.classList.add('drag-origin');
    d.field=$('.field');
    d.prompt=$('.divider span');
    $('.cancel')?.remove();
    $('.placement')?.remove();
    d.overlay=document.createElement('div');
    d.overlay.className='drag-layer';
    d.overlay.setAttribute('aria-hidden','true');
    document.body.append(d.overlay);
    if(!d.options.length){
      d.prompt.textContent=d.type==='play'?R.blocked(g.players[0],g.players[1],g.players[0].hand.find(c=>c.id===Number(d.source.dataset.id))):
        d.source.matches('.hero')?R.heroBlocked(...g.players):'This ally is resting.';
      return;
    }
    if(d.type==='play'){
      const key=d.source.dataset.key;
      d.overlay.innerHTML=`<div class="flying-card">${cardFace(key,Number(d.source.dataset.price),false,g.players[0],null,inspection(d.source).createdBy,inspection(d.source).instance)}</div>`;
    }
    if(d.source.matches('.hero')){
      const p=g.players[0];
      const marker=p.heroClass==='warrior' && p.gear?tile(p.gear.key):playerPortrait(p);
      d.overlay.innerHTML=`<div class="flying-hero">${marker}<span class="hero-atk">${number(R.heroAttack(p))}</span></div>`;
    }
    if(R.positions(g,d.options[0]).length){
      // Measure the stable row once. Making room for a ghost must not move
      // the boundaries used to choose a gap under a stationary pointer.
      d.centers=[...document.querySelectorAll('.lower .unit')].map(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left+rect.width/2;
      });
      d.ghost=placement(d.source.dataset.key);
    }
    if(d.aimed){
      d.saplings=d.options.find(a=>a.mode==='saplings');
      for(const m of d.options) if(m.target!==undefined)$('[data-entity="'+m.target+'"]').classList.add('target');
      d.prompt.textContent=d.type==='hit'?attackPrompt(d.options):
        d.ghost?'Choose a spot or a target':d.saplings?'Target for damage · Empty space for Saplings':
        d.options.some(m=>m.target===0)?'Drop on any highlighted character':
        d.options.some(m=>m.target===1)?'Drop on an enemy':'Drop on a highlighted minion';
    }else{
      d.field.classList.add('drop-zone');
      d.equip=d.type==='play' && cards[d.source.dataset.key].type==='Weapon';
      if(d.equip) $('.self .hero').classList.add('target');
      const portal=d.type==='play' && cards[d.source.dataset.key].portalCost;
      const full=g.players[0].board.length>=R.LIMIT;
      d.prompt.textContent=portal && full?'Row full · No summon':portal?'Summons on the right':d.equip?'Drop to equip your hero':
        d.ghost?'Choose a spot in your row':'Drop on the field';
    }
    d.face=d.overlay.querySelector('.flying-card');
    d.hero=d.overlay.querySelector('.flying-hero');
    if(d.face){
      d.rx=d.face.offsetWidth/2+12;
      d.ry=d.face.offsetHeight/2+12;
    }
    if(d.aimed)startGuide(d);
  }
  // Only the arc changes while aiming. Keep it off the board's layout tree
  // and avoid a viewport-sized SVG blur and clip mask on every mouse move.
  function startGuide(d){
    const canvas=document.createElement('canvas');
    canvas.className='aim-guide';
    const scale=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.ceil(innerWidth*scale);
    canvas.height=Math.ceil(innerHeight*scale);
    d.overlay.append(canvas);
    d.pen=canvas.getContext('2d');
    if(!d.pen)return;
    d.pen.scale(scale,scale);
    d.pen.lineCap='round';
  }
  function drawGuide(d,x,y,legal){
    const c=d.pen;
    if(d.dirty)c.clearRect(...d.dirty);
    const cy=(d.fromY+y)/2-36;
    // A quadratic curve stays within the bounds of its control points.
    const top=Math.min(y,d.fromY,cy);
    d.dirty=[Math.min(x,d.fromX)-18,top-18,Math.abs(x-d.fromX)+36,Math.max(d.fromY,y)-top+36];
    const color=legal?'#8cffd7':'#ffdd82';
    c.beginPath();
    c.moveTo(d.fromX,d.fromY);
    c.quadraticCurveTo((d.fromX+x)/2,cy,x,y);
    c.setLineDash([6,9]);
    c.lineWidth=5;c.strokeStyle='#0007';c.stroke();
    c.lineWidth=3;c.strokeStyle=color;c.stroke();
    c.setLineDash([]);
    c.beginPath();c.arc(x,y,13,0,Math.PI*2);
    c.fillStyle='#fff0aa22';c.fill();c.stroke();
    const r=d.hintRect;
    c.clearRect(r.left,r.top,r.width,r.height);
  }
  function dropAt(d,x,y){
    if(!d.options.length) return;
    const el=pointTarget(x,y);
    const position=d.centers?.filter(cx=>cx<=x).length;
    if(d.aimed){
      const entity=el?.closest('[data-entity]');
      if(entity){
        const target=d.options.find(m=>m.target===Number(entity.dataset.entity));
        if(target)return d.ghost && el.closest('.lower')?{...target,position}:target;
      }
      if(el?.closest('.lower')){
        if(d.saplings && !entity)return d.saplings;
        if(d.ghost)return {position,needsTarget:true};
        if(!entity)return d.options.find(a=>a.mode&&a.target===undefined);
      }
    }else if(d.equip && el?.closest('.self .hero'))return d.options[0];
    else if(el && d.field.contains(el) && !el.closest('.end-area,.side-log')){
      return d.ghost?{...d.options[0],position}:d.options[0];
    }
  }
  function previewDrop(d,pick){
    if(!d.ghost)return;
    const show=pick?.position!==undefined && pick.target===undefined;
    const gap=show?pick.position:null;
    if(d.gap===gap)return;
    d.gap=gap;
    d.overlay.classList.toggle('placing',show);
    if(!show){d.ghost.remove();return;}
    if(!d.aimed)return showPosition(d.ghost,pick.position);
    // Keep Battlecry targets still until the player commits to a gap.
    const row=$('.lower'),rect=row.getBoundingClientRect(),at=pick.position;
    const left=d.centers[at-1]??rect.left,right=d.centers[at]??rect.right;
    d.ghost.classList.add('gap-guide');
    d.ghost.style.left=(left+right)/2-rect.left+'px';
    row.append(d.ghost);
  }
  function dragMove(e){
    const d=drag;
    if(!d || d.pointer!==e.pointerId) return;
    // A power without a target stays a button even when the finger moves.
    if(d.type==='power' && !d.aimed)return;
    const x=e.clientX,y=e.clientY;
    if(!d.live){
      const dx=x-d.x,dy=y-d.y;
      if(Math.hypot(dx,dy)<(e.pointerType==='touch'?10:6)) return;
      // Handle a horizontal swipe ourselves so native panning cannot cancel a
      // diagonal drag from one end of the hand to the opposite end of the row.
      if(e.pointerType==='touch' && d.type==='play' && (d.scrolling || Math.abs(dx)>Math.abs(dy)*1.7)){
        if(!d.scrolling){
          d.scrolling=true;d.startScroll=$('#hand').scrollLeft;ignoreClick=true;
        }
        $('#hand').scrollLeft=d.startScroll-dx;
        return;
      }
      startDrag(d);
    }
    if(e.cancelable) e.preventDefault();
    if(!d.options.length) return;
    // A high-polling mouse can send several events before the next paint.
    // Release still uses its own exact coordinates synchronously in endDrag.
    d.clientX=x;d.clientY=y;
    if(d.frame==null)d.frame=requestAnimationFrame(()=>{
      d.frame=null;
      if(drag===d)paintDrag(d,d.clientX,d.clientY,e.pointerType==='touch');
    });
  }
  function paintDrag(d,x,y,touch){
    const pick=dropAt(d,x,y);
    d.overlay.classList.toggle('legal-drop',!!pick);
    d.field.classList.toggle('drop-ready',!!pick && !d.aimed);
    previewDrop(d,pick);
    const over=pick?.target!==undefined?$('[data-entity="'+pick.target+'"]'):null;
    if(over!==d.over){
      d.over?.classList.remove('under-pointer');
      d.over=over;
      d.over?.classList.add('under-pointer');
      if(d.type==='hit')d.prompt.textContent=attackPrompt(d.options,over);
      else if(d.aimed){
        d.aimHint??=d.prompt.textContent;
        const name=over?.dataset.look;
        const ally=over?.closest('.lower,.self');
        d.prompt.textContent=!over?d.aimHint:name?(ally?'Your ':'Enemy ')+cards[name].name:ally?'Your hero':'Enemy hero';
      }
    }
    if(d.aimed && d.shownPrompt!==d.prompt.textContent){
      d.shownPrompt=d.prompt.textContent;
      d.hintRect=d.prompt.getBoundingClientRect();
    }
    const {face,rx,ry}=d;
    if(face) {
      const right=x<=innerWidth/2;
      let cx=x+(d.aimed?(right?1:-1)*(rx+42):0);
      let cy=y-(touch?36:0);
      if(over){
        // Keep the spell beside the aimed character without covering its name.
        const hint=d.hintRect;
        if(cy+ry>hint.top && cy-ry<hint.bottom){
          cx=right?Math.max(cx,hint.right+rx):Math.min(cx,hint.left-rx);
          if(cx<rx || cx>innerWidth-rx)cy=y>hint.top?hint.bottom+ry:hint.top-ry;
        }
      }
      cx=Math.max(rx,Math.min(innerWidth-rx,cx));
      cy=Math.max(ry,Math.min(innerHeight-ry,cy));
      face.style.translate=cx+'px '+cy+'px';
    }
    if(d.hero)d.hero.style.translate=x+'px '+y+'px';
    if(d.pen)drawGuide(d,x,y,!!pick);
  }
  function endDrag(e,drop=false){
    const d=drag;
    if(!d || (e?.pointerId!=null && e.pointerId!==d.pointer)) return;
    drag=null;
    if(d.frame!=null)cancelAnimationFrame(d.frame);
    if(d.source.hasPointerCapture(d.pointer)) d.source.releasePointerCapture(d.pointer);
    const released=drop && d.match===g && !busy && !modal.open && g?.active===0;
    if(!d.live){
      if(d.type==='power'){
        // Pointer capture sends the release here even outside the button.
        // Handle it once, including a long press with no subsequent click.
        ignoreClick=true;
        if(released && d.source.contains(pointTarget(e.clientX,e.clientY)))route(d.source);
      }
      return;
    }
    const pick=released?dropAt(d,e.clientX,e.clientY):null;
    document.body.classList.remove('carrying');
    d.ghost?.remove();
    d.overlay.remove();
    d.source.classList.remove('drag-origin');
    d.field.classList.remove('drop-zone','drop-ready');
    stage.querySelectorAll('.target,.under-pointer').forEach(el=>el.classList.remove('target','under-pointer'));
    if(g?.phase==='play') d.prompt.textContent=instruction();
    if(pick?.needsTarget && d.options[0]?.mode)chooseBranch(d.options,pick);
    else if(pick?.needsTarget){
      const position=pick.position;
      selected={type:'play',id:d.options[0].id,key:d.source.dataset.key,position,
        options:d.options.map(a=>({...a,position}))};
      board();
    }else if(pick?.mode && !d.saplings)chooseBranch(d.options,pick);
    else if(pick)doMove(pick);
    else if(drop && d.type==='hit' && d.options.length && pointTarget(e.clientX,e.clientY)?.closest('.enemy .hero,.upper .unit')){
      showNotice(attackPrompt(d.options));
    }
  }
  document.addEventListener('pointerdown',armDrag);
  document.addEventListener('pointermove',dragMove,{passive:false});
  document.addEventListener('pointerup',e=>{
    if(drag){
      if(e.pointerId!==drag.pointer)return;
      const moved=drag.live || drag.scrolling || drag.match!==g;
      endDrag(e,true);
      if(moved)return; // A drop or a sideways swipe can never tap a button.
    }
    // Mobile browsers can skip the next click after a drag. Route each in-game
    // tap once on release and suppress its synthetic click if one arrives.
    if(ignoreClick || e.pointerType!=='touch' || !e.isPrimary || !compact())return;
    const button=e.target.closest('button:enabled');
    if(!button || !button.contains(pointTarget(e.clientX,e.clientY)))return;
    // Submit before dismissing the keyboard can move the button under the finger.
    if(button.matches('.feedback-form [type=submit]')){
      ignoreClick=true;
      if(button.form.requestSubmit)button.form.requestSubmit(button);
      else button.click();
    }else if(g && button.dataset.action){
      ignoreClick=true;route(button);
    }
  });
  document.addEventListener('pointercancel',e=>endDrag(e));
  document.addEventListener('lostpointercapture',e=>endDrag(e));
  window.addEventListener('blur',()=>endDrag());
  window.addEventListener('resize',()=>endDrag());
  document.addEventListener('visibilitychange',()=>{if(document.hidden) endDrag();});
  document.addEventListener('click',e=>{
    if(ignoreClick && e.detail!==0){ignoreClick=false;e.preventDefault();return;}
    if(drag?.live) return;
    if(e.target.closest('.feedback-form'))return;
    const b=e.target.closest('button');
    if(b && !b.disabled) route(b);
    else if(e.target===modal && modalKind!=='finish') closePanel();
    else if(selected && !busy && !modal.open) { selected=null;board(); }
  });
  document.addEventListener('contextmenu',e=>{
    if(drag?.live || drag?.type==='power'){e.preventDefault();return;}
    if(modal.open && modalKind==='branch'){e.preventDefault();closePanel();return;}
    const el=e.target.closest('[data-look]');
    if(el && !busy && !modal.open) {e.preventDefault();inspectCard(el);}
  });
  document.addEventListener('pointermove',e=>{
    const button=e.target.closest('[data-look],[data-hint],[data-record]');
    if(!button || e.pointerType!=='mouse' || button===hovering) return;
    hovering=button;
    clearTimeout(previewTimer);
    previewTimer=setTimeout(()=>{if(button.isConnected && button.matches(':hover')) showPreview(button);},190);
  });
  document.addEventListener('pointerout',e=>{
    const button=e.target.closest('[data-look],[data-hint],[data-record]');
    if(button && !button.contains(e.relatedTarget)) {
      clearTimeout(previewTimer);hovering=null;peek.hidden=true;
    }
  });
  document.addEventListener('keydown',e=>{
    if(drag?.live || drag?.type==='power'){if(e.key==='Escape') endDrag();return;}
    if(modal.open && modal.classList.contains('choices') && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const items=[...modal.querySelectorAll('[data-action=branch],[data-action=take]')];
      const index=items.indexOf(document.activeElement);
      const step=e.key==='ArrowRight'?1:-1;
      const next=index<0?(step===1?0:items.length-1):(index+step+items.length)%items.length;
      items[next].focus();
      return;
    }
    if(modal.open && modalKind==='detail' && ['ArrowLeft','ArrowRight'].includes(e.key)) flipCard(e.key==='ArrowRight'?1:-1);
    if(!modal.open && casting && e.key==='Escape')return finishCasts();
    if(modal.open || busy) return;
    if(e.key==='Escape' && selected) {selected=null;board();}
    if(e.key==='Escape') peek.hidden=true;
  });
  document.addEventListener('fullscreenchange',topbar);
  modal.addEventListener('cancel',e=>{e.preventDefault();if(modalKind!=='finish') closePanel();});
  window.addEventListener('blur',()=>peek.hidden=true);
  window.addEventListener('resize',()=>peek.hidden=true);
  $('#sparks').innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${(i*47)%100}%;top:${(i*31)%96+4}%;opacity:.${2+i%7}"></i>`).join('');
  renderMenu();
  const query=new URLSearchParams(location.search);
  if(query.has('pool'))effectLists();
  const roomId=CWOnline.invite();
  // Older bookmarks for the retired Fatigue list open the remaining fatigue build.
  const requested=query.get('list');
  const list=Object.hasOwn(lastDeck,requested)?lastDeck[requested]:requested;
  if(roomId&&CWOnline.stored(roomId))startRoom(roomId);
  else if(!roomId&&query.has('feedback'))feedback();
  else if(!roomId&&[...heroes,'preview'].includes(query.get('portraits')))choosePortrait(query.get('portraits'));
  else if(!roomId&&Object.hasOwn(poolLists,query.get('pool'))){
    const k=query.get('pool');showPool(k);
    const key=gallery.filtered.find(n=>cards[n].id===query.get('card'));
    if(key)detail(key,k,'0');
  }else if(!roomId&&keys.includes(list)){
    const k=list;showArchive(k);
    const key=gallery.filtered.find(n=>cards[n].id===query.get('card'));
    if(key)detail(key,k,'0');
    else if(query.has('card')){
      for(const parent of gallery.filtered){
        const token=cards[parent].related?.find(n=>cards[n].id===query.get('card'));
        if(token){detail(token,k,'0',parent);break;}
      }
    }
  }
  if(location.protocol.startsWith('http') && query.has('download')) download();
})();
