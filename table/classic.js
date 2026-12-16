// Test-only entry point, inserted in a copy of the released client by build.mjs.
sound = false;
function loadTurn() {
  clearCasts();
  endDrag();
  if (modal.open) modal.close();
  g = startingTurn();
  busy = false;
  selected = previousCard = null;
  document.body.className = 'playing';
  stage.replaceChildren();
  board();
}
loadTurn();
window.lab = {
  state: () => g, reset: loadTurn, busy: () => busy,
  move: a => doMove(a),
  node(id) {
    const e = document.querySelector('[data-entity="'+id+'"],.hand-card[data-id="'+id+'"]');
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return {x:b.x+b.width/2, y:b.y+b.height/2, w:b.width, h:b.height};
  },
  input: (type,src,x,y) => {
    const e = {pointerId:314, button:0, pointerType:innerWidth<761?'touch':'mouse',
      target:src, clientX:x, clientY:y, isPrimary:true};
    if(type==='down') armDrag(e);
    if(type==='move') dragMove(e);
    if(type==='cancel') endDrag(e);
    if(type==='up') endDrag(e,true);
  }
};
// Count first use of the visible assets as part of startup, just as on felt.
const visible = [...new Set([...document.querySelectorAll('.tile,.portrait,.sky')].map(el=>
  getComputedStyle(el).backgroundImage.match(/url\("(data:image\/webp;base64,[^"]+)"\)/)?.[1]).filter(Boolean))];
Promise.all(visible.map(src=>{const img=new Image();img.src=src;return img.decode()}))
  .then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>parent.readyLab())))
  .catch(e=>parent.labError(String(e)));
