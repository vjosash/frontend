<template>
  <div class="row machine-pdp-new-section">
    <div class="col-12 d-lg-none">
      <div
        class="text-primary-1 fs36 fs-lg-28 font-weight-semi-bold pb-1 text-center text-lg-start"
        v-html="cfg?.customTitleHtml || `<h1>${product?.title}</h1>`"
      ></div>
      <div class="text-center text-lg-start">
        <YotpoWidget :productId="product.id" :instanceId="yotpoInstanceId" />
      </div>
    </div>

    <!-- Gallery-->
    <div class="col-12 col-lg-6">
      <ProductGallery
        :images="imagesForSelected"
        :has-model="false"
        :has-video="hasVideo"
        :vimeo-enabled="cfg?.vimeoEnabled"
        :vimeo-id="cfg?.vimeoId"
        :vimeo-image="cfg?.vimeoImage"
        :rtl="cfg?.rtl"
        :badge-text="cfg?.galleryBadgeText || ''"
        :badge-bg="cfg?.galleryBadgeBg || '#111827'"
        :badge-color="cfg?.galleryBadgeColor || '#ffffff'"
      />
    </div>

    <!-- Product information -->
    <div class="col-12 col-lg-6">
      <div class="row">
        <div class="col-12 col-lg-11">
          <div
            class="product-information-title text-primary-1 fs32 fs-lg-26 font-weight-semi-bold text-center text-lg-start d-none d-lg-block "
            v-html="cfg?.customTitleHtml || `<h2>${product?.title}</h2>`"
          ></div>
          <div class="text-center text-lg-start d-none d-lg-block pdp-block-review">
            <YotpoWidget :productId="product.id" :instanceId="yotpoInstanceId" />
          </div>

          <!-- Color -->
          <div>
            <div class="option-label fs14 font-weight-bold text-primary-1 text-center text-lg-start mb-12 mt-6">
              {{ getTranslation("colorLabel") }}
            </div>
            <div class="d-flex flex-row pt-4 pt-lg-0 justify-content-center justify-content-lg-start">
              <button
                v-for="colorOption in colorsForUI"
                :key="colorOption.value"
                class="color-option mie-20 p-0 position-relative"
                :class="[{ selected: colorOption.value === selectedColor, oosLabel: !colorOption.available }]"
                type="button"
                :aria-pressed="colorOption.value === selectedColor"
                :disabled="!colorOption.available"
                @click="colorOption.available && handleColorChange(colorOption.value)"
              >
                <img
                  v-if="colorOption.image"
                  class="swatch"
                  :src="colorOption.image"
                  :alt="`${colorOption.value} swatch`"
                  loading="lazy"
                />
                <span v-else class="chip-label">{{ colorOption.value }}</span>
                <span v-if="!colorOption.available" class="color-option-oos text-primary-1 bg-primary-4 fs9 position-absolute">
                  {{ getTranslation("outOfStock") }}
                </span>
              </button>
            </div>
          </div>

          <!-- Promo badges -->
          <div v-if="activePromos.length" class="promo-badges mt-05">
            <PromoBadge
              v-for="(promo, promoIndex) in activePromos"
              :key="promoIndex"
              :richtext-html="promo.text"
              :icon-svg="promo.iconSvg"
              :from-date="promo.fromDate"
              :to-date="promo.toDate"
              :time-zone="siteTimeZone"
            />
          </div>

          <!-- Bundles -->
          <div class="pdp-option mt-20" v-if="BUNDLE_INDEX >= 0">
            <BundleAccordion
              v-for="bundleOption in bundlesForUI"
              :key="bundleOption.key"
              v-model="selectedBundle"
              :bundle-key="bundleOption.key"
              :title="bundleOption.title"
              :price="bundleOption.price"
              :compare-at="bundleOption.compareAt"
              :oos="bundleOption.oos"
              :disabled="bundleOption.disabled"
              :class="{ 'is-disabled': bundleOption.disabled }"
              :badges="bundleOption.badges"
              :thumbnails="bundleOption.thumbnails"
              :items="bundleOption.items"
              :disclaimer-html="bundleOption.disclaimerHtml"
              :disclaimer-full-html="bundleOption.disclaimerFullHtml"
              :pricing-mode="pricingMode"
              :show-product-thumbnails-desktop="cfg?.showProductThumbnailsDesktop"
              :show-product-thumbnails-mobile="cfg?.showProductThumbnailsMobile"
              :anchor-price="anchorPrice"
              :is-anchor="bundleOption.key === selectedBundle"
              :aria-disabled="bundleOption.disabled ? 'true' : 'false'"
              :omnibus="omnibus"
              :variant-id="bundleOption?.variant?.id"
              :savings-enabled="bundleOption.savingsEnabled"
              :save-mode="bundleOption.saveMode"
              :savings-text="bundleOption.savingsText"
              :savings-bg="bundleOption.savingsBg"
              :savings-color="bundleOption.savingsColor"
              :currency-code="cfg?.currencyCode"
              :savings-from-date="bundleOption.savingsFromDate"
              :savings-to-date="bundleOption.savingsToDate"
              :time-zone="siteTimeZone"
              @select="(bundleKey) => { if (!bundleOption.oos) handleBundleChange(bundleKey); }"
            />
            <p v-if="!bundlesForUI.length" class="muted fs14">No bundles available for this color.</p>
          </div>

          <!-- Terms & ATC -->
          <div class="terms-row fs13" v-if="termsEnabled">
            <label>
              <input type="checkbox" v-model="termsChecked" />
              <span v-html="termsCheckbox?.label || 'I agree to the Terms &amp; Conditions'"></span>
            </label>
          </div>

          <!-- ATC -->
          <form action="/cart/add" method="post" class="product-form">
            <input type="hidden" name="id" :value="selectedVariantId" />
            <input type="hidden" name="quantity" value="1" />
            <div class="pdp-atc-wrap mt-15">
              <button
                class="pdp-atc w-100 bg-primary-3 brand-btn brand-btn-main brand-button-primary-3 font-weight-bold text-uppercase py-10"
                :disabled="isSelectionOOS"
                :aria-disabled="isSelectionOOS ? 'true' : 'false'"
                :class="{ 'is-oos': isSelectionOOS }"
                type="submit"
              >
                {{ isSelectionOOS ? getTranslation('outOfStock') : getTranslation('addToCart')}}
              </button>
            </div>
          </form>

          <!-- Benefits -->
          <BenefitsGrid
            :title="benefitsSection.title"
            :benefits="benefitsSection.benefits"
            :terms="benefitsSection.terms"
            :description-on-mobile="benefitsSection.descriptionOnMobile"
            :rebrand-enabled="rebrandEnabled"
          />
        </div>
      </div>
    </div>
  </div>

  <!-- Variant-specific Banner -->
  <VariantBanner :variant-banners="variantBannersByVariant" :selected-variant-id="selectedVariantId" />

  <!-- Sticky ATC -->
  <StickyATC
    v-if="cfg?.stickyEnabled"
    :key="String(selectedVariantId) + '|' + String(selectedBundle || '')"
    atc-anchor-selector=".machine-pdp-new-section .pdp-atc"
    :title="product?.title || ''"
    :bundle-label="selectedBundle || ''"
    :price-text="priceTextForSticky"
    :disabled="atcDisabled || !selectedVariant?.available"
    :enabled="true"
  />
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from "vue";
import { getTranslation } from "@/utils/translations";
import { safeParseJSON, fireEvent, getColorIndex, getBundleIndex, isHiddenVariant } from "@/utils/helpers";

