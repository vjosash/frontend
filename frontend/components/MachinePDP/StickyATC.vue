<template>
  <div v-show="enabled && isBarVisible" class="sticky-atc position-fixed">
    <div class="inner d-flex justify-content-center justify-content-lg-between gap-12 align-items-center">
      <div class="meta fs12 font-weight-bold d-none d-lg-flex">
        <div>{{ getTranslation('youSelected') }}</div>
        <div class="bundle" v-if="bundleLabel">{{ bundleLabel }}</div>
      </div>

      <div class="price fs18 font-weight-bold d-none d-lg-block" v-if="priceText">
        {{ priceText }}
      </div>

      <button
        class="bg-primary-3 brand-btn brand-button-primary-3 font-weight-bold text-uppercase fs12 br-30 px-25 py-13 ls12"
        :disabled="disabled"
        @click="clickAddToCart"
      >
        {{ getTranslation('addToCart') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { getTranslation } from "@/utils/translations";

const props = defineProps({
  atcAnchorSelector: {
    type: String,
    default: ".machine-pdp-new-section .pdp-atc",
  },
  title: { type: String, default: "" },
  bundleLabel: { type: String, default: "" },
  priceText: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
  enabled: { type: Boolean, default: true },
});

const isBarVisible = ref(false);
let intersectionObserver = null;

function clickAddToCart() {
  const productForm = document.querySelector('.product-form[action="/cart/add"]');
  if (!productForm) return;

  const addToCartButton = productForm.querySelector('button[type="submit"]');
  addToCartButton?.click?.();
}

onMounted(() => {
  if (!props.enabled) return;

  const observedTarget = document.querySelector(props.atcAnchorSelector);
  if (!observedTarget) return;

  intersectionObserver = new IntersectionObserver(
    (observerEntries) => {
      const firstEntry = observerEntries[0];
      // Show sticky bar when the main ATC is OUT of view
      isBarVisible.value = !firstEntry.isIntersecting;
    },
    { threshold: 0.01 }
  );

  intersectionObserver.observe(observedTarget);
});

onBeforeUnmount(() => {
  intersectionObserver?.disconnect?.();
});
</script>

<style scoped>
.inner {
  max-width: 555px;
  margin: 0 auto;
  padding: 10px 16px;
}
.pdp-atc[disabled] {
  opacity: 0.5;
  cursor: not-allowed;
}
.sticky-atc {
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(6px);
  border-top: 1px solid #e2e8f0;
}
@media (max-width: 991px) {
  .sticky-atc button {
    width: 284px;
    padding: 19px;
  }
}
</style>
