<!-- BundleAccordion.vue -->
<template>
  <div
    class="bundle-accordion border-radius-15 mt-15"
    :class="{ selected, oos, disabled: isDisabled }"
  >
    <!-- Closed row -->
    <button
      class="acc-head d-flex px-20 py-14 justify-content-between position-relative no-border cursor-pointer align-items-center gap-1 border-radius-15 px-sm-15"
      type="button"
      :disabled="isDisabled"
      :aria-disabled="isDisabled ? 'true' : 'false'"
      :aria-expanded="selected && !isDisabled ? 'true' : 'false'"
      @click="selectThisBundle"
    >
      <!-- Top-left badges (e.g., "Best Value") -->
      <div v-if="badges?.length" class="bundle-badges d-flex gap-06 position-absolute">
        <div
          v-for="(badge, badgeIndex) in badges"
          :key="badgeIndex"
          class="bundle-badge border-radius-30 d-flex flex-row font-weight-semi-bold pis-10 pie-10"
          :style="{ backgroundColor: badge.bgColor, color: badge.textColor }"
        >
          <span v-if="badge.iconSvg" class="badge-icon d-flex" v-html="badge.iconSvg"></span>
          <span class="badge-text fs12 ls055">{{ badge.text }}</span>
        </div>
      </div>

      <span class="acc-left d-flex align-items-start gap-08">
        <div class="d-flex align-items-start flex-column gap-08">
          <span class="fs15 font-weight-semi-bold text-primary-1">
            {{ title }}
            <span v-if="isDisabled" class="fs12 text-secondary-dark-3 pis-05">{{ getTranslation('outOfStock') }}</span>
          </span>

          <!-- header thumbnails next to title -->
          <div
            v-if="showProductThumbnailsDesktop && headThumbnails.length"
            class="head-thumbs d-none d-lg-block mt-12"
            aria-hidden="true"
          >
            <img
              v-for="(thumb, thumbIndex) in headThumbnails"
              :key="`hdesk-${thumbIndex}`"
              :src="thumb.image"
              :alt="thumb.title || ''"
              class="thumb border-radius-7 object-fit-contain mie-9"
              loading="lazy"
            />
          </div>

          <div
            v-if="showProductThumbnailsMobile && headThumbnails.length"
            class="head-thumbs d-lg-none mt-12"
            aria-hidden="true"
          >
            <img
              v-for="(thumb, thumbIndex) in headThumbnails"
              :key="`hmob-${thumbIndex}`"
              :src="thumb.image"
              :alt="thumb.title || ''"
              class="thumb border-radius-7 object-fit-contain mie-9"
              loading="lazy"
            />
          </div>

          <!-- Savings pill -->
          <span
            v-if="showSavingsPill"
            class="savings-pill fs12 font-weight-semi-bold border-radius-30 d-inline-block pie-5 pis-05"
            :style="{ backgroundColor: savingsBg, color: savingsColor }"
            :savings-from-date="savingsFromDate || null"
            :savings-to-date="savingsToDate || null"
            :time-zone="timeZone || 'Etc/UTC'"
          >
            {{ savingsLabel }}
          </span>
        </div>
      </span>

      <span class="acc-right d-flex align-items-end flex-column gap-1">
        <div class="d-flex align-items-center gap-1">
          <s v-if="showCompareAt" class="compare fs14 font-weight-semi-bold">
            {{ formatCurrency(compareAt) }}
          </s>

          <span class="price fs14 font-weight-semi-bold text-primary-1">
            {{ priceLabel }}
          </span>

          <span class="radio d-flex align-items-center justify-content-center border-radius-50">
            <!-- Filled blue circle with check if selected -->
            <FilledCircleIcon v-if="selected" />
            <!-- Empty circle if not selected -->
            <EmptyCircleIcon v-else />
          </span>
        </div>

        <LowestPrice
          v-if="omnibus?.enabled && variantId"
          :variant-id="variantId"
          :omnibus="omnibus"
        />
      </span>
    </button>

    <!-- Expanded -->
    <div
      ref="accBodyEl"
      class="acc-body border-top-lighten-gray"
      :class="{ 'is-open': (selected && !isDisabled) }"
      :aria-hidden="!(selected && !isDisabled)"
    >
      <div class="items mb-17 gap-1 pt-15 mb-15 mis-20 mie-20">
        <div
          v-for="(bundleItem, itemIndex) in items"
          :key="itemIndex"
          class="d-flex text-primary-1 gap-08"
        >
          <img
            v-if="bundleItem.image"
            :src="bundleItem.image"
            :alt="bundleItem.title || ''"
            class="thumb border-radius-7 object-fit-contain"
            loading="lazy"
            width="31" height="31"
            @load="smoothResizeIfOpen"
          />
          <span class="ml-8 fs18 font-weight-bold text-primary-3 lh20">{{ bundleItem.qty }}x</span>
          <span class="txt fs15 lh20">{{ bundleItem.title }}</span>
        </div>
      </div>

      <div
        v-if="disclaimerHtml"
        class="disc pt-15 mb-15 mis-20 mie-20"
        role="button"
        tabindex="0"
        :aria-expanded="fullDisclaimerOpen ? 'true' : 'false'"
        @click="toggleFullDisclaimer"
        @keydown.enter.prevent="toggleFullDisclaimer"
        @keydown.space.prevent="toggleFullDisclaimer"
      >
        <InfoIcon class="disc-icon" />
        <span class="disc-text fs12 mis-05 font-weight-thin" v-html="disclaimerHtml"></span>

        <!-- Accordion (full text) -->
        <div
          v-show="fullDisclaimerOpen"
          class="disc-acc fs12 mt-8 font-weight-thin"
          v-html="disclaimerFullHtml"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import LowestPrice from "~/components/MachinePDP/LowestPrice.vue";
