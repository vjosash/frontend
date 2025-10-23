/**
 * Color Selection 
 * Manages color option selection and UI
 */

import { ref, computed } from "vue";
import { valuesEqual, normalizeValue, fireEvent } from "@/utils/helpers";

export function useColorSelection(
  product,
  selectedVariant,
  colorIndex,
  bundleIndex,
  hasBundles,
  colorSwatches,
  isHiddenVariantFn
) {
  const selectedColor = ref(selectedVariant.value?.options?.[colorIndex] ?? null);

  /**
   * Compute colors available for UI with availability status
   */
  const colorsForUI = computed(() => {
    const availabilityMap = new Map();

    for (const variant of product?.variants || []) {
      const colorName = variant.options?.[colorIndex];
      if (!colorName) continue;

      const hidden = isHiddenVariantFn(variant);
      const available = !hidden && !!variant.available;

      if (!availabilityMap.has(colorName)) {
        availabilityMap.set(colorName, { available });
      } else if (available) {
        availabilityMap.get(colorName).available = true;
      }
    }

    const colorList = Array.from(availabilityMap, ([value, { available }]) => {
      const swatch = colorSwatches.find(
        (sw) => (sw.name || "").toLowerCase() === String(value).toLowerCase()
      );
      return {
        value,
        available,
        image: swatch?.image || null,
      };
    });

    // Sort: available colors first
    colorList.sort((a, b) => Number(b.available) - Number(a.available));

    return colorList;
  });

  /**
   * Handle color selection
   */
  function chooseColor(colorName, context) {
    const {
      selectedBundle,
      variantsByColorBundle,
      bundlesForUI,
      applyVariant,
    } = context;

    selectedColor.value = colorName;
    let nextVariant = null;

    // Try to keep current bundle if available
    if (hasBundles && selectedBundle.value) {
      const keepVariant = variantsByColorBundle.value.get(
        `${normalizeValue(colorName)}||${normalizeValue(selectedBundle.value)}`
      );
      if (keepVariant && !isHiddenVariantFn(keepVariant) && !!keepVariant.available) {
        nextVariant = keepVariant;
      }
    }

    // Fallback to first available bundle
    if (!nextVariant && hasBundles) {
      const firstAvailableBundle = bundlesForUI.value.find(
        (bundleOption) => !bundleOption.oos && bundleOption.variant
      );
      if (firstAvailableBundle) {
        selectedBundle.value = firstAvailableBundle.key;
        nextVariant = firstAvailableBundle.variant;
      }
    }

    // Fallback to first available variant with this color
    if (!nextVariant) {
      nextVariant =
        (product?.variants || []).find(
          (variant) =>
            valuesEqual(variant.options?.[colorIndex], colorName) && variant.available
        ) || null;
    }

    if (nextVariant) {
      applyVariant(nextVariant);
    }

    fireEvent("onVariantColorsUpdated", window.machinePDP?.currentSelectedVariant);
  }

  /**
   * Initialize color selection if not set
   */
  function initializeColor() {
    if (hasBundles && !selectedColor.value) {
      const firstColorWithBundles = (product?.variants || [])
        .filter(
          (variant) =>
            variant.options?.[bundleIndex] != null && !isHiddenVariantFn(variant)
        )
        .map((variant) => variant.options?.[colorIndex])
        .find(Boolean);

      if (firstColorWithBundles) {
        selectedColor.value = firstColorWithBundles;
      }
    }
  }

  return {
    selectedColor,
    colorsForUI,
    chooseColor,
    initializeColor,
  };
}
