'use client'

import { Pause, Play, Volume2 } from 'lucide-react'
import type { Locale } from '@/lib/tutor/tutor-copy'
import { OrbitMark } from './nova'

export const novaGreetings: Record<Locale, string> = {
  en: 'Welcome, curious mind. Tell me what you’re thinking, and we’ll reason it through together.',
  hi: 'स्वागत है। आप जैसा सोच रहे हैं, वैसा बताइए—हम मिलकर हर कदम समझेंगे।',
  bn: 'স্বাগতম। আপনি কী ভাবছেন বলুন—আমরা একসঙ্গে প্রতিটি ধাপ বুঝে নেব।',
  hinglish: 'Welcome! Apna thought process batao—we’ll har step ko saath mein samjhenge.',
}

export default function NovaGreeting({
  locale = 'hinglish',
  className = '',
  speechSupported = false,
  speaking = false,
  paused = false,
  notice = '',
  onSpeak,
}: {
  locale?: Locale
  className?: string
  speechSupported?: boolean
  speaking?: boolean
  paused?: boolean
  notice?: string
  onSpeak?: () => void
}) {
  const greeting = novaGreetings[locale]
  const voiceLabel = !speaking ? 'Hear welcome' : paused ? 'Resume welcome' : 'Pause welcome'

  return <div className={`tf-nova-greeting rounded-2xl border border-white/12 bg-white/[0.045] px-4 py-3 shadow-[0_14px_38px_#0005] ${className}`}>
    <div className="flex items-start gap-3">
      <OrbitMark className="mt-0.5 size-7 shrink-0 text-[#A1A1AA]" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#A1A1AA]">NOVA · your thinking partner</p>
        <p lang={locale === 'hi' ? 'hi' : locale === 'bn' ? 'bn' : 'en'} className="mt-1 text-sm leading-relaxed text-[#F5F5F7]">{greeting}</p>
      </div>
    </div>
    {speechSupported && <button type="button" aria-label={voiceLabel} aria-pressed={speaking && !paused} onClick={onSpeak} className="mt-3 ml-10 inline-flex min-h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-semibold text-[#F5F5F7] transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none">
      {speaking ? paused ? <Play size={14} aria-hidden="true"/> : <Pause size={14} aria-hidden="true"/> : <Volume2 size={14} aria-hidden="true"/>}
      {voiceLabel}
    </button>}
    {notice && <p role="status" className="mt-2 ml-10 text-xs text-[#A1A1AA]">{notice}</p>}
  </div>
}
