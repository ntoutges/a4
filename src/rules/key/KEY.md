# Key Rule

Automata rule which conditionally executes some underlying rule based on the state of some global toggle/key

Useful for adding more user interaction to a simulation than just the simulation itself.

## Type Def

A key rule is defined using the following syntax

```ts
type surround_rule = {
    type: "imove";

    key: string;
    state?: boolean;

    rule: _rules.rule_t; // The actual underlying rule to run
};
```

## Properties

### Key

The key whose state determines whether the underlying rule runs.

### State

The required state for `key` to be in for the underlying rule to run. If left unset, defaults to `true`

### Rule

The underlying rule to run.

## Example

The following falling sand rule shows the `key` used to turn off gravity when the "g" key state is true

```ts
// Assume air/sasnd are defined cell types
const air: cell_t = {
    /* ... */
};
const sand: cell_t = {
    /* ... */
};

const rule: spatial_rule = {
    type: "key",

    key: "g",

    // The underlying spatial rule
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
