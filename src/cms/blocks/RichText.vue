<script setup lang="ts">
import { Comark } from "@comark/vue";

defineOptions({ inheritAttrs: false });
defineProps<{ markdown?: string }>();
</script>

<template>
  <div class="app-prose max-w-none">
    <Suspense>
      <Comark v-if="markdown" :markdown="markdown" />
    </Suspense>
  </div>
</template>
