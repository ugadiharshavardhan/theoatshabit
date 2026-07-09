import { Playfair_Display, Cormorant_Garamond, Inter, Poppins, Peddana, Cinzel } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "./components.css";
import AppProviders from "./components/AppProviders";
import { getDefaultHeroPreloadAssets } from "./lib/heroMedia";

const { videoUrl: heroPreloadVideoUrl } = getDefaultHeroPreloadAssets();

const dreamAvenue = localFont({
  src: "./fonts/DreamAvenue.ttf",
  variable: "--font-dream-avenue",
  display: "swap",
  weight: "400",
  style: "normal",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "600", "700"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const peddana = Peddana({
  subsets: ["telugu"],
  variable: "--font-peddana",
  weight: ["400"],
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata = {
  title: "THE OH ! | Artisan Premium Oat Bowls",
  description: "THE OH ! crafts signature Premium Oat Bowls from the finest ingredients, thoughtfully prepared, honestly nutritious, and delivered fresh to your door."
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${dreamAvenue.variable} ${playfair.variable} ${cormorant.variable} ${inter.variable} ${poppins.variable} ${peddana.variable} ${cinzel.variable}`}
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


