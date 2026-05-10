import React, { useRef } from "react";
import * as THREE from "three";
import Frame from "./museum/Frame";
import Room from "./museum/Room";
import { calculateFramePositions } from "../utils/framePositioning";
import { defaultRoomDimensions } from "../config/roomConfig";
import { ImageMetadata } from "../types/museum";
import { BakeShadows } from "@react-three/drei";
import { ZoomProvider } from "../contexts/ZoomContext";
import { CameraManager } from "./museum/CameraManager";
import SpotlightGroup from "./museum/SpotlightGroup";
import { useTour } from "../contexts/TourContext";
import CeilingLight from "./museum/CeilingLight";

interface MuseumProps {
  images: ImageMetadata[];
  /** Passed from Scene after GPU detection; skips heavy effects on integrated GPUs */
  isLowGPU?: boolean;
}

const Museum: React.FC<MuseumProps> = ({ images, isLowGPU = false }) => {
  const { currentFrameIndex, setCurrentFrameIndex, startTour, quitTour } =
    useTour();
  const frameRefs = useRef<(THREE.Mesh | null)[]>([]);

  React.useEffect(() => {
    frameRefs.current = frameRefs.current.slice(0, images.length);
    while (frameRefs.current.length < images.length) {
      frameRefs.current.push(null);
    }
  }, [images.length]);

  const { framePositions, frameRotations } = calculateFramePositions(
    defaultRoomDimensions,
    images.length
  );

  return (
    <ZoomProvider>
      <CameraManager
        onFrameChange={setCurrentFrameIndex}
        currentFrameIndex={currentFrameIndex}
        frameRefs={frameRefs as React.MutableRefObject<THREE.Mesh[]>}
        imagesCount={images.length}
      />
      <BakeShadows />

      <group>
        <Room
          width={defaultRoomDimensions.width}
          length={defaultRoomDimensions.length}
          height={defaultRoomDimensions.height}
          wallTiltAngle={defaultRoomDimensions.wallTiltAngle}
        />

        {images.map((image, index) => {
          if (index < framePositions.length) {
            return (
              <React.Fragment key={index}>
                <Frame
                  position={framePositions[index]}
                  rotation={frameRotations[index]}
                  image={image}
                  index={index}
                  ref={(el) => {
                    frameRefs.current[index] = el;
                  }}
                  onFrameClick={(idx) => {
                    if (setCurrentFrameIndex) {
                      if (idx === currentFrameIndex) {
                        quitTour();
                        setCurrentFrameIndex(-1);
                      } else {
                        startTour();
                        setCurrentFrameIndex(idx);
                      }
                    }
                  }}
                />
              </React.Fragment>
            );
          }
          return null;
        })}

        {/*
          Lighting strategy:
          - Low GPU: simple ambient + directional only (0 texture units used for lights)
          - High GPU: full spotlight rig + ceiling decorative lights
          Each THREE.SpotLight with castShadow=true consumes 1 shadow-map texture unit.
          With 16 total units available and Environment + frames + floor already using
          ~10 units, we must keep light count minimal on low-end GPUs.
        */}
        <ambientLight intensity={isLowGPU ? 1.2 : 0.3} />
        <directionalLight intensity={isLowGPU ? 2.0 : 2.5} position={[0, -100, 5]} />

        {!isLowGPU && (
          <>
            <SpotlightGroup roomHeight={defaultRoomDimensions.height} />
            <CeilingLight position={[-0.75, 3.95, 5]} />
            <CeilingLight position={[0.75, 3.95, 5]} />
            <CeilingLight position={[-0.95, 3.95, 8]} />
            <CeilingLight position={[0.95, 3.95, 8]} />
            <CeilingLight position={[-1.15, 3.95, 11]} />
            <CeilingLight position={[1.15, 3.95, 11]} />
          </>
        )}
      </group>
    </ZoomProvider>
  );
};

export default Museum;
