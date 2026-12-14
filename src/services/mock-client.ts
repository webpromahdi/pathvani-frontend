export class ServiceError<TCode extends string = string> extends Error {
  readonly code: TCode
  readonly details?: Record<string, string>

  constructor(code: TCode, message: string, details?: Record<string, string>) {
    super(message)
    this.name = "ServiceError"
    this.code = code
    this.details = details
  }
}

export function isServiceError(error: unknown): error is ServiceError {
  return error instanceof ServiceError
}

const DEFAULT_LATENCY_MS = 700

/** Simulates a network round trip. Replace callers with a REST client later. */
export async function mockRequest<T>(handler: () => T, latency = DEFAULT_LATENCY_MS): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, latency))
  return handler()
}

export function clone<T>(value: T): T {
  return structuredClone(value)
}
