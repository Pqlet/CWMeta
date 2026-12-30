// Stage only the public game and reports for /play/ on the existing room host.
// Never put the maintainer checkout or a general work directory in Workers Assets.
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const docs=join(root,'docs'),output=join(root,'work','room-site','play');
const {sheets}=JSON.parse(await readFile(join(root,'assets/oil/index.json'),'utf8'));
await mkdir(join(output,'art'),{recursive:true});
for(const sheet of ['valley',...Object.keys(sheets)]){
  if(!/^[a-z0-9-]+$/.test(sheet))throw Error('Invalid sheet name');
  await copyFile(join(docs,'art',sheet+'.webp'),join(output,'art',sheet+'.webp'));
}
await copyFile(join(docs,'index.html'),join(output,'index.html'));
for(const report of ['bots.html','meta.html']){
  const html=await readFile(join(docs,report),'utf8');
  await writeFile(join(output,report),html.replaceAll('https://pqlet.github.io/CWMeta/','/play/'));
}
// The portable HTML is over the single asset limit. Archive it once at
// build time. Browsers unpack Content-Encoding before saving the download.
const packed=gzipSync(await readFile(join(docs,'CWMeta.html')),{level:6});
if(packed.length>=25*1024*1024)throw Error('Portable download exceeds the Workers asset limit');
await writeFile(join(output,'offline.gz'),packed);
