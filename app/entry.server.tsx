import { PassThrough } from 'node:stream'

import type {
  EntryContext,
  HandleDataRequestFunction,
  HandleErrorFunction
} from 'react-router'
import { createReadableStreamFromReadable } from '@react-router/node'
import { ServerRouter } from 'react-router'
import { renderToPipeableStream } from 'react-dom/server'

import { logServerError } from '~/http/log-server-error'
import { markIfUnavailable } from '~/http/unavailable'
import { applyNotFoundCaching } from '~/http/not-found-caching'

const ABORT_DELAY = 5_000

// Every response waits for the whole page instead of streaming the shell
// first. No route defers data, so streaming gained nothing, and it made the
// HTML depend on who asked: crawlers got the page inline, browsers got it with
// streaming placeholders. ISR caches whichever came last and bills a write
// each time the bytes change, so the two forms kept overwriting each other.
export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  reactRouterContext: EntryContext
) {
  return new Promise((resolve, reject) => {
    let shellRendered = false
    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter
        context={reactRouterContext}
        url={request.url}
      />,
      {
        onAllReady() {
          shellRendered = true
          const body = new PassThrough()

          responseHeaders.set('Content-Type', 'text/html')
          applyNotFoundCaching(responseStatusCode, responseHeaders)

          resolve(
            new Response(createReadableStreamFromReadable(body), {
              headers: responseHeaders,
              status: responseStatusCode
            })
          )

          pipe(body)
        },
        onShellError(error: unknown) {
          reject(error)
        },
        onError(error: unknown) {
          responseStatusCode = 500
          // Log streaming rendering errors from inside the shell.  Don't log
          // errors encountered during initial shell rendering since they'll
          // reject and get logged in handleDocumentRequest.
          if (shellRendered) {
            console.error(error)
          }
        }
      }
    )

    setTimeout(abort, ABORT_DELAY)
  })
}

export const handleDataRequest: HandleDataRequestFunction = (response) => {
  applyNotFoundCaching(response.status, response.headers)

  return response
}

export const handleError: HandleErrorFunction = (error, { request }) => {
  markIfUnavailable(error, request)
  logServerError(error, request)
}
