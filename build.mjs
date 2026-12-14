import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => readFile('src/' + name, 'utf8');
const [shell, style, match, viewer, choices, poolCards, cards, poolRules, engine, strategy, cpu, icons, archive, records, net, rooms, feedback, feedbackStyle, ui, ...textures] = await Promise.all([
  ...['index.html','style.css','battle.css','viewer.css','choices.css','pool-cards.js','cards.js','pool-rules.js','engine.js','strategy.js','cpu.js','icons.js','archive.js','records.js','online.js','online.css','feedback.js','feedback.css','ui.js'].map(read),
  ...['valley', 'champions', 'citrine', 'cobalt', 'lilac', 'pine', 'arcana', 'wilds', 'vanguard', 'grove', 'companions', 'guardians', 'relics', 'warrior', 'encounters',
      'pool1', 'pool2', 'pool3', 'pool4', 'pool5', 'pool6', 'pool7', 'pool-spells', 'portraits', 'portraits-trio', 'cowboy',
      '../archive/2017-01-30-silvername-freeze-mage/frost', 'october'].map(name => readFile('assets/' + name + '.webp', 'base64'))
]);
const local=process.argv.includes('--local-rooms');
const css = [style,match,viewer,choices,rooms,feedbackStyle].join('\n').replace(/ASSET\((\d+)\)/g, (_, i) => 'url("data:image/webp;base64,' + textures[i] + '")');
const endpoint=local?'ws://127.0.0.1:8794':'wss://cwmeta-rooms.pqlet-cwmeta.workers.dev';
// The page and the offline Worker share one embedded copy of the rules.
const inline = (id,parts) => '<script id="'+id+'">\n"use strict";\n' +
  parts.join('\n').replace(/<\/script/gi,'<\\/script') + '\n</script>';
const rules = inline('cw-rules',[archive,records,poolCards,cards,poolRules,engine,strategy,cpu]);
const app = inline('cw-app',[icons,net.replace('__CW_ENDPOINT__',endpoint),feedback,ui]);
const game = shell.replace('<!--STYLE-->', () => '<style>' + css + '</style>')
  .replace('<!--GAME-->', () => rules + '\n' + app);
await mkdir(local?'work':'docs', { recursive: true });
await Promise.all((local?['work/rooms.html']:['docs/index.html','CWMeta.html']).map(path => writeFile(path, game)));
console.log('Packed ' + (Buffer.byteLength(game)/1024).toFixed(0) + ' KiB per standalone game.');