import FilledCircleIcon from "@/components/Icons/FilledCircleIcon.vue";
import EmptyCircleIcon from "@/components/Icons/EmptyCircleIcon.vue";
import InfoIcon from "@/components/Icons/InfoIcon.vue";
import { getTranslation } from "@/utils/translations";
import { useDateTimeWindow } from "@/utils/useDateTimeWindow";

const props = defineProps({
  modelValue: { type: String, default: null },
  bundleKey: { type: String, required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true },
  compareAt: { type: Number, default: 0 },
  oos: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  badges: { type: Array, default: () => [] },
  thumbnails: { type: Array, default: () => [] },
  items: { type: Array, default: () => [] },
  disclaimerHtml: { type: String, default: "" },
  disclaimerFullHtml: { type: String, default: "" },

  // anchor pricing
  pricingMode: { type: String, default: "full" }, // 'full' | 'anchor'
  anchorPrice: { type: Number, default: 0 },
  isAnchor: { type: Boolean, default: false },

  showProductThumbnailsDesktop: { type: Boolean, default: false },
  showProductThumbnailsMobile: { type: Boolean, default: false },

  // lowest price widget
  omnibus: { type: Object, default: null },
  variantId: { type: [String, Number], default: null },

  // savings pill content
  savingsEnabled: { type: Boolean, default: false },
  saveMode: {
    type: String,
    default: "text",
    validator: (value) => ["text", "text_plus_saving"].includes(value),
  },
  savingsText: { type: String, default: "" },
  savingsBg: { type: String, default: "#F1F5FE" },
  savingsColor: { type: String, default: "#0F172A" },

  // date window for the savings pill
  savingsFromDate: { type: String, default: "" },
  savingsToDate: { type: String, default: "" },
  timeZone: { type: String, default: "" },

  // currency
  currencyCode: { type: String, default: "USD" },
});

const emit = defineEmits(["update:modelValue", "select"]);

const accBodyEl = ref(null);
const fullDisclaimerOpen = ref(false);

const isDisabled = computed(() => !!props.disabled || !!props.oos);

const headThumbnails = computed(() =>
  (props.items || []).filter((item) => item?.image).slice(0, 4)
);

const selected = computed({
  get: () => props.modelValue === props.bundleKey,
  set: (isSelected) => {
    if (isDisabled.value) return;
    emit("update:modelValue", isSelected ? props.bundleKey : null);
  },
});

const showCompareAt = computed(() => {
  const compareAtCents = Number(props.compareAt || 0);
  const priceCents = Number(props.price || 0);
  if (!compareAtCents || compareAtCents <= priceCents) return false;
  if (props.pricingMode === "anchor") {
    return !!props.isAnchor;
  }
  return true;
});

const formatCurrency = (cents) => {
  const amount = Number(cents || 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: props.currencyCode,
    }).format(amount);
  } catch {
    return `${props.currencyCode} ${amount.toFixed(2)}`;
  }
};

// date time window
const { resolvedTimeZone, isInDateWindow } = useDateTimeWindow({
  fromDate: props.savingsFromDate,
  toDate: props.savingsToDate,
  timeZone: props.timeZone,
});

// savings pill
const savingsLabel = computed(() => {
  const baseText = (props.savingsText || "").trim();
  if (props.saveMode !== "text_plus_saving") return baseText;

  const diffCents = Math.max(
    0,
    Number(props.compareAt || 0) - Number(props.price || 0)
  );
  if (diffCents <= 0) return baseText;

  const formatted = formatCurrency(diffCents);
  return baseText ? `${baseText} — ${formatted}` : formatted;
});

