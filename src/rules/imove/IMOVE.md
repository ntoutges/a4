# Surround Rule

Automata rule that adds movement interpolation for a smoother simulation experience

## Type Def

A move rule is defined using the following syntax

```ts
type surround_rule = {
    type: "imove";
    before: string; // A picture (using the `spatial` tokenizer), used to generate movement paths
    after: string; // A picture (using the `spatial` tokenizer), used to generate movement paths

    rule: _rules.rule_t; // The actual underlying rule to run
};
```

## Properties

### Before

The picture representing the scene before the rule is run. This uses the same format + tokenizer as the `spatial` rule's pictures. These tokens define the origin points of cell movements.

The first `@` symbol encountered (top-left) will be used as the origin of the picture. Any symbol starting with a `_` character will be ignored, and used purely for spacing.

Duplicate tokens may be defined in this picture. Cells need not be identical when defined using the same token. Duplicate tokens will map multiple cells to move to the same destination.

### After

The picture representing the scene after the rule is run. This uses the same format + tokenizer as the `spatial` rule's pictures. These tokens define the destination points of cell movements.

Duplicate tokens may be defined in this picture. Cells need not be identical when defined using the same token. Duplicate tokens will map multiple cells to move from the same origin.

### Rule

The actual underlying rule to run to enable movement interpolation. Note that the `imove` rule does **not** add any extra condtions/logic to the underlying rule's logic.

The `imove` added interpolation will be added iff the underlying rule runs.

## Example

The following falling sand rule shows the imove used in interpolating a block of sand downwards.

```ts
// Assume air/sasnd are defined cell types
const air: cell_t = {
    /* ... */
};
const sand: cell_t = {
    /* ... */
};

const rule: spatial_rule = {
    type: "imove",

    // Origin at 0,0
    before: `@
             _`,

    // Interpolate cell at 0,0 to 0,1
    after: `_
            @`,

    // The underlying spatial rule
    // Notice that the real movement logic here
    // lines up with the interpolation logic above
    rule: {
        type: "spatial",
        before: `@
                 F`,
        after: `A
                @`,
        scope: {
            "@": sand,
            A: air,
            F: fallable,
        },
    },
};
```
