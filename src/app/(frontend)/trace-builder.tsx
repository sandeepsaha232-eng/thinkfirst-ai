import { useRef, useState } from 'react'
import { ListPlus, Plus, Trash2 } from 'lucide-react'

const columns = [
  { key: 'low', title: 'Low' },
  { key: 'high', title: 'High' },
  { key: 'mid', title: 'Mid index' },
  { key: 'value', title: 'Value at mid' },
  { key: 'decision', title: 'Comparison decision' },
  { key: 'update', title: 'Updated boundaries' },
] as const

type Column = typeof columns[number]['key']
type Row = Record<Column, string> & { id: number }
const empty = (id: number): Row => ({ id, low: '', high: '', mid: '', value: '', decision: '', update: '' })
const inputStyle = 'w-full min-w-0 rounded-lg border border-white/15 bg-[#090c17] px-2.5 py-2 text-sm text-[#f1f4fa] transition focus:border-[#f4a46f] focus:outline-none disabled:opacity-50'
const smallButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-medium text-[#e1e7f2] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'

export default function TraceBuilder({ disabled, onInsert }: {
  disabled: boolean
  onInsert: (trace: string) => boolean
}) {
  const [rows, setRows] = useState<Row[]>(() => [empty(0)])
  const [index, setIndex] = useState('')
  const [inspected, setInspected] = useState('')
  const [notice, setNotice] = useState('')
  const nextId = useRef(1)
  const used = rows.some(row => columns.some(({ key }) => row[key].trim())) || index.trim() || inspected.trim()

  function update(id: number, field: Column, value: string) {
    setNotice('')
    setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row))
  }

  function insert() {
    const lines = rows.map(row => columns
      .filter(({ key }) => row[key].trim())
      .map(({ key, title }) => `${key === 'value' ? 'Value' : title} = ${row[key].trim()}`)
      .join(', '))
      .filter(Boolean)
      .map((line, position) => `Iteration ${position + 1}: ${line}.`)
    if (index.trim()) lines.push(`Final index: ${index.trim()}.`)
    if (inspected.trim()) lines.push(`${inspected.trim()} middle elements inspected.`)
    setNotice(onInsert(lines.join('\n'))
      ? 'Trace added to your answer draft.'
      : 'The draft can hold up to 2,000 characters. Shorten it before adding this trace.')
  }

  return <details className="mb-4 rounded-xl border border-[#8ebcff]/20 bg-[#151e34]/70">
    <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-[#b6d4ff]">Reasoning Canvas</summary>
    <fieldset className="space-y-3 border-t border-white/10 p-3 sm:p-4" disabled={disabled} onKeyDown={event => {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
    }}>
      <legend className="sr-only">Binary search trace worksheet</legend>
      {rows.map((row, position) => <div key={row.id} className="grid grid-cols-2 gap-2 rounded-lg bg-[#0a101f]/70 p-3 xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.7fr)_minmax(0,1.7fr)_auto]">
        {columns.map(({ key, title }) => <label className={(key === 'decision' || key === 'update') ? 'col-span-2 text-xs text-[#bfcae2] xl:col-span-1' : 'text-xs text-[#bfcae2]'} key={key}>
          <span className="sr-only">Iteration {position + 1}, </span>{title}
          <input className={`${inputStyle} mt-1`} inputMode={(key === 'decision' || key === 'update') ? 'text' : 'numeric'} maxLength={(key === 'decision' || key === 'update') ? 90 : 3} value={row[key]} onChange={event => update(row.id, key, event.target.value)} />
        </label>)}
        {rows.length > 1 && <button aria-label={`Remove iteration ${position + 1}`} className={`${smallButton} self-end px-2`} type="button" onClick={() => { setNotice(''); setRows(current => current.filter(item => item.id !== row.id)) }}><Trash2 size={15} aria-hidden="true" /></button>}
      </div>)}
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-[#bfcae2]">Final index<input className={`${inputStyle} mt-1`} inputMode="numeric" value={index} maxLength={3} onChange={event => { setNotice(''); setIndex(event.target.value) }} /></label>
        <label className="text-xs text-[#bfcae2]">Elements inspected<input className={`${inputStyle} mt-1`} inputMode="numeric" value={inspected} maxLength={3} onChange={event => { setNotice(''); setInspected(event.target.value) }} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={smallButton} disabled={rows.length >= 9} onClick={() => { const row = empty(nextId.current++); setNotice(''); setRows(current => [...current, row]) }}><Plus size={15} aria-hidden="true" /> Add iteration</button>
        <button type="button" className={smallButton} disabled={!used} onClick={insert}><ListPlus size={15} aria-hidden="true" /> Add trace to answer</button>
      </div>
      {notice && <p className="text-xs text-[#ccd7ee]" role="status">{notice}</p>}
    </fieldset>
  </details>
}
