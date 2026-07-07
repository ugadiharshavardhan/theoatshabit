"use client";

import { Music } from "lucide-react";
import SafeImage from "./SafeImage";
import { BRAND_LOGO } from "../lib/productImages";
import { useSiteAudio } from "./SiteAudioProvider";

const MUSIC_ORBITS = [
  { className: "hero-music-orbit-1", size: 15 },
  { className: "hero-music-orbit-2", size: 13 },
  { className: "hero-music-orbit-3", size: 14 },
  { className: "hero-music-orbit-4", size: 12 },
  { className: "hero-music-orbit-5", size: 13 },
  { className: "hero-music-orbit-6", size: 12 }
];

export default function HeroBrandLogo() {
  const { hasAudio, muted } = useSiteAudio();

  return (
    <div className="hero-brand-audio">
      {hasAudio &&
        MUSIC_ORBITS.map((orbit) => (
          <span
            key={orbit.className}
            className={`hero-music-orbit ${orbit.className}${muted ? " is-muted" : " is-playing"}`}
            aria-hidden="true"
          >
            <Music size={orbit.size} strokeWidth={2.2} />
          </span>
        ))}

      <div className="hero-brand-logo-btn" aria-hidden="true">
        <SafeImage src={BRAND_LOGO} alt="THE OH ! Logo" className="hero-brand-logo" hideOnError />
      </div>
    </div>
  );
}
