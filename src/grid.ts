/**
 * @file grid.ts
 * @description Grid compilation and utility functions for the automata system
 * @author Nicholas T.
 * @copyright 2026 PiCO
 */

import * as cells from "./cells.js";
import * as caches from "./cache.js";

import * as _grids from "./grid_types.js";
import * as _cache from "./cache_types.js";
import * as _cells from "./cell_types.js";
import * as _diffs from "./diff_types.js";
import { ReadonlyMap2D, ReadonlySet2D } from "./map2d.js";

/**
 * Create a grid from a 2D array of cell values, compiling the cell values into the internal format used by the automata system.
 * @param value The 2D array of cell values to create the grid from
 * @param fillValue The cell value to use for any cells that are out of bounds
 */
export function compile(
    value: _cells.cell_t[][],
    fillValue: _cells.cell_t,
    options?: _grids.grid_options_t,
): _grids.grid_t {
    return new Grid(
        value.map((row) => row.map((cell) => cells.compile(cell))),
        cells.compile(fillValue),
        options,
    );
}

/**
 * Create a new grid filled with some initial cell value
 * @param width     The width of the grid to create
 * @param height    The height of the grid to create
 * @param fillValue The cell value to fill the grid with
 * @returns         The newly created grid filled with the initial cell value
 */
export function fill(
    width: number,
    height: number,
    fillValue: _cells.cell_t,
    options?: _grids.grid_options_t,
): _grids.grid_t {
    // Generate filled grid
    const compiledFillValue = cells.compile(fillValue);
    const cellsArray = Array.from({ length: height }, () =>
        Array.from({ length: width }, () => compiledFillValue),
    );

    return new Grid(cellsArray, compiledFillValue, options);
}

class Grid implements _grids.grid_t {
    readonly height: number;
    readonly width: number;
    readonly wrap: Readonly<{ x: boolean; y: boolean }>;
    readonly padding: Readonly<{ n: number; s: number; e: number; w: number }>;
    private _gen: number = 0;

    /** Internal cell storage */
    private readonly cells: _cells.fcell_t[][] = [];

    /** Fill value for out-of-bounds cells */
    private readonly fillValue: _cells.fcell_t;

    /** Set of all differences since the last `cldiff` call */
    private readonly _diffs: Required<_diffs.fdiffs> = {
        cdiffs: [],
        tdiffs: [],
    };

    /** Map cache descriptors to their entries */
    private readonly _cache: Map<string, _cache.base_cache> = new Map();

    /**
     * Keep track of reverse order of cache entries
     * Allows caches that rely on other caches to be updated in the correct order
     */
    private readonly _cacheOrder: string[] = [];

    constructor(
        cells: _cells.fcell_t[][],
        fillValue: _cells.fcell_t,
        options?: _grids.grid_options_t,
    ) {
        const height = cells.length;
        let width = 0;

        // Find width of grid from the longest row
        for (const row of cells) {
            width = Math.max(width, row.length);
        }

        this.height = height;
        this.width = width;

        this.wrap = {
            x: options?.wrapX ?? false,
            y: options?.wrapY ?? false,
        };

        this.padding = {
            n: options?.padN ?? 0,
            s: options?.padS ?? 0,
            e: options?.padE ?? 0,
            w: options?.padW ?? 0,
        };

        this.fillValue = fillValue;

        // Fill in any missing cells with the fill value, to ensure all rows have the same length and the grid is rectangular
        for (let y = 0; y < height; y++) {
            const row: _cells.fcell_t[] = [];
            this.cells.push(row);

            for (let x = 0; x < width; x++) {
                const cell = x < cells[y].length ? cells[y][x] : fillValue;

                // Push cell + diff
                row.push(cell);
                this._diffs.cdiffs.push({
                    x,
                    y,
                    to: cell,
                    from: cell,
                });
            }
        }
    }

    slice(
        x: number,
        y: number,
        width: number,
        height: number,
    ): _grids.grid_slice_t {
        return new GridSlice(this, x, y, width, height);
    }

