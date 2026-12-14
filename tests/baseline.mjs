import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {data,rules as R} from './load.mjs';

const source=readFileSync(new URL('./fixtures/bot-bbf8635.js',import.meta.url),'utf8').replaceAll('\r','');
const id=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0'+source).digest('hex');
assert.equal(id,'394cd84d87b9f17fba1c16ce6f6d712a453754b7','Baseline must match bbf8635:src/cpu.js');
export const old=vm.runInNewContext(source+'\nCWBot',{CWRules:R,CWData:data});
export const scenario=(a,b,k)=>R.create(a,b,17039+Math.imul(8191,k),k%2);
