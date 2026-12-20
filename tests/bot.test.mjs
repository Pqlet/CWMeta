import test from 'node:test';
import {loadSeason} from './season-loader.mjs';
import {tacticalCases} from './bot-positions.mjs';

tacticalCases(test,loadSeason('kara'));
