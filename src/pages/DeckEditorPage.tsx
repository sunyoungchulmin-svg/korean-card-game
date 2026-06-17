import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '@/stores/gameStore'
import { useGame } from '@/hooks/useGame'
import { sb } from '@/lib/supabase'
import { Btn, Input, Label, Notice, SCard, Textarea } from '@/components/ui'
import { uuid } from '@/utils'
import { TEST_DECK } from '@/data/testDeck'
import type { Card } from '@/types'

type Tab = 'all' | 'word' | 'grammar'

export default function DeckEditorPage() {
  const navigate = useNavigate()
  const store    = useGameStore()
  const { saveDeck } = useGame()

  const [cards,   setCards]   = useState<Card[]>([])
  const [tab,     setTab]     = useState<Tab>('all')
  const [notice,  setNotice]  = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const [saving,  setSaving]  = useState(false)
  const [modal,   setModal]   = useState<{ open: boolean; type: 'word' | 'grammar'; editing: Card | null }>({ open: false, type: 'word', editing: null })

  // Form state
  const [fText, setFText] = useState('')
  const [fTr,   setFTr]   = useState('')
  const [fLv,   setFLv]   = useState('1급')
  const [fTp,   setFTp]   = useState('')
  const [fEx,   setFEx]   = useState('')
  const [fNt,   setFNt]   = useState('')

  useEffect(() => {
    if (!store.roomId) { navigate('/'); return }
    loadDeck()
  }, [store.roomId])

  const loadDeck = async () => {
    const { data } = await sb.from('decks').select('cards').eq('room_id', store.roomId!).single()
    if (data?.cards) setCards(data.cards)
    else setCards([...TEST_DECK])
  }

  const shown = tab === 'all' ? cards : cards.filter(c => c.type === tab)

  const openModal = (type: 'word' | 'grammar', editing?: Card) => {
    setModal({ open: true, type, editing: editing ?? null })
    if (editing) {
      setFText(editing.text); setFTr(editing.translation)
      setFLv(editing.level); setFTp(editing.topic)
      setFEx(editing.example); setFNt(editing.notes)
    } else {
      setFText(''); setFTr(''); setFLv('1급'); setFTp(''); setFEx(''); setFNt('')
    }
  }

  const saveCard = () => {
    if (!fText.trim() || !fTr.trim()) { alert('Заполните текст и перевод'); return }
    const card: Card = {
      id: modal.editing?.id ?? uuid(),
      type: modal.type,
      text: fText.trim(), translation: fTr.trim(),
      level: fLv, topic: fTp.trim(),
      example: fEx.trim(), notes: fNt.trim(),
    }
    if (modal.editing) {
      setCards(prev => prev.map(c => c.id === card.id ? card : c))
    } else {
      setCards(prev => [...prev, card])
    }
    setModal({ open: false, type: 'word', editing: null })
  }

  const deleteCard = (id: string) => {
    if (!confirm('Удалить карточку?')) return
    setCards(prev => prev.filter(c => c.id !== id))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveDeck(cards)
      setNotice({ msg: `✓ Колода сохранена (${cards.length} карточек)`, type: 'ok' })
      setTimeout(() => setNotice(null), 3000)
    } catch (e: any) {
      setNotice({ msg: e.message, type: 'err' })
    } finally {
      setSaving(false)
    }
  }

  const importJSON = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json'
    inp.onchange = (e: any) => {
      const f = e.target.files[0]; const r = new FileReader()
      r.onload = ev => {
        try {
          const d = JSON.parse(ev.target!.result as string)
          const incoming: Card[] = Array.isArray(d) ? d : d.cards ?? []
          const valid = incoming.filter(c => c.type && c.text)
          setCards(prev => [...prev, ...valid.map(c => ({ ...c, id: c.id || uuid() }))])
          alert(`Добавлено ${valid.length} карточек`)
        } catch (err: any) { alert('Ошибка JSON: ' + err.message) }
      }; r.readAsText(f)
    }; inp.click()
  }

  const importCSV = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.csv,.txt'
    inp.onchange = (e: any) => {
      const f = e.target.files[0]; const r = new FileReader()
      r.onload = ev => {
        let n = 0; const added: Card[] = []
        ;(ev.target!.result as string).split('\n').filter(l => l.trim()).forEach(line => {
          const p = line.split(',').map(s => s.trim().replace(/^"|"$/g, ''))
          if (p.length >= 3) {
            added.push({ id: uuid(), type: p[0] === 'grammar' ? 'grammar' : 'word', text: p[1], translation: p[2], level: p[3] || '1급', topic: p[4] || '', example: p[5] || '', notes: p[6] || '' })
            n++
          }
        })
        setCards(prev => [...prev, ...added])
        alert(`Добавлено ${n} карточек из CSV`)
      }; r.readAsText(f)
    }; inp.click()
  }

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'korean_deck.json'; a.click()
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'all',     label: `Все (${cards.length})` },
    { id: 'word',    label: `Слова (${cards.filter(c => c.type === 'word').length})` },
    { id: 'grammar', label: `Грамматика (${cards.filter(c => c.type === 'grammar').length})` },
  ]

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <button onClick={() => navigate('/lobby')} className="text-sm text-txt2 hover:text-txt">← В лобби</button>
          <h1 className="text-xl font-bold">Редактор колоды</h1>
        </div>

        {/* Actions */}
        <div className="flex gap-2 flex-wrap mb-4">
          <Btn variant="primary" size="sm" onClick={() => openModal('word')}>+ Слово</Btn>
          <Btn variant="teal" size="sm" onClick={() => openModal('grammar')}>+ Грамматика</Btn>
          <Btn variant="ghost" size="sm" onClick={importJSON}>Импорт JSON</Btn>
          <Btn variant="ghost" size="sm" onClick={importCSV}>Импорт CSV</Btn>
          <Btn variant="ghost" size="sm" onClick={exportJSON}>Экспорт JSON</Btn>
          <Btn variant="ghost" size="sm" onClick={() => { setCards([...TEST_DECK]); alert('Тестовая колода загружена!') }}>Тестовая колода</Btn>
          <Btn variant="teal" size="sm" onClick={handleSave} loading={saving}>💾 Сохранить</Btn>
        </div>

        {notice && <Notice variant={notice.type} className="mb-3">{notice.msg}</Notice>}

        {/* CSV format hint */}
        <div className="bg-surface2 border border-border rounded-[8px] px-3 py-2 text-xs text-txt3 mb-4">
          <b>Формат CSV:</b> тип(word/grammar), текст, перевод, уровень, тема, пример, заметки
        </div>

        {/* Tabs */}
        <div className="flex gap-0.5 border-b border-border mb-4">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t.id ? 'border-indigo text-indigo' : 'border-transparent text-txt2 hover:text-txt'}`}
            >{t.label}</button>
          ))}
        </div>

        {/* Cards list */}
        {shown.length === 0
          ? <div className="text-center py-10 text-txt3">Нет карточек</div>
          : shown.map(c => (
            <div key={c.id} className="bg-surface border border-border rounded-card p-4 mb-2.5 flex items-start gap-3">
              <div className="flex-1">
                <div className="flex gap-2 items-center mb-1.5">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${c.type === 'word' ? 'bg-indigo-light text-indigo-dark' : 'bg-teal-light text-teal-dark'}`}>
                    {c.type === 'word' ? 'слово' : 'грамматика'}
                  </span>
                  <span className="text-xs text-txt3">{c.level} · {c.topic}</span>
                </div>
                <div className={`text-lg font-bold ${c.type === 'word' ? 'text-indigo-dark' : 'text-teal-dark'}`}>{c.text}</div>
                <div className="text-sm text-txt2">{c.translation}</div>
                {c.example && <div className="text-xs text-txt3 italic mt-1">{c.example}</div>}
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Btn variant="ghost" size="sm" onClick={() => openModal(c.type, c)}>Ред.</Btn>
                <Btn variant="ghost" size="sm" onClick={() => deleteCard(c.id)} className="text-danger">✕</Btn>
              </div>
            </div>
          ))
        }

        {/* Modal */}
        {modal.open && (
          <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
              <h3 className="font-bold text-base mb-4">
                {modal.editing ? 'Редактировать карточку' : (modal.type === 'word' ? 'Добавить слово' : 'Добавить грамматику')}
              </h3>
              <div className="space-y-3">
                <div>
                  <Label>{modal.type === 'word' ? 'Слово (корейский)' : 'Грамматика (корейский)'}</Label>
                  <Input value={fText} onChange={e => setFText(e.target.value)} placeholder={modal.type === 'word' ? '예: 학교' : '예: -고 싶다'} />
                </div>
                <div>
                  <Label>{modal.type === 'word' ? 'Перевод (русский)' : 'Значение (русский)'}</Label>
                  <Input value={fTr} onChange={e => setFTr(e.target.value)} placeholder={modal.type === 'word' ? 'Школа' : 'хочу...'} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Уровень</Label>
                    <select value={fLv} onChange={e => setFLv(e.target.value)} className="w-full px-3 py-2 border border-border2 rounded-[8px] text-sm bg-surface outline-none focus:border-indigo">
                      <option>1급</option><option>2급</option><option>3급</option><option>4급</option>
                    </select>
                  </div>
                  <div>
                    <Label>Тема</Label>
                    <Input value={fTp} onChange={e => setFTp(e.target.value)} placeholder="повседневная жизнь" />
                  </div>
                </div>
                <div>
                  <Label>Пример предложения</Label>
                  <Textarea value={fEx} onChange={e => setFEx(e.target.value)} rows={2} placeholder="저는 학교에 가요." />
                </div>
                <div>
                  <Label>Заметки</Label>
                  <Input value={fNt} onChange={e => setFNt(e.target.value)} placeholder="Необязательно" />
                </div>
              </div>
              <div className="flex gap-2 mt-5">
                <Btn onClick={saveCard}>Сохранить</Btn>
                <Btn variant="ghost" onClick={() => setModal({ open: false, type: 'word', editing: null })}>Отмена</Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
