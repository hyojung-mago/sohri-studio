import type { ReactNode } from 'react'

export const INPUT =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-slate-300 focus:ring-2 focus:ring-slate-200/60'

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
      {children}
      {hint && <p className="text-[10.5px] leading-snug text-slate-400">{hint}</p>}
    </label>
  )
}

export function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mt-1">
      <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
        {title}
      </h4>
      {description && (
        <p className="mt-0.5 text-[10px] leading-snug text-slate-400/60">{description}</p>
      )}
    </div>
  )
}

export function Separator() {
  return <hr className="border-slate-100" />
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  color = 'bg-violet-500',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description?: string
  color?: string
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
      <div>
        <p className="text-[13px] font-medium text-slate-700">{label}</p>
        {description && <p className="text-[11px] text-slate-400">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? color : 'bg-slate-200'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 block h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`}
        />
      </button>
    </div>
  )
}
