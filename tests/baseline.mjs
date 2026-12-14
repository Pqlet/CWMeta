import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {data,rules as R} from './load.mjs';

function snapshot(revision,hash){
  const source=readFileSync(new URL('./fixtures/bot-'+revision+'.js',import.meta.url),'utf8').replaceAll('\r','');
  const id=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0'+source).digest('hex');
  assert.equal(id,hash,'Baseline must match '+revision+':src/cpu.js');
  return vm.runInNewContext(source+'\nCWBot',{CWRules:R,CWData:data});
}
export const old=snapshot('bbf8635','394cd84d87b9f17fba1c16ce6f6d712a453754b7');
export const planner=snapshot('c768078','ba7f2b6f1afc43048dda1bdcf0d1bb9219af76ae');
export const scenarioSeed=k=>17039+Math.imul(8191,k);
export const scenario=(a,b,k)=>R.create(a,b,scenarioSeed(k),k%2);
