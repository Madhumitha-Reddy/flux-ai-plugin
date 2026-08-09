import type { CapabilityDefinitions } from "@flux/plugin-sdk";

let nextId = 1;
const pending = new Map<number, { resolve(value: unknown): void; reject(error: Error): void; timer: number }>();

window.addEventListener("message", (event) => {
  if (event.source !== window.parent) return;
  const message = event.data as { kind?: string; id?: number; value?: unknown; error?: string };
  if (message.kind !== "flux-plugin-capability-result" || typeof message.id !== "number") return;
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  window.clearTimeout(request.timer);
  message.error ? request.reject(new Error(message.error)) : request.resolve(message.value);
});

export function invoke<K extends keyof CapabilityDefinitions>(
  capability: K,
  input: CapabilityDefinitions[K]["input"],
): Promise<CapabilityDefinitions[K]["output"]> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${capability} timed out`));
    }, 120_000);
    pending.set(id, { resolve, reject, timer });
    window.parent.postMessage({ kind: "flux-plugin-capability", id, capability, input }, "*");
  }) as Promise<CapabilityDefinitions[K]["output"]>;
}
