import { PRODUCTS } from "./products.js";

const GRID = { columns: 14, rows: 9 };
const ACCESS_SIDES = ["north", "east", "south", "west"];
const SIDE_VECTORS = {
  north: { col: 0, row: -1 },
  east: { col: 1, row: 0 },
  south: { col: 0, row: 1 },
  west: { col: -1, row: 0 }
};

export function createDefaultLayout(level) {
  const tileCount = Math.min(GRID.columns - 2, level.drinks.length * 2 + 2);
  const startCol = Math.floor((GRID.columns - tileCount) / 2);
  const endCol = startCol + tileCount - 1;
  const hasSnacks = Boolean(level.snacks?.length);
  const backWidth = hasSnacks ? 6 : 4;
  const backStart = Math.floor((GRID.columns - backWidth) / 2);
  const stations = [];

  level.drinks.forEach((productId, index) => {
    const tapCol = startCol + 1 + index * 2;
    const product = PRODUCTS[productId];
    stations.push(
      { id: `tap-${productId}`, name: productId === "stroh" ? "FLES: STROH" : productId === "pils" ? "TAP: BIER" : `TAP: ${product.short}`, type: productId === "stroh" ? "bottle" : "tap", productId, col: tapCol, row: 3, accessSide: "north" },
      { id: `glass-${productId}`, name: productId === "pils" ? "GLAS: BIER" : `GLAS: ${product.short}`, type: "glass", productId, col: tapCol + 1, row: 3, accessSide: "north" }
    );
  });

  if (hasSnacks) {
    stations.push(
      { id: "beer-tray", name: "BIERBLAD", type: "tray", col: backStart, row: 0 },
      { id: "bin", name: "AFVALBAK", type: "bin", col: backStart + 1, row: 0 },
      { id: "phone-table", name: "TELEFOON", type: "phone", col: backStart + 2, row: 0 },
      { id: "snacks", name: "SNACKBAK", type: "snacks", col: backStart + 3, row: 0 },
      { id: "fryer", name: "FRITUUR", type: "fryer", col: backStart + 4, row: 0 },
      { id: "plate", name: "BROODJE/BORD", type: "plate", col: backStart + 5, row: 0 }
    );
  } else {
    stations.push(
      { id: "phone-table", name: "TELEFOON", type: "phone", col: backStart, row: 0 },
      { id: "beer-tray", name: "BIERBLAD", type: "tray", col: backStart + 1, row: 0 },
      { id: "bin", name: "AFVALBAK", type: "bin", col: backStart + 2, row: 0 }
    );
  }

  const counterMap = new Map();
  const addCounter = (col, row) => counterMap.set(`${col},${row}`, { col, row });
  Array.from({ length: backWidth }, (_, index) => addCounter(backStart + index, 0));
  Array.from({ length: tileCount }, (_, index) => addCounter(startCol + index, 3));
  addCounter(startCol, 2);
  addCounter(endCol, 2);

  return {
    counters: [...counterMap.values()],
    stations,
    furniture: [
      { id: "table-1", col: 1, row: 6 },
      { id: "table-2", col: 8, row: 6 },
      { id: "table-3", col: 10, row: 5 }
    ],
    groupieSpot: {
      col: startCol + Math.floor(tileCount / 2),
      row: 4
    }
  };
}

export function loadBarLayout(levelIndex, level) {
  const fallback = createDefaultLayout(level);
  try {
    const saved = localStorage.getItem(`groupieCookedLayout-${levelIndex}`);
    if (!saved) return fallback;
    const layout = JSON.parse(saved);
    const migrated = upgradeSavedLayout(migrateDefaultStationPositions(layout, fallback, level), fallback);
    if (isValidLayout(migrated, fallback)) return migrated;
    console.warn("Saved GroupieCooked bar layout is invalid; using the default layout.");
  } catch (error) {
    console.warn("Could not load the saved GroupieCooked bar layout; using the default layout.", error);
  }
  return fallback;
}

