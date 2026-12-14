import {readFile,mkdir,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const names=['archive','records','pool-cards','cards','pool-rules','engine'];
const source=await Promise.all(names.map(name=>readFile(new URL('src/'+name+'.js',root),'utf8')));
await mkdir(new URL('work/',root),{recursive:true});
await writeFile(new URL('work/room-rules.mjs',root),source.join('\n')+'\nexport {CWData,CWRules};\n');
