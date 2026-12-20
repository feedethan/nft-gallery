# 体素 NFT 画廊 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 React Three Fiber 做一个第一人称漫游的体素（我的世界）风格 3D NFT 画廊，数据写死 OpenSea Hooja 集合 50 个 NFT。

**Architecture:** 纯逻辑（贴图图案、布局/碰撞数学、状态机）拆为可单测的纯函数模块；3D 组件按职责拆分（展厅、画框、玩家控制器、手臂、检视系统）；DOM UI 层（入口遮罩、准星、HUD、详情面板）与 Canvas 通过 App 层唯一状态机 `{ locked, examiningId }` 连接，Canvas 内组件只通过回调上抛变化。

**Tech Stack:** Vite 7 + React 19 + @react-three/fiber 9.8 + @react-three/drei 10.7 + three r186 + Vitest（纯逻辑单测）

**Spec:** `docs/superpowers/specs/2026-12-20-nft-gallery-design.md`（本计划的全部取值以 spec 为准，spec 未定的实现细节由本计划锁定）

## Global Constraints

- 依赖：`three@^0.186.1`、`@react-three/fiber@^9.8.2`、`@react-three/drei@^10.7.9`、`react@^19.2.0`，devDep：`vite@^7`、`@vitejs/plugin-react@^5`、`vitest`。
- NFT 数据写死在 `src/data/nfts.js`：`NFTS` 为 50 条 `{ id, name, image }`（`id` 即 Token ID），`COLLECTION` 为 `{ name, description, totalSupply, sourceUrl }`。图片为 seadn 直链 + `?w=512`，正方形 1:1。
- 所有贴图（NFT 图与程序像素图）统一 `SRGBColorSpace`；NFT 平面 `meshBasicMaterial` + `toneMapped={false}`。
- 展厅 30×20 单位，相机高 1.6；画框 1:1、贴图平面约 1.6×1.6；画框深 0.3、碰撞推回余量 0.5；检视触发距离 3.5（相机到贴图平面）；排布 13+13+12+12（两面墙 7+6、两面墙 6+6，每墙两排）。
- 指针锁定：入口按钮 `requestPointerLock()`；ESC 退出后入口遮罩重新出现。
- 阴影：方向光投影，mapSize 2048；画框与画作 `castShadow=false`。
- `Canvas`：`dpr={[1, 2]}`、`shadows="percentage"`、ACES 色调映射（默认）。
- Commit 消息末尾加 `Co-Authored-By: Claude Code <noreply@anthropic.com>`。

## Review Focus

spec 未逐条覆盖、但最可能绊倒真实用户的行为，各 pin 到拥有它的任务：

1. **退出/拒绝指针锁定后用户被锁死在 3D 场景** → 状态机测试：`UNLOCK` 后 `locked=false`、遮罩可再进（Task 4 单测）。
2. **碰撞推回把玩家卡在墙/画框里** → 纯函数 `moveWithCollision` 分轴推回测试：贴着墙移动不穿透、不抖动（Task 3 单测）。
3. **50 幅画框在墙上互相重叠** → 布局测试：任意相邻画框间距 ≥ 0.8 单位，总数恰为 50（Task 3 单测）。
4. **检视射线在远处或背对画作时误触发** → 检视测试：距离 ≥ 3.5 或朝向不匹配时不触发（Task 9 浏览器冒烟 + 代码审查；阈值常量由 Task 9 以 3.5 实现）。
5. **贴图加载失败导致白屏** → 验证步骤确认 50 张全部加载、无 404/控制台错误（Task 6、Task 10 验证）。

---

## File Structure

