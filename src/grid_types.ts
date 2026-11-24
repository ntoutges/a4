import * as cells from "./cell_types";
import * as diffs from "./diff_types";
import * as cache from "./cache_types";
import { ReadonlyMap2D, ReadonlySet2D } from "./map2d.js";

export type grid_options_t = {
    // Whether to wrap around the x and y axes when accessing cells out of bounds, defaulting to false (no wrapping)
    wrapX?: boolean;
    wrapY?: boolean;

    // Padding allowing rules to explicitly access out-of-bounds cells, defaulting to 0 (no padding)
    padN?: number;
    padS?: number;
    padE?: number;
    padW?: number;
};

/**
 * Contains the entire state of the cell grid at a given time
 */
export interface grid_t {
    /** The width of the cell grid */
    readonly width: number;

    /** The height of the cell grid */
    readonly height: number;

    /** Wrap options */
    readonly wrap: Readonly<{
        /** Whether to wrap around the x axis */
        x: boolean;

        /** Whether to wrap around the y axis */
        y: boolean;
    }>;

    readonly padding: Readonly<{
        /** Padding above the grid */
        n: number;

        /** Padding below the grid */
        s: number;

        /** Padding to the right of the grid */
        e: number;

        /** Padding to the left of the grid */
        w: number;
    }>;

    /**
     * Get a cell from the grid at the given coordinates
     * @param x The x coordinate of the cell to get
     * @param y The y coordinate of the cell to get
     * @return The cell at the given coordinates, or a default out-of-bounds value if the coordinates are out of bounds
     */
    cell(x: number, y: number): Readonly<cells.fcell_t>;

    /** Get a slice of the grid */
    slice(x: number, y: number, width: number, height: number): grid_slice_t;

    /**
     * Get the unique id of a cell in the grid at the given coordinates, relative to the top-left corner of the grid.
     * @param x
     * @param y
     * @returns A unique id for the cell at the given coordinates, used for tracking reserved cells during rule execution
     */
    index(x: number, y: number): number;

    /**
     * Write a cell value to the grid at the given coordinates
     * @param x The x coordinate to write the cell value to
     * @param y The y coordinate to write the cell value to
     * @param cell  The cell value to write to the grid
     */
    write(x: number, y: number, cell: cells.fcell_t): void;

    /**
     * Apply some interpolation to occur in the next frame
     * @param diff  The translation diff that describes the interpolation to apply
     */
    interp(diff: diffs.tdiff): void;

    /**
     * Get the differences since the last `cldiff` command
     * @returns The internal diffs. Do _NOT_ attempt to modify these values
     */
    diffs(): Required<diffs.fdiffs>;

    /**
     * Run cache updates and other necessary updates on (now) finalized diff list
     */
    chdiff(): void;

    /**
     * Clear diff list
     */
    cldiff(): void;

    /**
     * Indicate that diffs have been finalized and the grid is no longer being updated this simulating step
     */
    findiff(): void;

    /**
     * Get the generation counter for the current set of diffs
     * Value changes whenever new diffs are received
     */
    gediff(): number;

    /**
     * Get the cache for some cell type. If the cache doesn't already exist, it will be created
     * @param cache The cache query to get the cache for
     * @param query Optional query string (representing the cache data) for faster cache retrieval.
     * @returns     The cache, where every entry represents a cell in the grid
     */
    cache(cache: cache.cache_t, query?: string): ReadonlySet2D<number>;

    /**
     * Get the difference in some cache for some cell type. If the cache doesn't already exist, it will be created
     * @param cache The cache query to get the cache for
     * @param query Optional query string (representing the cache data) for faster cache retrieval.
     * @returns     The difference cache, where every entry represents a cell in the grid. Values represent
     * the diff (`true` => added, `false` => removed)
     */
    cached(
        cache: cache.cache_t,
        query?: string,
    ): ReadonlyMap2D<number, boolean>;
}

/**
 * Represents the grid, while removing the ability to edit
 */
export interface readonly_grid_t extends Omit<
    grid_t,
    "write" | "interp" | "cldiff" | "chdiff"
> {}

/**
 * Representse a slice of the cell grid, used for rules that need to access multiple cells at once
 */
export interface grid_slice_t extends Omit<
    readonly_grid_t,
    "slice" | "diffs" | "cache" | "cached" | "interp" | "gediff" | "findiff"
> {}
