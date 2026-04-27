import { useMemo, useState } from 'react'
import type { SohriScenarioJson } from '../../utils/sohriJson'

type Props = {
  json: SohriScenarioJson
}

export function JsonPreviewView({ json }: Props) {
  const text = useMemo(() => JSON.stringify(json, null, 2), [json])
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExport = () => {
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${json.name || 'sohri-scenario'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-3">
        <div>
          <h2 className="text-[14px] font-semibold text-slate-800">Sohri Scenario JSON</h2>
          <p className="mt-0.5 text-[12px] text-slate-400">
            Auto-generated from your Setup, Graph, and Domain configuration. Read-only.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-slate-800"
          >
            Export .json
          </button>
        </div>
      </div>

      {/* JSON body */}
      <div className="flex-1 overflow-auto bg-slate-50 p-6">
        <pre className="mx-auto max-w-[900px] rounded-xl border border-slate-200/80 bg-white p-5 font-mono text-[12px] leading-relaxed text-slate-700 shadow-sm">
          {text}
        </pre>
      </div>
    </div>
  )
}
