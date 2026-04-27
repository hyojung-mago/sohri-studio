import { useCallback, useState } from 'react'
import type { Node } from 'reactflow'
import {
  ACTION_LABELS,
  ACTION_TYPES,
  type ActionType,
  type ConversationNodeData,
  type ConversationNodeType,
  isConversationType,
} from '../../types/flow'
import { Field, INPUT, SectionHeader, Separator, Toggle } from './shared'

// ---------------------------------------------------------------------------
// Sub-editors
// ---------------------------------------------------------------------------

function TagArrayEditor({
  values, onChange, placeholder, colorClass = 'bg-slate-100 text-slate-700',
}: {
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  colorClass?: string
}) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const s = draft.trim()
    if (!s || values.includes(s)) return
    onChange([...values, s])
    setDraft('')
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-1">
        {values.map((s) => (
          <span key={s} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${colorClass}`}>
            {s}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== s))} className="opacity-50 hover:text-red-500 hover:opacity-100">✕</button>
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input
          className={`${INPUT} flex-1 !py-1 !text-[11px] font-mono`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder ?? 'Add…'}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button type="button" onClick={add} className="shrink-0 rounded bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200">+</button>
      </div>
    </div>
  )
}

function KeyValueEditor({ pairs, onChange }: { pairs: Record<string, string>; onChange: (next: Record<string, string>) => void }) {
  const [draftKey, setDraftKey] = useState('')
  const [draftVal, setDraftVal] = useState('')
  const add = () => {
    if (!draftKey.trim()) return
    onChange({ ...pairs, [draftKey.trim()]: draftVal })
    setDraftKey(''); setDraftVal('')
  }
  return (
    <div className="flex flex-col gap-2">
      {Object.entries(pairs).map(([k, v]) => (
        <div key={k} className="flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600">{k}</span>
          <span className="text-[11px] text-slate-300">=</span>
          <input className={`${INPUT} flex-1 !py-1 !text-[11px]`} value={v} onChange={(e) => onChange({ ...pairs, [k]: e.target.value })} />
          <button type="button" onClick={() => { const n = { ...pairs }; delete n[k]; onChange(n) }} className="shrink-0 text-[11px] text-slate-400 hover:text-red-500">✕</button>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <input className={`${INPUT} flex-1 !py-1 !text-[11px]`} placeholder="key" value={draftKey} onChange={(e) => setDraftKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input className={`${INPUT} flex-1 !py-1 !text-[11px]`} placeholder="value" value={draftVal} onChange={(e) => setDraftVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" onClick={add} className="shrink-0 rounded bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200">+</button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main inspector
// ---------------------------------------------------------------------------

type Props = {
  node: Node<ConversationNodeData>
  onUpdate: (id: string, patch: Partial<ConversationNodeData>) => void
}

export function NodeConfigTab({ node, onUpdate }: Props) {
  const { id, data } = node
  const type: ConversationNodeType = isConversationType(node.type) ? node.type : 'dialogue'
  const u = useCallback((patch: Partial<ConversationNodeData>) => onUpdate(id, patch), [id, onUpdate])

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">

      {/* Identity */}
      <SectionHeader title="Identity" />
      <Field label="Name">
        <input className={INPUT} value={data.label} onChange={(e) => u({ label: e.target.value })} placeholder="Node name" />
      </Field>
      <Field label="Korean Name">
        <input className={INPUT} value={data.ko_name ?? ''} onChange={(e) => u({ ko_name: e.target.value })} placeholder="한글 이름" />
      </Field>
      <Field label="Description">
        <textarea className={`${INPUT} min-h-[56px] resize-y`} rows={2} value={data.description ?? ''} onChange={(e) => u({ description: e.target.value })} placeholder="What this node does…" />
      </Field>

      <Separator />

      {/* ── Dialogue ── */}
      {type === 'dialogue' && (
        <>
          <SectionHeader title="Response" />
          <Field label="Bot response (default)">
            <textarea
              className={`${INPUT} min-h-[80px] resize-y`}
              rows={3}
              value={data.response ?? ''}
              onChange={(e) => u({ response: e.target.value })}
              placeholder="What the bot says at this node…"
            />
          </Field>

          <Separator />
          <SectionHeader title="Slots" description="Information this node collects from the user" />
          <TagArrayEditor
            values={data.slots ?? []}
            onChange={(v) => u({ slots: v })}
            placeholder="Add slot name…"
            colorClass="bg-violet-100 text-violet-700"
          />

          <Separator />
          <SectionHeader title="Conditions" description="Routing conditions for next node selection" />
          <TagArrayEditor
            values={data.conditions ?? []}
            onChange={(v) => u({ conditions: v })}
            placeholder="Add condition key…"
            colorClass="bg-amber-100 text-amber-700"
          />

          <Separator />
          <SectionHeader title="Callbacks" description="Sohri side-effect actions (e.g. log_session_start)" />
          <TagArrayEditor
            values={data.callbacks ?? []}
            onChange={(v) => u({ callbacks: v })}
            placeholder="Add callback…"
            colorClass="bg-slate-100 text-slate-600"
          />

          <Separator />
          <SectionHeader title="Sohri Params" />
          <Field label="max_turns">
            <input
              type="number" min={0}
              className={`${INPUT} font-mono text-[12px]`}
              value={data.max_turns ?? ''}
              onChange={(e) => u({ max_turns: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="e.g. 3"
            />
          </Field>
          <Toggle
            checked={(data.slots?.length ?? 0) > 0}
            onChange={(v) => u({ slots: v ? [''] : [] })}
            label="Requires slot filling"
            description="Node waits until all slots are filled"
          />
        </>
      )}

      {/* ── Branch ── */}
      {type === 'branch' && (
        <>
          <SectionHeader title="Branch Config" />
          <Field label="Expression">
            <input
              className={`${INPUT} font-mono text-[12px]`}
              value={data.branchExpr ?? ''}
              onChange={(e) => u({ branchExpr: e.target.value })}
              placeholder='slot.symptoms.severity >= "high"'
            />
          </Field>
          <SectionHeader title="Condition Keys" description="Named conditions for outgoing edges" />
          <TagArrayEditor
            values={data.conditions ?? []}
            onChange={(v) => u({ conditions: v })}
            placeholder="Add condition key…"
            colorClass="bg-amber-100 text-amber-700"
          />
        </>
      )}

      {/* ── Action ── */}
      {type === 'action' && (
        <>
          <SectionHeader title="Action Config" />
          <Field label="Action Type">
            <select className={`${INPUT} cursor-pointer`} value={data.actionType ?? ''} onChange={(e) => u({ actionType: e.target.value as ActionType })}>
              {ACTION_TYPES.map((at) => (
                <option key={at} value={at}>{ACTION_LABELS[at]}</option>
              ))}
            </select>
          </Field>
          <Field label="Config">
            <KeyValueEditor pairs={data.capabilityConfig ?? {}} onChange={(next) => u({ capabilityConfig: next })} />
          </Field>
        </>
      )}

      {/* ── Slots ── */}
      {type === 'slots' && (
        <>
          <SectionHeader title="Required Slots" description="Slots the parent dialogue node must collect" />
          <TagArrayEditor
            values={data.slots ?? []}
            onChange={(v) => u({ slots: v })}
            placeholder="Add slot name…"
            colorClass="bg-violet-100 text-violet-700"
          />
          <Separator />
          <SectionHeader title="Turn Limit" />
          <Field label="max_turns">
            <input
              type="number"
              min={0}
              className={`${INPUT} font-mono text-[12px]`}
              value={data.max_turns ?? ''}
              onChange={(e) => u({ max_turns: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="e.g. 3"
            />
          </Field>
          <p className="text-[10.5px] leading-relaxed text-slate-400">
            Connect this node to a Dialogue or Branch node via its right-side handle (violet dot).
          </p>
        </>
      )}

      {/* ── Params ── */}
      {type === 'params' && (
        <>
          <SectionHeader title="Custom Parameters" description="Extra params passed to the Sohri runtime" />
          <KeyValueEditor pairs={data.params ?? {}} onChange={(next) => u({ params: next })} />
          <p className="text-[10.5px] leading-relaxed text-slate-400">
            Connect this node to a Dialogue or Branch node via its right-side handle (violet dot).
          </p>
        </>
      )}

      {/* ── Start / End ── */}
      {(type === 'start' || type === 'end') && (
        <p className="text-[11px] leading-relaxed text-slate-400">
          {type === 'start'
            ? 'Scenario entry point. Connect to the first dialogue node.'
            : 'Terminates the scenario. Sohri runtime ends the session here.'}
        </p>
      )}

      {/* Custom Params (non-capability nodes) */}
      {type !== 'start' && type !== 'end' && type !== 'slots' && type !== 'params' && (
        <>
          <Separator />
          <SectionHeader title="Custom Params" />
          <KeyValueEditor pairs={data.params ?? {}} onChange={(next) => u({ params: next })} />
        </>
      )}
    </div>
  )
}
