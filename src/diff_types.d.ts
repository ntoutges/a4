import * as cells from "./cell_types.js";

/**
 * Cell difference at some location in the cell grid
 */
export type cdiff = {
    /** The x offset of the cell difference from the rule origin */
    x: number;

    /** The y offset of the cell difference from the rule origin */
    y: number;

    /** The new state of the cell at the offset */
    to: cells.fcell_t;
};

/**
 * Transformation to apply to some cell to interpolate between positions
 */
export type tdiff = {
    /**
     * The x offset of the cell-to-interpolate from the rule origin */
    x: number;

    /** The y offset of the cell-to-interpolate from the rule origin */
    y: number;

    /** Describe a translation that will occur over the course of one cycle */
    translate: {
        /** The x-offset, in grid units, to translate the cell */
        dx: number;

        /** The y-offset, in grid units, to translate the cell */
        dy: number;

        /** The cell used to cover the destination while animating */
        cover: cells.fcell_t;
    };
};

export type fcdiff = cdiff & {
    /** The old state of the cell at the offset */
    from: cells.fcell_t;
};

/**
 * Data Differences in the grid data registry
 * @TODO FILL OUT
 */
export type ddiff = {};

export type diffs = {
    /** The Cell DIFFerenecS that this rule declares */
    cdiffs: cdiff[];

    /** The Transformation DIFFerenceS that this rule declares */
    tdiffs?: tdiff[];
};

export type fdiffs = {
    /** The Full Cell DIFFerenecS that this rule declares */
    cdiffs: fcdiff[];

    /** The Transformation DIFFerenceS that this rule declares */
    tdiffs: tdiff[];
};