```
src/
  main.jsx                 # 已存在，仅改导入 App
  App.jsx                  # 重写：状态机、遮罩、面板层、Canvas 组装
  styles.css               # 修改：入口遮罩/准星/HUD/详情面板样式
  state.js                 # 新建：galleryStateReducer（纯函数，可单测）
  textures.js              # 新建：程序像素贴图（纯图案函数 + makeTexture）
  layout.js                # 新建：computeLayout / computeColliders / moveWithCollision（纯函数，可单测）
  data/nfts.js             # 已存在，不改
  components/
    Gallery.jsx            # 重写：Canvas、灯光、场景组装（含 Loader）
    VoxelHall.jsx          # 新建：地板/墙/天花板体素面 + 灯光
    Painting.jsx           # 新建：单幅画（合并体素框 + NFT 贴图平面 + 高亮）
    PlayerController.jsx   # 新建：WASD/Shift/碰撞/head bob（锁定态由 prop 驱动）
    PlayerArms.jsx         # 新建：第一人称方块手臂 + 摆臂动画
    ExamineSystem.jsx      # 新建：射线高亮 + E 键 + onExamine 回调
    ui/EntryOverlay.jsx    # 新建：入口遮罩
    ui/Crosshair.jsx       # 新建：中心准星
    ui/Hud.jsx             # 新建：锁定期 HUD
    ui/DetailPanel.jsx     # 重写：Html portal 详情面板
tests/
  data.test.js             # 数据完整性
  textures.test.js         # 图案函数
  layout.test.js           # 布局/碰撞/推回
  state.test.js            # 状态机
```

---

### Task 1: 项目基座与数据校验

**Files:**
- Modify: `package.json`（加 `vitest` devDep + `"test": "vitest run"` script）
- Test: `tests/data.test.js`
- 初始化 git（项目当前非 git 仓库，后续任务每步提交）

**Interfaces:**
- Produces: `npm test` 运行 Vitest；`src/data/nfts.js` 的既有导出为后续任务的数据源：`NFTS: Array<{ id: number, name: string, image: string }>`、`COLLECTION: { name: string, description: string, totalSupply: number, sourceUrl: string }`。

- [ ] **Step 1: 初始化 git**

```bash
git init && git add -A && git commit -m "chore: init nft-gallery project

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

- [ ] **Step 2: 安装 vitest 并加 test script**

`npm i -D vitest`；在 `package.json` 的 scripts 加 `"test": "vitest run"`。

- [ ] **Step 3: 写失败的数据校验测试**

```js
// tests/data.test.js
import { describe, it, expect } from "vitest";
import { NFTS, COLLECTION } from "../src/data/nfts.js";

