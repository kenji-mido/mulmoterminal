import express from "express";
import { describe, expect, it } from "vitest";
import { mountBuildIdRoute } from "../../../server/routes/build-id-route.js";
import { appRequest } from "../../helpers/appRequest.js";

// The route the browser asks on every pub/sub reconnect to find out whether it is still running the
// client this server serves. The comparison itself is useBuildFreshness'; this pins the wire shape
// it reads, because a route that answered the id bare (or under another key) would leave the tab
// permanently "current" and say nothing at all.

const serve = (buildId: string | null) => {
  const app = express();
  mountBuildIdRoute(app, buildId);
  return appRequest(app);
};

describe("GET /api/build-id", () => {
  it("names the client bundle it was mounted with", async () => {
    const res = await serve("a1b2c3d4")("/api/build-id");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ buildId: "a1b2c3d4" });
  });

  // yarn dev serves the client through Vite, which reloads it itself — so there is no built bundle
  // to name. Still a 200 with the key present: `null` is the answer "say nothing", and the client
  // reads a missing key and a failed request the same way it reads this one.
  it("answers null, not an error, when there is no built client", async () => {
    const res = await serve(null)("/api/build-id");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ buildId: null });
  });

  // It is read on every reconnect of every open tab, so it must not become one more thing that can
  // fail: no query to validate, no file read per request, nothing to 500 on.
  it("ignores whatever the caller puts on the query string", async () => {
    const res = await serve("a1b2c3d4")("/api/build-id?cwd=/nowhere&limit=banana");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ buildId: "a1b2c3d4" });
  });
});
