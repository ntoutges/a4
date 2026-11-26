/**
 * @file key.ts
 * @description Key rule, conditionally executing soem underlying rule iff some global toggle is set
 * @author Nicholas T.
 * @copyright 2026 PiCO
 */

import * as rules from "../../rules.js";

import * as _rules from "../../rule_types.js";
import * as _cells from "../../cell_types.js";
import * as _grids from "../../grid_types.js";
import * as _diffs from "../../diff_types.js";

/** The keys that have been requested by the existing rules */
const reqKeys = new Set<string>();

/** The keys that have been set */
const setKeys = new Set<string>();

export type key_rule = {
    type: "key";

    /** The key representing the toggle that is watched */
    key: string;

    /** The required state of the key. If left unset, defaults to `true` */
    state?: boolean;

    /** The underlying rule to run */
    rule: _rules.rule_t;
};

type key_compiled = {
    /** The key to watch */
    key: string;

    /** The required state of the key */
    state: boolean;

    /** The compiled rule to apply */
    rule: _rules.frule_t;
} & _rules.base_rule;

function compile(
    rule_data: _rules.Rule<key_rule, key_compiled>,
    rule: key_rule,
): _rules.frule_t {
    // Get data from underlying rule
    const subrule = rules.compile(rule.rule);

    // Request key
    reqKeys.add(rule.key);

    return {
        rule: rule_data,
        data: {
            key: rule.key,
            state: rule.state ?? true,
            rule: subrule,

            metadata: {
                ...subrule.data.metadata,
                optim: {
                    ...subrule.data.metadata.optim,
                    deterministic: false,
                },
            },
        },
    };
}

function preexec(
    rule: key_compiled,
    grid: Readonly<_grids.readonly_grid_t>,
    diffs: Required<_diffs.diffs>,
): _rules.preexec_t {
    // State not set, don't run underlying rule
    if (setKeys.has(rule.key) != rule.state) {
        return {
            bbox: {
                mode: _rules.bbox_modes.POINTS,
                points: [],
            },
        };
    }

    return rules.preexec(rule.rule, grid, diffs);
}

function exec(
    rule: key_compiled,
    x: number,
    y: number,
    grid: Readonly<_grids.readonly_grid_t>,
    reserved: ReadonlySet<number>,
): _diffs.diffs | null {
    return rules.execute(rule.rule, x, y, grid, reserved);
}

// +---------------+
// | Register rule |
// +---------------+
declare module "../../rule_types.js" {
    interface rule_registry {
        key: {
            user: key_rule;
            comp: key_compiled;
        };
    }
}

rules.register({
    type: "key",
    compile,
    preexec,
    exec,
});

/**
 * Update the state of some global key
 * @param key
 * @param state Whether the key is currently considered "enabled"
 */
export function updateKeyState(key: string, state: boolean) {
    if (state) setKeys.add(key);
    else setKeys.delete(key);
}
