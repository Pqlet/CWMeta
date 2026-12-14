import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const code = ['archive','records','pool-cards','cards','pool-rules','engine','strategy','cpu'].map(name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')).join('\n');
export const {data, rules, bot, history, makeBot, strategy}=vm.runInNewContext(code+'\n;({data:CWData,rules:CWRules,bot:CWBot,history:deckHistory,makeBot:createCWBot,strategy:CWStrategy})',{crypto});
