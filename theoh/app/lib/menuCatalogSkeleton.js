export const DEFAULT_MENU_SKELETON_COUNT = 8;

export function getDisplayMenuItemCount(menuItems, selectedCategory, selectedOatsSub, favorites) {
  const filtered = menuItems.filter((item) => {
    if (selectedCategory === "Favorites") {
      return favorites.includes(item.id);
    }
    return selectedCategory === "All" || item.category === selectedCategory;
  });

  if (selectedCategory === "Oats") {
    return filtered.filter((item) => (item.subCategory || "regular") === selectedOatsSub).length;
  }

  return filtered.length;
}

export function getCachedMenuSkeletonCount() {
  const raw = sessionStorage.getItem("theoh_menu_all_count");
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MENU_SKELETON_COUNT;
}

export function cacheMenuAllCount(menuItems) {
  if (typeof window === "undefined" || !Array.isArray(menuItems) || menuItems.length === 0) {
    return;
  }
  sessionStorage.setItem("theoh_menu_all_count", String(menuItems.length));
}
