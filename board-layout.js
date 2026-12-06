const tableSides = ["left", "right", "top", "bottom"];
const boardUnit = 28;
const boardGap = 2;
const endTargetSize = 44;
const directions = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

function boardRect(tile, side, index, cx, cy, horizontal, dx, dy) {
  const width = boardUnit * (horizontal ? 2 : 1);
  const height = boardUnit * (horizontal ? 1 : 2);
  const reverse = dx < 0 || dy < 0;
  return {
    side, index, cx, cy, dx, dy, width, height, x: cx - width / 2, y: cy - height / 2,
    first: Number(reverse ? tile.right : tile.left), second: Number(reverse ? tile.left : tile.right), reverse,
  };
}

function socketAt(t, dx, dy) {
  // At a corner the new tile touches the side of the previous tile's outward half.
  const turning = t.side !== "center" && (dx !== t.dx || dy !== t.dy);
  return {
    x: t.cx + dx * t.width / 2 + (turning ? t.dx * boardUnit / 2 : 0),
    y: t.cy + dy * t.height / 2 + (turning ? t.dy * boardUnit / 2 : 0), dx, dy,
  };
}

function rectsIntersect(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width
    && a.y < b.y + b.height && b.y < a.y + a.height;
}

function routeBoard(board, across, down, clockwise, crossRun = 1, turnInward = false) {
  const opener = board.spinner;
  const center = boardRect(opener, "center", -1, 0, 0, opener.left !== opener.right, 0, 0);
  const tiles = [center];
  const ports = {};
  let bends = 0, straightTiles = 0, longestTail = 0, hasReturnCorner = false;
  for (const side of tableSides) {
    const [ux, uy] = directions[side];
    const limit = (ux ? across : down) * (2 * boardUnit + boardGap);
    const initialBends = bends;
    let previous = center, dx = ux, dy = uy, sign = 1, crossTiles = 0;
    board[side].forEach((tile, index) => {
      const double = tile.left === tile.right;
      // Doubles and their immediate connections stay crosswise on a straight run.
      if (index && !double && previous.first !== previous.second) {
        if (dx * ux + dy * uy === 0) {
          if (crossTiles >= crossRun && !(turnInward && sign < 0)) {
            sign *= -1;
            dx = sign * ux;
            dy = sign * uy;
            bends++;
          }
        } else {
          const edge = socketAt(previous, dx, dy);
          const distance = edge.x * ux + edge.y * uy;
          const boundary = sign > 0 ? limit : boardUnit;
          if ((boundary - distance) * sign < 2 * boardUnit) {
            if (bends === initialBends) longestTail = Math.max(longestTail, board[side].length - index);
            if (sign < 0) hasReturnCorner = true;
            const turn = turnInward && sign < 0 ? -clockwise : clockwise;
            dx = -uy * turn;
            dy = ux * turn;
            crossTiles = 0;
            bends++;
          }
        }
      }
      if (bends === initialBends) straightTiles++;
      if (dx * ux + dy * uy === 0) crossTiles++;
      const joint = socketAt(previous, dx, dy);
      const step = boardGap + (double ? boardUnit / 2 : boardUnit);
      previous = boardRect(tile, side, index, joint.x + dx * step, joint.y + dy * step,
        Boolean(dx) !== double, dx, dy);
      tiles.push(previous);
    });
    if (board[side].length || side === "left" || side === "right"
      || (opener.left === opener.right && board.left.length && board.right.length)) {
      ports[side] = socketAt(previous, dx, dy);
    }
  }
  const x = Math.min(...tiles.map(t => t.x)) - 3;
  const y = Math.min(...tiles.map(t => t.y)) - 3;
  const width = Math.max(...tiles.map(t => t.x + t.width)) + 3 - x;
  const height = Math.max(...tiles.map(t => t.y + t.height)) + 3 - y;
  return { tiles, ports, x, y, width, height, bends, straightTiles, longestTail, hasReturnCorner,
    route: { across, down, clockwise, crossRun, turnInward } };
}

