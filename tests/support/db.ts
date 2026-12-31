import { PrismaClient } from "@prisma/client";

const url = process.env.TEST_DATABASE_URL;

// The tests create and delete data. This makes sure it can only be in the
// temporary database that tests/run.ts starts.
if (!url || new URL(url).hostname !== "127.0.0.1") {
  throw new Error(
    "These tests need their own database. Start them with: bun run test"
  );
}

export const db = new PrismaClient({ datasources: { db: { url } } });
