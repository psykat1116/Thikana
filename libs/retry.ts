// P2034: another request changed the same data first. P2002: it created the row first.
const RETRYABLE = ["P2034", "P2002"];

// MongoDB can also abort a transaction for reasons of its own, such as a server
// switching over. Prisma reports that as P2028, a code it uses for timeouts too.
const isTemporary = (error: any) =>
  RETRYABLE.includes(error?.code) ||
  (error?.code === "P2028" && /has been aborted/.test(error.message));

const MAX_ATTEMPTS = 8;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs a database transaction again when it fails for a temporary reason. The
// work must be safe to repeat.
export const withRetry = async <T>(run: () => Promise<T>): Promise<T> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error: any) {
      if (!isTemporary(error) || attempt === MAX_ATTEMPTS) {
        throw error;
      }
      await wait(Math.random() * 50 * attempt);
    }
  }
};
