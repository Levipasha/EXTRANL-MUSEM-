import { MeshReflectorMaterial, useDetectGPU } from "@react-three/drei";
import React from "react";

interface FloorProps {
  width: number;
  length: number;
  position: [number, number, number];
}

const Floor: React.FC<FloorProps> = ({ width, length, position }) => {
  const GPUTier = useDetectGPU();
  // tier 0-1 = integrated / low-end GPUs
  const isLowGPU = GPUTier.isMobile || GPUTier.tier <= 1;

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, length]} />
      {isLowGPU ? (
        // Plain material costs 0 texture units vs MeshReflectorMaterial's ~3-4
        <meshStandardMaterial color="#080808" roughness={1} metalness={0.3} />
      ) : (
        <MeshReflectorMaterial
          blur={[300, 100]}
          mirror={0.5}
          resolution={512}
          mixBlur={1}
          mixStrength={80}
          roughness={1}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#050505"
          metalness={0.4}
        />
      )}
    </mesh>
  );
};

export default Floor;
