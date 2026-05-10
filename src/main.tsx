import { createRoot } from "react-dom/client";
import * as THREE from "three";
import App from "./App.tsx";
import "./index.css";

// Allow Cloudinary (and other CORS-enabled) images to load inside WebGL textures
THREE.DefaultLoadingManager.onStart = () => {};
const origLoad = THREE.TextureLoader.prototype.load;
THREE.TextureLoader.prototype.load = function (url, onLoad, onProgress, onError) {
  this.crossOrigin = "anonymous";
  return origLoad.call(this, url, onLoad, onProgress, onError);
};

createRoot(document.getElementById("root")!).render(<App />);
