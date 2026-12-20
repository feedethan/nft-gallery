import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { moveWithCollision, raycastColliders, FLOOR_TOP } from "../layout.js";

const WALK_SPEED = 4;
const SPRINT_SPEED = 7;
const CAM_DIST = 4.5;
const LOOK_SENSITITY = 0.0022;
const MIN_PITCH = 0.15;
const MAX_PITCH = 1.2;

/**
 * Third-person controller. Owns the shared player ref
 * ({ pos: [x, 0, z], yaw, pitch, moving, speed }): WASD moves the character
 * through moveWithCollision, the camera orbits behind it at CAM_DIST and is
 * pulled in by raycastColliders when a wall would be clipped. The character
 * model and the examine system read the same ref.
 */
export default function PlayerController({ enabled, colliders, player }) {
  const camera = useThree((s) => s.camera);
  const keys = useRef({ w: false, a: false, s: false, d: false, shift: false });
  const yaw = useRef(0);
  const pitch = useRef(0.5);

  useEffect(() => {
    const down = (e) => {
      const k = keys.current;
      if (e.code === "KeyW") k.w = true;
      if (e.code === "KeyS") k.s = true;
      if (e.code === "KeyA") k.a = true;
      if (e.code === "KeyD") k.d = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") k.shift = true;
    };
    const up = (e) => {
      const k = keys.current;
      if (e.code === "KeyW") k.w = false;
      if (e.code === "KeyS") k.s = false;
      if (e.code === "KeyA") k.a = false;
      if (e.code === "KeyD") k.d = false;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") k.shift = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // mouse look, only while locked
  useEffect(() => {
    if (!enabled) return;
    const onMove = (e) => {
      yaw.current -= e.movementX * LOOK_SENSITITY;
      pitch.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch.current - e.movementY * LOOK_SENSITITY));
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled]);

  useFrame((_, delta) => {
    const p = player.current;
    const k = keys.current;
    const moving = enabled && (k.w || k.s || k.a || k.d);
    p.moving = moving;
    p.speed = moving ? (k.shift ? SPRINT_SPEED : WALK_SPEED) : 0;

    if (moving) {
      const yawRad = yaw.current;
      const forward = [-Math.sin(yawRad), 0, -Math.cos(yawRad)];
      const right = [Math.cos(yawRad), 0, -Math.sin(yawRad)];
      const fAx = (k.w ? 1 : 0) - (k.s ? 1 : 0);
      const rAx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      const dir = [forward[0] * fAx + right[0] * rAx, forward[2] * fAx + right[2] * rAx];
      const moved = moveWithCollision([p.pos[0], 1.0 + FLOOR_TOP, p.pos[2]], dir, p.speed * Math.min(delta, 0.05), colliders);
      p.pos[0] = moved[0];
      p.pos[2] = moved[2];
    }
    p.yaw = yaw.current;

    // camera orbits behind the character
    const target = [p.pos[0], 1.3 + FLOOR_TOP, p.pos[2]];
    const cp = Math.cos(pitch.current);
    const sp = Math.sin(pitch.current);
    const camPos = [
      target[0] + Math.sin(yaw.current) * cp * CAM_DIST,
      target[1] + sp * CAM_DIST,
      target[2] + Math.cos(yaw.current) * cp * CAM_DIST,
    ];

    // keep the camera out of walls
    const head = [p.pos[0], 1.6 + FLOOR_TOP, p.pos[2]];
    const d = [camPos[0] - head[0], camPos[1] - head[1], camPos[2] - head[2]];
    const len = Math.hypot(d[0], d[1], d[2]);
    if (len > 0) {
      const ndir = [d[0] / len, d[1] / len, d[2] / len];
      const t = raycastColliders(head, ndir, colliders);
      if (t !== null && t < len) {
        camPos[0] = head[0] + ndir[0] * (t - 0.3);
        camPos[1] = head[1] + ndir[1] * (t - 0.3);
        camPos[2] = head[2] + ndir[2] * (t - 0.3);
      }
    }
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(target[0], target[1], target[2]);
  });

  return null;
}
