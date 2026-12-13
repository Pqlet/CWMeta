import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => readFile('src/' + name, 'utf8');
const [shell, style, match, cards, engine, cpu, icons, archive, ui, ...textures] = await Promise.all([
  ...['index.html','style.css','battle.css','cards.js','engine.js','cpu.js','icons.js','archive.js','ui.js'].map(read),
  ...['valley', 'champions', 'arcana', 'runes', 'wilds', 'legends'].map(name => readFile('assets/' + name + '.webp', 'base64'))
]);
const css = (style+'\n'+match).replace(/ASSET\((\d)\)/g, (_, i) => 'url("data:image/webp;base64,' + textures[i] + '")');
const script = [cards, engine, cpu, icons, archive, ui].join('\n').replace(/<\/script/gi, '<\\/script');
const game = shell.replace('<!--STYLE-->', () => '<style>' + css + '</style>')
  .replace('<!--GAME-->', () => '<script>\n"use strict";\n' + script + '\n</script>');
await mkdir('docs', { recursive: true });
await Promise.all(['docs/index.html','CWMeta.html'].map(path => writeFile(path, game)));
console.log('Packed ' + (Buffer.byteLength(game)/1024).toFixed(0) + ' KiB per standalone game.');
