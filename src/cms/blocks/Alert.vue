<script setup lang="ts">
import { computed } from "vue";
import { Comark } from "@comark/vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  variant?: "note" | "tip" | "warning" | "danger";
  title?: string;
  markdown?: string;
}>();

const styles: Record<string, { box: string; label: string; icon: string }> = {
  note: {
    box: "border-sky-500/60 bg-sky-500/10",
    label: "text-sky-700 dark:text-sky-300",
    icon: "ℹ️",
  },
  tip: {
    box: "border-emerald-500/60 bg-emerald-500/10",
    label: "text-emerald-700 dark:text-emerald-300",
    icon: "💡",
  },
  warning: {
    box: "border-amber-500/60 bg-amber-500/10",
    label: "text-amber-700 dark:text-amber-300",
    icon: "⚠️",
  },
  danger: {
    box: "border-red-500/60 bg-red-500/10",
    label: "text-red-700 dark:text-red-300",
    icon: "🛑",
  },
};

const variant = computed(() => props.variant ?? "note");
const style = computed(() => styles[variant.value] ?? styles.note);
const heading = computed(
  () => props.title ?? variant.value.charAt(0).toUpperCase() + variant.value.slice(1),
);
</script>

<template>
  <aside class="my-6 rounded-md border-l-4 px-4 py-3" :class="style.box">
    <p class="mb-1 flex items-center gap-2 font-semibold" :class="style.label">
      <span aria-hidden="true">{{ style.icon }}</span>
      <span>{{ heading }}</span>
    </p>
    <div class="app-prose max-w-none prose-sm">
      <Suspense>
        <Comark v-if="markdown" :markdown="markdown" />
      </Suspense>
    </div>
  </aside>
</template>
