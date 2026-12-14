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
  warrior:[.82,1.19,.80],shtan:[.74,1.23,.85],soggoth:[.88,1.16,.77],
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
export function render(weights){
  return '// Generated locally by the self-play pipeline. Only these coefficients ship with the game.\nconst CWStrategy = {\n'+
    keys.map(key=>'  '+key+': '+JSON.stringify(weights[key])).join(',\n')+'\n};\n';
}
