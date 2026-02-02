/** 统一错误结构，main 与 renderer 共用 */

export interface AppError {
  code: string
  message: string
  detail?: unknown
}

export const E_NOT_IMPLEMENTED = 'E_NOT_IMPLEMENTED'
export const E_IMPORT_FAILED = 'E_IMPORT_FAILED'
export const E_HASH_FAILED = 'E_HASH_FAILED'
export const E_DB = 'E_DB'
export const E_BAD_REQUEST = 'E_BAD_REQUEST'

export function createNotImplementedError(message = 'Not implemented'): AppError {
  return { code: E_NOT_IMPLEMENTED, message, detail: undefined }
}

export function createAppError(code: string, message: string, detail?: unknown): AppError {
  return { code, message, detail }
}

export function isAppError(err: unknown): err is AppError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'message' in err &&
    typeof (err as AppError).code === 'string' &&
    typeof (err as AppError).message === 'string'
  )
}
