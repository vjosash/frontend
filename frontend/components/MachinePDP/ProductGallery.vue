<template>
  <div class="pg gap-12">
    <!-- Inline Vimeo (replaces slider) -->
    <div v-if="hasVideo && isVideoShowing" class="video-wrap position-relative">
      <div class="video position-relative">
        <iframe
          ref="vimeoIframeEl"
          :src="
            `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&autoplay=1`
          "
          frameborder="0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowfullscreen
          class="position-absolute br-20"
        />
      </div>
    </div>

    <!-- MAIN: images only -->
    <div
      v-show="!(!isMobileViewport && isVideoShowing)"
      class="swiper main-swiper"
      :class="{ 'video-open-mobile': isMobileViewport && isVideoShowing }"
      ref="mainSwiperEl"
    >
      <div
        class="swiper-wrapper"
        v-show="!(isMobileViewport && isVideoShowing)"
      >
        <div
          v-for="(imageItem, imageIndex) in images"
          :key="`slide-${imageIndex}`"
          class="swiper-slide text-center"
        >
          <div class="img-wrap position-relative">
            <img
              class="hero br-20"
              :src="imageItem.src || imageItem"
              :alt="imageItem.alt || ''"
            />

            <div
              v-if="showBadge && imageIndex === 0"
              class="badge border-top-right-radius-25 border-bottom-right-radius-25 pie-10 pis-15 py-6 position-absolute"
              :style="{ background: badgeBg, color: badgeColor }"
            >
              <span class="badge-text font-weight-regular fs15 lh15">
                {{ safeBadgeText }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Dots (mobile only, ≤10 images) -->
      <div v-show="showMobilePaginationDots" class="swiper-pagination"></div>
    </div>

    <!-- Mobile FAB: Play before open, Pause after open -->
    <button
      v-if="hasVideo && isMobileViewport && !isVideoShowing"
      class="video-fab br-10 bg-primary-4 position-absolute zi-11"
      type="button"
      aria-label="Play product video"
      @click="openVideoPlayer"
    >
      <!-- Play icon -->
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="15"
        viewBox="0 0 13 15"
        fill="none"
      >
        <path
          d="M12.5 7.5C12.5 7.89056 12.3188 8.28112 11.9563 8.51718L2.28984 14.8122C1.51292 15.3181 0.5 14.7425 0.5 13.795V1.205C0.5 0.257522 1.51292 -0.318121 2.28984 0.187829L11.9563 6.48282C12.3188 6.71888 12.5 7.10944 12.5 7.5Z"
          fill="#002349"
        />
      </svg>
    </button>

    <button
      v-if="hasVideo && isMobileViewport && isVideoShowing"
      class="video-fab br-10 bg-primary-4 position-absolute zi-11"
      type="button"
      :aria-label="isVideoPaused ? 'Play video' : 'Pause video'"
      @click="toggleVideo"
    >
      <!-- Pause / Play glyph -->
      <span v-if="isVideoPaused" class="fs18">▶</span>
      <span v-else class="fs18">II</span>
    </button>

    <!-- THUMBS (desktop only) -->
    <div v-if="!isMobileViewport" class="thumbs-bar align-items-center">
      <button
        class="thumbs-prev d-flex align-items-center justify-content-center"
        aria-label="Previous thumbnails"
        @click="goToPreviousFromThumbs"
      >
        <PrevIcon />
      </button>

      <div class="thumbs-track gap-05 align-items-center">
        <div class="swiper thumbs-swiper" ref="thumbsSwiperEl">
          <div class="swiper-wrapper">
            <div
              v-for="(imageItem, imageIndex) in images"
              :key="`thumb-${imageIndex}`"
              class="swiper-slide th"
              :class="{
                on: !isVideoShowing && activeSlideRealIndex === imageIndex,
              }"
            >
              <img
                :src="imageItem.src || imageItem"
                :alt="imageItem.alt || ''"
              />
            </div>
          </div>
        </div>
      </div>

      <button
        class="thumbs-next d-flex align-items-center justify-content-center"
        aria-label="Next thumbnails"
        @click="goToNextFromThumbs"
      >
        <NextIcon />
      </button>

      <!-- fixed video thumb -->
      <button
        v-if="hasVideo"
        class="th video-fixed d-flex align-items-center justify-content-center br-5 mis-05"
        :class="{ on: isVideoShowing }"
        :style="videoBgStyle"
        :aria-label="
          !isVideoShowing
            ? 'Play product video'
            : isVideoPaused
            ? 'Resume product video'
            : 'Pause product video'
        "
        @click="isVideoShowing ? toggleVideo() : openVideoPlayer()"
        type="button"
      >
        <!-- same single button, icon changes based on state -->
        <span class="play text-primary-4 fs18">
          <!-- not showing OR paused => show ▶ ; showing & playing => show II -->
          {{ !isVideoShowing || isVideoPaused ? "▶" : "II" }}
        </span>
      </button>
    </div>
  </div>
</template>

