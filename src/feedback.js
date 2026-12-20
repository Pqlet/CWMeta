// All match details are opt-in. The report never needs a seat key or the game state.
const CWFeedback=(()=>{
  const {icon}=CWArt;
  const key='cwmeta.feedback.draft';
  const button=`<button class="feedback-btn" data-action="feedback" aria-label="Feedback" aria-haspopup="dialog" title="Send feedback">${icon('feedback')}<span>Feedback</span></button>`;
  const prompts={
    bug:['What happened?','Describe what happened and what you expected.'],
    idea:['What would you change?','Describe the change and how it would help.'],
    other:['Your feedback','Write a note about the game.']
  };
  let memory=null, sending=false;
  function readDraft(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data&&typeof data.kind==='string'&&Object.hasOwn(prompts,data.kind)&&typeof data.message==='string'&&
         data.message.length<=1500&&/^[0-9a-f]{32}$/.test(data.id))return data;
    }catch{}
    return memory;
  }
  function save(draft){
    memory=draft;
    try{
      if(draft)localStorage.setItem(key,JSON.stringify(draft));
      else localStorage.removeItem(key);
      return true;
    }catch{return false;}
  }
  // A phone keyboard can shrink or pan the visible area without resizing the page.
  function fitFeedback(){
    const panel=document.querySelector('dialog.feedback-panel[open]');
    if(!panel)return;
    const viewport=window.visualViewport;
    const height=viewport?.height||innerHeight;
    panel.style.setProperty('--feedback-height',height+'px');
    panel.style.setProperty('--feedback-top',(viewport?.offsetTop||0)+'px');
    panel.classList.toggle('compact-feedback',height<560);
    panel.classList.toggle('short-feedback',height<250 && innerWidth>=480);
    const input=panel.querySelector('textarea:focus');
    if(input && height<320){
      const fields=input.parentElement;
      const bottom=input.offsetTop+input.offsetHeight+3;
      if(bottom>fields.scrollTop+fields.clientHeight)fields.scrollTop=bottom-fields.clientHeight;
    }
  }
  (window.visualViewport||window).addEventListener('resize',fitFeedback);
  window.visualViewport?.addEventListener('scroll',fitFeedback);
  function open(modal,openPanel,notice,current){
    if(sending)return notice('Sending feedback…');
    const saved=readDraft();
    let match=saved?.match??current;
    let id=saved?.id;
    openPanel('feedback','Feedback',`
      <form class="feedback-form">
        <div class="feedback-fields">
          <fieldset class="feedback-kinds">
            <legend class="sr">Feedback type</legend>
            <label><input type="radio" name="kind" value="bug" checked><span>Bug</span></label>
            <label><input type="radio" name="kind" value="idea"><span>Idea</span></label>
            <label><input type="radio" name="kind" value="other"><span>Other</span></label>
          </fieldset>
          <div class="feedback-caption">
            <label for="feedback-text"></label>
            <span class="feedback-count"></span>
          </div>
          <textarea id="feedback-text" name="message" rows="5" maxlength="1500" required aria-describedby="feedback-destination"></textarea>
          <label class="feedback-match"><input type="checkbox" name="attach"><span>Include match details<small></small></span></label>
          <p id="feedback-destination">${icon('lock')}Goes to the private CWMeta backlog.</p>
        </div>
        <p class="feedback-status" role="status"></p>
        <button type="submit" class="primary small" disabled>Send feedback</button>
      </form>`,'feedback-panel');
    fitFeedback();
    const form=modal.querySelector('form');
    const {message,kind,attach}=form.elements;
    const submit=form.querySelector('button');
    const status=form.querySelector('.feedback-status');
    const detail=form.querySelector('.feedback-match');
    kind.value=saved?.kind||'bug';
    message.value=saved?.message||'';
    attach.checked=saved?.attach===true;
    function refresh(){
      const [label,placeholder]=prompts[kind.value];
      form.querySelector('label[for=feedback-text]').textContent=label;
      message.placeholder=placeholder;
      form.querySelector('.feedback-count').textContent=message.value.length+' / 1500';
      submit.disabled=!message.value.trim();
      const {classes,decks}=CWData;
      detail.hidden=!match||!decks[match.deck]||!classes[match.opponent];
      if(!detail.hidden){
        const turn=match.phase==='swap'?'Opening hand':'Turn '+match.turn;
        const mode=match.mode==='friend'?'Friend':'Solo';
        const count=match.botActions?.length;
        const actions=count?' · '+count+' recent bot action'+(count===1?'':'s'):'';
        detail.querySelector('small').textContent=mode+' · '+turn+' · '+decks[match.deck].name+' vs. '+classes[match.opponent].hero+actions;
      }
    }
    function draft(){
      id??=CWOnline.feedbackId();
      return {id,kind:kind.value,message:message.value,match,attach:attach.checked&&!detail.hidden};
    }
    form.oninput=e=>{
      if(sending)return;
      id=null;
      status.textContent='';
      if(e.target===message&&!message.value)match=current;
      refresh();
      save(message.value?draft():null);
    };
    refresh();
    message.focus({preventScroll:true});
    form.onsubmit=async e=>{
      e.preventDefault();
      if(sending||!message.value.trim())return;
      const item=draft();
      const stored=save(item);
      sending=true;
      for(const field of form.elements)field.disabled=true;
      status.textContent='';
      submit.textContent='Sending…';
      const visible=()=>modal.open&&form.isConnected;
      try{
        const receipt=await CWOnline.feedback({id:item.id,kind:item.kind,message:item.message,
          context:item.attach?item.match:null});
        if(readDraft()?.id===item.id)save(null);
        const result='Added to the CWMeta backlog as #'+receipt+'.';
        if(!visible())return notice(result);
        openPanel('feedback','Feedback sent',`
          <div class="feedback-success">${icon('tick')}</div>
          <p>${result}</p>
          <button class="primary small" data-action="close">Done</button>`,'feedback-panel narrow');
        fitFeedback();
        modal.querySelector('.primary').focus();
      }catch(err){
        const reason=err.status===429?'Please wait a minute and try again.':
          err.status===400?'Check the message and try again.':
          err.status?'Server error ('+err.status+'). Try again later.':
          !navigator.onLine?'You’re offline. Reconnect and try again.':
          'Cannot reach the feedback server. Try switching between Wi-Fi and mobile data.';
        const warning='Not sent. '+(stored?'Draft saved on this device. ':'Draft kept in this tab. ')+reason;
        if(!visible())return notice(warning);
        status.textContent=warning;
        for(const field of form.elements)field.disabled=false;
        submit.textContent='Try again';
      }finally{sending=false;}
    };
  }
  return {button,open};
})();
