/**
 * Bundle Logic 
 * Manages bundle selection, availability, and UI data
 */

import { ref, computed, watch, watchEffect } from "vue";
import {
  valuesEqual,
  normalizeValue,
  getSavingsConfigForVariant,
} from "@/utils/helpers";

export function useBundleLogic(
  product,
  selectedColor,
  selectedVariant,
  colorIndex,
  bundleIndex,
  hasBundles,
  bundleItemsByVariant,
  disclaimersByVariant,
  variantDisclaimerFullByVariant,
  bundleBadges,
  savingsByVariant,
  isHiddenVariantFn
) {
  const selectedBundle = ref(
    hasBundles ? selectedVariant.value?.options?.[bundleIndex] ?? null : null
  );

  /**
   * Create a map of variants by color and bundle combination
   */
  const variantsByColorBundle = computed(() => {
    const byKey = new Map();
    for (const variant of product?.variants || []) {
      const colorValue = variant.options?.[colorIndex];
      const bundleValue = hasBundles ? variant.options?.[bundleIndex] : null;
      byKey.set(`${normalizeValue(colorValue)}||${normalizeValue(bundleValue)}`, variant);
    }
    return byKey;
  });

  /**
   * Compute bundles available for selected color
   */
  const bundlesForUI = computed(() => {
    if (!hasBundles || !selectedColor.value) return [];

    const seenBundles = new Set();
    const bundlesOutput = [];

    for (const variant of product?.variants || []) {
      if (!valuesEqual(variant.options?.[colorIndex], selectedColor.value)) continue;

      const bundleName = variant.options?.[bundleIndex];
      if (bundleName == null) continue;

      const bundleKey = normalizeValue(bundleName);
      if (seenBundles.has(bundleKey)) continue;
      seenBundles.add(bundleKey);

      if (isHiddenVariantFn(variant)) continue;

      const bundleItems = bundleItemsByVariant[String(variant.id)] || [];
      const productThumbnails = bundleItems
        .filter((bundleItem) => bundleItem.image)
        .slice(0, 4)
        .map((bundleItem) => ({
          src: bundleItem.image,
          alt: bundleItem.title || "",
        }));

      const attachedBadge = bundleBadges.find(
        (badge) => String(badge.variantId) === String(variant.id)
      );

      const isOutOfStock = !variant.available;

      // Get savings config for this variant
      const savingsCfg = getSavingsConfigForVariant(variant, savingsByVariant);

      bundlesOutput.push({
        key: bundleKey,
        title: bundleName,
        variant,
        oos: isOutOfStock,
        disabled: isOutOfStock,
        price: variant.price,
        compareAt: variant.compare_at_price || 0,
        items: bundleItems.map((bundleItem) => ({
          qty: Number(bundleItem.qty || 1),
          title: bundleItem.title || "",
          image: bundleItem.image || null,
        })),
        thumbnails: productThumbnails,
        disclaimerHtml: disclaimersByVariant[String(variant.id)] || "",
        disclaimerFullHtml: variantDisclaimerFullByVariant[String(variant.id)] || "",
        badges: attachedBadge ? [attachedBadge] : [],

        // Savings
        savingsEnabled: !!savingsCfg.enabled,
        saveMode: savingsCfg.mode,
        savingsText: savingsCfg.text,
        savingsBg: savingsCfg.bg,
        savingsColor: savingsCfg.color,
        savingsFromDate: savingsCfg.savingsFromDate || "",
        savingsToDate: savingsCfg.savingsToDate || "",
      });
    }

    // Sort: available bundles first
    bundlesOutput.sort((a, b) => Number(a.oos) - Number(b.oos));

    return bundlesOutput;
  });

  /**
   * Check if current selection is out of stock
   */
  const isSelectionOOS = computed(() => {
    const selectedColorName = selectedColor.value;
    if (!selectedColorName) return false;

    if (hasBundles) {
      if (selectedBundle.value) {
        const variant = variantsByColorBundle.value.get(
          `${normalizeValue(selectedColorName)}||${normalizeValue(selectedBundle.value)}`
        );
        return !(variant && !isHiddenVariantFn(variant) && variant.available);
      }
      return !bundlesForUI.value.some((bundleOption) => !bundleOption.oos && bundleOption.variant);
    }

    return !(product?.variants || []).some(
      (variant) =>
        valuesEqual(variant.options?.[colorIndex], selectedColorName) &&
        !isHiddenVariantFn(variant) &&
        variant.available
    );
  });

  /**
   * Handle bundle selection
   */
  function chooseBundle(bundleKey, applyVariant) {
    if (!hasBundles || !selectedColor.value) return;

    const variant = variantsByColorBundle.value.get(
      `${normalizeValue(selectedColor.value)}||${normalizeValue(bundleKey)}`
    );

    if (!variant || isHiddenVariantFn(variant) || !variant.available) return;

    selectedBundle.value = bundleKey;
    applyVariant(variant);
  }

  /**
   * Initialize bundle selection if not set
   */
  function initializeBundle() {
    if (hasBundles && selectedColor.value && !selectedBundle.value) {
      const firstAvailableVariant = (product?.variants || []).find(
        (variant) =>
          valuesEqual(variant.options?.[colorIndex], selectedColor.value) &&
          variant.options?.[bundleIndex] != null &&
          !isHiddenVariantFn(variant) &&
          variant.available
      );

      if (firstAvailableVariant) {
        selectedBundle.value = normalizeValue(firstAvailableVariant.options?.[bundleIndex]);
      }
    }
  }

  /**
   * Keep bundle selection valid when color changes
   */
  function watchBundleValidity() {
    watchEffect(() => {
      if (!hasBundles || !selectedColor.value) return;

      const compositeKey = `${normalizeValue(selectedColor.value)}||${normalizeValue(
        selectedBundle.value
      )}`;
      const variant = variantsByColorBundle.value.get(compositeKey);

      if (!variant || isHiddenVariantFn(variant) || !variant.available) {
        const firstBundle = bundlesForUI.value.find(
          (bundleOption) => !bundleOption.oos && bundleOption.variant
        );
        selectedBundle.value = firstBundle ? firstBundle.key : null;
      }
    });
  }

  /**
   * Apply variant when bundle changes
   */
  function watchBundleChange(applyVariant) {
    watch(selectedBundle, (bundleKey) => {
      if (!bundleKey || !hasBundles || !selectedColor.value) return;

      const variant = variantsByColorBundle.value.get(
        `${normalizeValue(selectedColor.value)}||${normalizeValue(bundleKey)}`
      );

      if (variant && !isHiddenVariantFn(variant) && variant.available) {
        applyVariant(variant);
      }
    });
  }

  return {
    selectedBundle,
    variantsByColorBundle,
    bundlesForUI,
    isSelectionOOS,
    chooseBundle,
    initializeBundle,
    watchBundleValidity,
    watchBundleChange,
  };
}
