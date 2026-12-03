import { Dept_apperrorsService } from './generated'
import type { IOperationResult } from '@microsoft/power-apps/data'

// Writes a row to the App Error table. Dataverse fills in who and when (Created By, Created On).
function logError(error: unknown, operation: string, status?: number, requestId?: string) {
  const e = error instanceof Error ? error : new Error(String(error))
  void Dept_apperrorsService.create({
    // Record IDs are replaced, so the same error on two records gives the same message.
    dept_message: e.message.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, '{id}').slice(0, 850),
    dept_operation: operation,
    // The stack carries the app's full address on every line. Only the file name is kept.
    dept_details: e.stack?.replace(/https?:\/\/\S*\//g, '').slice(0, 2000),
    dept_httpstatus: status,
    dept_requestid: requestId,
    statecode: 0,
  })
}

// Errors that no code caught, and promises that no code handled.
window.addEventListener('error', (event) => logError(event.error ?? event.message, 'uncaught error'))
window.addEventListener('unhandledrejection', (event) => logError(event.reason, 'rejected promise'))

// A failed Dataverse or connector call does not throw. It returns success: false,
// so the app has to send that error on itself.
export function logIfFailed<T>(result: IOperationResult<T>, operation: string) {
  if (!result.success) {
    const error = result.error as { message?: string; status?: number; requestId?: string } | undefined
    logError(
      new Error(readMessage(error?.message) ?? `${operation} failed`),
      operation,
      error?.status,
      error?.requestId,
    )
  }
  return result
}

// Dataverse sends its error as JSON text. The readable sentence is in error.message.
function readMessage(message?: string) {
  try {
    return JSON.parse(message ?? '').error.message as string
  } catch {
    return message
  }
}
