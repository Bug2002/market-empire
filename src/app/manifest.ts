import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Market Empire: From a Small Room to a Billionaire Lifestyle",
    short_name: "Market Empire",
    description:
      "A deep trading, AI, startup, crypto mining, business and billionaire lifestyle simulation starting in Ahmedabad.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#070b12",
    theme_color: "#0b1420",
    categories: ["games", "finance", "simulation"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
