import {mkdir,writeFile} from 'node:fs/promises';
import {readRules} from '../tools/game-sources.mjs';
const root=new URL('../',import.meta.url);
const source=await readRules();
await mkdir(new URL('work/',root),{recursive:true});
await writeFile(new URL('work/room-rules.mjs',root),`export function createSeason(CWSeasonOverride='kara'){
${source.join('\n')}
return {CWData, CWRules, deckHistory, seasons, seasonLists};
}
export const {CWData,CWRules,seasons}=createSeason();\n`);
