// One queue for the whole bookshop. When several people save at the same moment, their requests
// run one after another, each on fresh data, so nobody overwrites anybody. Reads do not wait.
import type { Env } from '../env';
import { purgeExpired, strongKv } from './strong-kv';

/** Address of the cron jobs; requests from the internet can never have this host. */
const JOB_HOST = 'jobs.internal';
export type JobName = 'daily' | 'morning';

interface State {
  storage: Pick<DurableObjectStorage, 'get' | 'put' | 'delete' | 'list'>;
  waitUntil(promise: Promise<unknown>): void;
}

interface Handlers {
  fetch(request: Request, env: Env): Response | Promise<Response>;
  jobs: Record<JobName, (env: Env) => Promise<void>>;
}

/** Builds the Durable Object class around the HTTP app and the cron jobs. */
export function makeWriteQueue(handlers: Handlers) {
  return class WriteQueue {
    readonly env: Env;
    readonly state: State;
    tail: Promise<unknown> = Promise.resolve();

    constructor(state: State, env: Env) {
      this.state = state;
      this.env = { ...env, KV: strongKv(state.storage, env.KV) };
    }

    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      if (url.hostname === JOB_HOST) {
        return this.inLine(async () => {
          await handlers.jobs[url.pathname.slice(1) as JobName](this.env);
          if (url.pathname === '/daily') await purgeExpired(this.state.storage);
          return new Response('ok');
        });
      }
      if (request.method === 'GET') return handlers.fetch(request, this.env);
      return this.inLine(async () => handlers.fetch(request, this.env));
    }

    /** Starts `work` when everything before it has finished, whether that succeeded or not. */
    inLine(work: () => Promise<Response>): Promise<Response> {
      const run = this.tail.then(work);
      this.tail = run.catch(() => {});
      this.state.waitUntil(this.tail); // finish even if the phone lost its connection
      return run;
    }
  };
}

const stub = (env: Env) => env.WRITE_QUEUE.get(env.WRITE_QUEUE.idFromName('shop'));

/** Logins and photos touch no shared data; everything else goes through the queue object.
 * That includes /auth/me, which reads the permission to add books. */
export const skipsQueue = (request: Request) =>
  request.method === 'OPTIONS' ||
  /^\/(health|auth(?!\/me$)|images|img)(\/|$)/.test(new URL(request.url).pathname);

export const sendToQueue = (env: Env, request: Request) => stub(env).fetch(request);
export const runJob = (env: Env, job: JobName) =>
  stub(env).fetch(`https://${JOB_HOST}/${job}`, { method: 'POST' });
