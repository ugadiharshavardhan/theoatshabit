import { Playfair_Display, Cormorant_Garamond, Inter, Poppins, Peddana, Cinzel } from "next/font/google";
import "./globals.css";
import "./components.css";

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
  title: "The OH | Premium Modern Japanese Dining",
  description: "Starbucks Reserve × Fine Dining × Modern Japanese UI. A premium cloud kitchen experience.",
  icons: {
    icon: "/theoh.jpg"
  }
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${cormorant.variable} ${inter.variable} ${poppins.variable} ${peddana.variable} ${cinzel.variable}`}
    >
      <head>
        <link rel="icon" href="/theoh.jpg" sizes="any" />
      </head>
      <body>{children}</body>
    </html>
  );
}


