import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '@/stores/gameStore'
import { useGame } from '@/hooks/useGame'
import { Avatar, Btn, ConnDot, Notice, RoleBadge, SCard, Spinner } from '@/components/ui'
import { sb } from '@/lib/supabase'
import { TEST_DECK } from '@/data/testDeck'
import type { PlayerRow } from '@/types'

export default function LobbyPage() {
  const navigate   = useNavigate()
  const store      = useGameStore()
  const { startGame, subscribe, fetchPlayers } = useGame()

  const [starting, setStarting] = useState(false)
  const [error,    setError]    = useState('')
  const [deckInfo, setDeckInfo] = useState({ total: 0, words: 0, grammars: 0 })

  const isTeacher = store.myRole === 'teacher'
  const t = store.players.teacher
  const s = store.players.student

  useEffect(() => {
    if (!store.roomId) { navigate('/'); return }
    subscribe()
    fetchPlayers()
    loadDeckInfo()
  }, [store.roomId])

  const loadDeckInfo = async () => {
    if (!store.roomId) return
    const { data } = await sb.from('decks').select('cards').eq('room_id', store.roomId).single()
    if (data?.cards) {
      const words    = data.cards.filter((c: any) => c.type === 'word').length
      const grammars = data.cards.filter((c: any) => c.type === 'grammar').length
      setDeckInfo({ total: data.cards.length, words, grammars })
    }
  }

  const handleStart = async () => {
    setError(''); setStarting(true)
    try {
      await startGame()
      navigate('/game')
    } catch (e: any) {
      setError(e.message ?? 'Ошибка запуска')
    } finally {
      setStarting(false)
    }
  }

  const copyCode = () => {
    const base = window.location.href.split('?')[0].split('#')[0]
    const link = `${base}?room=${store.roomCode}`
    navigator.clipboard.writeText(link)
      .then(() => alert('Ссылка скопирована!'))
      .catch(() => prompt('Скопируйте:', link))
  }

  const deckOk = deckInfo.words > 0 && deckInfo.grammars > 0

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-5 flex-wrap">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.6px] text-txt3">Комната</div>
            <div className="text-3xl font-extrabold text-indigo tracking-[4px]">{store.roomCode}</div>
          </div>
          <div className="flex-1" />
          {store.myRole && <RoleBadge role={store.myRole} />}
          <div className="flex items-center gap-1.5 text-xs text-txt3">
            <ConnDot online /> Онлайн
          </div>
        </div>

        {/* Players */}
        <SCard className="mb-4">
          <h3 className="font-semibold mb-3">👥 Игроки</h3>
          {[
            { pl: t, role: 'teacher' as const, label: 'Учитель' },
            { pl: s, role: 'student' as const, label: 'Ученик' },
          ].map(({ pl, role, label }) => (
            <div key={role} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
              <ConnDot online={pl.isConnected || !!pl.name} />
              <Avatar name={pl.name || '?'} role={role} />
              <div className="flex-1">
                <div className="font-semibold text-sm">{pl.name || `Ожидание ${label === 'Учитель' ? 'учителя' : 'ученика'}...`}</div>
                <div className="text-xs text-txt3">{label}</div>
              </div>
              {pl.name && <span className="text-xs text-txt3">✓ подключён</span>}
            </div>
          ))}
        </SCard>

        {/* Deck info */}
        <SCard className="mb-4">
          <h3 className="font-semibold mb-2">🃏 Колода</h3>
          <div className="text-sm text-txt2 mb-3">
            {deckInfo.total} карточек: <span className="text-indigo font-medium">{deckInfo.words} слов</span> + <span className="text-teal font-medium">{deckInfo.grammars} грамматик</span>
          </div>
          {isTeacher && (
            <div className="flex gap-2 flex-wrap">
              <Btn variant="ghost" size="sm" onClick={() => navigate('/deck')}>Редактировать колоду</Btn>
              <Btn variant="ghost" size="sm" onClick={async () => {
                await sb.from('decks').update({ cards: TEST_DECK }).eq('room_id', store.roomId!)
                loadDeckInfo()
                alert('✓ Тестовая колода загружена!')
              }}>Загрузить тестовую</Btn>
            </div>
          )}
        </SCard>

        {/* Share */}
        {isTeacher && (
          <SCard className="mb-4">
            <h3 className="font-semibold mb-2">📤 Пригласить ученика</h3>
            <p className="text-sm text-txt2 mb-2">Отправьте ученику код <b className="text-indigo">{store.roomCode}</b> или ссылку:</p>
            <Btn variant="ghost" size="sm" onClick={copyCode}>Скопировать ссылку для ученика</Btn>
          </SCard>
        )}

        {/* Start / wait */}
        {isTeacher ? (
          <div>
            {!deckOk && (
              <Notice variant="warn" className="mb-3">
                ⚠️ В колоде нет карточек нужного типа. Пожалуйста, загрузите или отредактируйте колоду.
              </Notice>
            )}
            {!s.name && (
              <Notice variant="info" className="mb-3">
                ⏳ Ожидаем подключения ученика...
              </Notice>
            )}
            {error && <Notice variant="err" className="mb-3">{error}</Notice>}
            <Btn
              size="lg"
              onClick={handleStart}
              loading={starting}
              disabled={!deckOk}
              className="w-full"
            >
              Начать игру ▶
            </Btn>
          </div>
        ) : (
          <Notice variant="info">
            ⏳ Ожидаем учителя... Он нажмёт «Начать игру».
          </Notice>
        )}
      </div>
    </div>
  )
}
