import { create } from 'zustand'
import type {
  GameStateRow, PlayerRow, TurnHistoryRow,
  PlayerRole, PlayerLocal, Players,
} from '@/types'

interface GameStore {
  // Session
  roomId:   string | null
  roomCode: string | null
  hostKey:  string | null
  myRole:   PlayerRole | null
  myName:   string | null
  myId:     string | null

  // Game
  gs:          GameStateRow | null
  players:     Players
  turnHistory: TurnHistoryRow[]
  isSending:   boolean

  // Actions
  setSession: (s: Partial<GameStore>) => void
  setGs:      (gs: GameStateRow) => void
  setPlayers: (pls: PlayerRow[]) => void
  addTurn:    (t: TurnHistoryRow) => void
  setTurns:   (ts: TurnHistoryRow[]) => void
  setSending: (v: boolean) => void
  reset:      () => void
}

const defaultPlayers: Players = {
  teacher: { name: '', hand: [], score: 0, isConnected: false },
  student: { name: '', hand: [], score: 0, isConnected: false },
}

export const useGameStore = create<GameStore>((set) => ({
  roomId:   null,
  roomCode: null,
  hostKey:  null,
  myRole:   null,
  myName:   null,
  myId:     null,

  gs:          null,
  players:     { ...defaultPlayers },
  turnHistory: [],
  isSending:   false,

  setSession: (s) => set(state => ({ ...state, ...s })),
  setGs:      (gs) => set({ gs }),
  setPlayers: (pls) => {
    const next: Players = { ...defaultPlayers }
    for (const p of pls) {
      if (p.role === 'teacher' || p.role === 'student') {
        next[p.role] = {
          name: p.name,
          hand: p.hand ?? [],
          score: p.score ?? 0,
          isConnected: p.is_connected,
        } as PlayerLocal
      }
    }
    set({ players: next })
  },
  addTurn:    (t) => set(s => ({ turnHistory: [...s.turnHistory, t] })),
  setTurns:   (ts) => set({ turnHistory: ts }),
  setSending: (v) => set({ isSending: v }),
  reset:      () => set({ gs: null, players: { ...defaultPlayers }, turnHistory: [], isSending: false }),
}))