function findNearestOpenCell(layout, preferred, avoidExtra = []) {
  const occupied = new Set([
    ...(layout.counters ?? []).map(({ col, row }) => `${col},${row}`),
    ...(layout.stations ?? []).map(({ col, row }) => `${col},${row}`),
    ...(layout.furniture ?? []).map(({ col, row }) => `${col},${row}`),
    ...avoidExtra.filter(Boolean).map(({ col, row }) => `${col},${row}`)
  ]);
  const candidates = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.columns; col += 1) {
      if (occupied.has(`${col},${row}`)) continue;
      const dist = Math.abs(col - preferred.col) + Math.abs(row - preferred.row);
      candidates.push({ col, row, dist });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0] ? { col: candidates[0].col, row: candidates[0].row } : { ...preferred };
}

function upgradeSavedLayout(layout, fallback) {
  if (!layout || !Array.isArray(layout.counters) || !Array.isArray(layout.stations) || !Array.isArray(layout.furniture)) {
    return layout;
  }
  const next = {
    ...layout,
    stations: layout.stations.map((station) => ({ ...station }))
  };
  const fallbackPhone = fallback.stations.find((station) => station.type === "phone");
  if (fallbackPhone && !next.stations.some((station) => station.id === fallbackPhone.id)) {
    const spot = findNearestOpenCell(next, fallbackPhone);
    next.stations.push({ ...fallbackPhone, col: spot.col, row: spot.row });
  }
  const hasValidGroupieSpot = next.groupieSpot
    && Number.isInteger(next.groupieSpot.col)
    && Number.isInteger(next.groupieSpot.row)
    && next.groupieSpot.col >= 0 && next.groupieSpot.col < GRID.columns
    && next.groupieSpot.row >= 0 && next.groupieSpot.row < GRID.rows
    && !next.counters.some((c) => c.col === next.groupieSpot.col && c.row === next.groupieSpot.row)
    && !next.stations.some((s) => s.col === next.groupieSpot.col && s.row === next.groupieSpot.row)
    && !next.furniture.some((f) => f.col === next.groupieSpot.col && f.row === next.groupieSpot.row);
  if (!hasValidGroupieSpot) {
    next.groupieSpot = findNearestOpenCell(next, fallback.groupieSpot);
  }
  return next;
}

function migrateDefaultStationPositions(layout, fallback, level) {
  if (!layout || !Array.isArray(layout.counters) || !Array.isArray(layout.stations)) return layout;
  const cells = (items) => items.map(({ col, row }) => `${col},${row}`).sort().join("|");
  if (cells(layout.counters) !== cells(fallback.counters)) return layout;
  const tileCount = Math.min(GRID.columns - 2, level.drinks.length * 2 + 2);
  const startCol = Math.floor((GRID.columns - tileCount) / 2);
  const legacyPositions = new Map();
  level.drinks.forEach((productId, index) => {
    const tapCol = startCol + 1 + index * 2;
    legacyPositions.set(`tap-${productId}`, { col: tapCol, row: 1 });
    legacyPositions.set(`glass-${productId}`, { col: tapCol + 1, row: 2 });
  });
  fallback.stations.forEach((station) => {
    if (!legacyPositions.has(station.id)) legacyPositions.set(station.id, station);
  });
  const stillDefault = layout.stations.every((station) => {
    const expected = legacyPositions.get(station.id);
    return expected && station.col === expected.col && station.row === expected.row;
  });
  if (!stillDefault) return layout;
  return {
    ...layout,
    stations: layout.stations.map((station) => {
      const current = fallback.stations.find((item) => item.id === station.id);
      return { ...station, col: current.col, row: current.row, accessSide: station.accessSide ?? "north" };
    })
  };
}

export function saveBarLayout(levelIndex, layout) {
  localStorage.setItem(`groupieCookedLayout-${levelIndex}`, JSON.stringify(layout));
}

