// In-memory Durable Object namespace: one real LoginGate per name, with Map storage.
import { LoginGate } from '../src/services/login-gate';

export function createFakeLoginGate(): DurableObjectNamespace {
  const gates = new Map<string, LoginGate>();
  const create = () => {
    const data = new Map<string, unknown>();
    const storage = {
      get: async (key: string) => structuredClone(data.get(key)),
      put: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
    };
    return new LoginGate({ storage } as unknown as ConstructorParameters<typeof LoginGate>[0]);
  };
  const fake = {
    idFromName: (name: string) => name,
    get(name: string) {
      const gate = gates.get(name) ?? create();
      gates.set(name, gate);
      return { fetch: (url: string, init: RequestInit) => gate.fetch(new Request(url, init)) };
    },
  };
  return fake as unknown as DurableObjectNamespace;
}