const contentAllowsSavingsPill = computed(() => {
  if (!props.savingsEnabled) return false;
  if (props.saveMode === "text") {
    return !!(props.savingsText || "").trim();
  }
  const diffCents = Math.max(
    0,
    Number(props.compareAt || 0) - Number(props.price || 0)
  );
  return !!((props.savingsText || "").trim() || diffCents > 0);
});

const showSavingsPill = computed(() => {
  const shouldShow = contentAllowsSavingsPill.value && isInDateWindow.value;
  return shouldShow;
});

// price label
const priceLabel = computed(() => {
  if (props.pricingMode !== "anchor" || props.isAnchor) {
    return formatCurrency(props.price);
  }
  const delta = (props.price - (props.anchorPrice || 0)) / 100;
  if (delta === 0) return "0";
  const sign = delta > 0 ? "+" : "-";
  return `${sign}${new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: props.currencyCode,
  }).format(Math.abs(delta))}`;
});

watch(
  () => isDisabled.value,
  (nowDisabled) => {
    if (nowDisabled && selected.value) {
      emit("update:modelValue", null);
      setAccBodyOpen(false);
    }
  }
);

function setAccBodyOpen(isOpen) {
  const el = accBodyEl.value;
  if (!el) return;

  if (isOpen) {
    el.style.overflow = "hidden";
    el.style.maxHeight = "0px";
    void el.offsetHeight; // reflow
    el.style.maxHeight = `${el.scrollHeight}px`;
  } else {
    el.style.overflow = "hidden";
    el.style.maxHeight = `${el.scrollHeight}px`;
    requestAnimationFrame(() => {
      el.style.maxHeight = "0px";
    });
  }
}

watch(
  () => selected.value && !isDisabled.value,
  async (isOpen) => {
    await nextTick(); // ensure class/aria updated
    setAccBodyOpen(isOpen);
  }
);

// smooth resize when content changes
function smoothResizeIfOpen() {
  const el = accBodyEl.value;
  if (!el) return;
  if (!(selected.value && !isDisabled.value)) return;

  const current =
    !el.style.maxHeight || el.style.maxHeight === "none"
      ? `${el.scrollHeight}px`
      : el.style.maxHeight;

  el.style.overflow = "hidden";
  el.style.maxHeight = current;
  void el.offsetHeight; // reflow

  const target = `${el.scrollHeight}px`;
  el.style.maxHeight = target;
}

watch(
  [() => props.items, () => props.disclaimerHtml, () => props.disclaimerFullHtml],
  async () => {
    await nextTick();
    smoothResizeIfOpen();
  },
  { deep: true }
);

let resizeObserver;
onMounted(() => {
  if (accBodyEl.value && selected.value && !isDisabled.value) {
    setAccBodyOpen(true);
  }
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(() => {
      const el = accBodyEl.value;
      if (el && selected.value && !isDisabled.value && el.style.maxHeight !== "0px") {
        el.style.maxHeight = `${el.scrollHeight}px`;
      }
    });
    if (accBodyEl.value) resizeObserver.observe(accBodyEl.value);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
});

// actions 
const toggleFullDisclaimer = () => {
  fullDisclaimerOpen.value = !fullDisclaimerOpen.value;
  nextTick(() => {
    smoothResizeIfOpen();
  });
};

const selectThisBundle = () => {
  if (isDisabled.value) return;
  selected.value = true;
  emit("select", props.bundleKey);
};
</script>

<style scoped>
.bundle-badge .badge-icon { margin-right: 6px; margin-top: 3px; }
.radio svg circle { stroke: #afafaf; }
.head-thumbs { text-align: start; }

.bundle-accordion { border: 2px solid transparent; background: #faf8f8; box-shadow: 0px 2px 8px 0px #00000026; }
.bundle-accordion.selected { border-color: #005bab; background-color: #fff; }

.bundle-accordion.oos { opacity: 0.55; }
.acc-head { width: 100%; background: transparent; }
.acc-head:disabled { cursor: not-allowed; }
.radio { width: 18px; height: 18px; }
.compare { color: #94a3b8; }
.items { display: grid; grid-template-columns: 1fr; }
.thumb { width: 31px; height: 31px; min-width: 31px; height: 31px; object-fit: contain; box-shadow: 0 2px 8px 0 #00000026; }
.bundle-badges { top: -8px; margin-bottom: 6px; }
.meta .bundle { color: #475569; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.bundle-accordion.selected .head-thumbs { display: none; }
.disc-icon { position: relative; top: -2px; }

.acc-body {
  max-height: 0;
  overflow: hidden;
  transition: max-height 300ms linear 50ms;
  contain: layout;
  overflow-anchor: none;
}

</style>
