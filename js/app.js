// Temporary stub (Task 5): render the dev fixture. Replaced in Task 7.
import { buildSettings, buildStandings } from './standings.js';
import { mountScene, showTeamCard } from './scene.js';
import { devData } from './dev-fixture.js';

const stage = document.getElementById('stage');
const { teamRows, settingsRows } = devData(new URLSearchParams(location.search));
const vm = buildStandings(teamRows, buildSettings(settingsRows));
mountScene(stage, vm, { onTeamTap: (name) => showTeamCard(stage, vm.bowl.find((b) => b.name === name)) });
