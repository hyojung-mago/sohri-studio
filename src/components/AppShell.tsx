import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Edge, Node } from 'reactflow'
import type { ConversationNodeData } from '../types/flow'
import type { DomainConfig, ScenarioSetup, SohriProject } from '../types/project'
import { buildSohriJson } from '../utils/sohriJson'
import { validateGraph } from '../utils/validation'
import { generateDraft } from '../utils/mockGenerator'
import { buildWithSohri, checkBridgeHealth, saveScenarioToBridge } from '../utils/sohriBridgeClient'
import type { SohriBuildResult } from '../types/sohriBridge'

import { SetupView } from './views/SetupView'
import { GraphView } from './views/GraphView'
import { DomainView } from './views/DomainView'
import { JsonPreviewView } from './views/JsonPreviewView'

type Props = {
  project: SohriProject
  onProjectChange: (project: SohriProject) => void
  onExit: () => void
}

const TABS = ['Setup', 'Graph', 'Domain', 'JSON'] as const
type Tab = (typeof TABS)[number]

export function AppShell({ project, onProjectChange, onExit }: Props) {
  const [tab, setTab] = useState<Tab>('Graph')
  const [hint, setHint] = useState<string | null>(null)

  // Lifted graph state — GraphView reports changes through this
  const [liveNodes, setLiveNodes] = useState<Node<ConversationNodeData>[]>(project.graph.nodes)
  const [liveEdges, setLiveEdges] = useState<Edge[]>(project.graph.edges)

  // Sohri bridge integration state
  const [bridgeOnline, setBridgeOnline] = useState(false)
  const [sohriBuildResult, setSohriBuildResult] = useState<SohriBuildResult | null>(null)
  const [sohriBuildLoading, setSohriBuildLoading] = useState(false)
  const [sohriBuildError, setSohriBuildError] = useState<string | null>(null)

  useEffect(() => {
    checkBridgeHealth().then(setBridgeOnline)
    const interval = setInterval(() => {
      checkBridgeHealth().then(setBridgeOnline)
    }, 15_000)
    return () => clearInterval(interval)
  }, [])

  const handleGraphChange = useCallback(
    (nodes: Node<ConversationNodeData>[], edges: Edge[]) => {
      setLiveNodes(nodes)
      setLiveEdges(edges)
    },
    [],
  )

  const updateSetup = useCallback(
    (patch: Partial<ScenarioSetup>) => {
      onProjectChange({ ...project, setup: { ...project.setup, ...patch } })
    },
    [project, onProjectChange],
  )

  const updateDomain = useCallback(
    (domain: DomainConfig) => {
      onProjectChange({ ...project, domain })
    },
    [project, onProjectChange],
  )

  const handleRegenerate = useCallback(
    (newPrompt: string) => {
      const draft = generateDraft(newPrompt)
      onProjectChange(draft)
      setLiveNodes(draft.graph.nodes)
      setLiveEdges(draft.graph.edges)
      setTab('Graph')
    },
    [onProjectChange],
  )

  const validationIssues = useMemo(
    () => validateGraph(liveNodes, liveEdges),
    [liveNodes, liveEdges],
  )

  const sohriJson = useMemo(
    () => buildSohriJson(project.setup, liveNodes, liveEdges, project.domain),
    [project.setup, project.domain, liveNodes, liveEdges],
  )

  const handleSohriBuild = useCallback(async () => {
    setSohriBuildLoading(true)
    setSohriBuildError(null)
    try {
      const result = await buildWithSohri(sohriJson)
      setSohriBuildResult(result)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      setSohriBuildError(msg)
    } finally {
      setSohriBuildLoading(false)
    }
  }, [sohriJson])

  const flash = useCallback((msg: string) => {
    setHint(msg)
    setTimeout(() => setHint(null), 3000)
  }, [])

  const handleSave = useCallback(async () => {
    if (!bridgeOnline) {
      flash('Bridge offline — cannot save')
      return
    }
    try {
      const { id } = await saveScenarioToBridge(sohriJson)
      flash(`저장 완료: ${id}`)
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Save failed')
    }
  }, [sohriJson, bridgeOnline, flash])

  const handleTest = useCallback(() => {
    console.log('Test:', sohriJson)
    flash('Test simulation started')
  }, [sohriJson, flash])

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50 text-slate-900">
      {/* Top bar */}
      <header className="flex h-[54px] shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-5">
        {/* Left */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex items-center gap-2 border-r border-slate-200/80 pr-3">
            <button
              type="button"
              onClick={onExit}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-gradient-to-br from-slate-800 to-slate-900 text-[11px] font-bold text-white shadow-sm transition hover:from-slate-700 hover:to-slate-800"
              title="시작 화면으로"
            >
              S
            </button>
            <span className="hidden text-[13px] font-semibold tracking-tight text-slate-700 lg:inline">
              Sohri Studio
            </span>
          </div>

          <span className="max-w-[200px] truncate text-[14px] font-medium text-slate-800">
            {project.setup.name || 'Untitled'}
          </span>

          {project.setup.ko_name && (
            <span className="hidden text-[12px] text-slate-400 sm:inline">
              ({project.setup.ko_name})
            </span>
          )}

          {project.domain.template !== 'general' && (
            <span className="hidden shrink-0 rounded-md border border-teal-200/70 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-700 sm:inline-block">
              {project.domain.template.replace('_', ' ')}
            </span>
          )}

          {validationIssues.length > 0 && (
            <span className="hidden shrink-0 rounded-md border border-red-200/70 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 sm:inline-block">
              {validationIssues.length} issue{validationIssues.length > 1 ? 's' : ''}
            </span>
          )}

          {hint && (
            <span className="hidden truncate text-[12px] text-slate-400 sm:inline">{hint}</span>
          )}
        </div>

        {/* Center: main tabs */}
        <nav className="flex items-center">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                tab === t
                  ? 'text-slate-900'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {t}
              {tab === t && (
                <span className="mt-0.5 block h-[2px] rounded-full bg-slate-900" />
              )}
            </button>
          ))}
        </nav>

        {/* Right */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Bridge status indicator */}
          <span
            className={`hidden h-2 w-2 rounded-full sm:inline-block ${bridgeOnline ? 'bg-emerald-500' : 'bg-slate-300'}`}
            title={bridgeOnline ? 'Sohri Bridge online' : 'Sohri Bridge offline'}
          />
          <button
            type="button"
            onClick={handleSohriBuild}
            disabled={sohriBuildLoading || !bridgeOnline}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[12px] font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {sohriBuildLoading ? 'Building…' : 'Build with Sohri'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={handleTest}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            Test
          </button>
        </div>
      </header>

      {/* View content */}
      <div className="flex min-h-0 flex-1 flex-col">
        {tab === 'Setup' && (
          <SetupView
            setup={project.setup}
            prompt={project.prompt}
            onUpdate={updateSetup}
            onRegenerate={handleRegenerate}
          />
        )}

        {tab === 'Graph' && (
          <GraphView
            key={project.prompt + project.graph.nodes.length}
            initialNodes={project.graph.nodes}
            initialEdges={project.graph.edges}
            setup={project.setup}
            sohriJson={sohriJson}
            validationIssues={validationIssues}
            onGraphChange={handleGraphChange}
            sohriBuildResult={sohriBuildResult}
            sohriBuildLoading={sohriBuildLoading}
            sohriBuildError={sohriBuildError}
            bridgeOnline={bridgeOnline}
            onSohriBuild={handleSohriBuild}
          />
        )}

        {tab === 'Domain' && (
          <DomainView domain={project.domain} onUpdate={updateDomain} />
        )}

        {tab === 'JSON' && <JsonPreviewView json={sohriJson} />}
      </div>
    </div>
  )
}
