// The checks open a built site on a server of their own.
import type { Server } from 'node:http'

/** Starts `server` on a free port of this machine and returns its address. */
export async function listen(server: Server): Promise<string> {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('the server got no port')
  return `http://127.0.0.1:${address.port}`
}
