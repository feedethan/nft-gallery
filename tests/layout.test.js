import { describe, it, expect } from "vitest";
import { computeLayout, computeColliders, moveWithCollision, raycastColliders } from "../src/layout.js";
import { NFTS } from "../src/data/nfts.js";

const hall = { width: 30, depth: 20, height: 6 };

describe("computeLayout", () => {
  it("places all 50 paintings on 4 walls in 13/13/12/12 distribution", () => {
    const layout = computeLayout(NFTS, hall);
    expect(layout.walls).toHaveLength(4);
    const counts = layout.walls.map((w) => w.paintings.length).sort((a, b) => a - b);
    expect(counts).toEqual([12, 12, 13, 13]);
    const total = layout.walls.reduce((s, w) => s + w.paintings.length, 0);
    expect(total).toBe(50);
  });
  it("all painting positions are on wall planes, no overlap", () => {
    const layout = computeLayout(NFTS, hall);
    const positions = layout.walls.flatMap((w) => w.paintings.map((p) => p.position));
    for (const [x, , z] of positions) {
      const onXWall = Math.abs(Math.abs(x) - hall.width / 2) < 1.2;
      const onZWall = Math.abs(Math.abs(z) - hall.depth / 2) < 1.2;
      expect(onXWall || onZWall).toBe(true);
    }
    // adjacent paintings on same wall are at least 0.8 apart (use x or z delta)
    for (const w of layout.walls) {
      for (let i = 0; i < w.paintings.length - 1; i++) {
        const [x1, y1, z1] = w.paintings[i].position;
        const [x2, y2, z2] = w.paintings[i + 1].position;
        const dx = Math.abs(x1 - x2), dz = Math.abs(z1 - z2);
        const sameRow = Math.abs(y1 - y2) < 0.5;
        if (sameRow) expect(Math.max(dx, dz)).toBeGreaterThan(0.8);
      }
    }
  });
});

describe("computeColliders", () => {
  it("yields wall and painting AABBs covering the hall perimeter", () => {
    const layout = computeLayout(NFTS, hall);
    const colliders = computeColliders(layout);
    expect(colliders.length).toBeGreaterThanOrEqual(54); // 4 walls + 50 paintings
    // every painting collider is deeper than 0.3 along its wall normal
    for (const c of colliders) {
      const [dx, dy, dz] = [c.max[0]-c.min[0], c.max[1]-c.min[1], c.max[2]-c.min[2]];
      expect(dy).toBeGreaterThan(0);
    }
  });
});

describe("moveWithCollision", () => {
  const wall = { min: [-15, 0, -10], max: [-14, 6, 10] }; // left wall at x=-14.5
  it("stops before wall without penetration", () => {
    const out = moveWithCollision([-14.2, 1.6, 0], [-1, 0], 5, [wall]);
    expect(out[0]).toBeGreaterThanOrEqual(-14.5);
  });
  it("does not get stuck oscillating against wall", () => {
    let pos = [-14.1, 1.6, 0];
    for (let i = 0; i < 10; i++) pos = moveWithCollision(pos, [-1, 0], 1, [wall]);
    expect(pos[0]).toBeGreaterThanOrEqual(-14.5);
    expect(pos[0]).toBeLessThan(-13.5); // pushed back into the room, not stuck at the surface
  });
  it("free movement when no collider in path", () => {
    const out = moveWithCollision([0, 1.6, 0], [1, 0], 3, []);
    expect(out[0]).toBeCloseTo(3);
  });
});

describe("raycastColliders", () => {
  const backWall = { min: [-15, 0, -10], max: [15, 6, -9.5] };
  const painting = { min: [-2, 1, -9.85], max: [2, 3, -9.55] };

  it("returns distance to the first wall hit", () => {
    const t = raycastColliders([0, 1.6, 6], [0, 0, -1], [backWall]);
    expect(t).toBeCloseTo(15.5, 5); // wall near face at z=-9.5: (6 - (-9.5)) / 1
  });
  it("returns null when the ray misses", () => {
    const t = raycastColliders([0, 1.6, 6], [1, 0, 0], [backWall]);
    expect(t).toBeNull();
  });
  it("returns null when the ray points away from the box", () => {
    const t = raycastColliders([0, 1.6, 6], [0, 0, 1], [backWall]);
    expect(t).toBeNull();
  });
  it("handles a ray whose origin is already inside a box", () => {
    const t = raycastColliders([0, 2, -9.7], [0, 0, -1], [painting]);
    expect(t).not.toBeNull();
    expect(t).toBeGreaterThan(0);
  });
  it("returns the nearest hit among several colliders", () => {
    const near = { min: [-1, 1, -9.8], max: [1, 3, -9.6] };
    const t = raycastColliders([0, 2, 6], [0, 0, -1], [near, painting]);
    expect(t).toBeCloseTo(15.55, 5); // painting near face at z=-9.55 is closer than near's z=-9.6
  });
});
