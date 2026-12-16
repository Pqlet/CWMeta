import {readFile, writeFile, copyFile, mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const out='../work/table-site';
const read = file => readFile(file, 'utf8');
await mkdir(out+'/art', {recursive:true});
const [release, classic, art, ...rules] = await Promise.all([
  read('../docs/index.html').then(t=>t.replaceAll('\r\n','\n')),read('classic.js'),read('../assets/oil/index.json'),
  ...['archive','records','pool-cards','cards','pool-rules','engine'].map(n=>read('../src/'+n+'.js'))
]);
// Keep A's original embedded art, markup, layout and interaction costs.
// Replace the start menu, the bot and navigation only in this isolated copy.
const cut = release.lastIndexOf('  renderMenu();\n  const query=');
if(cut<0) throw Error('Unexpected classic app entry point');
const page=release.slice(0,cut)
  .replace('<body>', '<body><script src="turn.js"></script>')
  .replace('</head>', '<style>#header{display:none} body.playing{--head:0px!important}</style></head>')
  .replace('source.setPointerCapture(e.pointerId);','if(e.pointerId!==314)source.setPointerCapture(e.pointerId);')
  .replace('function planBot(){','function planBot(){if(g.active===1){parent.endLab();return;}')
  .replace('function finishScreen(){','function finishScreen(){if(g){parent.endLab();return;}')
  +classic+'\n})();</script></body></html>';
const root=execFileSync('go',['env','GOROOT'],{encoding:'utf8'}).trim();
const goEnv={...process.env,GOOS:'js',GOARCH:'wasm'};
const modules=new Set(execFileSync('go',['list','-deps','-f','{{if and .Module (not .Module.Main)}}{{.Module.Dir}}{{end}}','.'],
  {encoding:'utf8',env:goEnv}).trim().split(/\r?\n/).filter(Boolean));
const notices=await Promise.all([...modules].sort().map(async dir=>{
  const [license,notice]=await Promise.all([read(join(dir,'LICENSE')),read(join(dir,'NOTICE.md')).catch(e=>{
    if(e.code!=='ENOENT')throw e;
    return '';
  })]);
  return dir.split(/[/\\]/).slice(-2).join('/')+'\n'+license+'\n'+notice;
}));
const files=['index.html','app.css','app.js','bench.js','turn.js','felt.html','felt.css','felt.js','sprites.js','dom.js','_headers'];
await Promise.all([
  writeFile(out+'/classic.html',page),
  writeFile(out+'/notices.txt',notices.join('\n')),
  writeFile(out+'/rules.js',rules.join('\n')+'\nconst CWPaintings='+art+';\n'),
  ...files.map(f=>copyFile(f,join(out,f))),
  ...Object.keys(JSON.parse(art).sheets).map(s=>copyFile('../assets/compact/'+s+'.webp',out+'/art/'+s+'.webp')),
  copyFile('../assets/compact/valley.webp',out+'/art/valley.webp'),
  copyFile(join(root,'lib','wasm','wasm_exec.js'),out+'/wasm_exec.js'),
  copyFile(join(root,'LICENSE'),out+'/go-license.txt')
]);
execFileSync('go',['build','-trimpath','-buildvcs=false','-ldflags=-s -w','-o',out+'/table.wasm','.'],
  {env:goEnv,stdio:'inherit'});
console.log('Built table comparison at '+out);
