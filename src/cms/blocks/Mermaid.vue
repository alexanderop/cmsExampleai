<script setup lang="ts">
import { ref, watch, onMounted, getCurrentInstance } from "vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{ code?: string; caption?: string }>();

const svg = ref("");
const showRaw = ref(false);
const uid = getCurrentInstance()?.uid ?? 0;

let mermaidApi: typeof import("mermaid").default | null = null;

async function renderDiagram() {
  const code = props.code?.trim();
  if (!code) {
    svg.value = "";
    showRaw.value = false;
    return;
  }

  try {
    if (!mermaidApi) {
      mermaidApi = (await import("mermaid")).default;
      const dark = document.documentElement.dataset.theme === "dark";
      mermaidApi.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: dark ? "dark" : "default",
      });
    }

    // While streaming, the source is often incomplete/invalid — show the raw
    // code until it parses cleanly, then swap in the rendered diagram.
    const isValid = await mermaidApi.parse(code, { suppressErrors: true });
    if (!isValid) {
      showRaw.value = true;
      return;
    }

    const { svg: rendered } = await mermaidApi.render(`mermaid-${uid}`, code);
    svg.value = rendered;
    showRaw.value = false;
  } catch {
    showRaw.value = true;
  }
}

onMounted(renderDiagram);
watch(() => props.code, renderDiagram);
</script>

<template>
  <figure class="my-6 flex flex-col items-center gap-3">
    <!-- eslint-disable-next-line vue/no-v-html -- SVG produced by mermaid (securityLevel: strict) -->
    <div
      v-if="svg"
      class="w-full overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      v-html="svg"
    />
    <pre
      v-else-if="code"
      class="bg-muted/40 w-full overflow-x-auto rounded-md p-4 text-sm"
    ><code>{{ code }}</code></pre>
    <figcaption v-if="caption" class="text-sm italic opacity-75">
      {{ caption }}
    </figcaption>
  </figure>
</template>
