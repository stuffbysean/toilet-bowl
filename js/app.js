// Temporary stub (Tasks 5-6): render the dev fixture. Replaced in Task 7.
import { buildSettings, buildStandings } from './standings.js';
import { mountScene, showTeamCard, playEffects } from './scene.js';
import { devData } from './dev-fixture.js';

const params = new URLSearchParams(location.search);
const stage = document.getElementById('stage');
const { teamRows, settingsRows } = devData(params);
const vm = buildStandings(teamRows, buildSettings(settingsRows));
mountScene(stage, vm, { onTeamTap: (name) => showTeamCard(stage, vm.bowl.find((b) => b.name === name)) });
if (params.get('fx')) playEffects(stage, { fell: ['Mike'], climbed: ['Sean'], flush: params.get('fx') === 'flush' });
