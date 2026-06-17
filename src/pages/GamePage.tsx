import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '@/stores/gameStore'
import { useGame } from '@/hooks/useGame'
import { Avatar, Btn, CardSlot, ConnDot, GameCard, Hint, Notice, SCard, Textarea } from '@/components/ui'
import type { PlayerRole } from '@/types'

export default function GamePage() {
  const navigate = useNavigate()
  const store    = useGameStore()
  const game     = useGame()

  const [sentence,  setSentence]  = useState('')
  const [comment,   setComment]   = useState('')
  const [corrected, setCorrected] = useState('')
  const [drawErr,   setDrawErr]   = useState('')
  const [ending,    setEnding]    = useState(false)

  const gs   = store.gs
  const me   = store.myRole
  const t    = store.players.teacher
  const s    = store.players.student
  const myHand = me ? store.players[me]?.hand ?? [] : []

  useEffect(() => {
    if (!store.roomId) { navigate('/'); return }
    if (!gs)           { navigate('/lobby'); return }
    game.subscribe()
    game.fetchPlayers()
  }, [store.roomId])

  if (!gs || !me) {
    return <div className="min-h-screen bg-bg flex items-center justify-center"><div className="text-txt2">Загрузка игры...</div></div>
  }

  const phase        = gs.current_phase
  const amWordPlayer = me === gs.word_player_id
  const amGramPlayer = me === gs.grammar_player_id

  // ─── hints ──────────────────────────────────────────────────────────────────
  const hintMap: Record<string, string> = {
    SELECT_WORD:      amWordPlayer ? '👉 Ваш ход: выберите карточку-слово из руки' : `⏳ ${phase === 'SELECT_WORD' && gs.word_player_id === 'teacher' ? t.name : s.name} выбирает слово...`,
    SELECT_GRAMMAR:   amGramPlayer ? '👉 Ваш ход: выберите карточку-грамматику из руки' : `⏳ ${gs.grammar_player_id === 'teacher' ? t.name : s.name} выбирает грамматику...`,
    WRITE_SENTENCE:   amGramPlayer ? '✍️ Составьте предложение, используя слово и грамматику' : `⏳ Ждём предложение от ${gs.grammar_player_id === 'teacher' ? t.name : s.name}...`,
    REVIEW_SENTENCE:  me === 'teacher' ? '🔍 Проверьте предложение — принять или попросить исправить' : '⏳ Учитель проверяет предложение...',
    CORRECT_SENTENCE: amGramPlayer ? '✏️ Исправьте предложение по комментарию учителя' : '⏳ Ожидаем исправленное предложение...',
    GAME_OVER:        '🏁 Игра завершена!',
  }
  const hint = hintMap[phase] ?? ''

  // ─── draw button ─────────────────────────────────────────────────────────────
  const needType = amWordPlayer && phase === 'SELECT_WORD' ? 'word'
                 : amGramPlayer && phase === 'SELECT_GRAMMAR' ? 'grammar'
                 : null
  const showDrawBtn = needType ? !myHand.some(c => c.type === needType) : false

  const handleDraw = async () => {
    setDrawErr('')
    try { await game.drawUntilNeeded() }
    catch (e: any) { setDrawErr(e.message) }
  }

  const handleApprove = async () => {
    await game.approve(comment)
    setComment('')
  }

  const handleReject = async () => {
    await game.reject(comment)
    setComment('')
  }

  const handleSubmit = async () => {
    if (!sentence.trim()) { alert('Введите предложение!'); return }
    await game.submitSentence(sentence)
    setSentence('')
  }

  const handleCorrect = async () => {
    if (!corrected.trim()) { alert('Введите исправленное предложение!'); return }
    await game.correct(corrected)
    setCorrected('')
  }

  const handleEndGame = async () => {
    if (!confirm('Завершить игру?')) return
    setEnding(true)
    await game.endGame()
  }

  return (
    <div className="min-h-screen bg-bg py-4 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Stats bar */}
        <div className="flex items-center gap-2.5 mb-3 flex-wrap">
          {[
            { label: '🃏 Колода', val: (gs.deck ?? []).length },
            { label: '✓ Сыграно', val: (gs.discard_pile ?? []).length },
            { label: `⭐ Очки ${me === 'teacher' ? t.name : s.name}`, val: store.players[me]?.score ?? 0 },
          ].map(chip => (
            <div key={chip.label} className="bg-surface border border-border rounded-full px-3 py-1 text-xs flex gap-1 items-center">
              {chip.label}: <span className="font-bold text-indigo ml-0.5">{chip.val}</span>
            </div>
          ))}
          <div className="flex-1" />
          {me === 'teacher' && (
            <Btn variant="ghost" size="sm" onClick={handleEndGame} loading={ending}>Завершить игру</Btn>
          )}
        </div>

        {/* Hint */}
        <Hint>{hint}</Hint>

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4 mt-3">

          {/* Left column */}
          <div className="space-y-4">

            {/* Active zone */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2">Игровая зона</div>
              <div className="flex gap-4 items-center bg-surface2 border border-border rounded-card p-4 min-h-[120px]">
                <CardSlot card={gs.active_word_card} label="Слово" />
                <div className="text-2xl text-border2">+</div>
                <CardSlot card={gs.active_grammar_card} label="Грамматика" />
              </div>
            </div>

            {/* Write sentence */}
            {phase === 'WRITE_SENTENCE' && amGramPlayer && (
              <SCard>
                <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2">Составьте предложение</div>
                <Textarea
                  value={sentence}
                  onChange={e => setSentence(e.target.value)}
                  rows={3}
                  placeholder="Введите предложение на корейском языке..."
                  className="mb-3"
                />
                {gs.active_word_card?.example && (
                  <div className="text-xs text-txt3 italic mb-2">
                    Пример: {gs.active_word_card.example}
                  </div>
                )}
                <Btn onClick={handleSubmit} loading={store.isSending}>Отправить на проверку →</Btn>
              </SCard>
            )}

            {/* Waiting for sentence */}
            {phase === 'WRITE_SENTENCE' && !amGramPlayer && (
              <Notice variant="info">✍️ Ждём предложение от {gs.grammar_player_id === 'teacher' ? t.name : s.name}...</Notice>
            )}

            {/* Review (teacher) */}
            {phase === 'REVIEW_SENTENCE' && me === 'teacher' && (
              <SCard>
                <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2">Проверка предложения</div>
                <div className="bg-indigo-light rounded-[10px] px-4 py-3 mb-3">
                  <div className="text-xs text-txt3 mb-1">Предложение</div>
                  <div className="text-xl font-semibold text-indigo-dark">{gs.current_sentence}</div>
                </div>
                <label className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 block mb-1.5">Комментарий (необязательно)</label>
                <Textarea value={comment} onChange={e => setComment(e.target.value)} rows={2} placeholder="Отлично! или Исправьте глагол..." className="mb-3" />
                <div className="flex gap-2 flex-wrap">
                  <Btn variant="accept" onClick={handleApprove} loading={store.isSending}>✓ Принять</Btn>
                  <Btn variant="reject" onClick={handleReject} loading={store.isSending}>✗ Нужно исправить</Btn>
                </div>
              </SCard>
            )}

            {/* Waiting for review */}
            {phase === 'REVIEW_SENTENCE' && me !== 'teacher' && (
              <Notice variant="info">⏳ Учитель проверяет предложение...</Notice>
            )}

            {/* Correct sentence */}
            {phase === 'CORRECT_SENTENCE' && amGramPlayer && (
              <SCard>
                <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2">Исправьте предложение</div>
                {gs.current_comment && (
                  <Notice variant="warn" className="mb-3">💬 {gs.current_comment}</Notice>
                )}
                <Textarea value={corrected} onChange={e => setCorrected(e.target.value)} rows={3} placeholder="Введите исправленное предложение..." className="mb-3" />
                <Btn onClick={handleCorrect} loading={store.isSending}>Отправить исправление →</Btn>
              </SCard>
            )}

            {/* Waiting for correction */}
            {phase === 'CORRECT_SENTENCE' && !amGramPlayer && (
              <Notice variant="info">⏳ Ждём исправление...</Notice>
            )}

            {/* Hand */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2">
                Ваши карточки ({myHand.length})
              </div>
              <div className="flex gap-2.5 flex-wrap min-h-[100px] bg-surface2 border border-border rounded-card p-3">
                {myHand.length === 0
                  ? <div className="text-txt3 text-sm self-center">Нет карточек</div>
                  : myHand.map(card => {
                      const clickable =
                        (phase === 'SELECT_WORD' && amWordPlayer && card.type === 'word') ||
                        (phase === 'SELECT_GRAMMAR' && amGramPlayer && card.type === 'grammar')
                      return (
                        <GameCard
                          key={card.id}
                          card={card}
                          compact
                          onClick={clickable ? () => game.playCard(card.id) : undefined}
                          disabled={!clickable}
                        />
                      )
                    })
                }
              </div>
              {showDrawBtn && (
                <div className="mt-2">
                  <Btn variant="ghost" size="sm" onClick={handleDraw} loading={store.isSending}>
                    🃏 Добрать нужную карту
                  </Btn>
                  {drawErr && <div className="text-xs text-danger mt-1">{drawErr}</div>}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar */}
          <div className="space-y-3">

            {/* Players */}
            <SCard>
              <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2.5">Игроки</div>
              {(['teacher', 'student'] as PlayerRole[]).map(role => {
                const pl = store.players[role]
                const isActive =
                  (phase === 'SELECT_WORD' && gs.word_player_id === role) ||
                  (phase === 'SELECT_GRAMMAR' && gs.grammar_player_id === role) ||
                  (phase === 'WRITE_SENTENCE' && gs.grammar_player_id === role)
                return (
                  <div key={role} className={`flex items-center gap-2.5 py-2 border-b border-border last:border-0 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                    <ConnDot online />
                    <Avatar name={pl.name || '?'} role={role} size="sm" />
                    <div className="flex-1">
                      <div className={`font-semibold text-sm ${isActive ? 'text-indigo' : ''}`}>{pl.name || (role === 'teacher' ? 'Учитель' : 'Ученик')}</div>
                      <div className="text-[11px] text-txt3">🃏 {(pl.hand || []).length} · ⭐ {pl.score ?? 0}</div>
                    </div>
                    {isActive && <span className="text-[10px] text-indigo font-bold">ХОД</span>}
                  </div>
                )
              })}
            </SCard>

            {/* Turn history */}
            <SCard>
              <div className="text-[11px] font-bold uppercase tracking-[0.8px] text-txt3 mb-2.5">История ходов</div>
              <div className="max-h-[340px] overflow-y-auto space-y-2">
                {store.turnHistory.length === 0
                  ? <div className="text-xs text-txt3 text-center py-4">Нет ходов</div>
                  : [...store.turnHistory].reverse().map(turn => (
                    <div key={turn.id} className="bg-surface2 rounded-[8px] p-2.5">
                      <div className="font-semibold text-sm mb-1">
                        {turn.word_card?.text} + {turn.grammar_card?.text}
                      </div>
                      <div className="text-xs text-indigo-dark">{turn.corrected_sentence ?? turn.sentence}</div>
                      {turn.corrected_sentence && <div className="text-[10px] text-amber mt-0.5">✏️ исправлено</div>}
                      {turn.teacher_comment && <div className="text-[10px] text-txt2 italic mt-0.5">💬 {turn.teacher_comment}</div>}
                      <div className="text-[10px] text-txt3 mt-1">
                        <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${turn.accepted ? 'bg-green' : 'bg-danger'}`} />
                        {turn.accepted ? 'Принято' : 'Не принято'} · +{turn.points}
                      </div>
                    </div>
                  ))
                }
              </div>
            </SCard>

          </div>
        </div>
      </div>
    </div>
  )
}
