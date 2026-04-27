import type { Node } from 'reactflow'
import type { ConversationNodeData } from '../../types/flow'
import { classifyStage, type SohriStage } from '../../utils/stageClassifier'
import type { SohriBuildResult } from '../../types/sohriBridge'

type Props = {
  node: Node<ConversationNodeData>
  sohriBuildResult?: SohriBuildResult | null
}

const STAGE_COLORS: Record<SohriStage, string> = {
  GREETINGS: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  SLOT_FILLING: 'bg-violet-100 text-violet-800 border-violet-200',
  CONFIRMATION: 'bg-blue-100 text-blue-800 border-blue-200',
  COMPLETION: 'bg-rose-100 text-rose-800 border-rose-200',
  GENERAL_CHAT: 'bg-slate-100 text-slate-700 border-slate-200',
}

const SOHRI_STAGE_COLORS: Record<string, string> = {
  greetings: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  slot_filling: 'bg-violet-100 text-violet-800 border-violet-200',
  confirmation: 'bg-blue-100 text-blue-800 border-blue-200',
  completion: 'bg-rose-100 text-rose-800 border-rose-200',
  goodbye: 'bg-slate-200 text-slate-700 border-slate-300',
  general_chat: 'bg-slate-100 text-slate-600 border-slate-200',
}

function findSohriStage(
  nodeLabel: string,
  classification: Record<string, string[]> | null | undefined,
): string | null {
  if (!classification) return null
  const key = nodeLabel
    .toLowerCase()
    .replace(/[^a-z0-9가-힣_\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')

  for (const [stage, nodes] of Object.entries(classification)) {
    if (nodes.includes(key) || nodes.includes(nodeLabel)) return stage
  }
  return null
}

export function StageInsightTab({ node, sohriBuildResult }: Props) {
  const insight = classifyStage(node.data)
  const sohriStage = findSohriStage(node.data.label, sohriBuildResult?.stage_classification)

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">
      {/* Sohri real classification */}
      {sohriBuildResult && (
        <>
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
              Sohri Stage (from build)
            </h4>
            <div className="mt-2">
              {sohriStage ? (
                <span
                  className={`inline-block rounded-lg border px-3 py-1.5 text-[13px] font-semibold tracking-wide ${SOHRI_STAGE_COLORS[sohriStage] ?? 'bg-slate-100 text-slate-700 border-slate-200'}`}
                >
                  {sohriStage.toUpperCase()}
                </span>
              ) : (
                <span className="inline-block rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] text-slate-400">
                  Not matched in Sohri build
                </span>
              )}
            </div>
          </div>
          <hr className="border-slate-100" />
        </>
      )}

      {/* Heuristic classification */}
      <div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
          Heuristic Stage
        </h4>
        <div className="mt-2">
          <span
            className={`inline-block rounded-lg border px-3 py-1.5 text-[13px] font-semibold tracking-wide ${STAGE_COLORS[insight.stage]}`}
          >
            {insight.stage}
          </span>
        </div>
      </div>

      <hr className="border-slate-100" />

      <div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
          Reason
        </h4>
        <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">{insight.reason}</p>
      </div>

      {insight.warning && (
        <>
          <hr className="border-slate-100" />
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
            <p className="text-[11px] font-medium text-amber-800">⚠ Suggestion</p>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-700">{insight.warning}</p>
          </div>
        </>
      )}

      <hr className="border-slate-100" />

      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-3 py-2.5">
        <p className="text-[10.5px] leading-relaxed text-slate-400">
          <span className="font-medium text-slate-500">Note:</span> The "Heuristic Stage" is a
          UI-only guess. Run "Build with Sohri" for the real classifier result.
        </p>
      </div>
    </div>
  )
}