export function validateLayoutAccessibility(layout) {
  const solid = new Set();
  layout.counters.forEach(({ col, row }) => solid.add(`${col},${row}`));
  layout.stations.forEach(({ col, row }) => solid.add(`${col},${row}`));
  layout.furniture.forEach(({ col, row }) => solid.add(`${col},${row}`));

  const inBounds = (col, row) => col >= 0 && col < GRID.columns && row >= 0 && row < GRID.rows;
  const isFree = (col, row) => inBounds(col, row) && !solid.has(`${col},${row}`);

  const visited = new Set();
  const components = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.columns; col += 1) {
      const key = `${col},${row}`;
      if (solid.has(key) || visited.has(key)) continue;
      const queue = [{ col, row }];
      const cells = new Set([key]);
      visited.add(key);
      for (let i = 0; i < queue.length; i += 1) {
        const current = queue[i];
        Object.values(SIDE_VECTORS).forEach((vec) => {
          const nc = current.col + vec.col;
          const nr = current.row + vec.row;
          const nKey = `${nc},${nr}`;
          if (isFree(nc, nr) && !visited.has(nKey)) {
            visited.add(nKey);
            cells.add(nKey);
            queue.push({ col: nc, row: nr });
          }
        });
      }
      components.push(cells);
    }
  }

  components.sort((a, b) => b.size - a.size);
  const mainArea = components[0] ?? new Set();
  const issues = [];
  const blockedStations = [];

  layout.stations.forEach((station) => {
    if (["tap", "glass", "bottle"].includes(station.type)) {
      const vec = SIDE_VECTORS[station.accessSide ?? "north"] ?? SIDE_VECTORS.north;
      const ac = station.col + vec.col;
      const ar = station.row + vec.row;
      if (!isFree(ac, ar)) {
        issues.push(`${station.name} is geblokkeerd aan de gele pijl-kant.`);
        blockedStations.push(station);
        return;
      }
      if (!mainArea.has(`${ac},${ar}`)) {
        issues.push(`${station.name} zit opgesloten en is niet bereikbaar vanuit de kroeg.`);
        blockedStations.push(station);
      }
      return;
    }
    const openNeighbors = Object.values(SIDE_VECTORS)
      .map((vec) => `${station.col + vec.col},${station.row + vec.row}`)
      .filter((key) => {
        const [nc, nr] = key.split(",").map(Number);
        return isFree(nc, nr);
      });
    if (!openNeighbors.length) {
      issues.push(`${station.name} is helemaal ingebouwd.`);
      blockedStations.push(station);
    } else if (!openNeighbors.some((key) => mainArea.has(key))) {
      issues.push(`${station.name} zit in een afgesloten deel van de bar.`);
      blockedStations.push(station);
    }
  });

  if (layout.groupieSpot) {
    const gsKey = `${layout.groupieSpot.col},${layout.groupieSpot.row}`;
    if (solid.has(gsKey) || !inBounds(layout.groupieSpot.col, layout.groupieSpot.row)) {
      issues.push("De Groupie-wachtplek staat op een bezet vak.");
      blockedStations.push({ ...layout.groupieSpot, name: "GROUPIE PLEK" });
    } else if (!mainArea.has(gsKey)) {
      issues.push("De Groupie-wachtplek is niet bereikbaar vanuit de zaal.");
      blockedStations.push({ ...layout.groupieSpot, name: "GROUPIE PLEK" });
    }
  }

  if (!mainArea.has("13,4")) {
    const hasOpenFloor = mainArea.size >= 12;
    if (!hasOpenFloor) issues.push("Er blijft te weinig open vloer over om te lopen.");
  }

  return {
    valid: issues.length === 0,
    issues,
    blockedStations
  };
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
      && station.productId === expected.productId
      && (station.accessSide === undefined || ACCESS_SIDES.includes(station.accessSide));
  });
  const furnitureIds = new Set(layout.furniture.map((item) => item.id));
  const furnitureMatch = furnitureIds.size === fallback.furniture.length
    && layout.furniture.every((item) => fallback.furniture.some((expected) => expected.id === item.id));
  const cellsByPosition = new Map();
  layout.counters.forEach((item) => {
    const key = `${item.col},${item.row}`;
    cellsByPosition.set(key, [...(cellsByPosition.get(key) ?? []), { kind: "counter" }]);
  });
  layout.stations.forEach((item) => {
    const key = `${item.col},${item.row}`;
    cellsByPosition.set(key, [...(cellsByPosition.get(key) ?? []), { kind: "station", type: item.type }]);
  });
  layout.furniture.forEach((item) => {
    const key = `${item.col},${item.row}`;
    cellsByPosition.set(key, [...(cellsByPosition.get(key) ?? []), { kind: "furniture" }]);
  });
  const positionsAreValid = [...cellsByPosition.values()].every((items) =>
    items.length === 1 || (items.length === 2
      && items.some((item) => item.kind === "counter")
      && items.some((item) => item.kind === "station" && ["tap", "glass", "bottle", "tray", "snacks", "fryer", "plate", "phone", "bin"].includes(item.type)))
  );
  return stationsMatch && furnitureMatch && positionsAreValid;
}
