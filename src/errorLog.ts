import { ApplicationInsights } from '@microsoft/applicationinsights-web'
import { setConfig } from '@microsoft/power-apps/app'
import type { IOperationResult } from '@microsoft/power-apps/data'

// Uncaught errors are collected by default. Rejected promises are not, so that is switched on.
const appInsights = new ApplicationInsights({
  config: {
    connectionString: import.meta.env.VITE_APPINSIGHTS_CONNECTION_STRING,
    enableUnhandledPromiseRejectionTracking: true,
  },
})
appInsights.loadAppInsights()

// The platform's own metrics: app start and every network request with its status code.
setConfig({
  logger: {
    logMetric: (metric) => appInsights.trackEvent({ name: metric.type }, metric.data),
  },
})

// A failed Dataverse or connector call does not throw. It returns success: false,
// so the app has to send that error on itself.
export function logIfFailed<T>(result: IOperationResult<T>, operation: string) {
  if (!result.success) {
    const error = result.error as { message?: string; status?: number; requestId?: string } | undefined
    appInsights.trackException(
      { exception: new Error(readMessage(error?.message) ?? `${operation} failed`) },
      { operation, status: error?.status, requestId: error?.requestId },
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
