/**
 * Promotion 
 * Manages promotional badges and date validation
 */

import { ref, onMounted } from "vue";

export function usePromotion() {
  const activePromos = ref([]);

  /**
   * Initialize promo badges from global config
   */
  function initializePromos() {
    activePromos.value = (window.machinePDP?.promosFromBlocks || []).map((promo) => {
      const text = promo.promoCode
        ? `${promo.text || ""} <span class="custom-dash position-relative font-weight-bold fs16" data-copy="${
            promo.promoCode
          }">${promo.promoCode}</span>`
        : promo.text || "";

      return {
        text,
        iconSvg: promo.iconSvg || "",
        fromDate: promo.fromDate || "",
        toDate: promo.toDate || "",
      };
    });
  }

  onMounted(() => {
    initializePromos();
  });

  return {
    activePromos,
    initializePromos,
  };
}
