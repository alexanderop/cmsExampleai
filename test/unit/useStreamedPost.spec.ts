import { describe, it, expect, vi, afterEach } from "vitest";
import { nextTick } from "vue";
import { useStreamedPost } from "@/cms/useStreamedPost";
import type { GeneratedPost } from "@/cms/schema";

/**
 * Streams a JSON string back as the fetch body in small chunks, the way the
 * real `/api/generate-post` endpoint does. Lets us assert the composable parses
 * the *partial* buffer as it accumulates.
 */
function mockStreamingFetch(payload: string, chunkSize = 8) {
  return vi.fn(async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < payload.length; i += chunkSize) {
          controller.enqueue(encoder.encode(payload.slice(i, i + chunkSize)));
        }
        controller.close();
      },
    });
    return new Response(stream, { status: 200 });
  });
}

const EXAMPLE: GeneratedPost = {
  title: "Streamed",
  blocks: [
    { type: "richtext", markdown: "hello" },
    { type: "alert", variant: "tip", markdown: "careful" },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useStreamedPost", () => {
  it("starts empty and not loading", () => {
    const { post, isLoading, error } = useStreamedPost();
    expect(post.value).toBeNull();
    expect(isLoading.value).toBe(false);
    expect(error.value).toBeNull();
  });

  it("parses the streamed buffer into a post and clears loading", async () => {
    vi.stubGlobal("fetch", mockStreamingFetch(JSON.stringify(EXAMPLE)));

    const { post, isLoading, generate } = useStreamedPost();
    await generate("write something");
    await nextTick();

    expect(isLoading.value).toBe(false);
    expect(post.value?.title).toBe("Streamed");
    expect(post.value?.blocks).toHaveLength(2);
  });

  it("surfaces a server error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("model is overloaded", { status: 503 })),
    );

    const { error, post, generate } = useStreamedPost();
    await generate("boom");

    expect(error.value).toBe("model is overloaded");
    expect(post.value).toBeNull();
  });

  it("ignores concurrent generate calls while already loading", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls++;
        return new Response(JSON.stringify(EXAMPLE), { status: 200 });
      }),
    );

    const { generate } = useStreamedPost();
    // Fire two without awaiting the first — the guard should drop the second.
    const first = generate("a");
    const second = generate("b");
    await Promise.all([first, second]);

    expect(calls).toBe(1);
  });
});
