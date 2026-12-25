import type { AppLoadContext } from "react-router";
import { createAuth } from "./auth.server";
import { AppError } from "./result";

export async function getSession(context: AppLoadContext, request: Request) {
  return createAuth(context.cloudflare.env).api.getSession({
    headers: request.headers,
  });
}

export async function requireSession(context: AppLoadContext, request: Request) {
  const session = await getSession(context, request);
  if (!session) {
    throw new AppError("Sign in to continue.", "UNAUTHORIZED", 401);
  }
  return session;
}
