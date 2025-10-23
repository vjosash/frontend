/**
 * Media Gallery 
 * Manages product images and videos for selected variant
 */

import { computed } from "vue";

export function useMediaGallery(product, selectedVariantId, galleries, cfg) {
  /**
   * Get images for currently selected variant
   */
  const imagesForSelected = computed(() => {
    return galleries?.[String(selectedVariantId.value)] || [];
  });

  /**
   * Check if product has video content
   */
  const hasVideo = computed(() => {
    return (
      cfg?.vimeoEnabled ||
      (product?.media || []).some((mediaItem) => mediaItem.media_type === "video")
    );
  });

  return {
    imagesForSelected,
    hasVideo,
  };
}
