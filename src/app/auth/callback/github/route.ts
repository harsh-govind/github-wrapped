import { SIGN_IN_ERROR_URL } from "@/constants";
import { getAuth, isAuthConfigured } from "@/lib/auth/auth";

export function GET(request: Request) {
  if (!isAuthConfigured()) {
    return Response.redirect(new URL(SIGN_IN_ERROR_URL, request.url));
  }
  return getAuth().handler(request);
}
