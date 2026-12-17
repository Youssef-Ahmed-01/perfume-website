import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "مونتو Fragrances",
    short_name: "MONTU",
    description: "مونتو fragrances for Egypt. Cash on Delivery, prices in EGP.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3EEDF",
    theme_color: "#252722",
    icons: [
      { src: "/brand/montu-favicon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/montu-favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
