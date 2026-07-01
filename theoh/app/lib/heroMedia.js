export const DEFAULT_HERO_VIDEO_URL =
  "https://res.cloudinary.com/dcttatiuj/video/upload/v1782890638/theoh_br8mxl.mp4";

export function getHeroVideoUrl(settings = {}) {
  const url = String(settings.hero_video_url || "").trim();
  return url || DEFAULT_HERO_VIDEO_URL;
}
