import { createApp, type Component } from "vue";

/**
 * A tiny component-mount helper built on Vue's own `createApp`.
 *
 * We deliberately avoid @vue/test-utils here: Vite+'s (alpha) Rolldown dep
 * optimizer currently fails to pre-bundle it ("init_shared_esm_bundler is not
 * defined"). createApp needs no pre-bundling and gives us everything these
 * component tests assert on — real DOM, real layout, real browser.
 */
export interface Mounted {
  /** The host element the component is mounted into. */
  el: HTMLElement;
  text: () => string;
  find: (selector: string) => HTMLElement | null;
  findAll: (selector: string) => HTMLElement[];
  exists: (selector: string) => boolean;
  unmount: () => void;
}

const active = new Set<() => void>();

export function mount(component: Component, props?: Record<string, unknown>): Mounted {
  const host = document.createElement("div");
  document.body.append(host);

  const app = createApp(component, props ?? {});
  app.mount(host);

  const unmount = () => {
    app.unmount();
    host.remove();
    active.delete(unmount);
  };
  active.add(unmount);

  return {
    el: host,
    text: () => host.textContent ?? "",
    find: selector => host.querySelector<HTMLElement>(selector),
    findAll: selector => [...host.querySelectorAll<HTMLElement>(selector)],
    exists: selector => host.querySelector(selector) !== null,
    unmount,
  };
}

/** Unmount everything mounted since the last call — wire into `afterEach`. */
export function unmountAll() {
  for (const unmount of [...active]) unmount();
}

/** Flush pending microtasks + a macrotask so async Suspense content settles. */
export function flushPromises() {
  return new Promise<void>(resolve => setTimeout(resolve, 0));
}
