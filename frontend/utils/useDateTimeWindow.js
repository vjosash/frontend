/**
 * Date Time Window
 * Handles timezone parsing and date window validation
 */

import { ref, computed, onMounted, onBeforeUnmount, unref } from "vue";

/**
 * Check if a timezone is supported
 */
function supportsTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve a timezone to a valid IANA timezone
 */
export function resolveTimeZone(rawTimeZone) {
  const value = String(unref(rawTimeZone) ?? "").trim();
  if (value && supportsTimeZone(value)) return value;
  if (value === "Etc/UTC") return "UTC";

  const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return supportsTimeZone(browserTimeZone) ? browserTimeZone : "UTC";
}

/**
 * Get timezone offset in minutes
 */
function getTimeZoneOffsetMinutes(timeZone, instant = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const parts = formatter
    .formatToParts(instant)
    .reduce((acc, p) => ((acc[p.type] = p.value), acc), {});

  const asIfUTC = Date.UTC(
    +parts.year,
    +parts.month - 1,
    +parts.day,
    +parts.hour,
    +parts.minute,
    +parts.second
  );

  return (asIfUTC - instant.getTime()) / 60000;
}

/**
 * Parse date string in specific timezone
 */
export function parseInTimeZone(dateString, timeZone) {
  if (!dateString) return null;
  const input = String(dateString).trim();

  // Already has a zone → let Date parse it
  if (/[zZ]|[+\-]\d\d:?\d\d$/.test(input)) {
    const parsed = new Date(input);
    return isNaN(parsed) ? null : parsed;
  }

  // Accept "YYYY-MM-DD HH:mm[:ss]" (or with 'T'); allow "/"
  const normalized = input.replace(/\//g, "-");
  const match = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (!match) return null;

  const [, Y, M, D, H = "00", I = "00", S = "00"] = match;
  const utcWall = Date.UTC(+Y, +M - 1, +D, +H, +I, +S);
  const tempDate = new Date(utcWall);
  const offsetMinutes = getTimeZoneOffsetMinutes(timeZone, tempDate);
  return new Date(utcWall - offsetMinutes * 60000);
}

/**
 * Composable for date/time window validation
 */
export function useDateTimeWindow(props) {
  const nowTimestamp = ref(Date.now());
  let intervalId = null;

  const resolvedTimeZone = computed(() => resolveTimeZone(unref(props.timeZone)));

  /**
   * Check if current time is within date window
   */
  const isInDateWindow = computed(() => {
    const timeZone = resolvedTimeZone.value;
    const start = unref(props.fromDate) ? parseInTimeZone(unref(props.fromDate), timeZone) : null;
    const end = unref(props.toDate) ? parseInTimeZone(unref(props.toDate), timeZone) : null;

    // If provided but invalid  hide (fail closed)
    if ((props.fromDate && !start) || (props.toDate && !end)) return false;

    // If neither provided  no date gating
    if (!start && !end) return true;

    const now = new Date(nowTimestamp.value).getTime();
    if (start && now < start.getTime()) return false;
    if (end && now > end.getTime()) return false;
    return true;
  });

  onMounted(() => {
    // Update timestamp every 30 seconds
    intervalId = setInterval(() => {
      nowTimestamp.value = Date.now();
    }, 30_000);
  });

  onBeforeUnmount(() => {
    if (intervalId) clearInterval(intervalId);
  });

  return {
    nowTimestamp,
    resolvedTimeZone,
    isInDateWindow,
  };
}
