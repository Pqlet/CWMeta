import {readRules} from '../tools/game-sources.mjs';
// Boot the same closure as the offline planner without loading a DOM or a network.
const code=(await readRules({bot:true})).join('\n');
export const loadSeason=new Function('CWSeasonOverride','"use strict";\n'+code+'\nreturn {data:CWData,rules:CWRules,bot:CWBot,strategy:CWStrategy,history:deckHistory,seasons,seasonLists};');