// Helpers
import { usePricing } from "@/utils/usePricing";
import { useVariantSelection } from "@/utils/useVariantSelection";
import { useColorSelection } from "@/utils/useColorSelection";
import { useBundleLogic } from "@/utils/useBundleLogic";
import { useTermsAndCart } from "@/utils/useTermsAndCart";
import { useMediaGallery } from "@/utils/useMediaGallery";
import { usePromotion } from "@/utils/usePromotion";

// Components
import ProductGallery from "~/components/MachinePDP/ProductGallery.vue";
import BundleAccordion from "~/components/MachinePDP/BundleAccordion.vue";
import PromoBadge from "~/components/MachinePDP/PromoBadge.vue";
import StickyATC from "~/components/MachinePDP/StickyATC.vue";
import YotpoWidget from "~/components/ComparisonTable/YotpoWidget.vue";
import BenefitsGrid from "~/components/MachinePDP/BenefitsGrid.vue";
import VariantBanner from "~/components/MachinePDP/VariantBanner.vue";

// data 
const cfg = window.machinePDP?.config || {};
const product = safeParseJSON("pdp-product-json", {});
const variantHideMap = safeParseJSON("variant-hide-metafield", {});
const galleries = window.machinePDP?.variantGalleries || {};
const termsCheckbox = window.machinePDP?.termsCheckbox || {
  available: false,
  required: false,
  checked: false,
};
const bundleItemsByVariant = window.machinePDP?.bundleItemsByVariant || {};
const disclaimersByVariant = window.machinePDP?.variantDisclaimersByVariant || {};
const variantDisclaimerFullByVariant = window.machinePDP?.variantDisclaimerFullByVariant || {};
const bundleBadges = window.machinePDP?.bundleBadges || [];
const colorSwatches = window.machinePDP?.colorSwatches || [];
const savingsByVariant = window.machinePDP?.savingsByVariant || {};

