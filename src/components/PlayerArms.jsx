import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

const SKIN = "#c68b5d";
const SLEEVE = "#4a6b8a";

/**
 * First-person blocky arms (Minecraft style), mounted as children of the
 * camera. `moving` + `speed` drive a pendulum swing; at rest they lerp back.
 */
export default function PlayerArms({ moving, speed = 0 }) {
  const group = useRef();
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    camera.add(group.current);
    return () => camera.remove(group.current);
  }, [camera]);

  useFrame((state, delta) => {
    const target = moving ? Math.sin(state.clock.elapsedTime * 10) * 0.5 * Math.min(speed, 1) : 0;
    group.current.rotation.x += (target - group.current.rotation.x) * Math.min(1, delta * 12);
  });

  return (
    <group ref={group}>
      <Arm position={[-0.28, -0.25, -0.55]} />
      <Arm position={[0.28, -0.25, -0.55]} />
    </group>
  );
}

function Arm({ position }) {
  return (
    <group position={position}>
      {/* sleeve (upper) */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.2, 0.24, 0.2]} />
        <meshStandardMaterial color={SLEEVE} roughness={0.8} />
      </mesh>
      {/* skin (lower) */}
      <mesh position={[0, -0.22, 0]}>
        <boxGeometry args={[0.18, 0.48, 0.18]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
    </group>
  );
}
