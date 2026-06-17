import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '@/stores/gameStore'
import { useGame } from '@/hooks/useGame'
import { sb } from '@/lib/supabase'
import { Btn, SCard } from '@/components/ui'
import type { TurnHistoryRow } from '@/types'

export default function ResultsPage() {
  const navigate = useNavigate()
  const store    = useGameStore()
  const game     = useGame()

  const [turns,     setTurns]     = useState<TurnHistoryRow[]>([])
  const [restarting,setRestarting]= useState(false)

  const me      = store.myRole
  const myScore = me ? store.players[me]?.score ?? 0 : 0
  const tScore  = store.players.teacher?.score ?? 0
  const sScore  = store.players.student?.score ?? 0
  const total   = tScore + sScore

  useEffect(() => {
    if (!store.roomId) { navigate('/'); return }
    loadHistory()
  }, [store.roomId])

  const loadHistory = async () => {
    const { data } = await sb.from('turn_history')
      .select('*').eq('room_id', store.roomId!)
      .order('turn_number', { ascending: true })
    setTurns(data ?? store.turnHistory)
  }

  const handleRestart = async () => {
    setRestarting(true)
    await game.restart()
    setRestarting(false)
  }

  const exportResults = async () => {
    const { data: pls } = await sb.from('players').select('*').eq('room_id', store.roomId!)
    const out = {
      date:    new Date().toISOString(),
      room:    store.roomCode,
      teacher: pls?.find(p => p.role === 'teacher')?.name,
      student: pls?.find(p => p.role === 'student')?.name,
      scores:  { teacher: tScore, student: sScore },
      turns:   turns.map(t => ({
        word:      t.word_card?.text,
        grammar:   t.grammar_card?.text,
        sentence:  t.sentence,
        corrected: t.corrected_sentence,
        comment:   t.teacher_comment,
        accepted:  t.accepted,
        points:    t.points,
      })),
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'korean_game_results.json'; a.click()
  }

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Score hero */}
        <div className="text-center py-8">
          <div className="text-xs font-bold uppercase tracking-[1px] text-txt3 mb-2">Игра завершена</div>
          <div className="text-6xl font-extrabold text-indigo">{myScore}</div>
          <div className="text-base text-txt2 mt-1">ваших очков</div>
          <div className="text-lg font-semibold text-indigo mt-3">
            Всего: {total} очков · {turns.length} раундов
          </div>
        </div>

        {/* Scores breakdown */}
        <SCard className="mb-5">
          <h3 className="font-semibold mb-3">📊 Результаты</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: store.players.teacher?.name || 'Учитель', score: tScore, role: 'teacher' },
              { name: store.players.student?.name || 'Ученик',  score: sScore, role: 'student' },
            ].map(p => (
              <div key={p.role} className="bg-surface2 rounded-card p-3 text-center">
                <div className="text-2xl font-bold text-indigo">{p.score}</div>
                <div className="text-sm text-txt2 mt-0.5">{p.name}</div>
                <div className="text-xs text-txt3">{p.role === 'teacher' ? '👩‍🏫 Учитель' : '🎓 Ученик'}</div>
              </div>
            ))}
          </div>
        </SCard>

        {/* Actions */}
        <div className="flex gap-2 flex-wrap mb-6">
          {store.myRole === 'teacher' && (
            <Btn size="lg" onClick={handleRestart} loading={restarting}>▶ Ещё раз с этой колодой</Btn>
          )}
          <Btn size="lg" variant="ghost" onClick={() => navigate('/')}>Новая игра</Btn>
          <Btn size="lg" variant="ghost" onClick={exportResults}>Экспорт результатов</Btn>
        </div>

        {/* Turn history */}
        <SCard>
          <h3 className="font-semibold mb-4">История предложений</h3>
          {turns.length === 0
            ? <div className="text-center text-txt3 py-6">Нет завершённых раундов</div>
            : turns.map((turn, i) => (
              <div key={turn.id} className="bg-surface2 rounded-card p-3.5 mb-3">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-light text-indigo-dark">{turn.word_card?.text}</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-light text-teal-dark">{turn.grammar_card?.text}</span>
                  </div>
                  <span className={`text-sm font-bold ${turn.accepted ? 'text-green' : 'text-danger'}`}>+{turn.points}</span>
                </div>
                <div className="text-base font-medium text-indigo-dark">{turn.corrected_sentence ?? turn.sentence}</div>
                {turn.corrected_sentence && (
                  <div className="text-xs text-txt3 mt-0.5">Исходное: {turn.sentence}</div>
                )}
                {turn.teacher_comment && (
                  <div className="text-xs text-txt2 italic mt-1">💬 {turn.teacher_comment}</div>
                )}
                <div className="text-xs text-txt3 mt-1.5 flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${turn.accepted ? 'bg-green' : 'bg-danger'} inline-block`} />
                  {turn.accepted ? 'Принято' : 'Не принято'} · Раунд {turn.turn_number}
                </div>
              </div>
            ))
          }
        </SCard>
      </div>
    </div>
  )
}
