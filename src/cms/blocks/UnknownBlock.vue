<script setup lang="ts">
defineOptions({ inheritAttrs: false });
defineProps<{ type?: string }>();
</script>

<template>
  <div
    class="border-border bg-muted/30 my-6 rounded-md border border-dashed px-4 py-3 text-sm opacity-75"
  >
    Unsupported block type<span v-if="type"
      >: <code>{{ type }}</code></span
    >. The renderer skipped it instead of breaking the page.
  </div>
</template>
