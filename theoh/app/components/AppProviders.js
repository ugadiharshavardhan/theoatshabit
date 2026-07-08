"use client";

import SiteAudioProvider from "./SiteAudioProvider";
import CartFloatingBar from "./CartFloatingBar";

export default function AppProviders({ children }) {
  return (
    <SiteAudioProvider>
      {children}
      <CartFloatingBar />
    </SiteAudioProvider>
  );
}
