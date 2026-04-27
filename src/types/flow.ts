import type { Node } from 'reactflow'

// ---------------------------------------------------------------------------
// Node types
// ---------------------------------------------------------------------------

export type ConversationNodeType =
  | 'start'
  | 'dialogue'   // bot-driven turn: response + optional slots/conditions/callbacks
  | 'branch'     // pure routing: conditions only, no bot response
  | 'action'     // external service call (FHIR, API, DB)
  | 'slots'      // composable: required_slots list + max_turns, attaches to dialogue/branch right handle
  | 'params'     // composable: custom key-value params, attaches to dialogue/branch right handle
  | 'end'

// ---------------------------------------------------------------------------
// Action catalogue (external service calls)
// ---------------------------------------------------------------------------

export const ACTION_TYPES = [
  'clinical_normalize',
  'save_snapshot',
  'fhir_export',
  'knowledge_query',
] as const

export type ActionType = (typeof ACTION_TYPES)[number]

export const ACTION_LABELS: Record<ActionType, string> = {
  clinical_normalize: 'Clinical Normalize',
  save_snapshot: 'Save Snapshot',
  fhir_export: 'FHIR Export',
  knowledge_query: 'Knowledge Query',
}

// ---------------------------------------------------------------------------
// Node data
// ---------------------------------------------------------------------------

export type ConversationNodeData = {
  label: string
  ko_name?: string
  description?: string

  // ── Dialogue capabilities ──────────────────────────────────────────────
  /** Default bot response text */
  response?: string
  /** Slots the node needs to collect */
  slots?: string[]
  /** Condition keys that control routing (display only; real logic in sohri) */
  conditions?: string[]
  /** Sohri side-effect callbacks (e.g. log_session_start, assess_meal_status) */
  callbacks?: string[]
  /** Maximum turns allowed in this node */
  max_turns?: number

  // ── Branch capability ─────────────────────────────────────────────────
  /** Condition expression for a pure branch node */
  branchExpr?: string

  // ── Action capability (external service) ──────────────────────────────
  actionType?: ActionType
  capabilityConfig?: Record<string, string>

  // ── Extra sohri params ─────────────────────────────────────────────────
  params?: Record<string, string>
}

export type ConversationFlowNode = Node<ConversationNodeData, ConversationNodeType>

// ---------------------------------------------------------------------------
// Type-level metadata
// ---------------------------------------------------------------------------

export type NodeTypeMeta = { icon: string; accent: string; bg: string }

export const NODE_TYPE_META: Record<ConversationNodeType, NodeTypeMeta> = {
  start:   { icon: '▶',  accent: 'bg-emerald-500', bg: 'bg-emerald-50' },
  dialogue:{ icon: '💬', accent: 'bg-blue-500',    bg: 'bg-blue-50' },
  branch:  { icon: '🔀', accent: 'bg-amber-500',   bg: 'bg-amber-50' },
  action:  { icon: '⚡', accent: 'bg-orange-500',  bg: 'bg-orange-50' },
  slots:   { icon: '📥', accent: 'bg-violet-500',  bg: 'bg-violet-50' },
  params:  { icon: '⚙️', accent: 'bg-teal-500',    bg: 'bg-teal-50' },
  end:     { icon: '⏹', accent: 'bg-rose-500',    bg: 'bg-rose-50' },
}

export function isConversationType(t: string | undefined): t is ConversationNodeType {
  return (
    t === 'start' ||
    t === 'dialogue' ||
    t === 'branch' ||
    t === 'action' ||
    t === 'slots' ||
    t === 'params' ||
    t === 'end'
  )
}
