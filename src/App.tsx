import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import { useGameStore } from '@/stores/gameStore'
import { loadSession } from '@/utils'
import { sb } from '@/lib/supabase'
import StartPage      from '@/pages/StartPage'
import CreateRoomPage from '@/pages/CreateRoomPage'
import JoinRoomPage   from '@/pages/JoinRoomPage'
import LobbyPage      from '@/pages/LobbyPage'
import DeckEditorPage from '@/pages/DeckEditorPage'
import GamePage       from '@/pages/GamePage'
import ResultsPage    from '@/pages/ResultsPage'
import type { GameStateRow, PlayerRow } from '@/types'

/** Handles session restore and ?room= URL param on first load */
function SessionRestorer() {
  const navigate   = useNavigate()
  const [params]   = useSearchParams()
  const store      = useGameStore()

  useEffect(() => {
    const roomParam = params.get('room')
    const saved     = loadSession()

    // If URL has a room code — open join page (unless already restored that session)
    if (roomParam) {
      if (saved?.roomCode === roomParam && saved.myId) {
        restoreSession(saved.roomId).then(phase => {
          if (phase === 'GAME_OVER')      navigate('/results')
          else if (phase !== 'waiting')   navigate('/game')
          else                            navigate('/lobby')
        })
      } else {
        navigate(`/join?room=${roomParam}`)
      }
      return
    }

    // No URL param but localStorage session exists
    if (saved?.roomId && saved.myId) {
      restoreSession(saved.roomId).then(phase => {
        if (phase && phase !== 'waiting' && phase !== 'GAME_OVER') navigate('/game')
        else if (phase === 'GAME_OVER') navigate('/results')
        else if (phase) navigate('/lobby')
        // else stay on start
      })
    }
  }, [])

  const restoreSession = async (roomId: string) => {
    const saved = loadSession()
    if (!saved) return null

    store.setSession({
      roomId:   saved.roomId,
      roomCode: saved.roomCode,
      hostKey:  saved.hostKey,
      myRole:   saved.myRole,
      myName:   saved.myName,
      myId:     saved.myId,
    })

    // Fetch current game state
    const { data: gs }  = await sb.from('game_states').select('*').eq('room_id', roomId).single()
    const { data: pls } = await sb.from('players').select('*').eq('room_id', roomId)

    if (gs)  store.setGs(gs as GameStateRow)
    if (pls) store.setPlayers(pls as PlayerRow[])

    // Load turn history if in game
    if (gs && gs.current_phase !== 'waiting') {
      const { data: hist } = await sb.from('turn_history')
        .select('*').eq('room_id', roomId).order('turn_number', { ascending: true })
      if (hist) store.setTurns(hist)
    }

    return gs?.current_phase ?? null
  }

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionRestorer />
      <Routes>
        <Route path="/"        element={<StartPage />} />
        <Route path="/create"  element={<CreateRoomPage />} />
        <Route path="/join"    element={<JoinRoomPage />} />
        <Route path="/lobby"   element={<LobbyPage />} />
        <Route path="/deck"    element={<DeckEditorPage />} />
        <Route path="/game"    element={<GamePage />} />
        <Route path="/results" element={<ResultsPage />} />
      </Routes>
    </BrowserRouter>
  )
}
