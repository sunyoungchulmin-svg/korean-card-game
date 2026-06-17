import { useNavigate } from 'react-router-dom'
import { Btn } from '@/components/ui'

export default function StartPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-bg py-6 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Hero */}
        <div className="text-center py-10">
          <div className="text-5xl font-extrabold text-indigo tracking-[-2px] mb-1">단어 게임</div>
          <div className="text-lg text-txt2 mb-7">Онлайн-карточная игра для уроков корейского языка</div>
          <div className="flex gap-3 justify-center flex-wrap">
            <Btn size="lg" onClick={() => navigate('/create')}>✦ Создать игру</Btn>
            <Btn size="lg" variant="ghost" onClick={() => navigate('/join')}>Войти по коду</Btn>
          </div>
        </div>

        {/* Rules */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
          {[
            { icon: '🃏', title: 'Одна колода', desc: 'Слова и грамматика вместе. У каждого по 5 карт.' },
            { icon: '🔗', title: 'Составить пару', desc: 'Один играет слово, другой — грамматику и пишет предложение.' },
            { icon: '👩‍🏫', title: 'Учитель проверяет', desc: 'Принимает или отклоняет с комментарием.' },
            { icon: '⭐', title: 'Очки', desc: '+2 сразу, +1 после исправления. Онлайн-синхронизация.' },
          ].map(r => (
            <div key={r.title} className="bg-surface border border-border rounded-card p-4 shadow-card">
              <div className="text-2xl mb-2">{r.icon}</div>
              <div className="font-semibold text-sm mb-1">{r.title}</div>
              <div className="text-xs text-txt2">{r.desc}</div>
            </div>
          ))}
        </div>

        {/* How to play */}
        <div className="bg-surface border border-border rounded-card p-5 shadow-card mt-6">
          <h2 className="font-semibold text-base mb-3">Как играть</h2>
          <ol className="space-y-1.5 text-sm text-txt2 list-decimal list-inside">
            <li>Учитель нажимает «Создать игру» и получает код комнаты.</li>
            <li>Учитель отправляет код ученику.</li>
            <li>Ученик нажимает «Войти по коду», вводит код и имя.</li>
            <li>Учитель нажимает «Начать игру» в лобби.</li>
            <li>Ученик выбирает карточку-слово → учитель добавляет грамматику.</li>
            <li>Ученик пишет предложение на корейском.</li>
            <li>Учитель проверяет и ставит оценку.</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
