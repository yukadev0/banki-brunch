import { AppError } from "./result";

export function errorStatus(error: Error): number {
  return error instanceof AppError ? error.status : 500;
}

export function errorResponse(error: Error): Response {
  return new Response(error.message, { status: errorStatus(error) });
}

export function safeRedirectPath(value: string | null | undefined, fallback = "/"): string {
  if (!value) return fallback;
  return value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

export function parsePageParam(raw: string | null): number {
  const value = Number(raw ?? "1");
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

export function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}
