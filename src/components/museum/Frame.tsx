import React, {
  useState,
  useRef,
  useContext,
  forwardRef,
  Component,
} from "react";
import { useTexture, Text, useCursor, useFont } from "@react-three/drei";
import * as THREE from "three";
import { ImageMetadata } from "../../types/museum";
import { ZoomContext } from "../../contexts/ZoomContext";

interface FrameProps {
  position: [number, number, number];
  rotation: [number, number, number];
  image: ImageMetadata;
  index: number;
  onFrameClick?: (index: number) => void;
}

useFont.preload("/fonts/Inter_28pt-SemiBold.ttf");

// ─── Error Boundary (class component required by React) ──────────────────────
interface EBState {
  hasError: boolean;
}
class TextureErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  EBState
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.warn("TextureErrorBoundary caught:", error.message);
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

// ─── Inner frame that actually loads the texture ──────────────────────────────
interface FrameInnerProps extends FrameProps {
  meshRef: React.MutableRefObject<THREE.Mesh | null>;
}

const FrameInner: React.FC<FrameInnerProps> = ({
  position,
  rotation,
  image,
  index,
  onFrameClick,
  meshRef,
}) => {
  const [hovered, setHovered] = useState(false);
  const [linkHovered, setLinkHovered] = useState(false);

  const { zoomedFrameId } = useContext(ZoomContext);
  const isZoomed = zoomedFrameId === index;

  useCursor(hovered);
  useCursor(linkHovered);

  // Configure loader to use crossOrigin so Cloudinary images load in WebGL
  const texture = useTexture(image.url, (tex) => {
    if (Array.isArray(tex)) {
      tex.forEach((t) => {
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      });
    } else {
      tex.minFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
    }
  });

  const resolvedTexture = Array.isArray(texture) ? texture[0] : texture;

  const aspectRatio =
    resolvedTexture && resolvedTexture.image
      ? resolvedTexture.image.width / resolvedTexture.image.height
      : 1;
  const width = 1.5;
  const height = width / aspectRatio;

  const handleClick = () => {
    if (onFrameClick) onFrameClick(index);
  };

  return (
    <group position={position} rotation={rotation}>
      <mesh
        ref={meshRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={handleClick}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width + 0.1, height + 0.1, 0.1]} />
        <meshStandardMaterial color="#222" />

        <mesh position={[0, 0, 0.051]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial
            map={resolvedTexture}
            toneMapped={true}
            color="#ddd"
          />
        </mesh>
      </mesh>

      <mesh position={[width / 2 + 0.2, height / 2 - 0.2, -0.05]}>
        <Text
          position={[0, 0, 0.015]}
          fontSize={0.06}
          color="#eee"
          anchorX="left"
          anchorY="middle"
          maxWidth={0.7}
          textAlign="left"
          lineHeight={1.3}
          font="/fonts/Inter_28pt-SemiBold.ttf"
        >
          {`${image.title}\n${image.artist}${image.description ? `\n${image.description}` : ""}`}
        </Text>
      </mesh>

      {isZoomed && image.link && (
        <mesh
          position={[0, -height / 2 - 0.2, -0.04]}
          onClick={() => {
            window.open(image.link, "_blank", "noopener, noreferrer");
          }}
          onPointerOver={() => setLinkHovered(true)}
          onPointerOut={() => setLinkHovered(false)}
        >
          <group position={[0, 0, 0.06]}>
            <Text
              fontSize={0.08}
              color={linkHovered ? "#fff" : "#aaa"}
              font="/fonts/Inter_28pt-SemiBold.ttf"
            >
              Open source →
            </Text>
          </group>
          <boxGeometry args={[1, 0.2, 0.1]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}
    </group>
  );
};

// ─── Placeholder shown when texture fails to load ─────────────────────────────
const FramePlaceholder: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  image: ImageMetadata;
}> = ({ position, rotation, image }) => {
  const width = 1.5;
  const height = 1.5;
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.1]} />
        <meshStandardMaterial color="#222" />
        <mesh position={[0, 0, 0.051]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial color="#333" />
        </mesh>
      </mesh>
      <mesh position={[width / 2 + 0.2, height / 2 - 0.2, -0.05]}>
        <Text
          position={[0, 0, 0.015]}
          fontSize={0.06}
          color="#888"
          anchorX="left"
          anchorY="middle"
          maxWidth={0.7}
          font="/fonts/Inter_28pt-SemiBold.ttf"
        >
          {`${image.title}\nImage unavailable`}
        </Text>
      </mesh>
    </group>
  );
};

// ─── Public Frame component ───────────────────────────────────────────────────
const Frame = forwardRef<THREE.Mesh, FrameProps>(
  ({ position, rotation, image, index, onFrameClick }, ref) => {
    const internalRef = useRef<THREE.Mesh | null>(null);

    // Sync forwarded ref
    React.useEffect(() => {
      if (!internalRef.current) return;
      if (typeof ref === "function") {
        ref(internalRef.current);
      } else if (ref) {
        (ref as React.MutableRefObject<THREE.Mesh>).current =
          internalRef.current;
      }
    });

    return (
      <TextureErrorBoundary
        fallback={
          <FramePlaceholder
            position={position}
            rotation={rotation}
            image={image}
          />
        }
      >
        <FrameInner
          position={position}
          rotation={rotation}
          image={image}
          index={index}
          onFrameClick={onFrameClick}
          meshRef={internalRef}
        />
      </TextureErrorBoundary>
    );
  }
);

export default Frame;
