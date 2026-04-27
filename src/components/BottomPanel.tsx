import { useState } from 'react'
import type { Node } from 'reactflow'
import type { ConversationNodeData } from '../types/flow'
import type { ValidationIssue } from '../utils/validation'
import type { SohriScenarioJson } from '../utils/sohriJson'
import type { SohriBuildResult } from '../types/sohriBridge'
import { SohriBuildPanel } from './SohriBuildPanel'

type Props = {
  scenarioName: string
  validationIssues: ValidationIssue[]
  nodes: Node<ConversationNodeData>[]
  selectedId: string | null
  sohriJsonOverride?: SohriScenarioJson
  sohriBuildResult?: SohriBuildResult | null
  sohriBuildLoading?: boolean
  sohriBuildError?: string | null
  bridgeOnline?: boolean
  onSohriBuild?: () => void
}

const TABS = ['Simulation', 'JSON Preview', 'Validation', 'Sohri Build', 'Logs'] as const
type Tab = (typeof TABS)[number]

export function BottomPanel({
  scenarioName,
  validationIssues,
  nodes,
  selectedId,
  sohriJsonOverride,
  sohriBuildResult = null,
  sohriBuildLoading = false,
  sohriBuildError = null,
  bridgeOnline = false,
  onSohriBuild,
}: Props) {
  const [tab, setTab] = useState<Tab>('JSON Preview')
  const [collapsed, setCollapsed] = useState(false)

  const sohriJson = sohriJsonOverride ?? { scenario_id: '', name: scenarioName, ko_name: '', domain: '', version: '', metadata: {} as never, domain_config: null, graph: {} }

  const issues = validationIssues
  const errors = issues.filter((i) => i.level === 'error')
  const warnings = issues.filter((i) => i.level === 'warning')

  const selectedNode = nodes.find((n) => n.id === selectedId)

  if (collapsed) {
    return (
      <div className="flex h-8 shrink-0 items-center justify-between border-t border-slate-200/80 bg-white px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 hover:text-slate-600"
          >
            ▲ Panel
          </button>
          {errors.length > 0 && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
              {errors.length} error{errors.length > 1 ? 's' : ''}
            </span>
          )}
          {warnings.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
              {warnings.length} warning{warnings.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[260px] shrink-0 flex-col border-t border-slate-200/80 bg-white">
      {/* Tab bar */}
      <div className="flex items-center border-b border-slate-100 px-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`relative px-3 py-2 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              tab === t
                ? 'text-slate-800 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-slate-800'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {t}
            {t === 'Validation' && issues.length > 0 && (
              <span
                className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                  errors.length > 0
                    ? 'bg-red-100 text-red-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {issues.length}
              </span>
            )}
            {t === 'Sohri Build' && sohriBuildResult && (
              <span
                className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                  sohriBuildResult.success
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {sohriBuildResult.success ? '✓' : '✗'}
              </span>
            )}
          </button>
        ))}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="px-2 py-1 text-[11px] text-slate-400 hover:text-slate-600"
        >
          ▼ Collapse
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-3">
        {tab === 'JSON Preview' && <JsonPreview json={sohriJson} />}
        {tab === 'Validation' && <ValidationView issues={issues} />}
        {tab === 'Simulation' && <SimulationView node={selectedNode ?? null} />}
        {tab === 'Sohri Build' && (
          <SohriBuildPanel
            result={sohriBuildResult}
            loading={sohriBuildLoading}
            error={sohriBuildError}
            bridgeOnline={bridgeOnline}
            onBuild={onSohriBuild ?? (() => {})}
          />
        )}
        {tab === 'Logs' && <LogsView />}
      </div>
    </div>
  )
}

function JsonPreview({ json }: { json: object }) {
  return (
    <pre className="h-full overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-700">
      {JSON.stringify(json, null, 2)}
    </pre>
  )
}

function ValidationView({ issues }: { issues: ValidationIssue[] }) {
  if (issues.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <p className="text-lg">✅</p>
          <p className="mt-1 text-[13px] font-medium text-slate-600">No issues found</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Your scenario graph looks valid.</p>
        </div>
      </div>
    )
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {issues.map((issue, i) => (
        <li
          key={i}
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[12px] ${
            issue.level === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <span className="shrink-0">{issue.level === 'error' ? '🔴' : '🟡'}</span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  )
}

function SimulationView({ node }: { node: Node<ConversationNodeData> | null }) {
  if (!node) {
    return (
      <div className="flex h-full items-center justify-center text-center">
        <div>
          <p className="text-lg">💬</p>
          <p className="mt-1 text-[13px] font-medium text-slate-600">Simulation Preview</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Select a node to see how it might appear in a conversation.
          </p>
        </div>
      </div>
    )
  }

  const d = node.data
  return (
    <div className="flex h-full gap-4">
      {/* Chat preview */}
      <div className="flex flex-1 flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Chat Preview</p>
        {d.response && (
          <div className="max-w-[70%] self-start rounded-xl rounded-tl-sm bg-blue-100 px-3 py-2 text-[12px] text-blue-900">
            {d.response}
          </div>
        )}
        {!d.response && (
          <p className="text-[11px] text-slate-400 italic">No response text for this node.</p>
        )}
      </div>
      {/* Slot summary */}
      <div className="w-[180px] shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Slot Summary</p>
        {d.slots && d.slots.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-1">
            {d.slots.map((s) => (
              <li key={s} className="flex items-center gap-1.5 text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                <span className="font-mono text-slate-600">{s}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[11px] text-slate-400">No slots.</p>
        )}
      </div>
    </div>
  )
}

function LogsView() {
  return (
    <div className="flex h-full items-center justify-center text-center">
      <div>
        <p className="text-lg">📋</p>
        <p className="mt-1 text-[13px] font-medium text-slate-600">Debug Logs</p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Runtime events and debug output will appear here during testing.
        </p>
      </div>
    </div>
  )
}