function fitBoard(scene, w, h) {
  const radius = endTargetSize / 2;
  function frame(scale) {
    let x = scene.x * scale, y = scene.y * scale;
    let right = (scene.x + scene.width) * scale, bottom = (scene.y + scene.height) * scale;
    for (const p of Object.values(scene.ports)) {
      const cx = p.x * scale + p.dx * (radius + boardGap);
      const cy = p.y * scale + p.dy * (radius + boardGap);
      x = Math.min(x, cx - radius);
      y = Math.min(y, cy - radius);
      right = Math.max(right, cx + radius);
      bottom = Math.max(bottom, cy + radius);
    }
    return { x, y, width: right - x, height: bottom - y };
  }
  let scale = 1, f = frame(1);
  if (f.width > w - 4 || f.height > h - 4) {
    let low = 0, high = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2, box = frame(mid);
      if (box.width <= w - 4 && box.height <= h - 4) low = mid;
      else high = mid;
    }
    scale = low;
    f = frame(scale);
  }
  return { scale, offsetX: (w - f.width) / 2 - f.x, offsetY: (h - f.height) / 2 - f.y };
}

function projectEnds(scene, w, h) {
  const { scale, offsetX, offsetY } = scene;
  const size = endTargetSize, half = size / 2;
  const obstacles = scene.tiles.map(t => ({
    x: offsetX + t.x * scale, y: offsetY + t.y * scale, width: t.width * scale, height: t.height * scale,
  }));
  const ends = {};
  for (const [side, p] of Object.entries(scene.ports)) {
    const x = offsetX + p.x * scale, y = offsetY + p.y * scale;
    const cx = x + p.dx * (half + boardGap), cy = y + p.dy * (half + boardGap);
    let nearest = null, cost = Infinity;
    // Normally the button sits flush with its end. Leave room for folded neighbors on small screens.
    for (const outward of [0, 12, 24, 40, 56, 80]) {
      for (const lateral of [0, -12, 12, -24, 24, -44, 44, -68, 68, -92, 92]) {
        const nextCost = outward * outward + lateral * lateral;
        if (nextCost >= cost) continue;
        const tx = Math.max(half, Math.min(w - half, cx + p.dx * outward - p.dy * lateral));
        const ty = Math.max(half, Math.min(h - half, cy + p.dy * outward + p.dx * lateral));
        const rect = { x: tx - half, y: ty - half, width: size, height: size };
        if (obstacles.some(other => rectsIntersect(rect, other))) continue;
        nearest = { x: tx, y: ty, rect };
        cost = nextCost;
      }
      if (!cost) break;
    }
    if (!nearest) return null;
    obstacles.push(nearest.rect);
    ends[side] = { x: nearest.x, y: nearest.y, fromX: x, fromY: y };
  }
  return ends;
}

function dropSideAt(board, scene, sides, x, y, width, height, { lift = 0, previous = null } = {}) {
  if (!sides.length || !(width > 0 && height > 0 && x >= 0 && x <= width)) return null;
  const onFelt = py => py >= 0 && py <= height;
  const aimY = onFelt(y - lift) ? y - lift : y;
  if (!onFelt(aimY)) return null;
  if (!board.spinner) return sides.includes("right") ? "right" : null;
  if (!scene?.scale) return null;
  const legal = sides.filter(side => scene.ends[side]);
  if (legal.length < 2) return legal[0] ?? null;

  const half = endTargetSize / 2;
  const markerAt = py => legal.find(side => {
    const end = scene.ends[side];
    return Math.abs(x - end.x) <= half && Math.abs(py - end.y) <= half;
  });
  const tileAt = py => {
    const tx = (x - scene.offsetX) / scene.scale, ty = (py - scene.offsetY) / scene.scale;
    const tile = scene.tiles.find(t => tx >= t.x && tx <= t.x + t.width && ty >= t.y && ty <= t.y + t.height);
    if (!tile) return null;
    if (tile.side !== "center") return legal.includes(tile.side) && tile.index === board[tile.side].length - 1 ? tile.side : null;
    const dx = (tx - tile.cx) / (tile.width / 2), dy = (ty - tile.cy) / (tile.height / 2);
    const plain = board.spinner.left !== board.spinner.right;
    if ((plain ? Math.abs(dx) : Math.max(Math.abs(dx), Math.abs(dy))) < 0.18) return null;
    const side = plain || Math.abs(dx) > Math.abs(dy)
      ? dx < 0 ? "left" : "right" : dy < 0 ? "top" : "bottom";
    return legal.includes(side) && !board[side].length ? side : null;
  };
  const lifted = aimY !== y;
  const direct = (onFelt(y) && markerAt(y)) || (lifted && markerAt(aimY))
    || tileAt(aimY) || (lifted && onFelt(y) && tileAt(y));
  if (direct) return direct;

  // Partition the whole field by the visible connections, including displaced markers on a folded board.
  let best, held;
  for (const side of legal) {
    const p = scene.ends[side], dx = p.x - p.fromX, dy = p.y - p.fromY;
    const along = Math.max(0, Math.min(1, ((x - p.fromX) * dx + (aimY - p.fromY) * dy) / (dx * dx + dy * dy || 1)));
    const px = p.fromX + along * dx, py = p.fromY + along * dy;
    const candidate = { side, px, py, d2: (x - px) ** 2 + (aimY - py) ** 2 };
    if (!best || candidate.d2 < best.d2) best = candidate;
    if (side === previous) held = candidate;
  }
  // A small wobble across the dividing line should not change the highlighted end on release.
  if (held && held !== best && held.d2 - best.d2 <= 2 * 8 * Math.hypot(held.px - best.px, held.py - best.py)) return held.side;
  return best.side;
}

