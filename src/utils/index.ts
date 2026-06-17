import type { Card, GuestSession } from '@/types'

/** Generate a UUID */
export function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/** Generate a 6-char room code (no confusing chars) */
export function genRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

/** Fisher-Yates shuffle */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── localStorage helpers ─────────────────────────────────────────────────────
const LS_KEY = 'korGame_v2'

export function saveSession(session: GuestSession): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(session))
  } catch {
    // ignore
  }
}

export function loadSession(): GuestSession | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    return JSON.parse(raw) as GuestSession
  } catch {
    return null
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(LS_KEY)
  } catch {
    // ignore
  }
}

// ─── Game logic helpers ───────────────────────────────────────────────────────

/**
 * Deal N cards from the top of the deck to a player's hand.
 * Mutates deck in place and returns the dealt cards.
 */
export function dealCards(deck: Card[], count: number): Card[] {
  return deck.splice(0, count)
}

/**
 * Draw cards from the deck until finding one of the required type.
 * All drawn cards (including non-matching ones) are added to hand.
 * Returns { found, drawn }
 */
export function drawUntilType(
  deck: Card[],
  hand: Card[],
  requiredType: Card['type']
): { found: boolean; drawn: Card[] } {
  const drawn: Card[] = []
  let found = false

  while (deck.length > 0 && !found) {
    const card = deck.shift()!
    hand.push(card)
    drawn.push(card)
    if (card.type === requiredType) found = true
  }

  return { found, drawn }
}

/**
 * Check if the game can continue given the current hand compositions and deck.
 */
export function canGameContinue(
  wordPlayerHand: Card[],
  grammarPlayerHand: Card[],
  deck: Card[]
): boolean {
  const wordInDeck    = deck.some(c => c.type === 'word')
  const grammarInDeck = deck.some(c => c.type === 'grammar')
  const wordPlayerHasWord         = wordPlayerHand.some(c => c.type === 'word')
  const grammarPlayerHasGrammar   = grammarPlayerHand.some(c => c.type === 'grammar')

  return (wordPlayerHasWord || wordInDeck) && (grammarPlayerHasGrammar || grammarInDeck)
}

/** Get initials from a name (first char, uppercase) */
export function initials(name: string): string {
  return (name || '?')[0].toUpperCase()
}

/** Format date as HH:MM */
export function fmtTime(iso: string): string {
  const d = new Date(iso)
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`
}
