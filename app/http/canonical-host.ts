const canonicalHost = 'steam-revenue-calculator.com'

// Sends the www host to the bare domain so search engines only see one copy of
// the site. A 308 is permanent like a 301, but keeps the request method.
export function redirectToCanonicalHost(
  request: Request
): Response | undefined {
  const url = new URL(request.url)

  if (url.hostname !== `www.${canonicalHost}`) {
    return undefined
  }

  // TLS ends at the proxy, so the URL seen here can be http with its own port.
  url.protocol = 'https:'
  url.hostname = canonicalHost
  url.port = ''

  return new Response(null, {
    status: 308,
    headers: { Location: url.toString() }
  })
}
