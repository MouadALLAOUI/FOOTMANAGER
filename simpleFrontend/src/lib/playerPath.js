// Player profile links carry the name: /players/12-ahmed-ali. The leading number is the
// id; the name is for people and for sharing. Old links with only the id still work.

export function playerSlug(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[\/?#%&]/g, '')
}

export function playerPath(player) {
  const slug = playerSlug(player?.name)
  return slug ? `/players/${player.id}-${slug}` : `/players/${player?.id}`
}

// Accepts "12", "12-ahmed-ali" and returns the numeric id (or NaN).
export function parsePlayerParam(param) {
  return parseInt(String(param ?? '').split('-')[0], 10)
}
