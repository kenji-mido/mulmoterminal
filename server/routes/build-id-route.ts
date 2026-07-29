// GET /api/build-id — which CLIENT bundle this server is handing out.
//
// A browser tab keeps the JavaScript it loaded. Restart the server with a new bundle and every open
// tab carries on with the old one, silently, for as long as it stays open. That is not
// hypothetical: a tab left open through a rebuild spent an afternoon reproducing behaviour that was
// already fixed, and the fix was written three times against a client that never had it. The tab
// asks this on every pub/sub reconnect and compares (src/composables/useBuildFreshness.ts).
//
// Its own route rather than a field on /api/config, which is where the fork originally put it:
// mountConfigRoutes' third parameter is taken on this base, that response is fetched on paths this
// has no business riding, and config-routes.ts is a file upstream keeps changing — so a field there
// is a merge conflict every release for a value that never changes while the process lives.
//
// `null` when there is no built client to name (yarn dev serves through Vite, which reloads the
// client itself). The browser reads that as "say nothing", not as "you are out of date".
import type { Express, Request, Response } from "express";

export function mountBuildIdRoute(app: Express, buildId: string | null): void {
  app.get("/api/build-id", (_req: Request, res: Response) => {
    res.json({ buildId });
  });
}
