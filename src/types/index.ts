// ─── Card ────────────────────────────────────────────────────────────────────
export type CardType = 'word' | 'grammar'

export interface Card {
  id: string
  type: CardType
  text: string
  translation: string
  topic: string
  level: string
  example: string
  notes: string
}

// ─── Game phases ──────────────────────────────────────────────────────────────
export type GamePhase =
  | 'waiting'
  | 'SELECT_WORD'
  | 'SELECT_GRAMMAR'
  | 'WRITE_SENTENCE'
  | 'REVIEW_SENTENCE'
  | 'CORRECT_SENTENCE'
  | 'GAME_OVER'

// ─── Player role ──────────────────────────────────────────────────────────────
export type PlayerRole = 'teacher' | 'student'

// ─── DB row types ─────────────────────────────────────────────────────────────
export interface RoomRow {
  id: string
  room_code: string
  host_key: string
  status: 'lobby' | 'playing' | 'finished'
  settings: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface PlayerRow {
  id: string
  room_id: string
  name: string
  role: PlayerRole
  hand: Card[]
  score: number
  is_connected: boolean
  joined_at: string
  last_seen_at: string
}

export interface GameStateRow {
  id: string
  room_id: string
  deck: Card[]
  discard_pile: Card[]
  current_phase: GamePhase
  word_player_id: PlayerRole | null
  grammar_player_id: PlayerRole | null
  active_word_card: Card | null
  active_grammar_card: Card | null
  current_sentence: string | null
  current_comment: string | null
  turn_number: number
  updated_at: string
}

export interface TurnHistoryRow {
  id: string
  room_id: string
  turn_number: number
  word_card: Card
  grammar_card: Card
  sentence: string
  corrected_sentence: string | null
  teacher_comment: string | null
  accepted: boolean
  points: number
  word_player_id: string | null
  grammar_player_id: string | null
  created_at: string
}

export interface DeckRow {
  id: string
  room_id: string
  cards: Card[]
  updated_at: string
}

// ─── Local session ────────────────────────────────────────────────────────────
export interface GuestSession {
  roomId: string
  roomCode: string
  hostKey: string | null
  myRole: PlayerRole
  myName: string
  myId: string
}

// ─── UI helpers ───────────────────────────────────────────────────────────────
export interface PlayerLocal {
  name: string
  hand: Card[]
  score: number
  isConnected?: boolean
}

export type Players = {
  teacher: PlayerLocal
  student: PlayerLocal
}
