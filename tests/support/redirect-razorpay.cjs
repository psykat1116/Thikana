// Loaded into the test server before anything else. The Razorpay package always
// calls api.razorpay.com; this sends those calls to tests/support/razorpay.ts.
const http = require("http");
const https = require("https");

const request = https.request;

https.request = function (options, ...rest) {
  const host = options?.hostname ?? options?.host ?? "";
  if (host !== "api.razorpay.com") return request.call(this, options, ...rest);
  return http.request(
    {
      ...options,
      protocol: "http:",
      host: "127.0.0.1",
      hostname: "127.0.0.1",
      port: Number(process.env.TEST_RAZORPAY_PORT),
      agent: undefined,
      agents: undefined,
    },
    ...rest,
  );
};
require("module").syncBuiltinESMExports();
