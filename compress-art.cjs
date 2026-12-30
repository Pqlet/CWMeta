// Regenerate the web assets from the checked-in originals. The normal build
// uses the committed copies and does not need Sharp.
const {mkdir, writeFile} = require('node:fs/promises');
const {join} = require('node:path');
const sharp = require('sharp');
const {sheets} = require('./assets/oil/index.json');

const assets = join(__dirname, 'assets');
const output = join(assets, 'compact');

function sheetWidth(name, keys) {
  const portrait = name.startsWith('heroes-');
  switch (keys.length) {
    case 25: return 1100;                    // 5 × 5 historical cards
    case 16: return 1024;                    // 4 × 4 cards
    case 4: return portrait ? 1024 : 768;    // 2 × 2 portraits or choices
    case 3: return 1536;                     // Three portraits in a row
    case 1: return portrait ? 1024 : 512;
    default: throw new Error('Unsupported sheet layout for ' + name);
  }
}

async function compress(name, image) {
  const data = await image.webp({quality: 68, effort: 5}).toBuffer();
  await writeFile(join(output, name + '.webp'), data);
  return data.length;
}

async function main() {
  await mkdir(output, {recursive: true});
  const heroesOnly = process.argv.includes('--heroes');
  const only = process.argv.find(arg => arg.startsWith('--sheets='))?.slice(9).split(',');
  if (only?.some(name => !Object.hasOwn(sheets, name))) throw new Error('Unknown artwork sheet');
  const selected = Object.entries(sheets).filter(([name]) => only ? only.includes(name) : !heroesOnly || name.startsWith('heroes-'));
  const sizes = await Promise.all([
    ...(heroesOnly || only ? [] : [compress('valley', sharp(join(assets, 'valley.webp')))]),
    ...selected.map(([name, keys]) => {
      // Scale the entire sheet proportionally so the existing frame coordinates still apply.
      const width = sheetWidth(name, keys);
      const image = sharp(join(assets, 'oil', name + '.webp')).resize({width});
      // Discard unused cells at packing time without shifting neighboring sprites.
      if (keys.includes(null)) {
        const cols = keys.length === 3 ? 3 : Math.sqrt(keys.length);
        const size = width / cols;
        const input = {create: {width: size, height: size, channels: 3, background: '#000'}};
        image.composite(keys.flatMap((id, i) => id === null
          ? [{input, left: (i % cols) * size, top: Math.floor(i / cols) * size}] : []));
      }
      return compress(name, image);
    })
  ]);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  console.log('Wrote ' + sizes.length + ' WebP files (' + (total / 1e6).toFixed(2) + ' MB) to assets/compact.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
