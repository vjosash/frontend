/**
 * Machine PDP Helper
 * Functions for data manipulation and parsing
 */

/**
 * Normalize a value to a trimmed string
 */
export const normalizeValue = (raw) => String(raw ?? "").trim();

/**
 * Check if two values are equal after normalization
 */
export const valuesEqual = (valueA, valueB) =>
  normalizeValue(valueA) === normalizeValue(valueB);

/**
 * Safely parse JSON from a DOM element
 */
export function safeParseJSON(elementId, fallback = {}) {
  try {
    const el = document.getElementById(elementId);
    return el ? JSON.parse(el.textContent || "null") ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Dispatch a custom event on window
 */
export function fireEvent(eventName, detail) {
  window.dispatchEvent(new CustomEvent(eventName, { detail }));
}

/**
 * Find option index by name pattern
 */
export const findOptionIndexByName = (optionNames, nameRegex) =>
  optionNames.findIndex((name) => typeof name === "string" && nameRegex.test(name));

/**
 * Get color option index from product options
 */
export function getColorIndex(optionNames) {
  const idx = findOptionIndexByName(optionNames, /color|colour|couleur|farbe|colou?r/i);
  return idx >= 0 ? idx : 0;
}

/**
 * Get bundle option index from product options
 */
export function getBundleIndex(optionNames, colorIndex) {
  const idx = findOptionIndexByName(optionNames, /bundle|deal|pack|kit|set|offer/i);
  if (idx >= 0 && idx !== colorIndex) return idx;

  // Fallback to first non-color option
  for (let optIdx = 0; optIdx < optionNames.length; optIdx++) {
    if (optIdx !== colorIndex) return optIdx;
  }

  return -1;
}

/**
 * Check if a variant is hidden
 */
export function isHiddenVariant(variant, variantHideMap) {
  const raw = variantHideMap?.[String(variant?.id)];
  return raw === true || raw === "true";
}

/**
 * Calculate timezone offset in minutes
 */
export function tzOffsetMinutes(timeZone, date = new Date()) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const parts = dtf
    .formatToParts(date)
    .reduce((acc, p) => ((acc[p.type] = p.value), acc), {});

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  const second = Number(parts.second);

  const asIfLocal = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return (asIfLocal - date) / 60000;
}

/**
 * Parse datetime string in specific timezone
 */
export function parseInTZ(datetimeStr, timeZone) {
  if (!datetimeStr) return null;

  // If already has timezone info, use directly
  if (/[zZ]|[+\-]\d\d:?\d\d$/.test(datetimeStr)) {
    return new Date(datetimeStr);
  }

  const base = new Date(datetimeStr);
  if (Number.isNaN(base.getTime())) return null;

  const offsetMinutes = tzOffsetMinutes(timeZone, base);
  return new Date(base.getTime() - offsetMinutes * 60000);
}

/**
 * Check if current time is within promo date window
 */
export function isInDateWindow(promoObj, now = new Date(), timeZone = "Etc/UTC") {
  const hasFrom = !!promoObj.fromDate;
  const hasTo = !!promoObj.toDate;

  if (!hasFrom && !hasTo) return true;

  const nowMs = now.getTime();
  const startMs = hasFrom ? parseInTZ(promoObj.fromDate, timeZone)?.getTime() : null;
  const endMs = hasTo ? parseInTZ(promoObj.toDate, timeZone)?.getTime() : null;

  if (startMs != null && nowMs < startMs) return false;
  if (endMs != null && nowMs > endMs) return false;

  return true;
}

/**
 * Get savings configuration for a variant
 */
export function getSavingsConfigForVariant(selectedVariantObj, savingsByVariant = {}) {
  const variantIdStr = String(selectedVariantObj?.id || "");
  return (
    savingsByVariant[variantIdStr] || {
      enabled: false,
      mode: "text",
      text: "",
      bg: "#111827",
      color: "#ffffff",
      savingsFromDate: "",
      savingsToDate: "",
    }
  );
}
