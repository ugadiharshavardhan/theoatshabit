export function getSettingValue(settings, key) {
  if (!settings || settings[key] === undefined || settings[key] === null) return null;
  const value = String(settings[key]).trim();
  return value === "" ? null : value;
}

export function getSettingNumber(settings, key) {
  const value = getSettingValue(settings, key);
  if (value === null) return null;
  const num = parseFloat(value);
  return Number.isFinite(num) ? num : null;
}

export function hasSettingsLoaded(settings, keys = ["gst_percent", "packing_charge"]) {
  if (!settings || typeof settings !== "object") return false;
  return keys.every((key) => getSettingValue(settings, key) !== null);
}
