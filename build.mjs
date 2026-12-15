import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => readFile('src/' + name, 'utf8');
const readArt = name => readFile('assets/compact/' + name + '.webp', 'base64');
const paintings = JSON.parse(await readFile('assets/oil/index.json', 'utf8'));
const sheets = Object.keys(paintings.sheets);
const [shell, style, match, viewer, choices, poolCards, cards, poolRules, engine, strategy, cpu, icons, archive, records, net, rooms, feedback, feedbackStyle, ui, valley, ...textures] = await Promise.all([
  ...['index.html','style.css','battle.css','viewer.css','choices.css','pool-cards.js','cards.js','pool-rules.js','engine.js','strategy.js','cpu.js','icons.js','archive.js','records.js','online.js','online.css','feedback.js','feedback.css','ui.js'].map(read),
  readArt('valley'), ...sheets.map(readArt)
]);
const local=process.argv.includes('--local-rooms');
const texture = data => 'url("data:image/webp;base64,' + data + '")';
const css = [style.replace('ASSET(valley)', () => texture(valley)), match, viewer, choices, rooms, feedbackStyle,
  ...sheets.map((sheet, i) => '.oil-' + sheet + '{background-image:' + texture(textures[i]) + '}')
].join('\n');
const endpoint=local?'ws://127.0.0.1:8794':'wss://cwmeta-rooms.pqlet-cwmeta.workers.dev';
// The page and the offline Worker share one embedded copy of the rules.
const inline = (id,parts) => '<script id="'+id+'">\n"use strict";\n' +
  parts.join('\n').replace(/<\/script/gi,'<\\/script') + '\n</script>';
const rules = inline('cw-rules',[archive,records,poolCards,cards,poolRules,engine,strategy,cpu]);
const app = inline('cw-app',['const CWPaintings=' + JSON.stringify(paintings) + ';',icons,net.replace('__CW_ENDPOINT__',endpoint),feedback,ui]);
const game = shell.replace('<!--STYLE-->', () => '<style>' + css + '</style>')
  .replace('<!--GAME-->', () => rules + '\n' + app);
await mkdir(local?'work':'docs', { recursive: true });
await Promise.all((local?['work/rooms.html']:['docs/index.html','CWMeta.html']).map(path => writeFile(path, game)));
console.log('Packed ' + (Buffer.byteLength(game)/1024).toFixed(0) + ' KiB per standalone game.');
