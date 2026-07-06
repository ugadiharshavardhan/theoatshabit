export const DEFAULT_DELIVERY_TIME_SLOTS = [
  { label: "10:00 AM - 11:00 AM", startHour: 10, enabled: true },
  { label: "11:00 AM - 12:00 PM", startHour: 11, enabled: true },
  { label: "12:00 PM - 1:00 PM", startHour: 12, enabled: true },
  { label: "1:00 PM - 2:00 PM", startHour: 13, enabled: true },
  { label: "2:00 PM - 3:00 PM", startHour: 14, enabled: true },
  { label: "3:00 PM - 4:00 PM", startHour: 15, enabled: true },
  { label: "4:00 PM - 5:00 PM", startHour: 16, enabled: true },
  { label: "5:00 PM - 6:00 PM", startHour: 17, enabled: true },
  { label: "6:00 PM - 7:00 PM", startHour: 18, enabled: true },
  { label: "7:00 PM - 8:00 PM", startHour: 19, enabled: true },
  { label: "8:00 PM - 9:00 PM", startHour: 20, enabled: true },
  { label: "9:00 PM - 10:00 PM", startHour: 21, enabled: true },
  { label: "10:00 PM - 11:00 PM", startHour: 22, enabled: true }
];

function isSlotEnabled(slot) {
  if (slot == null || typeof slot !== "object") return true;
  const value = slot.enabled;
  if (value === false || value === 0 || value === "false" || value === "0") return false;
  return true;
}

export function parseDeliveryTimeSlots(rawValue) {
  if (!rawValue) return [...DEFAULT_DELIVERY_TIME_SLOTS];

  try {
    const parsed = typeof rawValue === "string" ? JSON.parse(rawValue) : rawValue;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_DELIVERY_TIME_SLOTS];
    }

    const slots = parsed
      .map((slot) => ({
        label: String(slot.label || "").trim(),
        startHour: Number(slot.startHour),
        enabled: isSlotEnabled(slot)
      }))
      .filter((slot) => slot.label && !Number.isNaN(slot.startHour) && /AM|PM/i.test(slot.label));

    return slots.length > 0 ? slots : [...DEFAULT_DELIVERY_TIME_SLOTS];
  } catch {
    return [...DEFAULT_DELIVERY_TIME_SLOTS];
  }
}

export function serializeDeliveryTimeSlots(slots) {
  return JSON.stringify(
    (Array.isArray(slots) ? slots : [])
      .map((slot) => ({
        label: String(slot.label || "").trim(),
        startHour: Number(slot.startHour),
        enabled: isSlotEnabled(slot)
      }))
      .filter((slot) => slot.label && !Number.isNaN(slot.startHour))
  );
}

export function getDeliveryTimeSlots(settings = {}, { enabledOnly = true } = {}) {
  const slots = parseDeliveryTimeSlots(settings.delivery_time_slots);
  return enabledOnly ? slots.filter((slot) => isSlotEnabled(slot)) : slots;
}

export function filterAvailableTimeSlots(slots, deliveryDate) {
  if (!deliveryDate) return slots;

  const today = new Date();
  const [year, month, day] = deliveryDate.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, day);

  if (selectedDate.toDateString() !== today.toDateString()) {
    return slots;
  }

  return slots.filter((slot) => slot.startHour >= today.getHours() + 2);
}
