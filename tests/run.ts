import { existsSync, mkdirSync } from "fs";
import { MongoMemoryReplSet } from "mongodb-memory-server";

import { startRazorpay } from "./support/razorpay";
import {
  appEnv,
  DIST_DIR,
  RAZORPAY_PORT,
  SITE,
  SITE_PORT,
} from "./support/config";

// Usage: bun tests/run.ts [unit] [api] [e2e] [--no-build] [words to filter by]
// Without a name it runs everything.
const SUITES = ["unit", "api", "e2e"];
const args = process.argv.slice(2);
const chosen = SUITES.filter((suite) => args.includes(suite));
const suites = chosen.length ? chosen : SUITES;
const words = args.filter(
  (arg) => !SUITES.includes(arg) && !arg.startsWith("--"),
);

// A clean start: nothing from this terminal or from .env.local is passed on
const { PATH, HOME, LANG, CI, DISPLAY } = process.env;
const base = { PATH, HOME, LANG, CI, DISPLAY } as Record<string, string>;

mkdirSync("tests/results", { recursive: true });

const running = new Set<Bun.Subprocess>();
const start = (
  command: string[],
  env: Record<string, string>,
  output: "inherit" | "pipe" = "inherit",
) => {
  const child = Bun.spawn(command, {
    env: { ...base, ...env },
    stdout: output,
    stderr: output,
  });
  running.add(child);
  child.exited.then(() => running.delete(child));
  return child;
};

// Shows the output only when something goes wrong
const quietly = async (command: string[], env: Record<string, string>) => {
  const child = start(command, env, "pipe");
  const [out, err, code] = await Promise.all([
    new Response(child.stdout as ReadableStream).text(),
    new Response(child.stderr as ReadableStream).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`${command.join(" ")} failed\n${out}${err}`);
};

// Collects the output, so suites that run together don't mix their lines
const results: Record<string, boolean> = {};
const test = async (
  suite: string,
  command: string[],
  env: Record<string, string>,
) => {
  const child = start(command, env, "pipe");
  const [out, err, code] = await Promise.all([
    new Response(child.stdout as ReadableStream).text(),
    new Response(child.stderr as ReadableStream).text(),
    child.exited,
  ]);
  console.log(`\n━━ ${suite} ━━\n${out}${err}`);
  results[suite] = code === 0;
};

const unit = () => {
  const filter = words.length ? ["-t", words.join(" ")] : [];
  return test("unit", ["bun", "test", "./tests/unit", ...filter], {
    // Never reached: these tests don't use a database
    ...appEnv("mongodb://127.0.0.1:1/none"),
    TZ: "Asia/Kolkata",
  });
};

const withSite = async () => {
  if (await fetch(SITE).catch(() => null)) {
    throw new Error(`Something already uses port ${SITE_PORT}. Stop it first.`);
  }
  const razorpay = startRazorpay();
  let mongo: MongoMemoryReplSet | undefined;
  try {
    const canSkip =
      args.includes("--no-build") && existsSync(`${DIST_DIR}/BUILD_ID`);
    console.log(canSkip ? "Using the last test build…" : "Building the site…");
    const [started] = await Promise.all([
      // Bookings use transactions, which need a replica set
      MongoMemoryReplSet.create({
        replSet: { count: 1, storageEngine: "wiredTiger" },
      }),
      canSkip ? undefined : build(),
    ]);
    mongo = started;
    const env = appEnv(mongo.getUri("thikana-test"));

    // Creates the unique indexes, such as one account per email
    await quietly(
      ["node_modules/.bin/prisma", "db", "push", "--skip-generate"],
      env,
    );

    await Bun.write("tests/results/server.log", "");
    const log = Bun.file("tests/results/server.log").writer();
    const server = start(
      ["node_modules/.bin/next", "start", "-p", String(SITE_PORT)],
      {
        ...env,
        NODE_OPTIONS: "--require ./tests/support/redirect-razorpay.cjs",
        TEST_RAZORPAY_PORT: String(RAZORPAY_PORT),
      },
      "pipe",
    );
    for (const stream of [server.stdout, server.stderr]) {
      (stream as ReadableStream).pipeTo(
        new WritableStream({ write: (part) => void log.write(part) }),
      );
    }
    for (let attempt = 0; !(await fetch(SITE).catch(() => null)); attempt++) {
      if (attempt > 60)
        throw new Error("The site didn't start. See tests/results/server.log");
      await Bun.sleep(500);
    }

    const testEnv = { ...env, TEST_DATABASE_URL: env.DATABASE_URL };
    await Promise.all([
      suites.includes("api") &&
        test(
          "api",
          [
            "bun",
            "test",
            "./tests/api",
            "--timeout",
            "30000",
            ...(words.length ? ["-t", words.join(" ")] : []),
          ],
          testEnv,
        ),
      suites.includes("e2e") &&
        test(
          "e2e",
          [
            "node_modules/.bin/playwright",
            "test",
            "-c",
            "tests/e2e/playwright.config.ts",
            ...(words.length ? ["-g", words.join(" ")] : []),
          ],
          testEnv,
        ),
    ]);
    server.kill();
    await server.exited;
    await log.end();
    // Mistakes a page or an answer may hide
    const errors = (await Bun.file("tests/results/server.log").text())
      .split("\n")
      .filter((line) => line.startsWith("⨯"));
    if (errors.length) console.log("\nSee tests/results/server.log:", errors);
    results["no unexpected errors on the server"] = errors.length === 0;
  } finally {
    for (const child of running) child.kill();
    await mongo?.stop();
    razorpay.stop(true);
  }
};

const build = async () => {
  const env = appEnv("mongodb://127.0.0.1:1/none");
  await quietly(["node_modules/.bin/prisma", "generate"], env);
  await quietly(["node_modules/.bin/next", "build"], env);
};

const stop = () => {
  for (const child of running) child.kill();
  process.exit(1);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

try {
  await Promise.all([
    suites.includes("unit") && unit(),
    suites.some((suite) => suite !== "unit") && withSite(),
  ]);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  results.setup = false;
}

console.log("\n━━ Result ━━");
for (const [suite, passed] of Object.entries(results)) {
  console.log(`${passed ? "✓" : "✗"} ${suite}`);
}
process.exit(Object.values(results).every(Boolean) ? 0 : 1);
