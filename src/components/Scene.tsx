import React, { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
  AdaptiveDpr,
  AdaptiveEvents,
  Environment,
  useDetectGPU,
} from "@react-three/drei";
import Museum from "./Museum";
import { ImageMetadata } from "../types/museum";
import { useAnimation } from "../contexts/AnimationContext";

interface SceneProps {
  images: ImageMetadata[];
}

const EmptyFallback = ({ onLoaded }: { onLoaded: () => void }) => {
  React.useEffect(() => {
    return () => {
      onLoaded();
    };
  }, [onLoaded]);

  return null;
};

/**
 * Separate component so useDetectGPU can run inside the Canvas context
 * (it needs the WebGL renderer to be available).
 */
const SceneContent: React.FC<{ images: ImageMetadata[]; onLoaded: () => void }> = ({
  images,
  onLoaded,
}) => {
  const gpu = useDetectGPU();
  // tier 0–1 = low-end / integrated GPUs (e.g., Intel UHD)
  const isLowGPU = gpu.tier <= 1 || gpu.isMobile;

  return (
    <>
      <AdaptiveDpr pixelated />
      <AdaptiveEvents />
      <color attach="background" args={["#000000"]} />

      <Suspense fallback={<EmptyFallback onLoaded={onLoaded} />}>
        <Museum images={images} isLowGPU={isLowGPU} />
        {/*
          Environment costs ~4-6 texture units on its own.
          Skip it on low-end GPUs to stay within the 16-unit budget;
          Museum.tsx adds ambient + directional fallback lights instead.
        */}
        {!isLowGPU && <Environment preset="city" />}
      </Suspense>
    </>
  );
};

const Scene: React.FC<SceneProps> = ({ images }) => {
  const { sceneOpacity, sceneBlur, handleAssetsLoaded } = useAnimation();

  return (
    <div
      className="absolute inset-0 w-full h-full"
      style={{
        opacity: sceneOpacity,
        filter: `blur(${sceneBlur}px)`,
        transition: "opacity 1.5s ease-in-out, filter 1s ease-out",
      }}
    >
      <Canvas
        shadows={false}          // disabling shadows frees shadow-map texture units
        camera={{
          position: [0, 2, 14],
          fov: 60,
        }}
        dpr={[1, 2]}             // tightened upper bound (was 1.5-2.5) to save VRAM
        gl={{ antialias: false }} // saves 1-2 texture units on low-end devices
      >
        {/* NOTE: <Preload all /> was removed — it forced all textures into GPU at
            once, directly causing the "Trying to use 16 texture units" overflow. */}
        <SceneContent images={images} onLoaded={handleAssetsLoaded} />
      </Canvas>
    </div>
  );
};

export default Scene;