const siteTimeZone = cfg?.timeZone || "Etc/UTC";
const yotpoInstanceId = cfg?.yotpoInstanceId || "";
const omnibus = window.machinePDP?.omnibus || null;
const benefitsSection = window.machinePDP?.benefitsSection || {
  title: "",
  benefits: [],
  terms: [],
  descriptionOnMobile: false,
};
const rebrandEnabled = !!cfg?.rebrandEnabled;
const variantBannersByVariant = window.machinePDP?.variantBannersByVariant || {};

// option 
const OPTION_NAMES = product?.options || [];
const COLOR_INDEX = getColorIndex(OPTION_NAMES);
const BUNDLE_INDEX = getBundleIndex(OPTION_NAMES, COLOR_INDEX);
const hasBundles = BUNDLE_INDEX >= 0;

const isHiddenVariantFn = (variant) => isHiddenVariant(variant, variantHideMap);

const { formatMoney, pricingMode } = usePricing(cfg);

const {
  selectedVariantId,
  selectedVariant,
  currentVariant,
  anchorPrice,
  applyVariant,
  initializeVariantSelection,
} = useVariantSelection(product, cfg, variantHideMap);

const { selectedColor, colorsForUI, chooseColor, initializeColor } = useColorSelection(
  product,
  selectedVariant,
  COLOR_INDEX,
  BUNDLE_INDEX,
  hasBundles,
  colorSwatches,
  isHiddenVariantFn
);

const {
  selectedBundle,
  variantsByColorBundle,
  bundlesForUI,
  isSelectionOOS,
  chooseBundle,
  initializeBundle,
  watchBundleValidity,
  watchBundleChange,
} = useBundleLogic(
  product,
  selectedColor,
  selectedVariant,
  COLOR_INDEX,
  BUNDLE_INDEX,
  hasBundles,
  bundleItemsByVariant,
  disclaimersByVariant,
  variantDisclaimerFullByVariant,
  bundleBadges,
  savingsByVariant,
  isHiddenVariantFn
);

const { termsEnabled, termsRequired, termsChecked, variantAvailable, atcDisabled } =
  useTermsAndCart(termsCheckbox, currentVariant, isHiddenVariantFn);

const { imagesForSelected, hasVideo } = useMediaGallery(
  product,
  selectedVariantId,
  galleries,
  cfg
);

const { activePromos } = usePromotion();

// computed
const priceTextForSticky = computed(() => {
  const priceCents = currentVariant.value?.price || 0;
  return formatMoney(priceCents);
});

// handlers
function handleColorChange(colorName) {
  chooseColor(colorName, {
    selectedBundle,
    variantsByColorBundle,
    bundlesForUI,
    applyVariant,
  });
}

function handleBundleChange(bundleKey) {
  chooseBundle(bundleKey, applyVariant);
}

let detachReviewClick = null;

onMounted(() => {
  // Review click handler
  const reviewBlock = document.querySelector(".machine-pdp-new-section .pdp-block-review");
  if (reviewBlock) {
    const clickHandler = (evt) => {
      evt.preventDefault();
      const reviewsTab = document.querySelector(
        "[data-info-tabs-source='reviews'], .info-tabs-reviews-tab-wrapper"
      );
      if (!reviewsTab) return;
      if (!reviewsTab.classList.contains("active")) reviewsTab.click?.();
      reviewsTab.scrollIntoView({ behavior: "smooth", block: "start" });
      window.customDataTracking?.("", "machine pdp review score");
    };
    reviewBlock.addEventListener("click", clickHandler);
    detachReviewClick = () => reviewBlock.removeEventListener("click", clickHandler);
  }

  // initialize selections
  initializeColor();
  initializeBundle();
  initializeVariantSelection(isHiddenVariantFn);

  // fire initial event
  fireEvent(
    "onVariantColorsUpdated",
    window.machinePDP?.currentSelectedVariant || selectedVariant.value
  );
});

onBeforeUnmount(() => {
  detachReviewClick?.();
});

// watchers
watchBundleValidity();
watchBundleChange(applyVariant);
</script>

<style scoped>
.pdp-atc-wrap .pdp-atc{ padding: 1.1rem; }
.is-disabled { pointer-events: none; opacity: 0.6; }
.oosLabel img{ opacity: 0.6; }
.color-option-oos {
  top: 50%; left: 50%; z-index: 2; padding: 2px 3px;
  border-radius: 4px; white-space: nowrap; transform: translate(-50%, -50%);
  width: 60px;
}
.terms-row { margin: 12px 0; color: #374151; }
.color-option { background: transparent; border-radius: 3px; border: 1px solid transparent; }
.color-option:focus { border: 1px solid transparent; }
.color-option.selected { border: 1px solid #4084c0; }
.muted { color: #64748b; margin: 8px 0; }
.swatch { width: 36px; height: 67px; object-fit: cover; flex: 0 0 auto; }
.is-oos{ background: #EBEBEB; color: #868686; border-color: #EBEBEB; }
</style>
