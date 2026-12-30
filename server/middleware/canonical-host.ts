import { defineHandler } from 'nitro'

import { redirectToCanonicalHost } from '~/http/canonical-host'

export default defineHandler((event) => redirectToCanonicalHost(event.req))
