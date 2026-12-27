import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

// The id of the request being served, held for everything that request starts.
const requestIds = new AsyncLocalStorage<string>();

export function newRequestId(): string {
  return randomUUID();
}

export function runWithRequestId<T>(id: string, run: () => T): T {
  return requestIds.run(id, run);
}

export function currentRequestId(): string | undefined {
  return requestIds.getStore();
}
