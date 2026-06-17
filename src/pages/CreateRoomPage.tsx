import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Btn, Input, SCard, Notice } from '@/components/ui'
import { useGame } from '@/hooks/useGame'
import { genRoomCode, uuid } from '@/utils'

export default function CreateRoomPage() {
  const navigate = useNavigate()
  const { createRoom, subscribe } = useGame()

  const [name, setName]       = useState('')
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState(false)
  const [code, setCode]       = useState('')
  const [link, setLink]       = useState('')
  const [error, setError]     = useState('')

  const handleCreate = async () => {
    if (!name.trim()) { setError('Введите ваше имя'); return }
    setLoading(true); setError('')
    try {
      const roomCode = genRoomCode()
      const hostKey  = uuid().slice(0, 14)
      await createRoom(name.trim(), roomCode, hostKey)
      const base = window.location.href.split('?')[0].split('#')[0]
      const studentLink = `${base}?room=${roomCode}`
      setCode(roomCode)
      setLink(studentLink)
      setCreated(true)
    } catch (e: any) {
      setError(e.message ?? 'Ошибка создания комнаты')
    } finally {
      setLoading(false)
    }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(link)
      .then(() => alert('Ссылка скопирована!'))
      .catch(() => prompt('Скопируйте ссылку:', link))
  }

  const goLobby = () => { subscribe(); navigate('/lobby') }

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-md mx-auto">
        <button onClick={() => navigate('/')} className="text-sm text-txt2 mb-4 flex items-center gap-1 hover:text-txt">
          ← Назад
        </button>
        <h1 className="text-xl font-bold mb-1">Создать комнату</h1>
        <p className="text-sm text-txt2 mb-5">Вы войдёте как учитель. Ученик получит код для входа.</p>

        <SCard>
          {!created ? (
            <>
              <div className="mb-4">
                <label className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 block mb-1.5">Ваше имя (учитель)</label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Например: Марина"
                  maxLength={40}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                />
              </div>
              {error && <Notice variant="err" className="mb-3">{error}</Notice>}
              <Btn onClick={handleCreate} loading={loading} className="w-full">
                Создать комнату
              </Btn>
            </>
          ) : (
            <>
              <Notice variant="ok" className="mb-4">✓ Комната создана!</Notice>

              <div className="mb-4">
                <div className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 mb-1.5">Код для ученика</div>
                <div className="bg-indigo-light border border-[#CECBF6] rounded-[8px] text-center py-3 text-3xl font-extrabold text-indigo tracking-[6px]">
                  {code}
                </div>
              </div>

              <div className="mb-4">
                <div className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 mb-1.5">Ссылка для ученика</div>
                <div className="bg-surface2 border border-border2 rounded-[8px] px-3 py-2 text-xs font-mono text-txt2 break-all">{link}</div>
                <button onClick={copyLink} className="text-xs text-indigo hover:underline mt-1.5">Скопировать ссылку</button>
              </div>

              <div className="bg-amber-light rounded-[8px] px-3 py-2.5 text-xs text-[#633806] mb-4">
                <b>Как пригласить ученика:</b><br />
                Отправьте ему код <b>{code}</b> или ссылку выше. Ученик нажимает «Войти по коду» и вводит код + своё имя.
              </div>

              <Btn variant="teal" onClick={goLobby} className="w-full">
                Перейти в комнату →
              </Btn>
            </>
          )}
        </SCard>
      </div>
    </div>
  )
}
