// Keep the original encoding so decisions made with the former owner file still apply.
export const scheme = { name: 'ECDSA', namedCurve: 'P-256' }
export const algorithm = { name: 'ECDSA', hash: 'SHA-256' }
export const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const message = ({ player, revision, removed }) =>
  new TextEncoder().encode(JSON.stringify(['Kirkereisen topplister v1', player, revision, removed]))

export function validDecision(d) {
  return typeof d?.player === 'string' && /^[A-Za-z0-9+/]{87}=$/.test(d.player) &&
    typeof d.removed === 'boolean' && Number.isSafeInteger(d.revision) &&
    d.revision > 0 && d.revision <= 1000000
}
