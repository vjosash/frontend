/**
 * Variant Selection 
 * Manages variant selection state and synchronization
 */

import { ref, computed, watch, nextTick } from "vue";
import { fireEvent } from "@/utils/helpers";

export function useVariantSelection(product, cfg, variantHideMap) {
  // Initial variant selection
  const startVariantId =
    cfg?.startVariantId ||
    product?.selected_or_first_available_variant?.id ||
    product?.variants?.[0]?.id;

  const selectedVariantId = ref(startVariantId || null);

  const selectedVariant = computed(
    () => product?.variants?.find((variant) => variant.id === selectedVariantId.value) || null
  );

  const currentVariant = ref(selectedVariant.value || null);

  const anchorPrice = computed(() => selectedVariant.value?.price ?? 0);

  /**
   * Sync hidden select element with variant selection
   */
  function syncHiddenSelect(variantId) {
    const selectorEl = document.querySelector(".product-form-selector");
    if (selectorEl) {
      selectorEl.value = String(variantId);
      selectorEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const idInput = document.querySelector('form[action*="/cart/add"] input[name="id"]');
    if (idInput) {
      idInput.value = String(variantId);
    }
  }

  /**
   * Update browser URL with variant parameter
   */
  function updateBrowserHistory(variantId) {
    const url = new URL(window.location.href);
    url.searchParams.set("variant", String(variantId));
    window.history.replaceState({ path: url.toString() }, "", url.toString());
  }

  /**
   * Apply a variant selection (updates state, URL, and fires events)
   */
  function applyVariant(variant) {
    if (!variant) return;

    selectedVariantId.value = variant.id;
    currentVariant.value = variant;
    syncHiddenSelect(variant.id);
    updateBrowserHistory(variant.id);

    // Update global state
    if (window.machinePDP) {
      window.machinePDP.currentSelectedVariant = variant;
    }

    fireEvent("onVariantChange", { variant });
  }

  // Watch for variant ID changes
  watch(selectedVariantId, (variantId) => {
    currentVariant.value =
      (product?.variants || []).find((variant) => variant.id === variantId) || null;
  });

  /**
   * Initialize variant selection on mount
   */
  function initializeVariantSelection(isHiddenVariant) {
    if (selectedVariant.value) {
      if (isHiddenVariant(selectedVariant.value) || !selectedVariant.value.available) {
        // Find first visible and available variant
        const firstVisibleVariant = (product?.variants || []).find(
          (variant) => !isHiddenVariant(variant) && variant.available
        );
        if (firstVisibleVariant) {
          applyVariant(firstVisibleVariant);
        }
      } else {
        applyVariant(selectedVariant.value);
      }
    }

    nextTick(() => {
      if (selectedVariantId.value) {
        syncHiddenSelect(selectedVariantId.value);
      }
    });
  }

  return {
    selectedVariantId,
    selectedVariant,
    currentVariant,
    anchorPrice,
    applyVariant,
    syncHiddenSelect,
    updateBrowserHistory,
    initializeVariantSelection,
  };
}
