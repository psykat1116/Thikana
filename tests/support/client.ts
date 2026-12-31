import { encode } from "next-auth/jwt";

import { LOGIN_SECRET, SITE } from "./config";

export interface Reply {
  status: number;
  body: any; // Parsed JSON, or the text if it isn't JSON
  text: string;
  headers: Headers;
}

interface Options {
  body?: unknown;
  raw?: string; // A body that isn't JSON
  headers?: Record<string, string>;
}

export const COOKIE = "next-auth.session-token";

// The same cookie the site gives after a login
export const loginToken = (user: { id: string; email: string | null }) =>
  encode({ token: { sub: user.id, email: user.email }, secret: LOGIN_SECRET });

// Talks to the site like a browser that is logged in as this person, or as nobody
export const clientFor = (user?: { id: string; email: string | null }) => {
  const cookie = user
    ? loginToken(user).then((token) => `${COOKIE}=${token}`)
    : Promise.resolve("");

  const send = async (
    method: string,
    path: string,
    { body, raw, headers }: Options = {}
  ): Promise<Reply> => {
    const response = await fetch(SITE + path, {
      method,
      redirect: "manual",
      headers: { cookie: await cookie, ...headers },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const text = await response.text();
    let parsed: any = text;
    try {
      parsed = JSON.parse(text);
    } catch {}
    return { status: response.status, body: parsed, text, headers: response.headers };
  };

  return {
    send,
    get: (path: string, options?: Options) => send("GET", path, options),
    post: (path: string, body?: unknown, options?: Options) =>
      send("POST", path, { body, ...options }),
    put: (path: string, body?: unknown) => send("PUT", path, { body }),
    patch: (path: string, body?: unknown) => send("PATCH", path, { body }),
    delete: (path: string) => send("DELETE", path),
    // What people can read on a page, without the scripts and tags
    async read(path: string, headers?: Record<string, string>) {
      const { text } = await send("GET", path, { headers });
      return text
        .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, "")
        .replace(/<!--.*?-->/g, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, " ");
    },
  };
};

export type Client = ReturnType<typeof clientFor>;

export const visitor = clientFor();
