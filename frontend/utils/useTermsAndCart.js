/**
 * Terms and Cart
 * Manages terms checkbox and add-to-cart state
 */

import { ref, computed, watch } from "vue";

export function useTermsAndCart(termsCheckbox, currentVariant, isHiddenVariantFn) {
  const termsEnabled = !!termsCheckbox?.available;
  const termsRequired = !!termsCheckbox?.required;
  const termsChecked = ref(!!termsCheckbox?.checked);

  /**
   * Check if variant is available for purchase
   */
  const variantAvailable = computed(
    () => !!currentVariant.value?.available && !isHiddenVariantFn(currentVariant.value)
  );

  /**
   * Check if add-to-cart should be disabled
   */
  const atcDisabled = computed(
    () => (termsEnabled && termsRequired && !termsChecked.value) || !variantAvailable.value
  );

  // Sync checkbox state back to global object
  watch(termsChecked, (checked) => {
    if (termsCheckbox) {
      termsCheckbox.checked = checked;
    }
  });

  return {
    termsEnabled,
    termsRequired,
    termsChecked,
    variantAvailable,
    atcDisabled,
  };
}