<script>
import {
  reactive,
  toRefs,
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import Swiper, { Pagination, Thumbs, Keyboard, FreeMode } from "swiper";
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/thumbs";
import NextIcon from "@/components/Icons/NextArrowIcon.vue";
import PrevIcon from "@/components/Icons/PrevArrowIcon.vue";

Swiper.use([Pagination, Thumbs, Keyboard, FreeMode]);

export default {
  components: { NextIcon, PrevIcon },

  props: {
    images: { type: Array, default: () => [] },
    vimeoEnabled: { type: Boolean, default: false },
    vimeoId: { type: [String, Number], default: "" },
    vimeoImage: { type: String, default: "" },

    badgeText: { type: String, default: "" },
    badgeBg: { type: String, default: "#111827" },
    badgeColor: { type: String, default: "#ffffff" },
  },

  setup(props) {
    /*  state */
    const state = reactive({
      mainSwiperInstance: null,
      thumbsSwiperInstance: null,
      activeSlideRealIndex: 0,
      isMobileViewport: false,
      isVideoShowing: false,
      isVideoPaused: false,
    });

    /* refs */
    const mainSwiperEl = ref(null);
    const thumbsSwiperEl = ref(null);
    const vimeoIframeEl = ref(null);

    /* computed */
    const hasVideo = computed(
      () => !!props.vimeoEnabled && String(props.vimeoId || "").trim() !== ""
    );

    const totalImageSlides = computed(() =>
      Array.isArray(props.images) ? props.images.length : 0
    );

    const showMobilePaginationDots = computed(
      () => state.isMobileViewport && totalImageSlides.value <= 10
    );

    const safeBadgeText = computed(() => {
      const text = (props.badgeText || "").trim();
      return text.length > 26 ? text.slice(0, 26) : text;
    });

    const showBadge = computed(
      () =>
        !state.isVideoShowing &&
        state.activeSlideRealIndex === 0 &&
        !!safeBadgeText.value
    );

    // Thumbnail background (Vimeo placeholder)
    const videoBgStyle = computed(() => {
      if (!props.vimeoImage) return {};
      return {
        backgroundImage: `url('${props.vimeoImage}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    });

    /* helpers */
    function updateIsMobileViewport() {
      state.isMobileViewport = window.matchMedia("(max-width: 991px)").matches;
    }

    function postToVimeo(method) {
      const iframe = vimeoIframeEl.value;
      if (!iframe || !iframe.contentWindow) return;
      try {
        iframe.contentWindow.postMessage(JSON.stringify({ method }), "*");
      } catch {
        /* no-op */
      }
    }

    function openVideoPlayer() {
      if (hasVideo.value) {
        state.isVideoShowing = true;
        state.isVideoPaused = false; // autoplay expected
        // autoplay can be blocked; try to play explicitly after mount
        nextTick(() => postToVimeo("play"));
      }
    }

    function closeVideoPlayer() {
      state.isVideoShowing = false;
      state.isVideoPaused = false;
      postToVimeo("pause");
    }

    function toggleVideo() {
      if (!state.isVideoShowing) {
        openVideoPlayer();
        return;
      }
      if (state.isVideoPaused) {
        postToVimeo("play");
        state.isVideoPaused = false;
      } else {
        postToVimeo("pause");
        state.isVideoPaused = true;
      }
    }

    function destroySwipers() {
      try {
        state.mainSwiperInstance?.destroy(true, true);
      } catch {}
      try {
        state.thumbsSwiperInstance?.destroy(true, true);
      } catch {}
      state.mainSwiperInstance = null;
      state.thumbsSwiperInstance = null;
    }

    function ensureThumbIsVisible(targetIndex) {
      if (!state.thumbsSwiperInstance) return;
      const thumbnailsPerView = 6;
      const firstIndexToShow = Math.max(
        targetIndex - Math.floor(thumbnailsPerView / 2),
        0
      );
      state.thumbsSwiperInstance.slideTo(firstIndexToShow);
    }

    function goToSlideIndex(targetIndex) {
      if (!state.mainSwiperInstance) return;
      closeVideoPlayer();
      state.mainSwiperInstance.slideToLoop(targetIndex, 300);
      ensureThumbIsVisible(targetIndex);
    }

    function goToNextFromThumbs() {
      if (!state.mainSwiperInstance) return;
      closeVideoPlayer();
      state.mainSwiperInstance.slideNext(300);
      ensureThumbIsVisible(
        (state.activeSlideRealIndex + 1) % Math.max(1, props.images.length)
      );
    }

    function goToPreviousFromThumbs() {
      if (!state.mainSwiperInstance) return;
      closeVideoPlayer();
      state.mainSwiperInstance.slidePrev(300);
      const imagesCount = Math.max(1, props.images.length);
      ensureThumbIsVisible(
        (state.activeSlideRealIndex - 1 + imagesCount) % imagesCount
      );
    }

    function initSwipers() {
      if (!mainSwiperEl.value) return;
      const slideCount = totalImageSlides.value;

      // Desktop thumbs
      if (!state.isMobileViewport && thumbsSwiperEl.value && slideCount > 0) {
        state.thumbsSwiperInstance = new Swiper(thumbsSwiperEl.value, {
          direction: "horizontal",
          spaceBetween: 8,
          slidesPerView: 6,
          freeMode: true,
          watchSlidesProgress: true,
          on: {
            click(swiperInstance, clickEvent) {
              // If a specific thumb slide is clicked, go to that index
              const clickedSlide = clickEvent?.target?.closest?.(
                ".swiper-slide"
              );
              if (!clickedSlide) return;
              const clickedIndex = Array.from(swiperInstance.slides).indexOf(
                clickedSlide
              );
              if (clickedIndex >= 0) goToSlideIndex(clickedIndex);
            },
          },
        });
      } else {
        state.thumbsSwiperInstance = null;
      }

      // Main (images only; no arrows)
      const paginationEl = showMobilePaginationDots.value
        ? mainSwiperEl.value.querySelector(".swiper-pagination")
        : null;

      const shouldLoop = slideCount > 1;

      const mainSwiperParams = {
        loop: shouldLoop,
        loopAdditionalSlides: shouldLoop
          ? Math.min(10, Math.max(3, slideCount))
          : 0,
        keyboard: { enabled: true },
        on: {
          slideChange(swiperInstance) {
            state.activeSlideRealIndex = swiperInstance.realIndex;
            if (state.isVideoShowing) closeVideoPlayer();
            ensureThumbIsVisible(swiperInstance.realIndex);
          },
        },
      };

      if (state.thumbsSwiperInstance)
        mainSwiperParams.thumbs = { swiper: state.thumbsSwiperInstance };
      if (paginationEl)
        mainSwiperParams.pagination = { el: paginationEl, clickable: true };

      // Don't instantiate if there are no slides
      if (slideCount === 0) return;

      state.mainSwiperInstance = new Swiper(
        mainSwiperEl.value,
        mainSwiperParams
      );

      state.activeSlideRealIndex = 0;
      nextTick(() => {
        try {
          if (shouldLoop) state.mainSwiperInstance.slideToLoop(0, 0);
        } catch {}
      });
    }

    /* watchers */
    watch(
      () => [props.images.length, props.vimeoEnabled, props.vimeoId],
      async () => {
        state.isVideoShowing = false;
        state.isVideoPaused = false;
        await nextTick();
        destroySwipers();
        await nextTick();
        initSwipers();
      }
    );

    watch(
      () => state.isMobileViewport,
      async () => {
        await nextTick();
        destroySwipers();
        await nextTick();
        initSwipers();
      }
    );

    /* lifecycle */
    let resizeHandler = null;

    onMounted(async () => {
      await nextTick();
      updateIsMobileViewport();
      resizeHandler = () => {
        const wasMobile = state.isMobileViewport;
        updateIsMobileViewport();
        if (wasMobile !== state.isMobileViewport) {
          // watcher will re-init swipers
        }
      };
      window.addEventListener("resize", resizeHandler, { passive: true });
      initSwipers();
    });

    onBeforeUnmount(() => {
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      destroySwipers();
    });

    /* expose */
    return {
      ...toRefs(state),

      // DOM refs
      mainSwiperEl,
      thumbsSwiperEl,
      vimeoIframeEl,

      // props you use in the template
      ...toRefs(props),

      // computeds
      hasVideo,
      totalImageSlides,
      showMobilePaginationDots,
      safeBadgeText,
      showBadge,
      videoBgStyle,

      // actions
      openVideoPlayer,
      toggleVideo,
      goToNextFromThumbs,
      goToPreviousFromThumbs,
    };
  },
};
</script>

<style scoped>
.pg {
  display: grid;
  max-width: 529px;
  margin: auto;
}
.thumbs-swiper, .thumbs-swiper .swiper-wrapper{
  padding: 0.8rem;
}
.main-swiper {
  width: 100%;
}
.hero {
  width: 100%;
  height: auto;
  display: block;
}
.badge {
  left: 0;
  top: 8%;
}

.video {
  padding-top: 100%;
}
.video iframe {
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.thumbs-bar {
  max-width: 450px;
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  margin: auto;
}
.thumbs-prev,
.thumbs-next {
  width: 20px;
  height: 48px;
  background-color: transparent;
}
.thumbs-track {
  display: grid;
  grid-template-columns: 1fr auto;
}
.thumbs-swiper {
  width: 100%;
}

.th {
  width: 48px;
  height: 48px;
  cursor: pointer;
  background: #fff;
}
.th img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  max-width: 48px;
  border: 2px solid transparent;
  border-radius: 10px;
}
.th.on img {
  box-shadow: 0px 0px 10.1px 0px #5253535e;
  border: 1px solid var(--primary-color-2);
}

.video-fixed {
  width: 48px;
  height: 48px;
  border: 2px solid transparent;
  background: #f3f4f6;
}

@media (max-width: 992px) {
  .swiper.main-swiper.video-open-mobile {
    padding-bottom: 3.5rem;
  }
  .swiper-pagination-bullet {
    width: 10px;
    height: 10px;
  }
  .swiper.main-swiper {
    padding-bottom: 5rem;
  }
  .video-fab {
    right: 5%;
    height: 45px;
    width: 45px;
    bottom: 0;
    box-shadow: 0px 2px 9px 0px #00000040;
  }
}
</style>
