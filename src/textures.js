import * as THREE from "three";

/**
 * Procedural pixel-art textures for the voxel gallery.
 * Patterns are pure deterministic RGBA pixel arrays (testable without a DOM);
 * makeTexture wraps one into a THREE.CanvasTexture with nearest filtering
 * so the pixel look survives scaling.
 */

const SIZE = 16;

// deterministic pseudo-random in [0, 1) from integer coords
function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >> 13)) * 1274126177 | 0;
  return ((h ^ (h >> 16)) & 0xffffffff) / 0xffffffff;
}

function pixel(data, x, y, size, [r, g, b], alpha = 255) {
  const i = (y * size + x) * 4;
  data[i] = r;
  data[i + 1] = g;
  data[i + 2] = b;
  data[i + 3] = alpha;
}

function makePattern(draw) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  draw(data, SIZE, pixel, hash);
  return { size: SIZE, data };
}

// stone brick wall: mortar grid + per-brick color noise
function wallPattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const mortar = x % 4 === 0 || y % 4 === 0;
        const n = h(x, y, 1);
        if (mortar) put(data, x, y, size, [96, 92, 88]);
        else put(data, x, y, size, [150 + n * 40, 146 + n * 36, 140 + n * 34]);
      }
    }
  });
}

// wood floor: plank seams + grain noise
function floorPattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const seam = y % 8 === 0;
        const n = h(x, y, 2);
        if (seam) put(data, x, y, size, [62, 46, 32]);
        else put(data, x, y, size, [140 + n * 35, 96 + n * 30, 56 + n * 22]);
      }
    }
  });
}

// plaster ceiling: soft noise with occasional cracks
function ceilingPattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = h(x, y, 3);
        const crack = (x === 5 && y > 4 && y < 12) || (y === 9 && x > 4 && x < 11);
        if (crack) put(data, x, y, size, [120, 118, 114]);
        else put(data, x, y, size, [205 + n * 20, 202 + n * 20, 198 + n * 20]);
      }
    }
  });
}

// frame wood: vertical grain with darker streaks
function framePattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const streak = (x % 5 === 0) || (h(x, y, 4) > 0.82);
        if (streak) put(data, x, y, size, [96, 66, 38]);
        else put(data, x, y, size, [168 + h(x, y, 5) * 30, 118 + h(x, y, 6) * 26, 68 + h(x, y, 7) * 20]);
      }
    }
  });
}

// Minecraft-style face: skin background, dark pixel eyes and mouth
function facePattern() {
  return makePattern((data, size, put, h) => {
    const SKIN = [198, 139, 93];
    const DARK = [60, 42, 32];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let color = SKIN;
        // eyes (two 2x2 pixels) and mouth (3x1)
        const eye = (x >= 4 && x <= 5 && y >= 5 && y <= 6) || (x >= 10 && x <= 11 && y >= 5 && y <= 6);
        const mouth = x >= 6 && x <= 9 && y === 10;
        if (eye || mouth) color = DARK;
        else color = [SKIN[0] + h(x, y, 8) * 10 - 5, SKIN[1] + h(x, y, 9) * 10 - 5, SKIN[2] + h(x, y, 10) * 10 - 5];
        put(data, x, y, size, color);
      }
    }
  });
}

// grass block top: green pixel noise
function grassTopPattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = h(x, y, 11);
        put(data, x, y, size, [90 + n * 50, 140 + n * 40, 60 + n * 30]);
      }
    }
  });
}

// dirt: brown noise
function dirtPattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = h(x, y, 12);
        put(data, x, y, size, [110 + n * 45, 80 + n * 35, 50 + n * 25]);
      }
    }
  });
}

// cobblestone: gray with darker blobs
function cobblePattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const blob = h(x, y, 13) > 0.65;
        const n = h(x, y, 15);
        const base = blob ? 90 : 140;
        put(data, x, y, size, [base + n * 12 - 6, base + n * 12 - 6, base + n * 12 - 4]);
      }
    }
  });
}

// stone: flat gray with subtle noise
function stonePattern() {
  return makePattern((data, size, put, h) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = h(x, y, 14);
        put(data, x, y, size, [150 + n * 25, 150 + n * 25, 152 + n * 25]);
      }
    }
  });
}

function makeTexture(pattern) {
  const canvas = document.createElement("canvas");
  canvas.width = pattern.size;
  canvas.height = pattern.size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(pattern.size, pattern.size);
  img.data.set(pattern.data);
  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export { wallPattern, floorPattern, ceilingPattern, framePattern, facePattern, grassTopPattern, dirtPattern, cobblePattern, stonePattern, makeTexture };
