/**
 * @file imove.ts
 * @description (INTERPOLATION) Movement rule, using string-based picture s to define movement patterns
 * Interpolated movement is only applied if the underlying rule succeeds
 * @author Nicholas T.
 * @copyright 2026 PiCO
 */

import * as rules from "../../rules.js";

import * as _rules from "../../rule_types.js";
import * as _cells from "../../cell_types.js";
import * as _grids from "../../grid_types.js";
import * as _diffs from "../../diff_types.js";

export type imove_rule = {
    type: "imove";
    before: string;
    after: string;

    /** The underlying rule to run */
    rule: _rules.rule_t;
};

type imove_compiled = {
    /** The compiled rule to apply */
    rule: _rules.frule_t;

    /** The translations to apply iff the rule succeeds */
    translates: {
        /** The x-coordinate of the cell to visually translate, relative to the rule origin */
        x: number;

        /** The y-coordinate of the cell to visually translate, relative to the rule origin */
        y: number;

        /** The x-offset to apply */
        dx: number;

        /** The y-offset to apply */
        dy: number;
    }[];
} & _rules.base_rule;

function compile(
    rule_data: _rules.Rule<imove_rule, imove_compiled>,
    rule: imove_rule,
): _rules.frule_t {
    const before = ptokenize(rule.before);
    const after = ptokenize(rule.after);

    // Check if before and after pictures are the same size
    if (
        before.length !== after.length ||
        before[0].length !== after[0].length
    ) {
        throw new Error("Before and after pictures must be the same size");
    }

    // Ensure `before` token has <= 1 "@" token
    if (before.flat().filter((t) => t === "@").length > 1) {
        throw new Error("Before picture cannot have more than one @ token");
    }

    // Map from tokens to locations on pictures
    const beforeTokens = new Map<string, [x: number, y: number][]>();
    const afterTokens = new Map<string, [x: number, y: number][]>();

    // Construct maps
    for (const [y, row] of before.entries()) {
        for (const [x, tok] of row.entries()) {
            if (tok.startsWith("_")) continue; // Ignore all tokens starting with "_"

            if (!beforeTokens.has(tok)) beforeTokens.set(tok, []);
            beforeTokens.get(tok)!.push([x, y]);
        }
    }
    for (const [y, row] of after.entries()) {
        for (const [x, tok] of row.entries()) {
            if (!afterTokens.has(tok)) afterTokens.set(tok, []);
            afterTokens.get(tok)!.push([x, y]);
        }
    }

    // Get rule origin from location of "@""
    let originX = 0;
    let originY = 0;
    if (beforeTokens.has("@")) {
        const [x, y] = beforeTokens.get("@")![0];

        originX = x;
        originY = y;
    }

    // Get translation deltas from token location maps
    const translates: imove_compiled["translates"] = [];

    for (const [tok, beforeCoords] of beforeTokens.entries()) {
        // Token doesn't exist in after image; => Don't care about token (ignore!)
        if (!afterTokens.has(tok)) continue;

        const afterCoords = afterTokens.get(tok)!;

        // Construct translation for every pair of (before, after) coordinates
        for (const [bx, by] of beforeCoords) {
            for (const [ax, ay] of afterCoords) {
                translates.push({
                    x: bx - originX,
                    y: by - originY,
                    dx: ax - bx,
                    dy: ay - by,
                });
            }
        }
    }

    // Get data from underlying rule
    const subrule = rules.compile(rule.rule);

    return {
        rule: rule_data,
        data: {
            rule: subrule,
            translates,
            metadata: subrule.data.metadata,
        },
    };
}

/**
 * Tokenize a spatial rule picture into a 2D array of tokens, of the format token[y][x]
 * @param picture   The picture to tokenize
 */
function ptokenize(picture: string): string[][] {
    return picture.split("\n").map((line) => line.trim().split(/\s+/));
}

function preexec(
    rule: imove_compiled,
    grid: Readonly<_grids.readonly_grid_t>,
    diffs: Required<_diffs.diffs>,
): _rules.preexec_t {
    return rules.preexec(rule.rule, grid, diffs);
}

function exec(
    rule: imove_compiled,
    x: number,
    y: number,
    grid: Readonly<_grids.readonly_grid_t>,
    reserved: ReadonlySet<number>,
): _diffs.diffs | null {
    const result = rules.execute(rule.rule, x, y, grid, reserved);
    if (!result) return null; // Rule failed to run

    const tdiffs = [...(result.tdiffs ?? [])];

    for (const translate of rule.translates) {
        // Get the cover cell
        const cover = grid.cell(
            x + translate.x + translate.dx,
            y + translate.y + translate.dy,
        );

        // Generate the tdiff dynamically
        tdiffs.push({
            x: translate.x,
            y: translate.y,
            translate: {
                dx: translate.dx,
                dy: translate.dy,
                cover: cover,
            },
        });
    }

    return {
        cdiffs: result.cdiffs,
        tdiffs: tdiffs,
    };
}

// +---------------+
// | Register rule |
// +---------------+
declare module "../../rule_types.js" {
    interface rule_registry {
        imove: {
            user: imove_rule;
            comp: imove_compiled;
        };
    }
}

rules.register({
    type: "imove",
    compile,
    preexec,
    exec,
});
