import { useId } from 'react'

export type NovaState = 'welcome' | 'listening' | 'mic-listening' | 'permission-requested' | 'learner-speaking' | 'transcribing' | 'transcript-ready' | 'audio-stopped' | 'speaking' | 'evaluating' | 'hint' | 'clarifying' | 'encouraging' | 'celebrating' | 'solution' | 'complete' | 'offline'

export function OrbitMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
    <g className="tf-orbit-mark" fill="none" strokeWidth="1.4">
      <ellipse cx="22" cy="22" rx="11" ry="19" transform="rotate(40 22 22)" stroke="currentColor"/>
      <ellipse cx="22" cy="22" rx="11" ry="19" transform="rotate(-40 22 22)" stroke="currentColor" opacity=".6"/>
      <path d="M22 22l-8-9m8 9 9-6m-9 6-4 10m4-10 11 7" stroke="#ffb077"/>
      <g fill="#ffb077" stroke="none"><circle cx="22" cy="22" r="4"/><circle cx="14" cy="13" r="1.8"/><circle cx="31" cy="16" r="1.8"/><circle cx="18" cy="32" r="1.8"/><circle cx="33" cy="29" r="1.8"/></g>
    </g>
  </svg>
}

export default function Nova({ state = 'welcome', className = '', amplitude = 0 }: { state?: NovaState; className?: string; amplitude?: number }) {
  const uid = useId()
  const shell = uid + '-metal'
  const screen = uid + '-screen'
  const eye = uid + '-eye'
  const core = uid + '-core'
  const level = Math.max(0, Math.min(1, amplitude))
  const microphoneGlow = state === 'learner-speaking' && level > 0
    ? `drop-shadow(0 0 ${Math.round(level * 24)}px #6ddeff)` : undefined
  const microphoneScale = state === 'learner-speaking' ? 1 + level * .035 : 1
  return <svg className={`tf-nova ${className}`} data-state={state} data-amplitude={level.toFixed(2)} style={{ filter: microphoneGlow, transform: `scale(${microphoneScale})`, transformOrigin: 'center', transition: 'transform 75ms linear, filter 75ms linear' }} viewBox="0 0 420 370" aria-hidden="true">
    <defs>
      <linearGradient id={shell} x2=".8" y2="1"><stop stopColor="#ebf5ff"/><stop offset=".35" stopColor="#93b4db"/><stop offset=".69" stopColor="#3d6087"/><stop offset="1" stopColor="#182d4c"/></linearGradient>
      <linearGradient id={screen} x2="0" y2="1"><stop stopColor="#172b46"/><stop offset=".38" stopColor="#08172a"/><stop offset="1" stopColor="#030a17"/></linearGradient>
      <linearGradient id={eye} x2="0" y2="1"><stop stopColor="#edfdff"/><stop offset="1" stopColor="#63bdff"/></linearGradient>
      <radialGradient id={core}><stop stopColor="#fff3c8"/><stop offset=".55" stopColor="#ffc07a"/><stop offset="1" stopColor="#fb7542"/></radialGradient>
    </defs>
    <g className="tf-nova-rings" fill="none"><ellipse cx="210" cy="191" rx="184" ry="63" transform="rotate(-25 210 191)" stroke="#68aaff" opacity=".48"/><ellipse cx="210" cy="191" rx="173" ry="86" transform="rotate(25 210 191)" stroke="#68aaff" opacity=".23"/><circle cx="66" cy="244" r="4" fill="#ffc185"/><circle cx="321" cy="91" r="5" fill="#74c8ff"/><circle cx="355" cy="217" r="2" fill="#cfeaff"/></g>
    <g className="tf-nova-body">
      <path d="M164 226 Q211 213 257 225 Q253 294 212 314 Q168 298 164 226Z" fill={`url(#${shell})`} stroke="#a4cfff" strokeWidth="2"/>
      <path d="M172 248 Q210 264 249 248 Q239 287 211 301 Q186 286 172 248Z" fill="#183657" opacity=".7"/>
      <circle cx="211" cy="265" r="17" fill="#1c2035" stroke="#ffc08b"/>
      <circle className="tf-nova-core" cx="211" cy="265" r="10" fill={`url(#${core})`}/>
      <path d="M145 163h-23l-15 24 15 25h25m129-49h23l15 24-15 25h-25" fill="#4b729d" stroke="#8fc5ff" strokeWidth="2"/>
      <path d="M207 105v-27l13-10" fill="none" stroke="#b0dfff" strokeWidth="3"/><circle cx="220" cy="68" r="5" fill="#ffaf75"/>
      <rect x="132" y="110" width="158" height="132" rx="55" fill={`url(#${shell})`} stroke="#a8d2ff" strokeWidth="2"/>
      <rect x="144" y="128" width="134" height="99" rx="39" fill={`url(#${screen})`} stroke="#82a6cf"/>
      <path d="M166 153q43-30 94 0" fill="none" stroke="#9ce1ff" opacity=".16" strokeWidth="3"/>
      <g className="tf-nova-eyes" fill={`url(#${eye})`}><rect x="174" y="164" width="23" height="25" rx="10"/><rect x="225" y="164" width="23" height="25" rx="10"/></g>
      <path d="M203 201q8 6 16 0" fill="none" stroke="#8cd1ff" strokeWidth="2" strokeLinecap="round"/>
    </g>
  </svg>
}
