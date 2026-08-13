import { Poppins } from "next/font/google";
import "./globals.css";
import "./components.css";
import AppProviders from "./components/AppProviders";
import { getDefaultHeroPreloadAssets } from "./lib/heroMedia";

const { videoUrl: heroPreloadVideoUrl } = getDefaultHeroPreloadAssets();

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata = {
  title: "THE OH ! | Premium Oat Bowls",
  description: "THE OH ! crafts signature Premium Oat Bowls from the finest ingredients, thoughtfully prepared, nutritious, and delivered fresh to your door."
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={poppins.variable}
    >
      <head>
        <link
          rel="preload"
          as="video"
          href={heroPreloadVideoUrl}
          type="video/mp4"
        />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}



