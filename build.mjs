import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => readFile('src/' + name, 'utf8');
const [shell, style, match, viewer, choices, poolCards, cards, poolRules, engine, cpu, icons, archive, records, ui, ...textures] = await Promise.all([
  ...['index.html','style.css','battle.css','viewer.css','choices.css','pool-cards.js','cards.js','pool-rules.js','engine.js','cpu.js','icons.js','archive.js','records.js','ui.js'].map(read),
  ...['valley', 'champions', 'citrine', 'cobalt', 'lilac', 'pine', 'arcana', 'wilds', 'vanguard', 'grove', 'companions', 'guardians', 'relics', 'warrior', 'encounters',
      'pool1', 'pool2', 'pool3', 'pool4', 'pool5', 'pool6', 'pool7', 'pool-spells'].map(name => readFile('assets/' + name + '.webp', 'base64'))
]);
const css = [style,match,viewer,choices].join('\n').replace(/ASSET\((\d+)\)/g, (_, i) => 'url("data:image/webp;base64,' + textures[i] + '")');
const script = [archive, records, poolCards, cards, poolRules, engine, cpu, icons, ui].join('\n').replace(/<\/script/gi, '<\\/script');
const game = shell.replace('<!--STYLE-->', () => '<style>' + css + '</style>')
  .replace('<!--GAME-->', () => '<script>\n"use strict";\n' + script + '\n</script>');
await mkdir('docs', { recursive: true });
await Promise.all(['docs/index.html','CWMeta.html'].map(path => writeFile(path, game)));
console.log('Packed ' + (Buffer.byteLength(game)/1024).toFixed(0) + ' KiB per standalone game.');
