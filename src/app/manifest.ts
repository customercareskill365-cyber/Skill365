import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skill 365 — Learning Hub",
    short_name: "Skill 365",
    description:
      "Self-paced recorded courses, production-ready digital products, and live expert webinars built for continuous learning.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8FF",
    theme_color: "#0037B0",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
