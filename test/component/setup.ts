import { afterEach } from "vitest";
import { unmountAll } from "./mount";

// Unmount every component mounted during a test so DOM state never leaks.
afterEach(() => {
  unmountAll();
});
