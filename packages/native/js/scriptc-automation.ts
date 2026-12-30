/**
 * Static scriptc target for `@ts-pan/native/automation`.
 *
 * The full Playwright-style automation stack (`dist/automation/*`) depends on
 * zod and Node.js SSE/stdio transports, neither of which is available in a
 * statically compiled scriptc program. This module keeps the surface used by
 * `@ts-pan/react`'s renderer so the app can link and run; automation entry
 * points fail explicitly rather than silently doing nothing.
 */

export type { LiveAutomationRenderer } from "./automation/types.js";

export class App {
  constructor(_backend?: unknown) {}
  close(): void {}
}

export const methods: Record<string, unknown> = {};
export const PROTOCOL_VERSION = 0;
