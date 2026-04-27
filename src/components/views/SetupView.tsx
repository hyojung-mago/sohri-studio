import { useState } from 'react'
import type { ScenarioSetup } from '../../types/project'

type Props = {
  setup: ScenarioSetup
  prompt: string
  onUpdate: (patch: Partial<ScenarioSetup>) => void
  onRegenerate: (newPrompt: string) => void
}

const INPUT =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-slate-300 focus:ring-2 focus:ring-slate-100'

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-slate-600">{label}</span>
      {children}
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </label>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h3 className="text-[14px] font-semibold text-slate-800">{title}</h3>
      {description && <p className="mt-0.5 text-[12px] text-slate-400">{description}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </div>
  )
}

export function SetupView({ setup, prompt, onUpdate, onRegenerate }: Props) {
  const [editPrompt, setEditPrompt] = useState(prompt)
  const [showRegenerate, setShowRegenerate] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleConfirmRegenerate = () => {
    setConfirmOpen(false)
    setShowRegenerate(false)
    onRegenerate(editPrompt)
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[720px] space-y-5 px-6 py-6">
        {/* Original prompt + regenerate */}
        {prompt && (
          <div className="rounded-xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Generation Prompt
                </p>
                {!showRegenerate ? (
                  <p className="mt-1.5 text-[14px] leading-relaxed text-slate-700">
                    "{prompt}"
                  </p>
                ) : (
                  <textarea
                    className={`${INPUT} mt-2 min-h-[64px] resize-y`}
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    rows={2}
                  />
                )}
              </div>
              {!showRegenerate ? (
                <button
                  type="button"
                  onClick={() => setShowRegenerate(true)}
                  className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Edit Prompt
                </button>
              ) : (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRegenerate(false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-500 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-slate-800"
                  >
                    Regenerate Draft
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Confirm dialog */}
        {confirmOpen && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-[13px] font-medium text-amber-800">
              Regenerating will overwrite the current scenario setup, graph, and domain config. Continue?
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleConfirmRegenerate}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-amber-700"
              >
                Yes, Regenerate
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-amber-300 px-3 py-1.5 text-[12px] font-medium text-amber-700 hover:bg-amber-100"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Identity */}
        <Section title="Scenario Identity" description="Basic info about this scenario">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Scenario Name">
              <input className={INPUT} value={setup.name} onChange={(e) => onUpdate({ name: e.target.value })} placeholder="e.g. Senior Health Check" />
            </Field>
            <Field label="Korean Name (ko_name)">
              <input className={INPUT} value={setup.ko_name} onChange={(e) => onUpdate({ ko_name: e.target.value })} placeholder="한글 시나리오 이름" />
            </Field>
          </div>
          <Field label="Description">
            <textarea className={`${INPUT} min-h-[64px] resize-y`} rows={2} value={setup.description} onChange={(e) => onUpdate({ description: e.target.value })} placeholder="Describe the purpose of this scenario" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Language">
              <select className={`${INPUT} cursor-pointer`} value={setup.language} onChange={(e) => onUpdate({ language: e.target.value })}>
                <option value="ko">Korean (ko)</option>
                <option value="en">English (en)</option>
                <option value="ja">Japanese (ja)</option>
              </select>
            </Field>
            <Field label="Version">
              <input className={INPUT} value={setup.version} onChange={(e) => onUpdate({ version: e.target.value })} placeholder="1.0.0" />
            </Field>
          </div>
        </Section>

        {/* Agent config */}
        <Section title="Agent Configuration" description="Define the agent's role and behavior">
          <Field label="Agent Role" hint="What role does the agent play in this conversation?">
            <input className={INPUT} value={setup.agentRole} onChange={(e) => onUpdate({ agentRole: e.target.value })} placeholder="e.g. 건강 체크 도우미" />
          </Field>
          <Field label="Conversation Goal" hint="What should this conversation achieve?">
            <input className={INPUT} value={setup.conversationGoal} onChange={(e) => onUpdate({ conversationGoal: e.target.value })} placeholder="e.g. 어르신의 건강 상태 파악" />
          </Field>
          <Field label="Tone / Style" hint="How should the agent speak?">
            <input className={INPUT} value={setup.toneStyle} onChange={(e) => onUpdate({ toneStyle: e.target.value })} placeholder="e.g. 공손하고 따뜻한 말투" />
          </Field>
        </Section>

        {/* System prompts */}
        <Section title="System Guidance" description="Advanced prompting for the runtime">
          <Field label="System Prompt" hint="Maps to metadata.system_prompt in Sohri JSON">
            <textarea className={`${INPUT} min-h-[80px] resize-y`} rows={3} value={setup.systemGuidance} onChange={(e) => onUpdate({ systemGuidance: e.target.value })} placeholder="Instructions for the language model…" />
          </Field>
          <Field label="NLU Guidance" hint="Maps to metadata.nlu_system_prompt in Sohri JSON">
            <textarea className={`${INPUT} min-h-[80px] resize-y`} rows={3} value={setup.nluGuidance} onChange={(e) => onUpdate({ nluGuidance: e.target.value })} placeholder="NLU / intent classification guidance…" />
          </Field>
        </Section>
      </div>
    </div>
  )
}
