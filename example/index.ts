import * as ui from "./ui";
import * as m from "../src/module.js";

import * as pg from "./programs/pg_falling_sand";

const myGrid = m.grid.fill(100, 100, pg.fill);

ui.registerCells(pg.cells);
ui.registerRule(pg.rule);
ui.registerGrid(myGrid);

import { updateKeyState } from "../src/rules/key/key";
document.addEventListener("keydown", (e) => {
    updateKeyState(e.key, true);
});

document.addEventListener("keyup", (e) => {
    updateKeyState(e.key, false);
});