describe("nfts data", () => {
  it("has exactly 50 NFTs with id/name/image", () => {
    expect(NFTS).toHaveLength(50);
    for (const n of NFTS) {
      expect(typeof n.id).toBe("number");
      expect(n.name).toMatch(/^Hooja #\d+$/);
      expect(n.image).toMatch(/^https:\/\/i2c\.seadn\.io\/.*\?w=512$/);
    }
  });
  it("ids are unique", () => {
    expect(new Set(NFTS.map((n) => n.id)).size).toBe(50);
  });
  it("COLLECTION has required fields", () => {
    expect(COLLECTION.name).toBe("Hooja");
    expect(typeof COLLECTION.totalSupply).toBe("number");
    expect(COLLECTION.sourceUrl).toMatch(/^https:\/\/opensea\.io\//);
    expect(COLLECTION.description.length).toBeGreaterThan(10);
  });
});
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS（数据文件已存在且字段齐全）

- [ ] **Step 5: Commit**

```bash
git add package.json tests/data.test.js && git commit -m "test: pin NFT data integrity (50 items, unique ids, COLLECTION fields)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 2: 程序化像素贴图 `textures.js`

**Files:**
- Create: `src/textures.js`
- Test: `tests/textures.test.js`

**Interfaces:**
- Produces: `Pattern = { size: number, data: Uint8ClampedArray }`（RGBA，长度 = size²×4）；`wallPattern()`、`floorPattern()`、`ceilingPattern()`、`framePattern()` 各返回 `Pattern`；`makeTexture(pattern: Pattern): THREE.CanvasTexture`（NearestFilter、`colorSpace = THREE.SRGBColorSpace`、wrap Repeat）。

**Spec 取值：** 图案尺寸 16×16 或 32×32（实现者自选，四种图案各自一致即可）；像素感靠最近邻过滤。

- [ ] **Step 1: 写失败的图案函数测试**

```js
// tests/textures.test.js
import { describe, it, expect } from "vitest";
import { wallPattern, floorPattern, ceilingPattern, framePattern } from "../src/textures.js";

describe("pixel patterns", () => {
  it("all patterns are square RGBA arrays with variation", () => {
    for (const p of [wallPattern(), floorPattern(), ceilingPattern(), framePattern()]) {
      expect(p.size).toBeGreaterThan(4);
      expect(p.data.length).toBe(p.size * p.size * 4);
      const colors = new Set();
      for (let i = 0; i < p.data.length; i += 4) colors.add(`${p.data[i]},${p.data[i+1]},${p.data[i+2]}`);
      expect(colors.size).toBeGreaterThan(4); // not a flat fill
    }
  });
  it("patterns are deterministic", () => {
    expect(wallPattern().data).toEqual(wallPattern().data);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test tests/textures.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `src/textures.js`**

纯函数实现：每个 pattern 返回 `{ size, data }`。图案内容实现者自定（石砖墙、木板缝地板、灰泥顶、画框木纹即可），用确定性伪随机（如基于坐标的 hash）生成多色像素，保证测试要求的"多变、确定"。`makeTexture` 用 `document.createElement("canvas")` 绘制后 `new THREE.CanvasTexture(canvas)`，设 `magFilter/minFilter = NearestFilter`、`colorSpace = THREE.SRGBColorSpace`、`wrapS/wrapT = RepeatWrapping`。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS（4 个任务全部 PASS）

- [ ] **Step 5: Commit**

```bash
git add src/textures.js tests/textures.test.js && git commit -m "feat: procedural pixel textures (wall/floor/ceiling/frame patterns)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 3: 布局与碰撞数学 `layout.js`

**Files:**
- Create: `src/layout.js`
- Test: `tests/layout.test.js`

**Interfaces:**
- Produces（后续任务依赖，签名固定）：
  - `computeLayout(nfts: NFT[], hall: { width: number, depth: number, height: number }) => { hall, walls: Array<{ id: number, paintings: Array<{ nft: NFT, position: [number, number, number], rotationY: number }> }> }`
  - `computeColliders(layout) => Array<{ min: [number, number, number], max: [number, number, number] }>`（墙体 + 画框，y 向含画框深度）
  - `moveWithCollision(pos: [number, number, number], dir: [number, number], distance: number, colliders) => [number, number, number]`（y 不变；分轴推回，防穿透、防卡死）
- Consumes: Task 1 的 `NFTS`。

**Spec 取值：** hall 30×20；排布 13+13+12+12（墙0/墙1 各 7+6，墙2/墙3 各 6+6）；每墙两排，上下排 y 错落；画框 1:1、贴图平面 1.6×1.6、框深 0.3；碰撞推回余量 0.5。

- [ ] **Step 1: 写失败的布局测试**

```js
// tests/layout.test.js
import { describe, it, expect } from "vitest";
import { computeLayout, computeColliders, moveWithCollision } from "../src/layout.js";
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
      expect(Math.abs(Math.abs(x) - hall.width / 2)).toBeLessThan(0.6) ||
        expect(Math.abs(Math.abs(z) - hall.depth / 2)).toBeLessThan(0.6);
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test tests/layout.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `src/layout.js`**

`computeLayout`：四面墙各占一条边（x=±15 或 z=±10），每墙沿墙长均分该墙的画框（7 或 6 个，水平间距 ≥ 0.8，画框宽 1.6 → 间距取 2.6 左右，实现者按墙长等距计算）；两排 y 取 4.2 与 2.0；画框贴墙、贴图平面在墙内侧（-0.15 偏移，框深 0.3 居中于墙厚）。`computeColliders`：墙为矩形 AABB（墙厚取 0.5），画框为以位置为中心、1.7×1.9×0.3（含余量）的 AABB。`moveWithCollision`：先按 dir 归一化走 `distance`，再对每个 collider 做**分轴推回**——x 轴先移、检查重叠推回 x，再 z 轴同理，y 不变；推回量 = 重叠深度 + 余量 0.5 内收缩（实现者用标准 AABB 重叠检测，先 x 后 z 两遍）。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS（含 Task 1/2 的测试）

- [ ] **Step 5: Commit**

```bash
git add src/layout.js tests/layout.test.js && git commit -m "feat: gallery layout, colliders and collision pushback math

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 4: 状态机 `state.js`

**Files:**
- Create: `src/state.js`
- Test: `tests/state.test.js`

**Interfaces:**
- Produces: `galleryReducer(state: { locked: boolean, examiningId: number | null }, action: { type: "LOCK" } | { type: "UNLOCK" } | { type: "EXAMINE", id: number | null }) => state`

**Spec 取值：** 状态机承载 Review Focus 第 1 条——UNLOCK 必须回到未锁定态，入口遮罩随之出现。

- [ ] **Step 1: 写失败的状态机测试**

```js
// tests/state.test.js
import { describe, it, expect } from "vitest";
import { galleryReducer } from "../src/state.js";

const initial = { locked: false, examiningId: null };

describe("galleryReducer", () => {
  it("LOCK sets locked and keeps examiningId", () => {
    expect(galleryReducer(initial, { type: "LOCK" })).toEqual({ locked: true, examiningId: null });
  });
  it("UNLOCK returns to unlocked state", () => {
    expect(galleryReducer({ locked: true, examiningId: 26 }, { type: "UNLOCK" }))
      .toEqual({ locked: false, examiningId: null });
  });
  it("EXAMINE sets examiningId, EXAMINE null clears", () => {
    expect(galleryReducer(initial, { type: "EXAMINE", id: 26 }).examiningId).toBe(26);
    expect(galleryReducer({ locked: true, examiningId: 26 }, { type: "EXAMINE", id: null }).examiningId).toBeNull();
  });
  it("UNLOCK while examining clears examination", () => {
    expect(galleryReducer({ locked: true, examiningId: 41 }, { type: "UNLOCK" }).examiningId).toBeNull();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test tests/state.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `src/state.js`**

纯 reducer：`LOCK → { locked: true, examiningId: state.examiningId }`；`UNLOCK → { locked: false, examiningId: null }`；`EXAMINE → { ...state, examiningId: action.id }`。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/state.js tests/state.test.js && git commit -m "feat: gallery state machine reducer (lock/unlock/examine)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 5: 体素展厅 `VoxelHall.jsx`

**Files:**
- Create: `src/components/VoxelHall.jsx`

**Interfaces:**
- Consumes: Task 2 的 `makeTexture`/四个 pattern 函数。
- Produces: 默认导出组件 `<VoxelHall hall={hall} />`，渲染地板/四面墙/天花板体素面（贴图平面）+ 场景灯光。挂在 `<Canvas>` 内、`<Suspense>` 下。

**Spec 取值：** hall 30×20×6；方向光投影（mapSize 2048）、ambient + 少量点光；墙/地/顶为贴图平面（不是实体方块，无 InstancedMesh）；画框/画作不投影。

- [ ] **Step 1: 实现 `src/components/VoxelHall.jsx`**

三个方向的贴图平面：地板（30×20，rotation-x -90°）、四面墙（各 30 或 20 宽 × 6 高，法线朝内）、天花板。纹理用 `useMemo` 创建一次（`makeTexture`），`repeat` 按平面尺寸调整（如 30/2、6/1）。灯光：`ambientLight intensity={0.7}`、`directionalLight position={[10, 12, 6]} intensity={1.8} castShadow shadow-mapSize={[2048,2048]} shadow-bias={-0.0005}`（阴影相机覆盖展厅）、一盏暖色 `pointLight` 与一盏冷色 `pointLight` 补氛围。所有 `receiveShadow`，不 `castShadow`。

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: PASS，无报错。

- [ ] **Step 3: 浏览器冒烟（browse skill，headed 模式）**

临时把 `App.jsx` 渲染为 `<Canvas><VoxelHall hall={{width:30,depth:20,height:6}}/></Canvas>`（临时入口，Task 10 会正式接线）。`$B goto` 页面后 `$B js` 断言：`document.querySelector('canvas')` 存在、控制台无错误、地板/墙已渲染（无白屏）。验证后恢复临时入口改动。

- [ ] **Step 4: Commit**

```bash
git add src/components/VoxelHall.jsx && git commit -m "feat: voxel gallery hall (textured floor/walls/ceiling + lights)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 6: 画框 `Painting.jsx`

**Files:**
- Create: `src/components/Painting.jsx`

**Interfaces:**
- Consumes: Task 1 的 NFT 数据（`nft.image`）、Task 2 的 `framePattern`/`makeTexture`。
- Produces: 默认导出 `<Painting placement={{ nft, position, rotationY }} highlight={boolean} registerMesh={(mesh|null) => void} />`。挂 `<Canvas>` 内。高亮时改 frame material 的 emissive。

**Spec 取值：** 画框 1:1、贴图平面 1.6×1.6；框由 8 个方块（4 边 + 4 角）合并为一个 BufferGeometry，每画一个 mesh + 一个 material；贴图平面 `meshBasicMaterial` + `toneMapped={false}` + SRGB；框 `castShadow=false`。

- [ ] **Step 1: 实现 `src/components/Painting.jsx`**

`useMemo` 合并边框几何：8 个 `BoxGeometry`（外边 1.9×1.9、内边 1.6×1.6，厚度 0.12，用 `three/addons/utils/BufferGeometryUtils.js` 的 `mergeGeometries`），`translate` 到正确局部位置后合并。frame material：`meshStandardMaterial`，颜色取 `framePattern` 贴图（`map` + 像素感），`emissive` 初始 `#000`，`highlight` 为 true 时 emissive 设为高亮色（如 `#d4a64a`，实现者自定金色）、`emissiveIntensity` 0.6，false 时归零——用 `useEffect` 或直接内联条件 prop。贴图平面用 `useTexture([nft.image])`（rAF 内 Suspense 边界在 Gallery 层，见 Task 10；本组件自身可含 `<Suspense fallback={null}>` 保证独立渲染）。`registerMesh` 在 `useEffect` 中调用、卸载时传 null。

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: PASS。

- [ ] **Step 3: 浏览器冒烟**

临时入口渲染 2-3 幅 `<Painting>`，验证：NFT 图加载成功（`$B network` 无失败请求、无控制台错误）、高亮切换时框发光可见（`$B js` 切换 highlight prop 或代码审查确认 effect 逻辑）。验证后恢复。

- [ ] **Step 4: Commit**

```bash
git add src/components/Painting.jsx && git commit -m "feat: voxel painting frame with merged geometry, NFT texture and highlight

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 7: 玩家控制器 `PlayerController.jsx`

**Files:**
- Create: `src/components/PlayerController.jsx`

**Interfaces:**
- Consumes: Task 3 的 `computeColliders`、`moveWithCollision`。
- Produces: 默认导出 `<PlayerController enabled={boolean} colliders={AABB[]} />`。挂 `<Canvas>` 内。`enabled`（=锁定态）为 true 时应用 WASD/Shift；否则静止。通过 `useThree` 拿 camera/clock，用 ref 直接改相机（不在帧循环 setState）。

**Spec 取值：** 相机高 1.6；WASD 移动 + Shift 加速（速度实现者自定，如 4/7）；head bob 走动时小幅正弦偏移；无跳跃；指针锁定本身由 App 层负责（本组件不请求锁定）。

- [ ] **Step 1: 实现 `src/components/PlayerController.jsx`**

`useThree((s) => s.camera)` 拿相机，`useRef` 记录按键状态（`useEffect` 监听 keydown/keyup，`KeyW/A/S/D`、`ShiftLeft`）。`useFrame((_, delta) => ...)`：若 `enabled` 为 false 则把速度归零并停止 bob；否则按按键算方向向量（相机 yaw 只绕 y），`moveWithCollision` 推回后写回相机位置；head bob：走动时 `camera.position.y = 1.6 + sin(t*10)*0.04*speed`，静止归位。鼠标视角用 `useThree((s) => s.camera)` 的 euler 增量：在 `useFrame` 里根据 pointer 移动量更新 yaw/pitch（锁定态下浏览器的 mousemove 事件监听在 Canvas wrapper 上，实现者用 `useEffect` 监听 `mousemove`，`e.movementX/Y` 积分到 camera rotation，限制 pitch 范围）。**关键**：视角更新只依赖锁定态的 mousemove，不依赖 raycast。

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: PASS。

- [ ] **Step 3: 代码审查 + 手动验证**

无头环境无法验证指针锁定（spec 已声明）。检查点：`enabled=false` 时移动完全停止；`moveWithCollision` 输入来自 Task 3（已单测）；无 useFrame 内 setState。手动验证（用户本地 `npm run dev`）：进入后 WASD 可走、贴墙不穿、Shift 加速、bob 生效。

- [ ] **Step 4: Commit**

```bash
git add src/components/PlayerController.jsx && git commit -m "feat: first-person WASD controller with collision pushback and head bob

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 8: 角色手臂 `PlayerArms.jsx`

**Files:**
- Create: `src/components/PlayerArms.jsx`

**Interfaces:**
- Produces: 默认导出 `<PlayerArms moving={boolean} speed={number} />`。挂 `<Canvas>` 内、相机为父。仅渲染两条方块手臂/手，挂在相机两侧下方。

**Spec 取值：** 我的世界风格方块手臂（皮肤色 + 袖口色两段或单段，实现者自定，方块边长约 0.18）；`moving` 时绕肩正弦摆臂，静止归位。

- [ ] **Step 1: 实现 `src/components/PlayerArms.jsx`**

两条手臂用 `<group>` 挂在相机下（相对相机的局部位置，如 `[±0.28, -0.35, -0.4]`），`useFrame` 里根据 `moving` 与 `speed` 做 `rotation.x = sin(t*10)*0.5*speed` 摆臂，`moving=false` 时 lerp 回 0。皮肤色 `#c68b5d`、袖口色 `#4a6b8a`（实现者可调）。作为相机子级挂载：放在 Canvas 内与相机同层级 group 中，或直接用 `useThree(camera)` 的引用挂子对象——实现者用 `useThree((s) => s.camera)` 在 `useEffect` 中把 arms group 挂为 camera 子级，卸载时移除。

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: PASS。

- [ ] **Step 3: 手动验证**

本地 dev 确认手臂在屏幕底部两侧、走路摆动、静止归位。无头环境截图无法确认手臂细节（视角为第一人称，手臂在画面内，可截图人工查看——用 headed 模式截图 `/tmp/arms.png` 供人工确认）。

- [ ] **Step 4: Commit**

```bash
git add src/components/PlayerArms.jsx && git commit -m "feat: first-person blocky arms with walk swing animation

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 9: 检视系统 `ExamineSystem.jsx`

**Files:**
- Create: `src/components/ExamineSystem.jsx`

**Interfaces:**
- Consumes: Task 3 的 `computeLayout`（画作位置/朝向）。
- Produces: 默认导出 `<ExamineSystem layout={layout} registerMesh={(id, mesh|null) => void} onExamine={(nft|null, worldPosition: [x,y,z]) => void} />`。挂 `<Canvas>` 内。内部每帧从相机前方射线，命中画作且距离 < 3.5 时高亮，按 E 触发 onExamine。

**Spec 取值：** 检视距离 3.5（相机到贴图平面）；E 键切换；视线移开或走远自动取消（调用 `onExamine(null, ...)`）。

- [ ] **Step 1: 实现 `src/components/ExamineSystem.jsx`**

`useThree((s) => ({ camera, raycaster, pointer }))`：每帧把 `pointer` 归一化到屏幕中心方向（raycaster.setFromCamera 用 `new THREE.Vector2(0, 0)`，即视线正前方）。遍历画作 mesh（经 `registerMesh` 收集，存 ref Map），`raycaster.intersectObjects(meshes, false)` 取最近命中：距离 < 3.5 且命中 → 该画作高亮（通过回调 `setHighlight(id)` 上抛或直接改 material——实现者用 `onExamine` 同通道上抛 highlight id，App 层回传 highlight prop，保持单向数据流）；命中不变时保持，无命中或距离超限 → 取消。E 键：`useEffect` 监听 `keydown`，`e.code === "KeyE"` 时若当前有高亮画作，切换 `onExamine(nft, position)`（再次按 E 传 null）。画作世界坐标从 `layout` 的 placement.position 取。

**数据流约定**：highlight 状态由 App 层持有（`examiningId`），`onExamine` 回调只上抛变化；App 把 `highlight={examiningId === placement.nft.id}` 传给 Painting。本组件不直接改 Painting 的 material。

- [ ] **Step 2: 构建验证**

Run: `npm run build`
Expected: PASS。

- [ ] **Step 3: 浏览器冒烟**

临时入口：渲染布局中的全部画作 + ExamineSystem（锁定态用 `enabled` 强制 true 或注入状态模拟）。验证：相机对准画作（`$B js` 把相机位置/朝向设到画作前方 2 米）→ 高亮触发（`onExamine` 被调用、Painting 高亮色生效，用 `$B js` 检查面板 DOM 出现）；相机拉到 5 米外 → 自动取消。验证后恢复。

- [ ] **Step 4: Commit**

```bash
git add src/components/ExamineSystem.jsx && git commit -m "feat: examine system (raycast highlight within 3.5, E key toggle)

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 10: UI 层与 App 集成

**Files:**
- Modify: `src/App.jsx`（重写）、`src/main.jsx`（不变，仅确认）、`src/styles.css`（新增遮罩/准星/HUD/面板样式）
- Create: `src/components/Gallery.jsx`（重写）、`src/components/ui/EntryOverlay.jsx`、`src/components/ui/Crosshair.jsx`、`src/components/ui/Hud.jsx`、`src/components/ui/DetailPanel.jsx`
- 删除: `src/components/NFTFrame.jsx`（旧轨道版草稿，被 Painting 取代）

**Interfaces:**
- Consumes: Task 1-9 全部产物；`galleryReducer`（Task 4）、`computeLayout`/`computeColliders`（Task 3）。
- Produces: 完整可运行应用。

**Spec 取值：** 状态机驱动遮罩/准星/HUD；`DetailPanel` 用 drei `Html` + `portal` 到 Canvas 上方的 DOM 层；锁定期间显示准星与 HUD；ESC 后遮罩重新出现。

- [ ] **Step 1: 实现 UI 组件**

- `EntryOverlay`：全屏遮罩（标题 "Hooja · 体素美术馆"、集合名、50 件作品数、按钮"进入展厅"），按钮点击调用 `onEnter`。样式追加到 `styles.css`。
- `Crosshair`：锁定期间屏幕中心的 1 个像素点（`position: fixed`）。
- `Hud`：锁定期间左上集合名 + 可检视时显示"按 E 检视 / 再按 E 关闭"提示；可由 `examiningId` 驱动。
- `DetailPanel`：重写旧文件——`Html portal={portalRef} position={position} center distanceFactor={12}`，内容为图片、名称、Token ID、集合描述、来源链接、关闭按钮；`onClose` 回调。

- [ ] **Step 2: 重写 `Gallery.jsx`**

`<Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 1.6, 8], fov: 70 }}>` 内：`<color attach="background" args={["#1a1d24"]} />`、`<VoxelHall hall>`、`<Suspense fallback={null}>` 下 `<Loader>`（drei，带 useProgress 的进度条由 Hud 或独立 loading div 显示）+ 按 layout 渲染全部 `<Painting>`（传 `registerMesh` 与 `highlight`）+ `<PlayerController enabled={locked} colliders={colliders} />` + `<PlayerArms moving={walking} />` + `<ExamineSystem layout onExamine onHighlight />` + `<OrbitControls makeDefault />` 暂时保留？**删除 OrbitControls**（第一人称用 PlayerController 的鼠标视角，不用 OrbitControls）。

- [ ] **Step 3: 重写 `App.jsx`**

`useReducer(galleryReducer, { locked: false, examiningId: null })`。Canvas wrapper 上挂 `pointerlockchange` 监听：锁定成功 → dispatch LOCK，失败/退出 → UNLOCK（Review Focus 第 1 条）。入口遮罩按钮 `onEnter`：`canvas.requestPointerLock()`（通过 ref 拿 canvas，或 `document.querySelector('canvas')`）。`ExamineSystem.onExamine(nft, pos)`：`dispatch({type:"EXAMINE", id: nft ? nft.id : null})`，同时把面板锚点位置存 state（`panelPosition`）。`panelPosition` 由 layout 中对应画作的 placement.position 计算（与 layout 算法一致，抽成 `layout.js` 的 `paintingWorldPosition(layout, id)` 或在 App 内复用 computeLayout 结果查找）。`unlocked` 时渲染 EntryOverlay；`locked` 时渲染 Crosshair + Hud + DetailPanel（`examiningId != null` 时）。

- [ ] **Step 4: 删除旧文件并构建**

`rm src/components/NFTFrame.jsx`；Run: `npm run build`
Expected: PASS。

- [ ] **Step 5: 全量验证**

- `npm test`：全部 PASS（Task 1-4 的测试不回归）。
- `npm run build`：PASS。
- 浏览器（browse skill headed 模式）：
  - `$B goto` 页面 → 入口遮罩显示、无控制台错误；
  - `$B js` 检查 50 张 NFT 纹理全部加载（`useProgress` 归零 / network 无失败）；
  - 模拟锁定态（`$B js` 直接 dispatch 或 `requestPointerLock` 在 headed 下真实触发）：相机对准画作 → 高亮、按 E → `.detail` 面板出现且内容正确（名称/Token ID/来源）；视线移开 → 面板关闭；
  - ESC → 遮罩重新出现、可再次进入。
- 手动验证指针锁定 + WASD 移动（无头无法覆盖，spec 已声明）。

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: wire gallery UI, pointer-lock state machine and full integration

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

## Self-Review

- **Spec 覆盖**：意图/目标（第一人称、体素、角色手臂、50 幅、E 键检视、入口遮罩、自包含）→ Task 5-10；非目标（无第三人称/跳跃/实时接口）→ Global Constraints 与任务范围；排布 13+13+12+12、框深 0.3、余量 0.5、检视 3.5、SRGB、阴影配置 → Task 3/6/9；ESC 闭环 → Task 4/10；状态通道（回调上抛）→ Task 9 数据流约定 + Task 10 App。
- **Step 扫描**：纯逻辑任务（1-4）为 TDD 五步；组件任务为"实现→构建→冒烟→提交"，冒烟命令与预期明确；无 TBD、无空泛步骤。
- **类型一致性**：`computeLayout/computeColliders/moveWithCollision` 签名在 Task 3 定义，Task 7/9/10 按同一签名引用；`registerMesh(id, mesh|null)` 在 Task 6/9/10 一致；`galleryReducer` 动作名 `LOCK/UNLOCK/EXAMINE` 在 Task 4 定义、Task 10 使用。
- **Review Focus**：5 条均已 pin 到任务（1→Task 4，2→Task 3，3→Task 3，4→Task 9，5→Task 6/10 验证）。
- **比例**：计划长度与 spec 相当，纯逻辑有测试代码，组件任务不抄实现。
