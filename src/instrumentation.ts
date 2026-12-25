import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logEvent } = await import("@/lib/logging/discord");
  const { trackServerError } = await import("@/lib/analytics/server");
  await trackServerError(error, {
    path: request.path.split("?")[0],
    method: request.method,
    route: context.routePath,
    route_type: context.routeType,
  });
  const isError = error instanceof Error;
  await logEvent({
    kind: "error",
    title: isError ? error.name : "Error",
    detail: isError ? error.message : String(error),
    path: request.path.split("?")[0],
    fields: {
      Method: request.method,
      Route: context.routePath,
      Type: context.routeType,
      Digest: isError && "digest" in error ? String(error.digest) : undefined,
      Where: isError
        ? error.stack
            ?.split("\n")
            .find((line) => line.includes("/src/"))
            ?.trim()
        : undefined,
    },
  });
};
