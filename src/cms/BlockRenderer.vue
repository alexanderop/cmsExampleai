<script setup lang="ts">
import type { Component } from "vue";
import RichText from "./blocks/RichText.vue";
import Mermaid from "./blocks/Mermaid.vue";
import Alert from "./blocks/Alert.vue";
import Table from "./blocks/Table.vue";
import UnknownBlock from "./blocks/UnknownBlock.vue";
import type { StreamedBlock } from "./schema";

defineProps<{ blocks: StreamedBlock[] }>();

// The block registry: type -> component. An unknown type falls back to
// UnknownBlock instead of crashing — the whole point of a constrained,
// frontend-owned rendering system.
const registry: Record<string, Component> = {
  richtext: RichText,
  mermaid: Mermaid,
  alert: Alert,
  table: Table,
};
</script>

<template>
  <template v-for="(block, index) in blocks" :key="index">
    <component
      :is="block.type ? (registry[block.type] ?? UnknownBlock) : undefined"
      v-if="block && block.type"
      v-bind="block"
    />
  </template>
</template>
