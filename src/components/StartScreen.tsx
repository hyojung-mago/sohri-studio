import { useEffect, useRef, useState } from 'react'
import type { SohriProject } from '../types/project'
import { generateBlank, generateDraft } from '../utils/mockGenerator'
import { importSohriScenario } from '../utils/sohriJsonImporter'
import { deleteScenarioFromBridge, BRIDGE_URL } from '../utils/sohriBridgeClient'

type ScenarioMeta = {
  id: string
  name: string
  ko_name: string
  description: string
  language: string
  node_count: number
  source: 'user' | 'sohri'
}

type Props = {
  onProjectReady: (project: SohriProject) => void
}

export function StartScreen({ onProjectReady }: Props) {
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)

  const [scenarios, setScenarios] = useState<ScenarioMeta[]>([])
  const [bridgeOnline, setBridgeOnline] = useState(false)
  const [loadingScenario, setLoadingScenario] = useState<string | null>(null)
  const [deletingScenario, setDeletingScenario] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchScenarios = () => {
    fetch(`${BRIDGE_URL}/scenarios`, { signal: AbortSignal.timeout(2000) })
      .then((r) => r.json())
      .then((data) => { setBridgeOnline(true); setScenarios(data.scenarios ?? []) })
      .catch(() => setBridgeOnline(false))
  }

  useEffect(() => { fetchScenarios() }, [])

  const handleGenerate = (text: string) => {
    setGenerating(true)
    setTimeout(() => {
      onProjectReady(generateDraft(text))
      setGenerating(false)
    }, 600)
  }

  const handleLoadScenario = async (id: string) => {
    setLoadingScenario(id)
    try {
      const res = await fetch(`${BRIDGE_URL}/scenarios/${id}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      onProjectReady(importSohriScenario(await res.json()))
    } catch (e) {
      alert(`불러오기 실패: ${e}`)
    } finally {
      setLoadingScenario(null)
    }
  }

  const handleDeleteScenario = async (id: string) => {
    if (!confirm(`"${id}" 시나리오를 삭제하시겠습니까?`)) return
    setDeletingScenario(id)
    try {
      await deleteScenarioFromBridge(id)
      fetchScenarios()
    } catch (e) {
      alert(`삭제 실패: ${e}`)
    } finally {
      setDeletingScenario(null)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        onProjectReady(importSohriScenario(JSON.parse(reader.result as string)))
      } catch {
        alert('올바른 Sohri 시나리오 JSON 파일이 아닙니다.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const userScenarios = scenarios.filter((s) => s.source === 'user')
  const sohriScenarios = scenarios.filter((s) => s.source === 'sohri')

  return (
    <div className="flex h-full overflow-hidden bg-slate-50">

      {/* ── 왼쪽: 시나리오 라이브러리 ── */}
      <aside className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white">
        {/* 헤더 */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <p className="text-[12px] font-semibold text-slate-700">시나리오 라이브러리</p>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
            bridgeOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${bridgeOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {bridgeOnline ? 'online' : 'offline'}
          </span>
        </div>

        {/* 목록 */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {!bridgeOnline ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center">
              <p className="text-[12px] font-medium text-slate-500">Bridge 서버 오프라인</p>
              <p className="mt-1 text-[11px] text-slate-400 font-mono">python -m sohri_bridge.server</p>
            </div>
          ) : scenarios.length === 0 ? (
            <p className="px-1 text-[12px] text-slate-400">저장된 시나리오가 없습니다.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {/* 내가 만든 시나리오 */}
              {userScenarios.length > 0 && (
                <div>
                  <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    내가 만든 시나리오
                  </p>
                  <div className="flex flex-col gap-1">
                    {userScenarios.map((sc) => (
                      <ScenarioRow
                        key={sc.id}
                        sc={sc}
                        loading={loadingScenario === sc.id}
                        deleting={deletingScenario === sc.id}
                        disabled={!!loadingScenario || !!deletingScenario}
                        onOpen={() => handleLoadScenario(sc.id)}
                        onDelete={() => handleDeleteScenario(sc.id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Sohri 기본 시나리오 */}
              {sohriScenarios.length > 0 && (
                <div>
                  <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Sohri 기본 시나리오
                  </p>
                  <div className="flex flex-col gap-1">
                    {sohriScenarios.map((sc) => (
                      <ScenarioRow
                        key={sc.id}
                        sc={sc}
                        loading={loadingScenario === sc.id}
                        deleting={false}
                        disabled={!!loadingScenario || !!deletingScenario}
                        onOpen={() => handleLoadScenario(sc.id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 하단: JSON 업로드 */}
        <div className="border-t border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-[11px] text-slate-400 transition hover:border-slate-400 hover:text-slate-600"
          >
            + JSON 파일 직접 열기
          </button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
        </div>
      </aside>

      {/* ── 오른쪽: 새 시나리오 만들기 ── */}
      <main className="flex flex-1 flex-col items-center justify-center px-8 py-12">
        <div className="w-full max-w-[520px] flex flex-col gap-8">

          {/* Brand */}
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-lg font-bold text-white shadow-lg">
              S
            </div>
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-800">
              Sohri Authoring Studio
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-400">
              어떤 대화 에이전트를 만들고 싶으신가요?
            </p>
          </div>

          {/* 프롬프트 입력 */}
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-5 py-4 pr-28 text-[15px] text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-300 focus:shadow-md focus:ring-4 focus:ring-slate-100"
              placeholder="예) 어르신 건강 상태를 체크하는 헬스케어 대화 에이전트"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && prompt.trim()) {
                  e.preventDefault()
                  handleGenerate(prompt)
                }
              }}
            />
            <button
              type="button"
              disabled={!prompt.trim() || generating}
              onClick={() => handleGenerate(prompt)}
              className="absolute right-3 bottom-3 rounded-xl bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {generating ? (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  생성 중…
                </span>
              ) : (
                '초안 생성하기'
              )}
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => onProjectReady(generateBlank())}
              className="text-[13px] text-slate-400 underline decoration-slate-300 underline-offset-2 transition hover:text-slate-600"
            >
              빈 시나리오로 시작하기
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

// ---------------------------------------------------------------------------
// ScenarioRow
// ---------------------------------------------------------------------------

type RowProps = {
  sc: ScenarioMeta
  loading: boolean
  deleting: boolean
  disabled: boolean
  onOpen: () => void
  onDelete?: () => void
}

function ScenarioRow({ sc, loading, deleting, disabled, onOpen, onDelete }: RowProps) {
  return (
    <div className={`group flex items-center gap-1 rounded-lg px-2.5 py-2 transition ${
      disabled ? 'opacity-50' : 'hover:bg-slate-50'
    }`}>
      <button
        type="button"
        onClick={onOpen}
        disabled={disabled}
        className="flex flex-1 flex-col text-left"
      >
        <span className="text-[12px] font-semibold text-slate-700 leading-tight">
          {sc.ko_name || sc.name}
        </span>
        <span className="mt-0.5 font-mono text-[10px] text-slate-400">{sc.name}</span>
        <span className="mt-0.5 text-[10px] text-slate-400">{sc.node_count}개 노드 · {sc.language}</span>
      </button>

      {loading ? (
        <span className="shrink-0 inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
      ) : (
        <span className="shrink-0 text-[11px] text-slate-300 group-hover:text-slate-500 transition">→</span>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          disabled={disabled}
          className="ml-0.5 shrink-0 rounded p-1 text-[10px] text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-400 disabled:opacity-40"
          title="삭제"
        >
          {deleting ? '…' : '✕'}
        </button>
      )}
    </div>
  )
}
