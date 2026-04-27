import { useState } from 'react'
import type { DomainConfig, DomainField, DomainSection } from '../../types/project'

type Props = {
  domain: DomainConfig
  onUpdate: (domain: DomainConfig) => void
}

const INPUT =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-slate-300 focus:ring-2 focus:ring-slate-100'

const TEMPLATE_LABELS: Record<string, string> = {
  health_check: 'Healthcare — Health Check',
  dental_interview: 'Healthcare — Dental Interview',
  card_issuance: 'Finance — Card Issuance',
  general: 'General',
}

function TagInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const tags = value ? value.split(',').map((t) => t.trim()).filter(Boolean) : []
  const [draft, setDraft] = useState('')

  const add = () => {
    const t = draft.trim()
    if (!t) return
    const next = [...tags, t]
    onChange(next.join(','))
    setDraft('')
  }

  const remove = (idx: number) => {
    onChange(tags.filter((_, i) => i !== idx).join(','))
  }

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap gap-1">
        {tags.map((t, i) => (
          <span
            key={`${t}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
          >
            {t}
            <button type="button" onClick={() => remove(i)} className="text-slate-400 hover:text-red-500">
              ✕
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input
          className={`${INPUT} flex-1 !py-1.5 !text-[12px]`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={add}
          className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-200"
        >
          +
        </button>
      </div>
    </div>
  )
}

function FieldRenderer({
  field,
  onChange,
}: {
  field: DomainField
  onChange: (key: string, value: string) => void
}) {
  switch (field.type) {
    case 'text':
      return (
        <input
          className={INPUT}
          value={field.value}
          onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={field.placeholder}
        />
      )
    case 'textarea':
      return (
        <textarea
          className={`${INPUT} min-h-[64px] resize-y`}
          rows={3}
          value={field.value}
          onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={field.placeholder}
        />
      )
    case 'select':
      return (
        <select
          className={`${INPUT} cursor-pointer`}
          value={field.value}
          onChange={(e) => onChange(field.key, e.target.value)}
        >
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )
    case 'tags':
      return <TagInput value={field.value} onChange={(v) => onChange(field.key, v)} placeholder={field.placeholder} />
    default:
      return null
  }
}

function SectionCard({
  section,
  onFieldChange,
}: {
  section: DomainSection
  onFieldChange: (sectionKey: string, fieldKey: string, value: string) => void
}) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h3 className="text-[14px] font-semibold text-slate-800">{section.title}</h3>
      {section.description && (
        <p className="mt-0.5 text-[12px] text-slate-400">{section.description}</p>
      )}
      <div className="mt-4 flex flex-col gap-4">
        {section.fields.map((field) => (
          <label key={field.key} className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-slate-600">{field.label}</span>
            <FieldRenderer
              field={field}
              onChange={(fKey, val) => onFieldChange(section.key, fKey, val)}
            />
          </label>
        ))}
      </div>
    </div>
  )
}

export function DomainView({ domain, onUpdate }: Props) {
  const handleFieldChange = (sectionKey: string, fieldKey: string, value: string) => {
    const updated: DomainConfig = {
      ...domain,
      sections: domain.sections.map((s) =>
        s.key === sectionKey
          ? {
              ...s,
              fields: s.fields.map((f) =>
                f.key === fieldKey ? { ...f, value } : f,
              ),
            }
          : s,
      ),
    }
    onUpdate(updated)
  }

  if (domain.sections.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="max-w-[400px] text-center">
          <p className="text-[40px]">🔧</p>
          <p className="mt-3 text-[15px] font-semibold text-slate-700">No Domain Config</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
            This scenario doesn't have domain-specific configuration yet.
            Regenerate from a more specific prompt, or add Action nodes in the Graph view
            to enable domain capabilities.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[720px] space-y-5 px-6 py-6">
        {/* Template badge */}
        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-teal-200/70 bg-teal-50 px-3 py-1 text-[12px] font-semibold text-teal-700">
            {TEMPLATE_LABELS[domain.template] ?? domain.template}
          </span>
          <span className="text-[12px] text-slate-400">
            {domain.sections.length} section{domain.sections.length !== 1 ? 's' : ''}
          </span>
        </div>

        {domain.sections.map((section) => (
          <SectionCard
            key={section.key}
            section={section}
            onFieldChange={handleFieldChange}
          />
        ))}
      </div>
    </div>
  )
}
