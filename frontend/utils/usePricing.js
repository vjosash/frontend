/**
 * Pricing Composable
 * Handles money formatting and pricing modes
 */

import { computed } from "vue";

export function usePricing(cfg) {
  const currencyCode = computed(() => cfg?.currencyCode || "USD");
  const pricingMode = computed(() => (cfg?.pricingMode === "anchor" ? "anchor" : "full"));

  /**
   * Format cents to currency string
   */
  const formatMoney = (cents) => {
    const amount = Number(cents || 0) / 100;
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode.value,
      }).format(amount);
    } catch {
      return `${currencyCode.value} ${amount.toFixed(2)}`;
    }
  };

  return {
    currencyCode,
    pricingMode,
    formatMoney,
  };
}
