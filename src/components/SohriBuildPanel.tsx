import type { SohriBuildResult } from '../types/sohriBridge'

type Props = {
  result: SohriBuildResult | null
  loading: boolean
  error: string | null
  bridgeOnline: boolean
  onBuild: () => void
}

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-red-200 bg-red-50 text-red-700'
      }`}
    >
      {ok ? '✅' : '❌'} {label}
    </span>
  )
}

function IssueList({ items, level }: { items: string[]; level: 'error' | 'warning' }) {
  if (items.length === 0) return null
  return (
    <ul className="flex flex-col gap-1">
      {items.map((msg, i) => (
        <li
          key={i}
          className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] ${
            level === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <span className="shrink-0">{level === 'error' ? '🔴' : '🟡'}</span>
          <span>{msg}</span>
        </li>
      ))}
    </ul>
  )
}

function StageGroups({ groups }: { groups: Record<string, string[]> }) {
  const entries = Object.entries(groups).filter(([, nodes]) => nodes.length > 0)
  if (entries.length === 0) return <p className="text-[11px] text-slate-400">No stage data.</p>

  const COLORS: Record<string, string> = {
    greetings: 'bg-emerald-100 text-emerald-800',
    slot_filling: 'bg-violet-100 text-violet-800',
    confirmation: 'bg-blue-100 text-blue-800',
    completion: 'bg-rose-100 text-rose-800',
    goodbye: 'bg-slate-200 text-slate-700',
    general_chat: 'bg-slate-100 text-slate-600',
  }

  return (
    <div className="flex flex-wrap gap-3">
      {entries.map(([stage, nodes]) => (
        <div key={stage} className="flex flex-col gap-1">
          <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${COLORS[stage] ?? 'bg-slate-100 text-slate-600'}`}>
            {stage} ({nodes.length})
          </span>
          <div className="flex flex-wrap gap-1">
            {nodes.map((n) => (
              <span key={n} className="rounded bg-white px-1.5 py-0.5 text-[10px] font-mono text-slate-600 shadow-sm">
                {n}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SohriBuildPanel({ result, loading, error, bridgeOnline, onBuild }: Props) {
  return (
    <div className="flex h-full flex-col gap-3 overflow-auto">
      {/* Top bar */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBuild}
          disabled={loading || !bridgeOnline}
          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Building…
            </span>
          ) : (
            'Build with Sohri'
          )}
        </button>

        {!bridgeOnline && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
            Bridge offline — run: python -m sohri_bridge.server
          </span>
        )}

        {result && (
          <div className="flex items-center gap-2">
            <Badge ok={result.success} label={result.success ? 'Build OK' : 'Build Failed'} />
            {result.cycle_detection && (
              <Badge ok={result.cycle_detection.is_dag} label={result.cycle_detection.is_dag ? 'DAG' : 'Has Cycles'} />
            )}
            {result.graph_export && (
              <span className="text-[11px] text-slate-400">
                {result.graph_export.graph_stats.nodes} nodes, {result.graph_export.graph_stats.edges} edges
              </span>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-3">
          {/* Validation */}
          {result.validation && (
            <div>
              <IssueList items={result.validation.errors} level="error" />
              <IssueList items={result.validation.warnings} level="warning" />
              {result.validation.errors.length === 0 && result.validation.warnings.length === 0 && (
                <p className="text-[11px] text-emerald-600">No validation issues from Sohri.</p>
              )}
            </div>
          )}

          {/* Stage classification */}
          {result.stage_classification && (
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Sohri Stage Classification
              </p>
              <StageGroups groups={result.stage_classification} />
            </div>
          )}

          {/* Metadata */}
          {result.metadata && Object.keys(result.metadata).length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Parsed Metadata
              </p>
              <pre className="rounded-lg bg-slate-50 p-2 font-mono text-[10px] text-slate-600">
                {JSON.stringify(result.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {!result && !error && !loading && (
        <div className="flex flex-1 items-center justify-center text-center">
          <div>
            <p className="text-[14px]">🔧</p>
            <p className="mt-1 text-[12px] font-medium text-slate-600">Sohri Build</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Click "Build with Sohri" to validate your scenario using the real Sohri graph-builder.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
