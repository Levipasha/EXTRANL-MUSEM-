import { useState, useEffect } from "react";
import { ImageMetadata } from "./types/museum";
import { drawingImages } from "./config/imagesConfig";
import SwipeableContainer from "./components/ui/SwipeableContainer";
import { TourProvider } from "./contexts/TourContext";
import { AnimationProvider } from "./contexts/AnimationContext";
import Scene from "./components/Scene";
import UIElements from "./components/ui/UIElements";

function App() {
  const [images, setImages] = useState<ImageMetadata[]>([]);
  const PROD_API_URL = "https://sverx.nanoprofiles.com/api";
  // Always use VITE_API_URL if set, otherwise always fall back to production.
  // Never try localhost — the backend is deployed remotely.
  const apiBaseUrl: string =
    (import.meta as any)?.env?.VITE_API_URL || PROD_API_URL;

  useEffect(() => {
    let active = true;

    const mapGalleryToMuseum = (items: any[]): ImageMetadata[] =>
      (items || [])
        .filter((item) => item?.image?.url && item?.name)
        .map((item) => ({
          url: item.image.url,
          title: item.name,
          artist: "ArtArtist",
          date: "",
          description: item?.bio || item?.image?.alt || item.name || "Gallery artwork",
          link: "",
        }));

    const loadImages = async () => {
      if (!apiBaseUrl) {
        // Prevent showing unrelated fallback assets in production when API is not configured.
        if (active) setImages([]);
        return;
      }
      try {
        const response = await fetch(`${apiBaseUrl}/gallery?limit=80&galleryType=3d-gallery`);
        if (!response.ok) throw new Error("Failed gallery fetch");
        const data = await response.json();
        const mapped = mapGalleryToMuseum(data?.items || []);
        if (active) {
          // In dev with no remote images yet, show local stubs so museum isn't empty
          const isDev = (import.meta as any)?.env?.DEV === true;
          setImages(mapped.length ? mapped : isDev ? drawingImages : []);
        }
      } catch (error) {
        const isDev = (import.meta as any)?.env?.DEV === true;
        if (active) setImages(isDev ? drawingImages : []);
      }
    };

    loadImages();
    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  return (
    <div className="relative w-full h-screen">
      <AnimationProvider>
        <TourProvider totalFrames={images.length}>
          <SwipeableContainer>
            <Scene images={images} />
            <UIElements />
          </SwipeableContainer>
        </TourProvider>
      </AnimationProvider>
    </div>
  );
}

export default App;
