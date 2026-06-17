import React from 'react'
import type { Card, PlayerRole } from '@/types'
import { initials } from '@/utils'

// ─── GameCard ─────────────────────────────────────────────────────────────────
interface GameCardProps {
  card: Card
  onClick?: () => void
  selected?: boolean
  disabled?: boolean
  compact?: boolean
}
export function GameCard({ card, onClick, selected, disabled, compact }: GameCardProps) {
  const isWord = card.type === 'word'
  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={[
        'rounded-card border-2 transition-all duration-200 select-none',
        compact ? 'p-3 min-w-[110px]' : 'p-4 min-w-[130px]',
        isWord
          ? 'bg-indigo-light border-[#CECBF6]'
          : 'bg-teal-light border-[#9FE1CB]',
        selected
          ? isWord
            ? 'border-indigo shadow-[0_0_0_3px_rgba(91,82,212,.2)] -translate-y-1'
            : 'border-teal shadow-[0_0_0_3px_rgba(15,110,86,.2)] -translate-y-1'
          : '',
        !disabled && onClick
          ? 'cursor-pointer hover:-translate-y-1 hover:shadow-card-hover'
          : disabled ? 'opacity-50 cursor-not-allowed' : '',
      ].join(' ')}
    >
      <div className={`text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isWord ? 'text-indigo' : 'text-teal'}`}>
        {isWord ? 'слово' : 'грамматика'}
      </div>
      <div className={`font-bold leading-tight mb-1 ${compact ? 'text-lg' : 'text-xl'} ${isWord ? 'text-indigo-dark' : 'text-teal-dark'}`}>
        {card.text}
      </div>
      <div className="text-xs text-txt2">{card.translation}</div>
      {!compact && card.example && (
        <div className="text-[11px] text-txt3 italic mt-1.5 border-t border-border pt-1.5">{card.example}</div>
      )}
    </div>
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────
interface BadgeProps { role: PlayerRole }
export function RoleBadge({ role }: BadgeProps) {
  return role === 'teacher'
    ? <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-amber-light text-amber">👩‍🏫 Учитель</span>
    : <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-indigo-light text-indigo">🎓 Ученик</span>
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
interface AvatarProps { name: string; role: PlayerRole; size?: 'sm'|'md' }
export function Avatar({ name, role, size = 'md' }: AvatarProps) {
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'
  const cl = role === 'teacher' ? 'bg-amber-light text-amber' : 'bg-indigo-light text-indigo'
  return (
    <div className={`${sz} ${cl} rounded-full flex items-center justify-center font-bold shrink-0`}>
      {initials(name)}
    </div>
  )
}

// ─── Hint box ─────────────────────────────────────────────────────────────────
export function Hint({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-indigo-light border-l-4 border-indigo rounded-r-card px-4 py-3 text-sm text-indigo-dark font-medium">
      {children}
    </div>
  )
}

// ─── Notice ───────────────────────────────────────────────────────────────────
type NoticeVariant = 'info' | 'ok' | 'warn' | 'err'
const noticeClasses: Record<NoticeVariant, string> = {
  info: 'bg-indigo-light text-indigo-dark',
  ok:   'bg-green-light text-green',
  warn: 'bg-amber-light text-[#633806]',
  err:  'bg-danger-light text-danger',
}
export function Notice({ variant = 'info', children, className = '' }: { variant?: NoticeVariant; children: React.ReactNode; className?: string }) {
  return <div className={`rounded-card px-4 py-3 text-sm font-medium ${noticeClasses[variant]} ${className}`}>{children}</div>
}

// ─── Btn ──────────────────────────────────────────────────────────────────────
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary'|'teal'|'ghost'|'accept'|'reject'|'danger'
  size?: 'sm'|'md'|'lg'
  loading?: boolean
}
const btnBase = 'inline-flex items-center justify-center gap-1.5 font-semibold rounded-[8px] transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[.98] border-0'
const btnVariants: Record<string, string> = {
  primary: 'bg-indigo text-white hover:bg-indigo-dark px-5 py-2.5',
  teal:    'bg-teal text-white hover:bg-teal-dark px-5 py-2.5',
  ghost:   'bg-surface text-txt2 border border-border2 hover:bg-surface2 px-4 py-2',
  accept:  'bg-green text-white hover:bg-[#27500A] px-5 py-2.5',
  reject:  'bg-coral text-white hover:bg-[#993C1D] px-5 py-2.5',
  danger:  'bg-danger text-white hover:bg-[#7A1F1F] px-4 py-2',
}
const btnSizes: Record<string, string> = {
  sm: 'text-xs px-3 py-1.5',
  md: 'text-sm',
  lg: 'text-base px-7 py-3',
}
export function Btn({ variant = 'primary', size = 'md', loading, children, className = '', ...rest }: BtnProps) {
  return (
    <button
      className={`${btnBase} ${btnVariants[variant]} ${btnSizes[size]} ${className}`}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading && <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
      {children}
    </button>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="w-full px-3.5 py-2.5 border border-border2 rounded-[8px] text-sm font-['inherit'] text-txt bg-surface outline-none focus:border-indigo transition-colors"
      {...props}
    />
  )
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className="w-full px-3.5 py-2.5 border border-border2 rounded-[8px] text-sm font-['inherit'] text-txt bg-surface outline-none focus:border-indigo transition-colors resize-none"
      {...props}
    />
  )
}

// ─── Label ────────────────────────────────────────────────────────────────────
export function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-bold uppercase tracking-[0.6px] text-txt3 mb-1.5">{children}</div>
}

// ─── Card slot (in active zone) ───────────────────────────────────────────────
export function CardSlot({ card, label }: { card: Card | null; label: string }) {
  return (
    <div className="flex-1">
      <div className="text-[10px] font-bold text-txt3 uppercase tracking-widest mb-2">{label}</div>
      {card
        ? <GameCard card={card} />
        : (
          <div className="min-h-[90px] rounded-card border-2 border-dashed border-border2 bg-surface flex flex-col items-center justify-center text-txt3 text-xs text-center p-3">
            <span className="text-2xl text-border2 mb-1">＋</span>
            выберите карточку
          </div>
        )
      }
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block w-5 h-5 border-2 border-border2 border-t-indigo rounded-full animate-spin ${className}`} />
}

// ─── Connection dot ───────────────────────────────────────────────────────────
export function ConnDot({ online }: { online?: boolean }) {
  return <span className={`inline-block w-2 h-2 rounded-full ${online ? 'bg-green' : 'bg-border2'}`} />
}

// ─── Section card ─────────────────────────────────────────────────────────────
export function SCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface border border-border rounded-card p-5 shadow-card ${className}`}>
      {children}
    </div>
  )
}
