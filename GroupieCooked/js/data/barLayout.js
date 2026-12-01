import { PRODUCTS } from "./products.js";

const GRID = { columns: 14, rows: 9 };

export function createDefaultLayout(level) {
  const tileCount = Math.min(GRID.columns - 2, level.drinks.length * 2 + 2);
  const startCol = Math.floor((GRID.columns - tileCount) / 2);
  const endCol = startCol + tileCount - 1;
  const stations = [];

  level.drinks.forEach((productId, index) => {
    const tapCol = startCol + 1 + index * 2;
    const product = PRODUCTS[productId];
    stations.push(
      { id: `tap-${productId}`, name: productId === "stroh" ? "FLES: STROH" : productId === "pils" ? "TAP: BIER" : `TAP: ${product.short}`, type: productId === "stroh" ? "bottle" : "tap", productId, col: tapCol, row: 1 },
      { id: `glass-${productId}`, name: productId === "pils" ? "GLAS: BIER" : `GLAS: ${product.short}`, type: "glass", productId, col: tapCol + 1, row: 2 }
    );
  });
  stations.push(
    { id: "beer-tray", name: "BIERBLAD", type: "tray", col: endCol - 1, row: 0 },
    { id: "bin", name: "AFVALBAK", type: "bin", col: 0, row: 0 }
  );

  return {
    counters: [
      ...Array.from({ length: tileCount }, (_, index) => ({ col: startCol + index, row: 3 })),
      { col: startCol, row: 1 },
      { col: startCol, row: 2 },
      { col: endCol, row: 1 },
      { col: endCol, row: 2 }
    ],
    stations,
    furniture: [
      { id: "table-1", col: 1, row: 6 },
      { id: "table-2", col: 8, row: 6 },
      { id: "table-3", col: 10, row: 5 }
    ]
  };
}

export function loadBarLayout(levelIndex, level) {
  const fallback = createDefaultLayout(level);
  try {
    const saved = localStorage.getItem(`groupieCookedLayout-${levelIndex}`);
    if (!saved) return fallback;
    const layout = JSON.parse(saved);
    if (isValidLayout(layout, fallback)) return layout;
    console.warn("Saved GroupieCooked bar layout is invalid; using the default layout.");
  } catch (error) {
    console.warn("Could not load the saved GroupieCooked bar layout; using the default layout.", error);
  }
  return fallback;
}

export function saveBarLayout(levelIndex, layout) {
  localStorage.setItem(`groupieCookedLayout-${levelIndex}`, JSON.stringify(layout));
}

function isValidLayout(layout, fallback) {
  const validCells = (cells) => Array.isArray(cells) && cells.every((cell) =>
    cell && Number.isInteger(cell.col) && Number.isInteger(cell.row)
      && cell.col >= 0 && cell.col < GRID.columns && cell.row >= 0 && cell.row < GRID.rows
  );
  if (!layout || !validCells(layout.counters) || !validCells(layout.stations) || !validCells(layout.furniture)
    || layout.counters.length !== fallback.counters.length
    || layout.stations.length !== fallback.stations.length
    || layout.furniture.length !== fallback.furniture.length) return false;
  const stationIds = new Set(layout.stations.map((station) => station.id));
  const stationsMatch = stationIds.size === fallback.stations.length && layout.stations.every((station) => {
    const expected = fallback.stations.find((item) => item.id === station.id);
    return expected && station.name === expected.name && station.type === expected.type
      && station.productId === expected.productId;
  });
  const furnitureIds = new Set(layout.furniture.map((item) => item.id));
  const furnitureMatch = furnitureIds.size === fallback.furniture.length
    && layout.furniture.every((item) => fallback.furniture.some((expected) => expected.id === item.id));
  const allCells = [...layout.counters, ...layout.stations, ...layout.furniture];
  const positions = new Set(allCells.map(({ col, row }) => `${col},${row}`));
  return stationsMatch && furnitureMatch && positions.size === allCells.length;
}

