<script setup lang="ts">
import { ref, watch } from "vue";
import { useStreamedPost } from "./useStreamedPost";
import BlockRenderer from "./BlockRenderer.vue";

const { post, isLoading, error, generate, stop } = useStreamedPost();

const open = ref(true);
const prompt = ref("");

type ChatMessage = { id: number; role: "user" | "assistant"; text: string };
const messages = ref<ChatMessage[]>([]);
let nextId = 0;

const examples = [
  "Write a post explaining how a CDN cache works, with a diagram.",
  "Compare REST vs GraphQL with a table and a tip callout.",
  "Explain the request lifecycle of an Astro on-demand route, with a sequence diagram.",
];

function submit() {
  const value = prompt.value.trim();
  if (!value || isLoading.value) return;
  messages.value.push({ id: nextId++, role: "user", text: value });
  prompt.value = "";
  generate(value);
}

function useExample(example: string) {
  if (isLoading.value) return;
  prompt.value = example;
  submit();
}

// Log an assistant reply once each generation settles.
watch(isLoading, (loading, wasLoading) => {
  if (!wasLoading || loading) return;
  if (error.value) {
    messages.value.push({
      id: nextId++,
      role: "assistant",
      text: `⚠ ${error.value}`,
    });
    return;
  }
  const count = post.value?.blocks?.length ?? 0;
  messages.value.push({
    id: nextId++,
    role: "assistant",
    text: `⚙ Generated ${count} block${count === 1 ? "" : "s"}: "${post.value?.title ?? "Untitled"}"`,
  });
});
</script>

<template>
  <div class="relative">
    <!-- Floating toggle (when the drawer is closed) -->
    <button
      v-if="!open"
      type="button"
      class="bg-accent text-accent-foreground fixed top-20 right-4 z-40 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-lg"
      @click="open = true"
    >
      💬 Chat
    </button>

    <!-- Backdrop (small screens only, when open) -->
    <div v-if="open" class="bg-foreground/40 fixed inset-0 z-40 lg:hidden" @click="open = false" />

    <div class="mx-auto flex w-full max-w-6xl gap-6 px-4">
      <!-- Center: the blog post -->
      <main class="min-w-0 flex-1 py-2">
        <article v-if="post" class="mx-auto max-w-3xl">
          <h1 v-if="post.title" class="mb-6 text-2xl font-semibold sm:text-3xl">
            {{ post.title }}
          </h1>
          <BlockRenderer :blocks="post.blocks ?? []" />
        </article>

        <div v-else class="mx-auto flex max-w-3xl flex-col items-center gap-3 py-24 text-center">
          <p class="text-lg font-medium">Your generated post appears here</p>
          <p class="max-w-md text-sm opacity-80">
            Use the chat on the right to describe a post. It streams in, built from a fixed set of
            blocks: rich text, mermaid diagrams, alerts, and tables.
          </p>
          <button
            v-if="!open"
            type="button"
            class="border-border mt-2 rounded-md border px-4 py-2 text-sm"
            @click="open = true"
          >
            💬 Open chat
          </button>
        </div>
      </main>

      <!-- Right: chat drawer -->
      <aside
        v-if="open"
        class="border-border bg-background sticky top-4 z-50 flex h-[calc(100vh-2rem)] w-full max-w-sm shrink-0 flex-col rounded-lg border shadow-xl max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:h-full max-lg:rounded-none lg:w-96"
      >
        <!-- Header -->
        <header class="border-border flex items-center justify-between border-b px-4 py-3">
          <p class="flex items-center gap-2 font-semibold">💬 AI Authoring</p>
          <button
            type="button"
            aria-label="Close chat"
            class="hover:bg-muted/50 rounded-md px-2 py-1 text-lg leading-none"
            @click="open = false"
          >
            ✕
          </button>
        </header>

        <!-- Conversation -->
        <div class="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          <p v-if="!messages.length" class="text-sm opacity-80">
            Describe the blog post you want. Try one of these:
          </p>

          <button
            v-for="example in examples"
            v-show="!messages.length"
            :key="example"
            type="button"
            :disabled="isLoading"
            class="border-border hover:bg-muted/40 block w-full rounded-md border px-3 py-2 text-left text-xs opacity-80 disabled:opacity-40"
            @click="useExample(example)"
          >
            {{ example }}
          </button>

          <div
            v-for="message in messages"
            :key="message.id"
            class="flex"
            :class="message.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[85%] rounded-lg px-3 py-2 text-sm"
              :class="message.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-muted/50'"
            >
              {{ message.text }}
            </div>
          </div>

          <p v-if="isLoading" class="text-sm opacity-60">
            Generating… blocks stream into the post.
          </p>
        </div>

        <!-- Input -->
        <form class="border-border flex flex-col gap-2 border-t px-4 py-3" @submit.prevent="submit">
          <textarea
            v-model="prompt"
            rows="3"
            placeholder="Describe a post… (Enter to send, Shift+Enter for newline)"
            class="border-border bg-background focus-visible:outline-accent w-full resize-none rounded-md border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-dashed"
            @keydown.enter.exact.prevent="submit"
          />
          <button
            v-if="!isLoading"
            type="submit"
            :disabled="!prompt.trim()"
            class="bg-accent text-accent-foreground rounded-md px-4 py-2 text-sm font-medium disabled:opacity-45"
          >
            Generate ▸
          </button>
          <button
            v-else
            type="button"
            class="border-border rounded-md border px-4 py-2 text-sm font-medium"
            @click="stop"
          >
            Stop
          </button>
        </form>
      </aside>
    </div>
  </div>
</template>
