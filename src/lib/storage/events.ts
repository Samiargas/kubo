export type LocalMutationEntityType = "draft" | "progress" | "preferences";
export type LocalMutationOperation = "upsert" | "delete" | "reset";

export interface LocalStorageMutationEvent {
  entityType: LocalMutationEntityType;
  entityId: string;
  operation: LocalMutationOperation;
  occurredAt: string;
}

type LocalMutationListener = (event: LocalStorageMutationEvent) => void;

const listeners = new Set<LocalMutationListener>();

export function subscribeLocalStorageMutations(
  listener: LocalMutationListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyLocalStorageMutation(
  detail: Omit<LocalStorageMutationEvent, "occurredAt"> & {
    occurredAt?: string;
  },
): void {
  if (listeners.size === 0) return;
  const event: LocalStorageMutationEvent = {
    ...detail,
    occurredAt: detail.occurredAt ?? new Date().toISOString(),
  };
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Never let sync observers break local-first persistence writes
    }
  }
}
