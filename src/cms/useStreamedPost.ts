import { ref, readonly } from "vue";
import { parsePartialJson } from "ai";
import type { StreamedPost } from "./schema";

/**
 * Vue equivalent of the AI SDK's React-only `useObject` hook.
 *
 * POSTs a prompt to `/api/generate-post`, reads the streamed text response, and
 * runs `parsePartialJson` over the accumulating buffer so the post becomes a
 * reactive value that fills in block-by-block as the model generates it.
 */
export function useStreamedPost() {
  const post = ref<StreamedPost | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  let controller: AbortController | null = null;

  async function generate(prompt: string) {
    if (isLoading.value) return;

    error.value = null;
    post.value = null;
    isLoading.value = true;
    controller = new AbortController();

    try {
      const response = await fetch("/api/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed (${response.status})`);
      }
      if (!response.body) {
        throw new Error("The server returned an empty response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const { value: parsed } = await parsePartialJson(buffer);
        if (parsed && typeof parsed === "object") {
          post.value = parsed as StreamedPost;
        }
      }
    } catch (cause) {
      if ((cause as Error)?.name === "AbortError") return;
      error.value = cause instanceof Error ? cause.message : "Could not generate the post.";
    } finally {
      isLoading.value = false;
      controller = null;
    }
  }

  function stop() {
    controller?.abort();
    isLoading.value = false;
  }

  return {
    post: readonly(post),
    isLoading: readonly(isLoading),
    error: readonly(error),
    generate,
    stop,
  };
}
