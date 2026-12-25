export type Result<T, E extends Error = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E extends Error>(error: E): Result<never, E> {
  return { ok: false, error };
}

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string = "UNKNOWN",
    public readonly status: number = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}
