<script setup lang="ts">
import { computed } from "vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  headers?: string[];
  rows?: string[][];
  caption?: string;
}>();

const headers = computed(() => props.headers ?? []);
const rows = computed(() => props.rows ?? []);
</script>

<template>
  <figure class="my-6">
    <div class="app-prose max-w-none">
      <div class="relative w-full overflow-x-auto">
        <table class="my-0 min-w-xl">
          <thead v-if="headers.length">
            <tr>
              <th v-for="(header, i) in headers" :key="i">{{ header }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, r) in rows" :key="r">
              <td v-for="(cell, c) in row" :key="c">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <figcaption v-if="caption" class="mt-2 text-center text-sm italic opacity-75">
      {{ caption }}
    </figcaption>
  </figure>
</template>
