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
  const defaultProdApiUrl = "https://server-one-psi-87.vercel.app/api";
  const isLocalHost = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  const apiBaseUrl =
    (import.meta as any)?.env?.VITE_API_URL ||
    (isLocalHost ? "http://localhost:5000/api" : defaultProdApiUrl);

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
          setImages(mapped.length ? mapped : isLocalHost ? drawingImages : []);
        }
      } catch (error) {
        if (active) setImages(isLocalHost ? drawingImages : []);
      }
    };

    loadImages();
    return () => {
      active = false;
    };
  }, [apiBaseUrl, isLocalHost]);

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
