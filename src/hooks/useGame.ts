import { useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { sb } from '@/lib/supabase'
import { useGameStore } from '@/stores/gameStore'
import { uuid, shuffle, dealCards, canGameContinue, saveSession } from '@/utils'
import { TEST_DECK } from '@/data/testDeck'
import type { Card, PlayerRole, GameStateRow, PlayerRow } from '@/types'

/**
 * Central hook for all game actions — Supabase reads/writes + Realtime.
 * Import this in any page that needs game interaction.
 */
export function useGame() {
  const store    = useGameStore()
  const navigate = useNavigate()
  const chanRef  = useRef<ReturnType<typeof sb.channel> | null>(null)
  // Tracks the original sentence before any correction in the current turn
  const origRef  = useRef<string | null>(null)

  // ─── helpers ──────────────────────────────────────────────────────────────
  const roomId = () => store.roomId!

  /** Fetch all players for the current room and update store */
  const fetchPlayers = useCallback(async () => {
    if (!store.roomId) return
    const { data } = await sb.from('players').select('*').eq('room_id', store.roomId)
    if (data) store.setPlayers(data as PlayerRow[])
  }, [store])

  // ─── Realtime subscription ─────────────────────────────────────────────────
  const subscribe = useCallback(() => {
    if (!store.roomId) return
    if (chanRef.current) sb.removeChannel(chanRef.current)

    chanRef.current = sb
      .channel(`room:${store.roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_states', filter: `room_id=eq.${store.roomId}` },
        async (payload) => {
          const gs = payload.new as GameStateRow
          store.setGs(gs)
          // Always refresh player hands when game state changes
          if (gs.current_phase !== 'waiting') {
            await fetchPlayers()
          }
          if (gs.current_phase === 'GAME_OVER') {
            navigate('/results')
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `room_id=eq.${store.roomId}` },
        () => fetchPlayers()
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'turn_history', filter: `room_id=eq.${store.roomId}` },
        (payload) => store.addTurn(payload.new as any)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${store.roomId}` },
        (payload) => {
          if (payload.new.status === 'lobby') navigate('/lobby')
        }
      )
      .subscribe()
  }, [store, fetchPlayers, navigate])

  const unsubscribe = useCallback(() => {
    if (chanRef.current) {
      sb.removeChannel(chanRef.current)
      chanRef.current = null
    }
  }, [])

  // ─── createRoom ───────────────────────────────────────────────────────────
  const createRoom = useCallback(async (
    teacherName: string,
    roomCode: string,
    hostKey: string
  ) => {
    // 1. Create room row
    const { data: room, error: re } = await sb
      .from('rooms')
      .insert({ room_code: roomCode, host_key: hostKey, status: 'lobby', settings: {} })
      .select()
      .single()
    if (re) throw re

    // 2. Seed deck with test cards
    await sb.from('decks').insert({ room_id: room.id, cards: TEST_DECK })

    // 3. Create teacher player
    const pid = uuid()
    await sb.from('players').insert({
      id: pid, room_id: room.id,
      name: teacherName, role: 'teacher',
      hand: [], score: 0,
    })

    // 4. Init game state
    await sb.from('game_states').insert({
      room_id: room.id,
      deck: [], discard_pile: [],
      current_phase: 'waiting',
    })

    // 5. Save to localStorage and store
    const session = {
      roomId: room.id as string,
      roomCode,
      hostKey,
      myRole: 'teacher' as PlayerRole,
      myName: teacherName,
      myId: pid,
    }
    saveSession(session)
    store.setSession(session)
    store.players.teacher = { name: teacherName, hand: [], score: 0, isConnected: true }

    return room.id as string
  }, [store])

  // ─── joinRoom ─────────────────────────────────────────────────────────────
  const joinRoom = useCallback(async (code: string, studentName: string) => {
    const { data: rooms, error } = await sb
      .from('rooms')
      .select('*')
      .eq('room_code', code.toUpperCase())
      .limit(1)
    if (error) throw error
    if (!rooms || rooms.length === 0) throw new Error('Комната не найдена. Проверьте код.')

    const room = rooms[0]
    if (room.status === 'finished') throw new Error('Эта игра уже завершена.')

    // Check if student slot is already taken — allow reconnect by same name
    const { data: existing } = await sb
      .from('players')
      .select('*')
      .eq('room_id', room.id)
      .eq('role', 'student')
      .limit(1)

    let pid: string
    if (existing && existing.length > 0) {
      pid = existing[0].id
      await sb.from('players').update({
        name: studentName,
        is_connected: true,
        last_seen_at: new Date().toISOString(),
      }).eq('id', pid)
    } else {
      pid = uuid()
      await sb.from('players').insert({
        id: pid, room_id: room.id,
        name: studentName, role: 'student',
        hand: [], score: 0,
      })
    }

    const session = {
      roomId: room.id as string,
      roomCode: code.toUpperCase(),
      hostKey: null,
      myRole: 'student' as PlayerRole,
      myName: studentName,
      myId: pid,
    }
    saveSession(session)
    store.setSession(session)

    // Load current game state
    const { data: gs } = await sb
      .from('game_states')
      .select('*')
      .eq('room_id', room.id)
      .single()
    if (gs) store.setGs(gs as GameStateRow)

    // Load all players
    const { data: pls } = await sb.from('players').select('*').eq('room_id', room.id)
    if (pls) store.setPlayers(pls as PlayerRow[])

    return room
  }, [store])

  // ─── startGame ────────────────────────────────────────────────────────────
  const startGame = useCallback(async () => {
    // Load deck from DB
    const { data: dk } = await sb
      .from('decks')
      .select('cards')
      .eq('room_id', roomId())
      .single()
    const deckCards: Card[] = dk?.cards ?? TEST_DECK

    // Validate deck
    const words    = deckCards.filter(c => c.type === 'word')
    const grammars = deckCards.filter(c => c.type === 'grammar')
    if (!words.length)    throw new Error('В колоде нет карточек-слов! Добавьте слова.')
    if (!grammars.length) throw new Error('В колоде нет карточек-грамматики! Добавьте грамматику.')
    if (deckCards.length < 4) throw new Error('Слишком мало карт (минимум 4).')

    // Shuffle and deal 5 each
    const shuffled = shuffle(deckCards)
    const tHand    = dealCards(shuffled, 5)
    const sHand    = dealCards(shuffled, 5)

    // Update player hands and reset scores
    const { data: pls } = await sb.from('players').select('*').eq('room_id', roomId())
    const tPl = pls?.find(p => p.role === 'teacher')
    const sPl = pls?.find(p => p.role === 'student')
    if (tPl) await sb.from('players').update({ hand: tHand, score: 0 }).eq('id', tPl.id)
    if (sPl) await sb.from('players').update({ hand: sHand, score: 0 }).eq('id', sPl.id)

    // Clear turn history for new game
    await sb.from('turn_history').delete().eq('room_id', roomId())

    // Update game state — student plays word first
    const newGs: Partial<GameStateRow> = {
      deck:               shuffled,
      discard_pile:       [],
      current_phase:      'SELECT_WORD',
      word_player_id:     'student',
      grammar_player_id:  'teacher',
      active_word_card:   null,
      active_grammar_card:null,
      current_sentence:   null,
      current_comment:    null,
      turn_number:        0,
    }
    await sb.from('game_states').update(newGs).eq('room_id', roomId())
await sb.from('rooms').update({ status: 'playing' }).eq('id', roomId())

const { data: freshGs } = await sb
  .from('game_states')
  .select('*')
  .eq('room_id', roomId())
  .single()

if (freshGs) {
  store.setGs(freshGs as GameStateRow)
}

const { data: freshPlayers } = await sb
  .from('players')
  .select('*')
  .eq('room_id', roomId())

if (freshPlayers) {
  store.setPlayers(freshPlayers as PlayerRow[])
}

store.setTurns([])

    store.setTurns([])
  }, [store])

  // ─── playCard ─────────────────────────────────────────────────────────────
  const playCard = useCallback(async (cardId: string) => {
    if (store.isSending) return
    store.setSending(true)
    try {
      const gs     = store.gs!
      const me     = store.myRole!
      const myHand = store.players[me]?.hand ?? []
      const card   = myHand.find(c => c.id === cardId)
      if (!card) return

      const newHand = myHand.filter(c => c.id !== cardId)
      let gsUpdate: Partial<GameStateRow> = {}

      if (gs.current_phase === 'SELECT_WORD' && me === gs.word_player_id && card.type === 'word') {
        gsUpdate = { active_word_card: card, current_phase: 'SELECT_GRAMMAR' }
      } else if (gs.current_phase === 'SELECT_GRAMMAR' && me === gs.grammar_player_id && card.type === 'grammar') {
        gsUpdate = { active_grammar_card: card, current_phase: 'WRITE_SENTENCE' }
      } else {
        return // wrong phase or wrong card type
      }

      // Optimistic local update
      store.players[me].hand = newHand

      await sb.from('players').update({ hand: newHand }).eq('id', store.myId!)
      await sb.from('game_states').update(gsUpdate).eq('room_id', roomId())
    } finally {
      store.setSending(false)
    }
  }, [store])

  // ─── submitSentence ───────────────────────────────────────────────────────
  const submitSentence = useCallback(async (sentence: string) => {
    if (store.isSending) return
    if (!sentence.trim()) throw new Error('Введите предложение!')
    store.setSending(true)
    origRef.current = null // fresh turn — no prior correction
    try {
      await sb.from('game_states')
        .update({ current_sentence: sentence.trim(), current_phase: 'REVIEW_SENTENCE' })
        .eq('room_id', roomId())
    } finally {
      store.setSending(false)
    }
  }, [store])

  // ─── approve ──────────────────────────────────────────────────────────────
  const approve = useCallback(async (comment: string) => {
    if (store.isSending) return
    store.setSending(true)
    try {
      const gs  = store.gs!
      // If origRef has a value, correction happened → +1; otherwise +2
      const pts = origRef.current !== null ? 1 : 2
      await finishTurn(true, comment, gs.current_sentence!, pts)
    } finally {
      origRef.current = null
      store.setSending(false)
    }
  }, [store])

  // ─── reject ───────────────────────────────────────────────────────────────
  const reject = useCallback(async (comment: string) => {
    if (store.isSending) return
    store.setSending(true)
    try {
      // Save original sentence before correction
      if (!origRef.current) origRef.current = store.gs!.current_sentence
      const msg = comment.trim() || 'Исправьте предложение'
      await sb.from('game_states')
        .update({ current_comment: msg, current_phase: 'CORRECT_SENTENCE' })
        .eq('room_id', roomId())
    } finally {
      store.setSending(false)
    }
  }, [store])

  // ─── correct ──────────────────────────────────────────────────────────────
  const correct = useCallback(async (correctedSentence: string) => {
    if (store.isSending) return
    if (!correctedSentence.trim()) throw new Error('Введите исправленное предложение!')
    store.setSending(true)
    try {
      // Track original if not yet stored
      if (!origRef.current) origRef.current = store.gs!.current_sentence
      // Send corrected sentence back for teacher review
      await sb.from('game_states')
        .update({
          current_sentence: correctedSentence.trim(),
          current_phase: 'REVIEW_SENTENCE',
        })
        .eq('room_id', roomId())
    } finally {
      store.setSending(false)
    }
  }, [store])

  // ─── drawUntilNeeded ──────────────────────────────────────────────────────
  const drawUntilNeeded = useCallback(async () => {
    if (store.isSending) return
    store.setSending(true)
    try {
      const gs      = store.gs!
      const me      = store.myRole!
      const amW     = me === gs.word_player_id
      const amG     = me === gs.grammar_player_id
      const needType: Card['type'] | null =
        amW && gs.current_phase === 'SELECT_WORD'    ? 'word'    :
        amG && gs.current_phase === 'SELECT_GRAMMAR' ? 'grammar' :
        null
      if (!needType) return

      const myHand = [...(store.players[me]?.hand ?? [])]
      const deck   = [...(gs.deck ?? [])]

      if (myHand.some(c => c.type === needType)) return // already has it

      let found = false
      while (deck.length > 0 && !found) {
        const card = deck.shift()!
        myHand.push(card)
        if (card.type === needType) found = true
      }

      if (!found) {
        const typeName = needType === 'word' ? 'слово' : 'грамматика'
        throw new Error(`В колоде больше нет карточек типа «${typeName}». Ход невозможен.`)
      }

      // Persist
      await sb.from('players').update({ hand: myHand }).eq('id', store.myId!)
      await sb.from('game_states').update({ deck }).eq('room_id', roomId())

      // Optimistic local update
      store.players[me].hand = myHand
    } finally {
      store.setSending(false)
    }
  }, [store])

  // ─── finishTurn (internal) ────────────────────────────────────────────────
  const finishTurn = useCallback(async (
    accepted: boolean,
    comment:  string,
    currentSentence: string,
    pts: number,
  ) => {
    const gs     = store.gs!
    const points = accepted ? pts : 0
    const turnNum = (gs.turn_number ?? 0) + 1

    // Determine if this was a corrected sentence
    const original   = origRef.current ?? currentSentence
    const corrected  = origRef.current && origRef.current !== currentSentence ? currentSentence : null

    // 1. Save to turn_history
    await sb.from('turn_history').insert({
      room_id:            roomId(),
      turn_number:        turnNum,
      word_card:          gs.active_word_card,
      grammar_card:       gs.active_grammar_card,
      sentence:           original,
      corrected_sentence: corrected,
      teacher_comment:    comment || null,
      accepted,
      points,
      word_player_id:     gs.word_player_id,
      grammar_player_id:  gs.grammar_player_id,
    })

    // 2. Add cards to discard pile
    const disc = [
      ...(gs.discard_pile ?? []),
      gs.active_word_card!,
      gs.active_grammar_card!,
    ]

    // 3. Swap roles for next turn
    const newWordId    = gs.grammar_player_id as PlayerRole
    const newGrammarId = gs.word_player_id    as PlayerRole

    // 4. Update score for grammar player (sentence author)
    if (accepted && points > 0) {
      const { data: pls } = await sb.from('players').select('*').eq('room_id', roomId())
      const gPl = pls?.find(p => p.role === gs.grammar_player_id)
      if (gPl) {
        await sb.from('players')
          .update({ score: (gPl.score ?? 0) + points })
          .eq('id', gPl.id)
      }
    }

    // 5. Refill hands to 5
    const { data: pls2 } = await sb.from('players').select('*').eq('room_id', roomId())
    const tPl = pls2?.find(p => p.role === 'teacher')
    const sPl = pls2?.find(p => p.role === 'student')
    let tHand = [...(tPl?.hand ?? [])]
    let sHand = [...(sPl?.hand ?? [])]
    let deck  = [...(gs.deck ?? [])]

    while (tHand.length < 5 && deck.length > 0) tHand.push(deck.shift()!)
    while (sHand.length < 5 && deck.length > 0) sHand.push(deck.shift()!)

    if (tPl) await sb.from('players').update({ hand: tHand }).eq('id', tPl.id)
    if (sPl) await sb.from('players').update({ hand: sHand }).eq('id', sPl.id)

    // 6. Check if game can continue
    const wHand   = newWordId    === 'teacher' ? tHand : sHand
    const gHand   = newGrammarId === 'teacher' ? tHand : sHand
    const canPlay = canGameContinue(wHand, gHand, deck)
    const newPhase = canPlay ? 'SELECT_WORD' : 'GAME_OVER'

    // 7. Update game state
    await sb.from('game_states').update({
      deck,
      discard_pile:       disc,
      current_phase:      newPhase,
      word_player_id:     newWordId,
      grammar_player_id:  newGrammarId,
      active_word_card:   null,
      active_grammar_card:null,
      current_sentence:   null,
      current_comment:    null,
      turn_number:        turnNum,
    }).eq('room_id', roomId())

    // 8. If game over, mark room finished
    if (newPhase === 'GAME_OVER') {
      await sb.from('rooms').update({ status: 'finished' }).eq('id', roomId())
      navigate('/results')
    }
  }, [store, navigate])

  // ─── endGame ──────────────────────────────────────────────────────────────
  const endGame = useCallback(async () => {
    await sb.from('game_states')
      .update({ current_phase: 'GAME_OVER' })
      .eq('room_id', roomId())
    await sb.from('rooms')
      .update({ status: 'finished' })
      .eq('id', roomId())
    navigate('/results')
  }, [store, navigate])

  // ─── restart ──────────────────────────────────────────────────────────────
  const restart = useCallback(async () => {
    await sb.from('rooms').update({ status: 'lobby' }).eq('id', roomId())
    await sb.from('game_states')
      .update({ current_phase: 'waiting' })
      .eq('room_id', roomId())
    navigate('/lobby')
  }, [store, navigate])

  // ─── saveDeck ─────────────────────────────────────────────────────────────
  const saveDeck = useCallback(async (cards: Card[]) => {
    await sb.from('decks').update({ cards }).eq('room_id', roomId())
  }, [store])

  return {
    store,
    subscribe,
    unsubscribe,
    fetchPlayers,
    createRoom,
    joinRoom,
    startGame,
    playCard,
    submitSentence,
    approve,
    reject,
    correct,
    drawUntilNeeded,
    endGame,
    restart,
    saveDeck,
  }
}
