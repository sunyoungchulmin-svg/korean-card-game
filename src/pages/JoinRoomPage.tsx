import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Btn, Input, SCard, Notice } from '@/components/ui'
import { useGame } from '@/hooks/useGame'

export default function JoinRoomPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { joinRoom, subscribe } = useGame()

  const [code, setCode] = useState(params.get('room') ?? '')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleJoin = async () => {
    if (!code.trim()) { setError('Введите код комнаты'); return }
    if (!name.trim()) { setError('Введите ваше имя'); return }
    setLoading(true); setError('')
    try {
      const room = await joinRoom(code.trim(), name.trim())
      subscribe()
      // If game is already playing, go to game
      if (room.status === 'playing') navigate('/game')
      else navigate('/lobby')
    } catch (e: any) {
      setError(e.message ?? 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-sm mx-auto">
        <button onClick={() => navigate('/')} className="text-sm text-txt2 mb-4 flex items-center gap-1 hover:text-txt">
          ← Назад
        </button>
        <h1 className="text-xl font-bold mb-1">Войти в игру</h1>
        <p className="text-sm text-txt2 mb-5">Введите код комнаты от учителя и ваше имя.</p>

        <SCard>
          <div className="mb-4">
            <label className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 block mb-1.5">Код комнаты</label>
            <Input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="ABCDEF"
              maxLength={8}
              style={{ textTransform: 'uppercase', letterSpacing: '4px', fontSize: '20px', fontWeight: 700, textAlign: 'center' }}
            />
          </div>
          <div className="mb-4">
            <label className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 block mb-1.5">Ваше имя</label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Например: Аня"
              maxLength={40}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
            />
          </div>
          {error && <Notice variant="err" className="mb-3">{error}</Notice>}
          <Btn onClick={handleJoin} loading={loading} className="w-full">
            Войти →
          </Btn>
        </SCard>
      </div>
    </div>
  )
}
