import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { moveWithCollision } from "../layout.js";

const WALK_SPEED = 4;
const SPRINT_SPEED = 7;
const HEAD_HEIGHT = 1.6;
const LOOK_SENSITITY = 0.0022;
const MAX_PITCH = 1.2;

/**
 * First-person controller. `enabled` (= pointer locked) gates both movement
 * and mouse look. Movement goes through moveWithCollision against the hall's
 * AABB colliders; camera pose is mutated through refs, never via setState.
 */
export default function PlayerController({ enabled, colliders, onMove }) {
  const camera = useThree((s) => s.camera);
  const keys = useRef({ w: false, a: false, s: false, d: false, shift: false });
  const yaw = useRef(0);
  const pitch = useRef(0);
  const bobTime = useRef(0);
  const moving = useRef(false);

  // YXZ euler order so yaw/pitch compose like a first-person camera
  useEffect(() => {
    camera.rotation.order = "YXZ";
  }, [camera]);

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
      pitch.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch.current - e.movementY * LOOK_SENSITITY));
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled]);

  useFrame((state, delta) => {
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;

    const k = keys.current;
    const isMoving = enabled && (k.w || k.s || k.a || k.d);
    if (isMoving !== moving.current) {
      moving.current = isMoving;
      onMove?.(isMoving, isMoving ? (k.shift ? SPRINT_SPEED : WALK_SPEED) : 0);
    }
    if (isMoving) {
      const yawRad = yaw.current;
      const forward = [-Math.sin(yawRad), 0, -Math.cos(yawRad)];
      const right = [Math.cos(yawRad), 0, -Math.sin(yawRad)];
      const fAx = (k.w ? 1 : 0) - (k.s ? 1 : 0);
      const rAx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      const dir = [forward[0] * fAx + right[0] * rAx, forward[2] * fAx + right[2] * rAx];
      const speed = k.shift ? SPRINT_SPEED : WALK_SPEED;
      const pos = moveWithCollision(camera.position.toArray(), dir, speed * Math.min(delta, 0.05), colliders);
      camera.position.set(pos[0], HEAD_HEIGHT, pos[2]);
      bobTime.current += delta * 10;
      camera.position.y = HEAD_HEIGHT + Math.sin(bobTime.current) * 0.04;
    } else {
      bobTime.current = 0;
      camera.position.y += (HEAD_HEIGHT - camera.position.y) * Math.min(1, delta * 10);
    }
  });

  return null;
}
