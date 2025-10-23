<template>
  <div v-if="currentVariantBanner" class="variant-banner">
    <div class="variant-banner-inner">
      <div class="row justify-content-center">
        <div class="col-12 col-lg-10">
          <h2
            class="variant-banner__title text-primary-1 font-weight-semi-bold fs-lg-20 fs24"
          >
            {{ currentVariantBanner.title }}
          </h2>

          <div
            ref="subtitleContentRef"
            class="variant-banner__subtitle-content variant-banner__subtitle text-primary-1 fs14"
            v-html="subtitleHtml"
          />
          <button
            v-if="hasManualBreak"
            class="variant-banner__toggle text-primary-3 font-weight-bold no-border bg-transparent p-0 fs14"
            type="button"
            @click="toggleSubtitleExpand"
            :aria-expanded="isSubtitleExpanded ? 'true' : 'false'"
          >
            {{ isSubtitleExpanded ? "Show less" : "Show more" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  reactive,
  toRefs,
  computed,
  ref,
  onMounted,
  onBeforeUnmount,
  nextTick,
  watch,
} from "vue";

export default {
  name: "VariantBanner",
  props: {
    variantBanners: { type: Object, required: true },
    selectedVariantId: { type: [String, Number], required: true },
  },

  setup(props) {
    const state = reactive({
      isMobileViewport:
        typeof window !== "undefined"
          ? window.matchMedia("(max-width: 991px)").matches
          : false,
      isSubtitleExpanded: false,
    });

    const subtitleContentRef = ref(null);

    let mediaQuery, mediaQueryChangeHandler;
    onMounted(() => {
      try {
        mediaQuery = window.matchMedia("(max-width: 991px)");
        mediaQueryChangeHandler = (e) => {
          state.isMobileViewport = e.matches;
        };
        if (mediaQuery.addEventListener) {
          mediaQuery.addEventListener("change", mediaQueryChangeHandler);
        } else {
          mediaQuery.addListener?.(mediaQueryChangeHandler);
        }
      } catch {}
    });

    onBeforeUnmount(() => {
      try {
        if (mediaQuery && mediaQueryChangeHandler) {
          if (mediaQuery.removeEventListener) {
            mediaQuery.removeEventListener("change", mediaQueryChangeHandler);
          } else {
            mediaQuery.removeListener?.(mediaQueryChangeHandler);
          }
        }
      } catch {}
    });

    const currentVariantBanner = computed(
      () => props.variantBanners?.[String(props.selectedVariantId)] || null
    );

    const subtitleFullHtml = computed(
      () => currentVariantBanner.value?.subtitle || ""
    );

    function normalizeBreaks(html) {
      return (
        String(html || "")
          // normalize <p><!-- more --></p> -> <!-- more -->
          .replace(/<p>\s*<!--\s*more\s*-->\s*<\/p>/gi, "<!-- more -->")
          // normalize wrapped element marker to a simple element marker
          .replace(
            /<p[^>]*>\s*<div[^>]*data-more-break[^>]*>\s*<\/div>\s*<\/p>/gi,
            "<div data-more-break></div>"
          )
      );
    }

    function splitByMarker(html) {
      const normalized = normalizeBreaks(html);

      // Try element marker first
      const elMatch = normalized.match(
        /<div\s+[^>]*data-more-break[^>]*>\s*<\/div>/i
      );
      if (elMatch) {
        const idx = elMatch.index ?? -1;
        const head = normalized.slice(0, idx);
        const tail = normalized.slice(idx + elMatch[0].length);
        return { hasBreak: true, head: head.trim(), tail: tail.trim() };
      }

      // Fallback: comment marker
      const parts = normalized.split(/<!--\s*more\s*-->/i);
      if (parts.length > 1) {
        return {
          hasBreak: true,
          head: parts[0].trim(),
          tail: parts
            .slice(1)
            .join("")
            .trim(),
        };
      }

      return { hasBreak: false, head: normalized.trim(), tail: "" };
    }

    const subtitleParts = computed(() => splitByMarker(subtitleFullHtml.value));
    const hasManualBreak = computed(() => subtitleParts.value.hasBreak);

    const subtitleHtml = computed(() => {
      if (!hasManualBreak.value) return subtitleParts.value.head;
      return state.isSubtitleExpanded
        ? `${subtitleParts.value.head}${subtitleParts.value.tail}`
        : subtitleParts.value.head;
    });

    const toggleSubtitleExpand = async () => {
      const el = subtitleContentRef.value;
      if (!el) {
        state.isSubtitleExpanded = !state.isSubtitleExpanded;
        return;
      }

      const fromHeight = el.getBoundingClientRect().height;
      el.style.height = fromHeight + "px";
      el.style.overflow = "hidden";

      state.isSubtitleExpanded = !state.isSubtitleExpanded;
      await nextTick();

      const toHeight = el.getBoundingClientRect().height;

      if (Math.abs(toHeight - fromHeight) < 1) {
        el.style.height = "";
        el.style.overflow = "";
        return;
      }

      el.style.transition = "height 240ms cubic-bezier(.2,.8,.2,1)";
      void el.offsetHeight; // reflow
      el.style.height = toHeight + "px";

      const cleanup = () => {
        el.style.height = "";
        el.style.overflow = "";
        el.style.transition = "";
        el.removeEventListener("transitionend", cleanup);
      };
      el.addEventListener("transitionend", cleanup);
    };

    // Reset expanded state when variant changes
    watch(
      () => props.selectedVariantId,
      async () => {
        state.isSubtitleExpanded = false;
        await nextTick();
      }
    );

    return {
      ...toRefs(state),
      subtitleContentRef,
      currentVariantBanner,
      // subtitle rendering
      subtitleHtml,
      hasManualBreak,
      toggleSubtitleExpand,
    };
  },
};
</script>

<style scoped>
.variant-banner-inner {
  padding: 40px 0;
}
.variant-banner__title {
  margin-bottom: 10px;
}
.variant-banner__subtitle-content {
  will-change: height;
}
</style>
