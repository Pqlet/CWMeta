// Some interface tests need an exact board after a seeded sequence, down
// to the order of summons, health and hand count. Keep their opponent fixed.
// All actions still go through the normal game validator. browser.cjs and
// bot-browser.cjs use the shipping bot and its real Worker.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const baseline=readFileSync(join(__dirname,'fixtures','bot-bbf8635.js'),'utf8');
module.exports=async function useReplayOpponent(page){
  await page.addScriptTag({content:`
    window.Worker=undefined;
    Object.assign(CWBot,(()=>{
      ${baseline}
      return CWBot;
    })());
  `});
};
