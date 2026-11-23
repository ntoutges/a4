import { cell_t, rule_t } from "../../src/module.js";

import "../../src/cells/color/color.js";
import "../../src/rules/spatial/spatial.js";

const sand = {
    type: "color",
    r: 255,
    g: 237,
    b: 167,
} satisfies cell_t;

const air = {
    type: "color",
    r: 0,
    g: 0,
    b: 0,
} satisfies cell_t;

// Fall sand down
const sruled = {
    type: "spatial",
    before: `@
             A`,
    after: `A
            @`,
    scope: {
        "@": sand,
        A: air,
    },
} satisfies rule_t;

export const rule = sruled;

export const cells = {
    sand,
    air,
};

export const fill = air;
