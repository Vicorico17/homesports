import app from "./.open-next/worker.js";
export * from "./.open-next/worker.js";
export { ScheduleCache } from "./worker/schedule-cache.mjs";
export { PredictionBoard } from "./worker/prediction-board.mjs";

const worker = {
  fetch(request, env, ctx) {
    // Check the external URL before the Next adapter reconstructs the internal origin.
    if (!["GET","HEAD"].includes(request.method)) {
      const url = new URL(request.url);
      const headers = new Headers(request.headers);
      headers.delete("x-hs-same-origin");
      if (headers.get("origin") === url.origin) headers.set("x-hs-same-origin","verified");
      request = new Request(request,{headers});
    }
    return app.fetch(request,env,ctx);
  }
};
export default worker;
