import type { MetadataRoute } from "next";

/** Makes Aether installable as an app on Android, iOS and desktop (Add to Home screen / Install). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aether",
    short_name: "Aether",
    description: "Every leading AI model behind one quiet interface. Chat, talk, build.",
    start_url: "/chat",
    display: "standalone",
    background_color: "#09090a",
    theme_color: "#09090a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New chat", url: "/chat" },
      { name: "API keys", url: "/keys" },
    ],
  };
}