function layoutBoard(board, w = 1600, h = 1000, previousRoute = null) {
  const straight = routeBoard(board, Infinity, Infinity, 1);
  // Above this short-edge size, spend spare room on straighter runs, not bigger tiles.
  const readable = 20;
  let best = null, bestSize = -1, bestIsStable = false;
  function consider(scene, stable = false) {
    const minScale = bestSize / boardUnit;
    if (scene.width * minScale > w - 4 || scene.height * minScale > h - 4) return;
    if (bestSize === readable && scene.bends > best.bends) return;
    Object.assign(scene, fitBoard(scene, w, h));
    const size = Math.min(readable, Math.floor(scene.scale * boardUnit));
    if (size < bestSize) return;
    if (size === bestSize) {
      if (scene.bends > best.bends) return;
      if (scene.bends === best.bends && !stable && (bestIsStable || scene.straightTiles < best.straightTiles
        || (scene.straightTiles === best.straightTiles && scene.scale <= best.scale))) return;
    }
    if (scene.bends && scene.tiles.some((t, i) => scene.tiles.slice(0, i).some(p => rectsIntersect(t, p)))) return;
    scene.ends = projectEnds(scene, w, h);
    if (!scene.ends) return;
    best = scene;
    bestSize = size;
    bestIsStable = stable;
  }
  consider(straight);
  if (bestSize === readable) return best;
  if (previousRoute) {
    const { across, down, clockwise, crossRun, turnInward } = previousRoute;
    consider(routeBoard(board, across, down, clockwise, crossRun, turnInward), true);
    if (bestIsStable && bestSize === readable && best.bends === 1) return best;
  }
  const runs = count => [Infinity, ...Array.from({ length: Math.max(0, count - 1) }, (_, i) => count - i)];
  const horizontal = runs(Math.max(board.left.length, board.right.length));
  const vertical = runs(Math.max(board.top.length, board.bottom.length));
  const corners = [];
  for (const across of horizontal) {
    for (const down of vertical) {
      if (across === Infinity && down === Infinity) continue;
      for (const clockwise of [1, -1]) {
        const corner = routeBoard(board, across, down, clockwise, Infinity);
        if (!corner.bends) continue;
        consider(corner);
        corners.push({ across, down, clockwise, bends: corner.bends, tail: corner.longestTail });
      }
    }
  }
  // A return run can only add bends to its simple corner. Try it only if it can still win.
  for (const { across, down, clockwise, bends, tail } of corners) {
    if (bestSize === readable && bends >= best.bends) continue;
    for (let crossRun = tail - 1; crossRun >= 1; crossRun--) {
      const folded = routeBoard(board, across, down, clockwise, crossRun);
      consider(folded);
      if (folded.hasReturnCorner && !(bestSize === readable && best.bends < bends + 2)) {
        consider(routeBoard(board, across, down, clockwise, crossRun, true));
      }
    }
  }
  if (best) return best;
  // Reserve the four borders as tap lanes if the board is too cramped for buttons beside the tiles.
  const pad = endTargetSize + 4, half = endTargetSize / 2;
  const scale = Math.min(1, Math.max(1, w - 2 * pad) / straight.width, Math.max(1, h - 2 * pad) / straight.height);
  const offsetX = w / 2 - (straight.x + straight.width / 2) * scale;
  const offsetY = h / 2 - (straight.y + straight.height / 2) * scale;
  const ends = {};
  for (const [side, p] of Object.entries(straight.ports)) {
    ends[side] = { x: w / 2 + p.dx * (w / 2 - half), y: h / 2 + p.dy * (h / 2 - half),
      fromX: offsetX + p.x * scale, fromY: offsetY + p.y * scale };
  }
  return { ...straight, scale, offsetX, offsetY, ends };
}
