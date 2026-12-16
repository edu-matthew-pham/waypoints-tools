import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

test('Grid component (text mode): Tic-Tac-Toe with clickedRow, clickedCol, clickedItem and Event Text round-trip', () => {
  const src = `# App TicTacToe
- list Board = [["", "", ""], ["", "", ""], ["", "", ""]]
- variable turn = "X"
- variable lastCell = ""

# Screen Game
- Cells: grid; x: 20; y: 20; width: 300; height: 300; shows: Board

## Cells item clicked
- lastCell = "{Cells.clickedRow},{Cells.clickedCol}"
### Cells.clickedItem == ""
- Board[Cells.clickedRow][Cells.clickedCol] = turn
- turn = if(turn == "X", "O", "X")
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /Cells: grid; .*shows: Board/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(r.project);
  rt.start();
  const g = rt.instancesOf('Cells')[0];

  rt.gridClick(g.id, 1, 2);
  assert.equal(rt.getVar('lastCell'), '1,2');
  assert.equal(rt.listOf('Board')[1][2], 'X');
  assert.equal(rt.getVar('turn'), 'O');

  // Clicking same cell again leaves it as X
  rt.gridClick(g.id, 1, 2);
  assert.equal(rt.listOf('Board')[1][2], 'X');
  assert.equal(rt.getVar('turn'), 'O');

  // Clicking empty cell places O
  rt.gridClick(g.id, 0, 0);
  assert.equal(rt.listOf('Board')[0][0], 'O');
  assert.deepEqual(rt.errors, []);
});

test('Grid component (toggle mode): sequencer pad toggles 0/1 and round-trips style: toggle', () => {
  const src = `# App Seq Grid
- list Beats = [[1, 0, 0, 0], [0, 0, 1, 0]]

# Screen Main
- Seq: grid; x: 20; y: 20; width: 400; height: 120; shows: Beats; style: toggle; colour: "#8b6cff"

## Seq item clicked
- Beats[Seq.clickedRow][Seq.clickedCol] = if(Seq.clickedItem == 1, 0, 1)
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /style: toggle/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(r.project);
  rt.start();
  const g = rt.instancesOf('Seq')[0];
  rt.gridClick(g.id, 0, 1);
  assert.equal(rt.listOf('Beats')[0][1], 1);
  rt.gridClick(g.id, 0, 0);
  assert.equal(rt.listOf('Beats')[0][0], 0);
  assert.deepEqual(rt.errors, []);
});
