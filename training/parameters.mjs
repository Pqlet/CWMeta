// The starting point is the scoring function at c768078. Each dimension
// gives the size of one perturbation and a safe range for the search.
export const dimensions={
  face:    [.40,.35,2.60],
  control: [.22,.60,1.75],
  life:    [.27,.18,1.60],
  hand:    [.88,.65,4.80],
  finish:  [.46,.08,2.2],
  develop: [.18,.64,1.60],
  gear:    [.35,.35,2.0],
  vsArmor: [.25,.50,1.78]
};
const start={
  shtan:[.74,1.23,.85],soggoth:[.88,1.16,.77],
  cthun:[.96,1.13,.75],shaman:[1.13,1.08,.53],druid:[1.04,1.10,.57],hunter:[1.56,.89,.46]
};
export const keys=Object.keys(start);
export const fields=Object.keys(dimensions);
export function initial(){
  return Object.fromEntries(keys.map(k=>[k,Object.fromEntries(fields.map((f,i)=>[f,[...start[k],2.05,.72,1,1,1][i]]))]));
}
export function perturb(center,signs,size){
  const next={};
  for(const field of fields){
    const [scale,lo,hi]=dimensions[field];
    next[field]=+Math.max(lo,Math.min(hi,center[field]+size*scale*signs[field])).toFixed(5);
  }
  return next;
}
// Checkpoints are fixed before evaluating any of the validation games.
export function checkpoints(history){
  const late=history.slice(10);
  const average=Object.fromEntries(keys.map(k=>[k,Object.fromEntries(fields.map(f=>{
    const mean=late.reduce((s,item)=>s+item.weights[k][f],0)/late.length;
    return [f,+mean.toFixed(5)];
  }))]));
  return {average,final:history[19].weights,early:history[7].weights};
}
// The saved six-deck run predates these lists. Keep their starting profiles on export.
const expansion={
  freeze: {"face":0.93,"control":1.08,"life":0.88,"hand":2.95,"finish":1.05,"develop":0.82,"gear":0.8,"vsArmor":0.86},
  tempo: {"face":0.99,"control":1.02,"life":0.52,"hand":1.94,"finish":0.92,"develop":1.22,"gear":0.9,"vsArmor":1.05},
  rogue: {"face":0.85,"control":1.07,"life":0.59,"hand":2.72,"finish":0.92,"develop":1.1,"gear":1.14,"vsArmor":1.04},
  warlock: {"face":0.98,"control":0.97,"life":0.45,"hand":1.95,"finish":0.76,"develop":1.38,"gear":0.88,"vsArmor":1.1},
  nzoth: {"face":0.61,"control":1.22,"life":0.87,"hand":2.3,"finish":0.57,"develop":1.1,"gear":1.09,"vsArmor":0.77},
  paladin: {"face":0.65,"control":1.19,"life":0.88,"hand":2.38,"finish":0.93,"develop":1.01,"gear":1.08,"vsArmor":0.92},
  dragon: {"face":1.12,"control":1.01,"life":0.55,"hand":1.9,"finish":0.92,"develop":1.2,"gear":1.24,"vsArmor":1.1},
  token: {"face":0.96,"control":1.06,"life":0.55,"hand":2.22,"finish":0.93,"develop":1.36,"gear":0.96,"vsArmor":1.08},
  face: {"face":1.61,"control":0.76,"life":0.38,"hand":1.65,"finish":1.2,"develop":1.08,"gear":1.3,"vsArmor":1.16}
};
export function render(weights){
  const all={...expansion,...weights};
  return '// Six self-play checkpoints followed by nine hand-tuned October profiles.\nconst CWStrategy = {\n'+
    [...keys,...Object.keys(expansion)].map(key=>'  '+key+': '+JSON.stringify(all[key])).join(',\n')+'\n};\n'+
    "// SilverName's list shares the Malygos Druid checkpoint.\nCWStrategy.yogg = CWStrategy.druid;\n";
}
