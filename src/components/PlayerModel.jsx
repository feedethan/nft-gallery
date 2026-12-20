import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { facePattern, makeTexture } from "../textures.js";
import { FLOOR_TOP } from "../layout.js";

const SKIN = "#c68b5d";
const SHIRT = "#3b5a8a";
const PANTS = "#5a4a3a";
const SHOE = "#3a2f24";
const HAIR = "#4a3220";

/**
 * Procedural Minecraft-style character (Steve-like): blocky head with a
 * pixel face, torso, arms and legs. The outer group is placed at the
 * player's feet and rotated to face the camera yaw; limbs swing on a walk
 * cycle driven by the shared player ref.
 *
 * Props: player — ref to { pos: [x, y, z], yaw, moving, speed }
 */
export default function PlayerModel({ player }) {
  const root = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const leftArm = useRef();
  const rightArm = useRef();

  const faceTex = useMemo(() => makeTexture(facePattern()), []);
  const skinMat = useMemo(() => new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.75 }), []);
  const shirtMat = useMemo(() => new THREE.MeshStandardMaterial({ color: SHIRT, roughness: 0.8 }), []);
  const pantsMat = useMemo(() => new THREE.MeshStandardMaterial({ color: PANTS, roughness: 0.8 }), []);
  const shoeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: SHOE, roughness: 0.85 }), []);
  // head: face texture on the front face, plain skin on the rest
  const headMats = useMemo(
    () => [skinMat, skinMat, skinMat, skinMat, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.75 }), skinMat],
    [skinMat, faceTex]
  );

  useFrame((state, delta) => {
    const p = player.current;
    const swingTarget = p.moving ? Math.sin(state.clock.elapsedTime * 10) * 0.55 : 0;
    const lerp = Math.min(1, delta * 12);
    for (const limb of [leftLeg, rightLeg, leftArm, rightArm]) {
      const target = (limb === leftLeg || limb === rightArm) ? swingTarget : -swingTarget;
      limb.current.rotation.x += (target - limb.current.rotation.x) * lerp;
    }
    root.current.position.set(p.pos[0], FLOOR_TOP + (p.moving ? Math.sin(state.clock.elapsedTime * 10) * 0.03 : 0), p.pos[2]);
    // the face texture sits on the model's +z side; forward at yaw is -z,
    // so the model is rotated by yaw + PI to face away from the camera
    root.current.rotation.y = p.yaw + Math.PI;
  });

  return (
    <group ref={root} position={[player.current.pos[0], FLOOR_TOP, player.current.pos[2]]} rotation={[0, player.current.yaw + Math.PI, 0]}>
      {/* legs: pivot at hips */}
      <group ref={leftLeg} position={[-0.21, 0.95, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <boxGeometry args={[0.2, 0.9, 0.2]} />
          <meshStandardMaterial color={PANTS} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.88, 0]} castShadow>
          <boxGeometry args={[0.22, 0.14, 0.24]} />
          <meshStandardMaterial color={SHOE} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.21, 0.95, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <boxGeometry args={[0.2, 0.9, 0.2]} />
          <meshStandardMaterial color={PANTS} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.88, 0]} castShadow>
          <boxGeometry args={[0.22, 0.14, 0.24]} />
          <meshStandardMaterial color={SHOE} roughness={0.85} />
        </mesh>
      </group>

      {/* torso */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <boxGeometry args={[0.8, 0.8, 0.4]} />
        <meshStandardMaterial color={SHIRT} roughness={0.8} />
      </mesh>

      {/* arms: pivot at shoulders, sleeve + skin */}
      <group ref={leftArm} position={[-0.5, 1.7, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.22, 0.3, 0.22]} />
          <meshStandardMaterial color={SHIRT} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.5, 0]} castShadow>
          <boxGeometry args={[0.2, 0.44, 0.2]} />
          <meshStandardMaterial color={SKIN} roughness={0.75} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.5, 1.7, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.22, 0.3, 0.22]} />
          <meshStandardMaterial color={SHIRT} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.5, 0]} castShadow>
          <boxGeometry args={[0.2, 0.44, 0.2]} />
          <meshStandardMaterial color={SKIN} roughness={0.75} />
        </mesh>
      </group>

      {/* head with pixel face on the front */}
      <mesh position={[0, 2.05, 0]} castShadow material={headMats}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
      </mesh>

      {/* hair: cap on top of the head, covers the hairline but not the eyes */}
      <mesh position={[0, 2.27, 0]} castShadow>
        <boxGeometry args={[0.64, 0.22, 0.64]} />
        <meshStandardMaterial color={HAIR} roughness={0.85} />
      </mesh>
    </group>
  );
}
