<template>
  <div class="benefits-wrap">
    <!-- Title -->
    <div class="row align-items-center justify-content-center" v-if="title">
      <div class="col-12 col-lg-8 my-20">
        <p
          class="fs32 fs-lg-22 font-weight-semi-bold text-center"
          :class="textColorClass"
        >
          {{ title }}
        </p>
      </div>
    </div>

    <!-- Grid -->
    <div class="benefit-icons-list gap-15 justify-content-center justify-content-lg-around mt-30">
      <div
        v-for="(benefit, benefitIndex) in benefits"
        :key="benefitIndex"
        class="benefit-item"
      >
        <div class="d-flex justify-content-center">
          <!-- Desktop -->
          <img
            v-if="benefit.imageLg"
            class="img-fluid d-lg-block d-none"
            :src="benefit.imageLg"
            alt=""
            width="60"
            height="60"
            loading="lazy"
          />
          <!-- Mobile -->
          <img
            v-if="benefit.imageSm"
            class="img-fluid d-lg-none"
            :src="benefit.imageSm"
            alt=""
            width="64"
            height="64"
            loading="lazy"
          />
        </div>

        <p
          class="font-weight-bold fs12 fs-lg-12 text-center mt-lg-0 mt-20 mb-0"
          :class="textColorClass"
        >
          {{ benefit.title }}
        </p>

        <p
          class="text-center mt-lg-0 mt-3 mb-0"
          :class="descriptionOnMobile ? 'd-block' : 'd-none d-lg-block'"
          v-html="benefit.description"
        />
      </div>
    </div>

    <!-- Terms -->
    <div v-if="terms?.length" class="row justify-content-center">
      <div class="col-12 col-lg-8 border-top border-color-white-linen pt-3">
        <p
          v-for="(termHtml, termIndex) in terms"
          :key="termIndex"
          class="text-aluminium fs12 text-center"
          v-html="termHtml"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  title: { type: String, default: "" },
  benefits: {
    type: Array,
    default: () => [], // [{title, description, imageLg, imageSm}]
  },
  terms: {
    type: Array,
    default: () => [], // ["text 1", "text 2"]
  },
  rebrandEnabled: { type: Boolean, default: false },
  descriptionOnMobile: { type: Boolean, default: false },
});

const textColorClass = computed(() =>
  props.rebrandEnabled ? "text-primary-1" : "text-black-pearl"
);
</script>

<style scoped>
.benefit-icons-list {
  display: grid;
}
@media (min-width: 992px) {
  .benefit-icons-list {
    grid-template-columns: repeat(auto-fit, minmax(0, 25%));
    grid-template-rows: repeat(3, auto);
    grid-auto-flow: column;
    margin-bottom: 50px;
  }
  .benefit-item {
    display: contents;
  }
}
@media (max-width: 991px) {
  .benefit-icons-list {
    grid-template-columns: repeat(3, minmax(0, 30%));
    column-gap: 1.5rem;
    margin-bottom: 35px;
  }
  /* last odd item spans full width on mobile (matches your liquid) */
  .benefit-item:nth-last-child(1):nth-child(odd) {
    grid-column: auto;
  }
  .yotpo-device-mobile {
    justify-content: center !important; /* to override the yotpo inline style */
  }
}
</style>
