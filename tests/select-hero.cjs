// Choose through the same four hero options as a player. Pin only the hidden
// deck roll, so the existing fixtures still exercise each of the Warrior lists.
module.exports=async function selectHero(page,key){
  const hero=await page.evaluate(k=>CWData.decks[k].heroClass,key);
  await page.locator('[data-action=set-rival][data-key='+hero+']').click();
  await page.evaluate(k=>{
    const {decks}=CWData,options=Object.keys(decks).filter(x=>decks[x].heroClass===decks[k].heroClass);
    const original=Math.random;
    Math.random=()=>{
      Math.random=original;
      return (options.indexOf(k)+0.5)/options.length;
    };
  },key);
};