    cell(x: number, y: number): Readonly<_cells.fcell_t> {
        [x, y] = this._coords(x, y); // Apply wrapping to coordinates

        // Check if coordinates are out of bounds, and return fill value if so
        if (x < 0 || x >= this.width || y < 0 || y >= this.height)
            return this.fillValue;

        return this.cells[y][x];
    }

    index(x: number, y: number): number {
        [x, y] = this._coords(x, y); // Apply wrapping to coordinates
        return y * this.width + x;
    }

    write(x: number, y: number, cell: _cells.fcell_t): void {
        [x, y] = this._coords(x, y); // Apply wrapping to coordinates

        // Check if coordinates are out of bounds, and return fill value if so
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;

        const old = this.cells[y][x];

        // Check if cell is different
        // If not: Ignore!
        if (cells.equals(old, cell)) return;

        // Track difference
        this._diffs.cdiffs.push({ x, y, to: cell, from: old });

        this.cells[y][x] = cell;
    }

    interp(diff: _diffs.tdiff): void {
        this._diffs.tdiffs.push(diff);
    }

    diffs(): Required<_diffs.fdiffs> {
        return this._diffs;
    }

    chdiff(): void {
        // Update caches
        for (const key of this._cacheOrder) this._cache.get(key)!.update();
    }

    cldiff(): void {
        this._diffs.cdiffs.splice(0);
        this._diffs.tdiffs.splice(0);

        // Tell caches about the cleared cdiffs
        for (const key of this._cacheOrder) this._cache.get(key)!.clear();
    }

    gediff(): number {
        return this._gen;
    }

    findiff() {
        this._gen = (this._gen + 1) % Number.MAX_SAFE_INTEGER;
    }

    /**
     * Helper function to get/build caches
     * @param cache The cache to get
     * @param query The query string to make cache retrieval faster
     * @returns The requested cache
     */
    private _getCache(
        cache: _cache.cache_t,
        query?: string,
    ): _cache.base_cache {
        if (query === undefined) query = caches.identifier(cache); // Build query string

        // Cache already exists; return it
        if (this._cache.has(query)) return this._cache.get(query)!;

        // Cache doesn't yet exist; compile and store it
        this._cacheOrder.push(query); // Track cache order for updates

        const compiled = caches.compile(cache, this);
        this._cache.set(query, compiled);

        return compiled;
    }

    cache(cache: _cache.cache_t, query?: string): ReadonlySet2D<number> {
        return this._getCache(cache, query).get();
    }

    cached(
        cache: _cache.cache_t,
        query?: string,
    ): ReadonlyMap2D<number, boolean> {
        return this._getCache(cache, query).getd();
    }

    /**
     * Apply grid transformations to coordinates
     * @param x
     * @param y
     * @returns     The transformed coordinates
     */
    private _coords(x: number, y: number): [x: number, y: number] {
        return [
            this.wrap.x ? ((x % this.width) + this.width) % this.width : x,
            this.wrap.y ? ((y % this.height) + this.height) % this.height : y,
        ];
    }
}

class GridSlice implements _grids.grid_slice_t {
    private readonly grid: Grid;

    // Local slice offsets
    private readonly x: number;
    private readonly y: number;
    readonly width: number;
    readonly height: number;

    readonly wrap: Readonly<{ x: boolean; y: boolean }>;
    readonly padding: Readonly<{ n: number; s: number; e: number; w: number }>;

    /**
     * Create a small readonly view of a portion of the grid, with out-of-bounds cells filled with a specified value
     * @param grid      The grid to create the slice from
     * @param x         The x coordinate of the top-left corner of the slice in the grid
     * @param y         The y coordinate of the top-left corner of the slice in the grid
     * @param width     The width of the slice
     * @param height    The height of the slice
     */
    constructor(
        grid: Grid,
        x: number,
        y: number,
        width: number,
        height: number,
    ) {
        this.grid = grid;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.wrap = grid.wrap;
        this.padding = grid.padding;
    }

    cell(x: number, y: number): Readonly<_cells.fcell_t> {
        return this.grid.cell(this.x + x, this.y + y);
    }

    index(x: number, y: number): number {
        return this.grid.index(this.x + x, this.y + y);
    }
}
