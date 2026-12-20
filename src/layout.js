/**
 * Pure layout & collision math for the voxel gallery.
 * Hall: 30 (x) × 20 (z) × 6 (y). Walls are 0.5 thick on the perimeter.
 * Paintings: 1.7 × 1.9 frame footprint, 0.3 deep, hung in two rows.
 */

const WALL_THICKNESS = 1.0; // wall blocks are 1-unit cubes
export const FLOOR_TOP = 1.0; // grass surface height: the walking level everything stands on
const PAINTING_WIDTH = 1.7;
const PAINTING_HEIGHT = 1.9;
const PAINTING_DEPTH = 0.3;
const PUSHBACK_MARGIN = 0.5; // colliders are inflated by this so the player keeps clearance
const ROW_Y = [4.2, 2.0];

// per-wall painting counts: walls 0,1 get 13 (7+6), walls 2,3 get 12 (6+6)
const WALL_PLAN = [
  { plane: "x", side: -1, upper: 7, lower: 6 },
  { plane: "x", side: 1, upper: 7, lower: 6 },
  { plane: "z", side: -1, upper: 6, lower: 6 },
  { plane: "z", side: 1, upper: 6, lower: 6 },
];

/**
 * Distribute all NFTs over 4 walls, two rows each.
 * Returns { hall, walls: [{ id, paintings: [{ nft, position, rotationY }] }] }
 */
export function computeLayout(nfts, hall) {
  const walls = [];
  let idx = 0;
  WALL_PLAN.forEach((plan, wallId) => {
    const isXWall = plan.plane === "x";
    const length = isXWall ? hall.depth : hall.width;
    const face = (isXWall ? hall.width : hall.depth) / 2 * plan.side;
    // plane normal must point into the room
    const rotationY =
      plan.plane === "x" ? (plan.side < 0 ? Math.PI / 2 : -Math.PI / 2) :
      plan.side < 0 ? 0 : Math.PI;

    const paintings = [];
    for (const [row, count] of [[0, plan.upper], [1, plan.lower]]) {
      const spacing = length / count;
      for (let i = 0; i < count; i++) {
        const along = -length / 2 + spacing * (i + 0.5);
        // paintings hang just in front of the wall's inner face
        const offset = Math.sign(face) * (WALL_THICKNESS + 0.02);
        const position = isXWall
          ? [face - offset, ROW_Y[row], along]
          : [along, ROW_Y[row], face - offset];
        paintings.push({ nft: nfts[idx++], position, rotationY });
      }
    }
    walls.push({ id: wallId, paintings });
  });
  return { hall, walls };
}

/**
 * AABB colliders: 4 wall boxes + one per painting, each inflated by
 * PUSHBACK_MARGIN so the player keeps clearance from frames.
 */
export function computeColliders(layout) {

  const { hall } = layout;
  const colliders = [];
  const hw = hall.width / 2, hd = hall.depth / 2;
  // walls (0.5 thick, full height)
  colliders.push({ min: [-hw, 0, -hd], max: [-hw + WALL_THICKNESS, hall.height, hd] });
  colliders.push({ min: [hw - WALL_THICKNESS, 0, -hd], max: [hw, hall.height, hd] });
  colliders.push({ min: [-hw, 0, -hd], max: [hw, hall.height, -hd + WALL_THICKNESS] });
  colliders.push({ min: [-hw, 0, hd - WALL_THICKNESS], max: [hw, hall.height, hd] });
  // paintings
  for (const wall of layout.walls) {
    for (const p of wall.paintings) {
      const [x, y, z] = p.position;
      colliders.push({
        min: [x - PAINTING_WIDTH / 2 - PUSHBACK_MARGIN, y - PAINTING_HEIGHT / 2 - PUSHBACK_MARGIN, z - PAINTING_DEPTH / 2 - PUSHBACK_MARGIN],
        max: [x + PAINTING_WIDTH / 2 + PUSHBACK_MARGIN, y + PAINTING_HEIGHT / 2 + PUSHBACK_MARGIN, z + PAINTING_DEPTH / 2 + PUSHBACK_MARGIN],
      });
    }
  }
  return colliders;
}

function strictlyInside(v, min, max) {
  return v > min && v < max;
}

/**
 * Slab-method ray vs AABB. `dir` is a normalized direction; returns the
 * distance to the nearest hit (origin included), or null when the ray misses
 * every collider. Used for third-person camera collision.
 */
export function raycastColliders(origin, dir, colliders) {
  let nearest = null;
  for (const b of colliders) {
    let tmin = -Infinity;
    let tmax = Infinity;
    for (let i = 0; i < 3; i++) {
      const o = origin[i];
      const d = dir[i];
      if (Math.abs(d) < 1e-8) {
        if (o < b.min[i] || o > b.max[i]) {
          tmin = Infinity;
          tmax = -Infinity;
          break;
        }
        continue;
      }
      let t1 = (b.min[i] - o) / d;
      let t2 = (b.max[i] - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) {
        tmin = Infinity;
        tmax = -Infinity;
        break;
      }
    }
    if (tmax >= 0 && tmin !== Infinity) {
      const t = tmin >= 0 ? tmin : tmax;
      if (nearest === null || t < nearest) nearest = t;
    }
  }
  return nearest;
}

/**
 * Move a point along a 2D direction (x, z) with per-axis AABB pushback.
 * y never changes. Start-inside pushes out to the nearest face and blocks
 * the move; crossing/ending inside clamps to the facing face.
 */
export function moveWithCollision(pos, dir, distance, colliders) {
  const [dx, dz] = dir;
  const len = Math.hypot(dx, dz);
  if (len === 0) return [...pos];
  const step = distance / len;
  let nx = pos[0] + dx * step;
  let nz = pos[2] + dz * step;
  const y = pos[1];

  for (const b of colliders) {
    if (y <= b.min[1] || y >= b.max[1]) continue;
    // x axis (resolve with the pre-move z)
    if (pos[2] > b.min[2] && pos[2] < b.max[2]) {
      if (strictlyInside(pos[0], b.min[0], b.max[0])) {
        const toMin = pos[0] - b.min[0], toMax = b.max[0] - pos[0];
        nx = toMin < toMax ? b.min[0] : b.max[0];
      } else if (
        (nx < pos[0] && pos[0] > b.min[0] && nx < b.max[0]) ||
        (nx > pos[0] && pos[0] < b.max[0] && nx > b.min[0])
      ) {
        nx = nx < pos[0] ? b.max[0] : b.min[0];
      }
    }
  }
  for (const b of colliders) {
    if (y <= b.min[1] || y >= b.max[1]) continue;
    // z axis (resolve with the updated x)
    if (nx > b.min[0] && nx < b.max[0]) {
      if (strictlyInside(pos[2], b.min[2], b.max[2])) {
        const toMin = pos[2] - b.min[2], toMax = b.max[2] - pos[2];
        nz = toMin < toMax ? b.min[2] : b.max[2];
      } else if (
        (nz < pos[2] && pos[2] > b.min[2] && nz < b.max[2]) ||
        (nz > pos[2] && pos[2] < b.max[2] && nz > b.min[2])
      ) {
        nz = nz < pos[2] ? b.max[2] : b.min[2];
      }
    }
  }
  return [nx, y, nz];
}
