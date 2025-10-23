<template>
  <div
    v-if="lowestPriceHtml"
    class="gap-06 position-relative d-flex align-items-center fs10 font-weight-regular"
    @mouseleave="hideTooltip"
  >
    <!-- Info icon (click to toggle) -->
    <button
      class="lp-icon fs11 p-0 bg-transparent"
      type="button"
      aria-label="Info"
      @click.stop="toggleTooltip"
    >
      <InfoIcon />
    </button>

    <span class="lp-text">
      {{ omnibus.label }}
      <span v-html="lowestPriceHtml"></span>
    </span>

    <!-- Tooltip -->
    <div
      v-if="isTooltipVisible"
      class="lp-tip position-absolute"
      role="tooltip"
      :aria-hidden="!isTooltipVisible"
    >
      <div
        class="lp-tip-inner border-radius-15 fs14 bg-primary-1 text-primary-4 fs14 text-start pt-12 pb-12 py-18"
      >
        {{ omnibus.tooltip }}
      </div>
      <div class="lp-tip-arrow position-absolute" aria-hidden="true"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import InfoIcon from "@/components/Icons/InfoIcon.vue";

const props = defineProps({
  variantId: { type: [String, Number], required: true },
  omnibus: { type: Object, required: true },
  iconSvg: { type: String, default: "" },
});

const isTooltipVisible = ref(false);

const lowestPriceHtml = computed(() => {
  const variantKey = String(props.variantId || "");
  return props.omnibus?.byVariant?.[variantKey] || "";
});

const toggleTooltip = (event) => {
  event?.stopPropagation?.();
  isTooltipVisible.value = !isTooltipVisible.value;
};

const hideTooltip = () => {
  isTooltipVisible.value = false;
};
</script>

<style scoped>
.lp-text :deep(a) {
  color: inherit;
  text-decoration: underline;
}
.lp-tip {
  top: 125%;
  left: 0;
  z-index: 20;
}
.lp-tip-inner {
  max-width: 350px;
  word-wrap: break-word;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}
.lp-tip-arrow {
  top: -6px;
  left: 10px;
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 6px solid #2c3e50;
}
@media (max-width: 768px) {
  .lp-tip-inner {
    max-width: 280px;
    font-size: 13px;
  }
}
</style>
