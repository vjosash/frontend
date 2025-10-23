<template>
  <div
    v-if="isBadgeVisible"
    ref="promoRootRef"
    :from-date="fromDate || null"
    :to-date="toDate || null"
    :time-zone="resolvedTimeZone"
  >
    <div
      class="d-flex gap-08 mt-15 text-primary-1 justify-content-center justify-content-lg-start"
    >
      <span class="fs14" v-html="richtextHtml" />
      <span
        v-if="!richTextHasCopy && promoCode"
        class="custom-dash position-relative font-weight-bold fs16"
        :data-copy="promoCode"
        >{{ promoCode }}</span
      >
      <span
        v-if="iconSvg"
        class="promo-icon"
        v-html="iconSvg"
        @click="copyFromIcon"
      />
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
import { resolveTimeZone, parseInTimeZone } from "@/utils/useDateTimeWindow";

const props = defineProps({
  richtextHtml: { type: String, default: "" },
  iconSvg: { type: String, default: "" },

  // New date window API
  fromDate: { type: String, default: "" }, // e.g. "2025-11-06 09:00" or ISO8601
  toDate: { type: String, default: "" }, // e.g. "2025-11-16 09:00" or ISO8601
  timeZone: { type: String, default: "" }, // e.g. "Europe/Berlin", "UTC", "Etc/UTC"

  // Legacy schedule API (used only if fromDate/toDate are NOT provided)
  schedules: { type: [Array, String], default: () => [] },

  promoCode: { type: String, default: "" },
  copyToastMs: { type: Number, default: 1800 },
});

// Timezone
const resolvedTimeZone = computed(() => resolveTimeZone(props.timeZone));
const copyFromIcon = async () => {
  const root = promoRootRef.value;
  if (!root) return;

  // 1) Prefer the explicit chip you render
  let chip = root.querySelector(".custom-dash[data-copy]");
  // 2) Fallback: any [data-copy] (covers cases when chip is inside richtextHtml)
  if (!chip) chip = root.querySelector("[data-copy]");

  if (!chip) return;

  const text =
    (chip.getAttribute("data-copy") || "").trim() ||
    (chip.textContent || "").trim();

  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // optional: add textarea fallback if you need to support older browsers
  }

  // Flip the CHIP (not the icon) to "Copied", then restore
  const prev = chip.innerHTML;
  chip.innerHTML = "Copied";
  setTimeout(() => {
    chip.innerHTML = prev;
  }, props.copyToastMs);
};

// Visibility
const isBadgeVisible = ref(true);
let visibilityIntervalId = null;

function isWithinDateWindow(now) {
  const tz = resolvedTimeZone.value;
  const start = parseInTimeZone(props.fromDate, tz);
  const end = parseInTimeZone(props.toDate, tz);

  if ((props.fromDate && !start) || (props.toDate && !end)) return false;
  if (!start && !end) return true;

  const nowMs = now.getTime();
  if (start && nowMs < start.getTime()) return false;
  if (end && nowMs > end.getTime()) return false;
  return true;
}

const normalizedSchedules = computed(() => {
  if (props.fromDate || props.toDate) return [];
  if (Array.isArray(props.schedules)) return props.schedules;
  if (typeof props.schedules === "string") {
    try {
      return JSON.parse(props.schedules || "[]") || [];
    } catch {
      return [];
    }
  }
  return [];
});

function isWithinLegacySchedule(schedule, now) {
  if (!schedule || !schedule.type) return true;
  const tz = resolvedTimeZone.value;
  const start = schedule.start ? parseInTimeZone(schedule.start, tz) : null;
  const end = schedule.end ? parseInTimeZone(schedule.end, tz) : null;
  const n = now.getTime();

  switch (schedule.type) {
    case "between":
      return (
        (start ? start.getTime() : -Infinity) <= n &&
        n <= (end ? end.getTime() : Infinity)
      );
    case "after":
      return (start ? start.getTime() : -Infinity) <= n;
    case "before":
      return n <= (end ? end.getTime() : Infinity);
    default:
      return true;
  }
}

function updateVisibility() {
  const now = new Date();

  if (props.fromDate || props.toDate) {
    isBadgeVisible.value = isWithinDateWindow(now);
  } else {
    const schedules = normalizedSchedules.value;
    isBadgeVisible.value =
      !schedules.length ||
      schedules.some((s) => isWithinLegacySchedule(s, now));
  }
}

// Copy
const promoRootRef = ref(null);
const copyToastKey = ref(null);
let removeCopyDelegation = null;

function bindCopyClickDelegation() {
  const root = promoRootRef.value;
  if (!root) return;

  const handler = async (event) => {
    const copyTargetEl = event.target?.closest?.("[data-copy]");
    if (!copyTargetEl || !root.contains(copyTargetEl)) return;

    const textToCopy =
      copyTargetEl.getAttribute("data-copy") || copyTargetEl.textContent.trim();
    try {
      await navigator.clipboard.writeText(textToCopy);
      const toastId = Symbol("copied");
      copyToastKey.value = toastId;
      const previousHtml = copyTargetEl.innerHTML;
      copyTargetEl.innerHTML = "Copied";
      setTimeout(() => {
        if (copyToastKey.value === toastId)
          copyTargetEl.innerHTML = previousHtml;
      }, props.copyToastMs);
    } catch {}
  };

  root.addEventListener("click", handler);
  removeCopyDelegation = () => root.removeEventListener("click", handler);
}

onMounted(async () => {
  updateVisibility();
  visibilityIntervalId = setInterval(updateVisibility, 60 * 1000);
  await nextTick();
  bindCopyClickDelegation();
});

onBeforeUnmount(() => {
  if (visibilityIntervalId) clearInterval(visibilityIntervalId);
  if (removeCopyDelegation) removeCopyDelegation();
});

watch(
  [() => props.fromDate, () => props.toDate, () => props.timeZone],
  updateVisibility,
  {
    immediate: true,
  }
);
watch(normalizedSchedules, updateVisibility);

watch(
  () => props.richtextHtml,
  async () => {
    if (removeCopyDelegation) removeCopyDelegation();
    await nextTick();
    bindCopyClickDelegation();
  }
);

// Does the incoming richtext already contain a data-copy element?
const richTextHasCopy = computed(() =>
  /\bdata-copy\b/i.test(props.richtextHtml || "")
);
</script>

<style scoped>
.promo-icon {
  margin-top: 3px;
}
.promo-icon :deep(svg) {
  width: 16px;
  height: 16px;
  display: block;
}

.custom-dash {
  cursor: pointer;
}
</style>
