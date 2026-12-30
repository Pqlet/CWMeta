import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readRules } from './tools/game-sources.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => readFile('src/' + name, 'utf8');
const readArt = name => readFile('assets/compact/' + name + '.webp', 'base64');
const paintings = JSON.parse(await readFile('assets/oil/index.json', 'utf8'));
const sheets = Object.keys(paintings.sheets);
const [shell, style, match, viewer, choices, icons, net, rooms, feedback, feedbackStyle, ui, sources, valley, ...textures] = await Promise.all([
  ...['index.html','style.css','battle.css','viewer.css','choices.css','icons.js','online.js','online.css','feedback.js','feedback.css','ui.js'].map(read),
  readRules({bot:true}),readArt('valley'), ...sheets.map(readArt)
]);
const local=process.argv.includes('--local-rooms');
const art = new Map(['valley',...sheets].map((name,i)=>[name,i===0?valley:textures[i-1]]));
function texture(name,standalone) {
  const data=art.get(name);
  if(standalone)return 'url("data:image/webp;base64,'+data+'")';
  // The URL stays the same across metas and changes only for a new painting.
  const version=createHash('sha256').update(data,'base64').digest('hex').slice(0,12);
  return 'url("./art/'+name+'.webp?v='+version+'")';
}
const endpoint=local?'ws://127.0.0.1:8794':'wss://cwmeta-rooms.pqlet-cwmeta.workers.dev';
// The page and the offline Worker share one embedded copy of the rules.
const inline = (id,parts) => '<script id="'+id+'">\n"use strict";\n' +
  parts.join('\n').replace(/<\/script/gi,'<\\/script') + '\n</script>';
const rules = inline('cw-rules',sources);
const app = inline('cw-app',['const CWPaintings=' + JSON.stringify(paintings) + ';',icons,net.replace('__CW_ENDPOINT__',endpoint),feedback,ui]);
function pack(standalone) {
  const css = [style.replace('ASSET(valley)', () => texture('valley',standalone)), match, viewer, choices, rooms, feedbackStyle,
    ...sheets.map(sheet => '.oil-' + sheet + '{background-image:' + texture(sheet,standalone) + '}')
  ].join('\n');
  return shell.replace('<!--STYLE-->', () => '<style>' + css + '</style>')
    .replace('<!--GAME-->', () => rules + '\n' + app);
}
const game=pack(true);
if(local){
  await mkdir('work',{recursive:true});
  await writeFile('work/rooms.html',game);
}else{
  const online=pack(false);
  await mkdir('docs/art',{recursive:true});
  await Promise.all([
    ...Array.from(art.keys(),name=>copyFile('assets/compact/'+name+'.webp','docs/art/'+name+'.webp')),
    writeFile('docs/index.html',online),writeFile('docs/CWMeta.html',game),writeFile('CWMeta.html',game)
  ]);
  console.log('Online HTML '+ Math.round(Buffer.byteLength(online)/1024)+' KiB, with cacheable WebP sheets.');
}
console.log('Packed ' + (Buffer.byteLength(game)/1024).toFixed(0) + ' KiB per standalone game.');
