// Authenticated maintainer tool. Never include this file in the browser build.
import {readFile,writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';

const file=new URL('../.env.feedback',import.meta.url);
const [action='list',id]=process.argv.slice(2);
if(action==='init'){
  await writeFile(file,'FEEDBACK_ADMIN='+randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});
  console.log('Created the local backlog key. Deploy with --secrets-file .env.feedback');
}else{
  const list=['list','all'].includes(action);
  const number=/^[1-9]\d*$/.test(id)&&Number.isSafeInteger(Number(id));
  if(list?id!==undefined&&!number:!['done','reopen'].includes(action)||!number){
    throw Error('Usage: node server/backlog.mjs [list|all] [before-id] or [done|reopen] id');
  }
  const key=(await readFile(file,'utf8')).trim().match(/^FEEDBACK_ADMIN=([a-f0-9]{64})$/)?.[1];
  if(!key)throw Error('Missing local backlog key.');
  const url=new URL('https://cwmeta-rooms.pqlet-cwmeta.workers.dev/v1/backlog');
  if(action==='all')url.searchParams.set('all','1');
  if(list&&id)url.searchParams.set('before',id);
  if(!list)url.pathname+='/'+id+'/'+action;
  const response=await fetch(url,{headers:{Authorization:'Bearer '+key},redirect:'error',
    method:list?'GET':'POST',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Backlog request failed ('+response.status+').');
  // Return untrusted player text as data. It is never executed or rendered as markup.
  console.log(JSON.stringify(await response.json(),null,2));
}
