import { useState } from 'react'
import type { Node } from 'reactflow'
import { isConversationType, NODE_TYPE_META, type ConversationNodeData } from '../types/flow'
import { NodeConfigTab } from './inspector/NodeConfigTab'
import { CapabilityTab } from './inspector/CapabilityTab'
import { StageInsightTab } from './inspector/StageInsightTab'
import type { SohriBuildResult } from '../types/sohriBridge'

type Props = {
  selected: Node<ConversationNodeData> | null
  onUpdateData: (id: string, patch: Partial<ConversationNodeData>) => void
  sohriBuildResult?: SohriBuildResult | null
}

const TABS = ['Config', 'Capability', 'Stage'] as const
type Tab = (typeof TABS)[number]

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-lg">
        🖱
      </div>
      <p className="text-[13px] font-medium text-slate-600">No node selected</p>
      <p className="mt-0.5 text-[12px] leading-relaxed text-slate-400">
        Click a node on the canvas to inspect and edit its Sohri configuration.
      </p>
      <div className="mt-1 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-3 py-2">
        <p className="text-[11px] text-slate-400">
          <span className="font-medium text-slate-500">Tip:</span> Drag blocks from
          the Node Library to add scenario steps.
        </p>
      </div>
    </div>
  )
}

export function Inspector({ selected, onUpdateData, sohriBuildResult }: Props) {
  const [tab, setTab] = useState<Tab>('Config')

  const type = isConversationType(selected?.type) ? selected!.type : null
  const meta = type ? NODE_TYPE_META[type] : null

  return (
    <aside className="flex w-[310px] shrink-0 flex-col border-l border-slate-200/80 bg-white">
      {/* Header */}
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Inspector
        </h2>
        {selected && meta && (
          <div className="mt-2 flex items-center gap-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-md text-xs text-white ${meta.accent}`}>
              {meta.icon}
            </span>
            <span className="text-[13px] font-medium capitalize text-slate-800">{type} Node</span>
            {selected.data.ko_name && (
              <span className="text-[11px] text-slate-400">({selected.data.ko_name})</span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      {selected && (
        <div className="flex border-b border-slate-100">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                tab === t
                  ? 'border-b-2 border-slate-800 text-slate-800'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col">
        {!selected ? (
          <EmptyState />
        ) : tab === 'Config' ? (
          <NodeConfigTab node={selected} onUpdate={onUpdateData} />
        ) : tab === 'Capability' ? (
          <CapabilityTab node={selected} onUpdate={onUpdateData} />
        ) : (
          <StageInsightTab node={selected} sohriBuildResult={sohriBuildResult} />
        )}
      </div>
    </aside>
  )
}
