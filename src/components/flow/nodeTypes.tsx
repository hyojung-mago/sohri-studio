import { memo, type ReactNode } from 'react'
import { Handle, Position, type NodeProps } from 'reactflow'
import { ACTION_LABELS, type ConversationNodeData } from '../../types/flow'

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

function NodeShell({
  children, color, icon, typeLabel,
}: {
  children: ReactNode; color: string; icon: string; typeLabel: string
}) {
  return (
    <div className={`min-w-[190px] max-w-[260px] rounded-xl border bg-white text-left text-[13px] shadow-[0_1px_3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] ${color}`}>
      <div className="flex items-center gap-1.5 border-b border-inherit px-3 py-1.5">
        <span className="text-xs leading-none">{icon}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider opacity-60">{typeLabel}</span>
      </div>
      <div className="px-3 py-2">{children}</div>
    </div>
  )
}

function KoLabel({ ko }: { ko?: string }) {
  if (!ko) return null
  return <p className="text-[11px] opacity-45">{ko}</p>
}

function Preview({ text }: { text?: string }) {
  if (!text) return null
  return <p className="mt-1 line-clamp-2 text-[11px] leading-[1.45] opacity-55">{text}</p>
}

/** Capability badges shown on dialogue nodes */
function CapabilityBadges({ slots, conditions, callbacks }: {
  slots?: string[]; conditions?: string[]; callbacks?: string[]
}) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {slots?.map((s) => (
        <span key={s} className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-medium text-violet-700">
          {s}
        </span>
      ))}
      {conditions && conditions.length > 0 && (
        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">
          {conditions.length} condition{conditions.length > 1 ? 's' : ''}
        </span>
      )}
      {callbacks && callbacks.length > 0 && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500">
          {callbacks.length} callback{callbacks.length > 1 ? 's' : ''}
        </span>
      )}
    </div>
  )
}

const hStyle = '!h-2.5 !w-2.5 !border-2 !border-white'

// ---------------------------------------------------------------------------
// Node components
// ---------------------------------------------------------------------------

export const StartNode = memo(function StartNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <NodeShell color="border-emerald-200/80 text-emerald-950" icon="▶" typeLabel="Start">
        <div className="font-medium text-emerald-900">{data.label}</div>
        <KoLabel ko={data.ko_name} />
        <Preview text={data.description} />
      </NodeShell>
      <Handle type="source" position={Position.Bottom} className={`${hStyle} !bg-emerald-500`} />
    </>
  )
})

export const DialogueNode = memo(function DialogueNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle type="target" position={Position.Top} className={`${hStyle} !bg-blue-400`} />
      <NodeShell color="border-blue-200/80 text-blue-950" icon="💬" typeLabel="Dialogue">
        <div className="font-medium text-blue-900">{data.label}</div>
        <KoLabel ko={data.ko_name} />
        <Preview text={data.response} />
        <CapabilityBadges
          slots={data.slots}
          conditions={data.conditions}
          callbacks={data.callbacks}
        />
      </NodeShell>
      <Handle type="source" position={Position.Bottom} className={`${hStyle} !bg-blue-500`} />
      <Handle
        type="source"
        position={Position.Right}
        id="capability-out"
        className="!h-2 !w-2 !border-2 !border-white !bg-violet-400"
        title="Attach capability node"
      />
    </>
  )
})

export const BranchNode = memo(function BranchNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle type="target" position={Position.Top} className={`${hStyle} !bg-amber-400`} />
      <NodeShell color="border-amber-200/80 text-amber-950" icon="🔀" typeLabel="Branch">
        <div className="font-medium text-amber-900">{data.label}</div>
        <KoLabel ko={data.ko_name} />
        {data.branchExpr && (
          <p className="mt-1 line-clamp-2 font-mono text-[10.5px] leading-[1.45] text-amber-800/70">
            {data.branchExpr}
          </p>
        )}
        {data.conditions && data.conditions.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {data.conditions.map((c) => (
              <span key={c} className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">
                {c}
              </span>
            ))}
          </div>
        )}
      </NodeShell>
      <Handle type="source" position={Position.Bottom} className={`${hStyle} !bg-amber-500`} />
      <Handle
        type="source"
        position={Position.Right}
        id="capability-out"
        className="!h-2 !w-2 !border-2 !border-white !bg-violet-400"
        title="Attach capability node"
      />
    </>
  )
})

export const SlotsNode = memo(function SlotsNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        id="capability-in"
        className="!h-2 !w-2 !border-2 !border-white !bg-violet-400"
      />
      <NodeShell color="border-violet-200/80 text-violet-950" icon="📥" typeLabel="Slots">
        <div className="font-medium text-violet-900">{data.label}</div>
        {data.slots && data.slots.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {data.slots.map((s) => (
              <span key={s} className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-medium text-violet-700">
                {s}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-[11px] opacity-40">No slots defined</p>
        )}
        {data.max_turns != null && (
          <p className="mt-1 font-mono text-[10px] text-violet-600/60">max_turns: {data.max_turns}</p>
        )}
      </NodeShell>
    </>
  )
})

export const ParamsNode = memo(function ParamsNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        id="capability-in"
        className="!h-2 !w-2 !border-2 !border-white !bg-teal-400"
      />
      <NodeShell color="border-teal-200/80 text-teal-950" icon="⚙️" typeLabel="Params">
        <div className="font-medium text-teal-900">{data.label}</div>
        {data.params && Object.keys(data.params).length > 0 ? (
          <div className="mt-1.5 flex flex-col gap-0.5">
            {Object.entries(data.params).map(([k, v]) => (
              <p key={k} className="font-mono text-[10px] text-teal-700/70">
                <span className="text-teal-800">{k}</span>: {v}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-[11px] opacity-40">No params defined</p>
        )}
      </NodeShell>
    </>
  )
})

export const ActionNode = memo(function ActionNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle type="target" position={Position.Top} className={`${hStyle} !bg-orange-400`} />
      <NodeShell color="border-orange-200/80 text-orange-950" icon="⚡" typeLabel="Action">
        <div className="font-medium text-orange-900">{data.label}</div>
        <KoLabel ko={data.ko_name} />
        {data.actionType && (
          <span className="mt-1.5 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-700">
            {ACTION_LABELS[data.actionType] ?? data.actionType}
          </span>
        )}
      </NodeShell>
      <Handle type="source" position={Position.Bottom} className={`${hStyle} !bg-orange-500`} />
    </>
  )
})

export const EndNode = memo(function EndNode({ data }: NodeProps<ConversationNodeData>) {
  return (
    <>
      <Handle type="target" position={Position.Top} className={`${hStyle} !bg-rose-400`} />
      <NodeShell color="border-rose-200/80 text-rose-950" icon="⏹" typeLabel="End">
        <div className="font-medium text-rose-900">{data.label}</div>
        <KoLabel ko={data.ko_name} />
        <Preview text={data.description} />
        {data.callbacks && data.callbacks.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {data.callbacks.map((c) => (
              <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500">{c}</span>
            ))}
          </div>
        )}
      </NodeShell>
    </>
  )
})
