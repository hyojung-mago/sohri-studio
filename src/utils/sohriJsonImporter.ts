import type { Edge } from 'reactflow'
import type { ConversationNodeType, ConversationFlowNode } from '../types/flow'
import type { SohriProject, ScenarioSetup, DomainConfig } from '../types/project'

// ---------------------------------------------------------------------------
// Sohri scenario JSON shape (as stored in sohri-graph-builder/dm/scenario/)
// ---------------------------------------------------------------------------

type RawNextNode = string | { name: string; condition?: string }

type RawSohriNode = {
  name: string
  ko_name?: string
  description?: string
  responses?: Record<string, string>
  actions?: string[]
  params?: Record<string, unknown>
  conditions?: Record<string, unknown>
  next_nodes?: RawNextNode[]
  required_slots?: string[]
  max_turns?: number
}

function resolveNextNodeName(n: RawNextNode): string {
  return typeof n === 'string' ? n : n.name
}

type RawSohriScenario = {
  metadata?: {
    name?: string
    ko_name?: string
    description?: string
    language?: string
    version?: string
    system_prompt?: string
    nlu_system_prompt?: string
    agent_role?: string
    conversation_goal?: string
    tone_style?: string
  }
  graph?: Record<string, RawSohriNode>
  domain_config?: Record<string, Record<string, unknown>> | null
}

// ---------------------------------------------------------------------------
// Node type detection
// ---------------------------------------------------------------------------

const ACTION_NAMES = new Set([
  'clinical_normalize', 'save_snapshot', 'fhir_export', 'knowledge_query',
  'validate', 'normalize', 'export', 'query', 'save',
])

function detectNodeType(
  node: RawSohriNode,
  isStart: boolean,
  isEnd: boolean,
): ConversationNodeType {
  if (isStart) return 'start'
  if (isEnd) return 'end'

  const hasResponse = !!(node.responses?.default ?? node.responses?.prompt ?? '')
  const hasConditions = node.conditions && Object.keys(node.conditions).length > 0
  const hasMultiNext = (node.next_nodes ?? []).length > 1
  if (!hasResponse && hasConditions && hasMultiNext) return 'branch'

  const actions = node.actions ?? []
  if (!hasResponse && actions.length > 0 && actions.some((a) => ACTION_NAMES.has(a))) return 'action'

  return 'dialogue'
}

// ---------------------------------------------------------------------------
// Layout: topological BFS → columns, max 3 nodes per column
// ---------------------------------------------------------------------------

const COL_GAP = 300
const ROW_GAP = 160

function layoutNodes(
  names: string[],
  nodeMap: Map<string, RawSohriNode>,
): Map<string, { x: number; y: number }> {
  // Build adjacency
  const outgoing = new Map<string, string[]>()
  const inDegree = new Map<string, number>()
  for (const n of names) {
    inDegree.set(n, 0)
    outgoing.set(n, [])
  }
  for (const n of names) {
    for (const raw of nodeMap.get(n)?.next_nodes ?? []) {
      const next = resolveNextNodeName(raw)
      if (names.includes(next)) {
        outgoing.get(n)!.push(next)
        inDegree.set(next, (inDegree.get(next) ?? 0) + 1)
      }
    }
  }

  // Kahn BFS
  const queue: string[] = names.filter((n) => inDegree.get(n) === 0)
  const order: string[] = []
  const visited = new Set<string>()
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (visited.has(cur)) continue
    visited.add(cur)
    order.push(cur)
    for (const next of outgoing.get(cur) ?? []) {
      inDegree.set(next, (inDegree.get(next) ?? 1) - 1)
      if ((inDegree.get(next) ?? 0) === 0) queue.push(next)
    }
  }
  // Append any remaining (cycles / disconnected)
  for (const n of names) {
    if (!visited.has(n)) order.push(n)
  }

  // Assign column position (left to right in topo order)
  const colOf = new Map<string, number>()
  for (let i = 0; i < order.length; i++) {
    colOf.set(order[i], i)
  }

  const positions = new Map<string, { x: number; y: number }>()
  const colCount = new Map<number, number>()
  for (const n of order) {
    const col = colOf.get(n)!
    const row = colCount.get(col) ?? 0
    colCount.set(col, row + 1)
    positions.set(n, { x: col * COL_GAP, y: row * ROW_GAP })
  }
  return positions
}

// ---------------------------------------------------------------------------
// Main importer
// ---------------------------------------------------------------------------

function importDomainConfig(raw: Record<string, Record<string, unknown>> | null | undefined): DomainConfig {
  if (!raw || Object.keys(raw).length === 0) return { template: 'general', sections: [] }
  const sections = Object.entries(raw).map(([sectionKey, fields]) => ({
    key: sectionKey,
    title: sectionKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    fields: Object.entries(fields).map(([fKey, fVal]) => ({
      key: fKey,
      label: fKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      type: (Array.isArray(fVal) ? 'tags' : 'text') as import('../types/project').DomainFieldType,
      value: Array.isArray(fVal) ? fVal.join(', ') : String(fVal ?? ''),
    })),
  }))
  return { template: 'general', sections }
}

let _counter = 0
function uid(prefix: string) {
  _counter += 1
  return `${prefix}-${_counter.toString(36)}`
}

export function importSohriScenario(raw: RawSohriScenario): SohriProject {
  _counter = 0
  const meta = raw.metadata ?? {}
  const graphRaw = raw.graph ?? {}

  const names = Object.keys(graphRaw)
  const nodeMap = new Map<string, RawSohriNode>()
  for (const [k, v] of Object.entries(graphRaw)) nodeMap.set(k, v)

  // Identify start / end nodes by topology
  const hasIncoming = new Set<string>()
  for (const n of names) {
    for (const next of nodeMap.get(n)?.next_nodes ?? []) {
      hasIncoming.add(resolveNextNodeName(next))
    }
  }
  const startNames = names.filter((n) => !hasIncoming.has(n))
  const endNames = names.filter(
    (n) => (nodeMap.get(n)?.next_nodes ?? []).length === 0,
  )

  // Layout
  const positions = layoutNodes(names, nodeMap)

  // React Flow id map
  const nameToId = new Map<string, string>()
  for (const n of names) nameToId.set(n, uid('n'))

  // Build nodes
  const flowNodes: ConversationFlowNode[] = names.map((name) => {
    const raw = nodeMap.get(name)!
    const isStart = startNames.includes(name)
    const isEnd = endNames.includes(name)
    const type = detectNodeType(raw, isStart, isEnd)
    const pos = positions.get(name) ?? { x: 0, y: 0 }
    const params = raw.params ?? {}
    const slots = Array.isArray(params.required_slots)
      ? (params.required_slots as string[])
      : Array.isArray(raw.required_slots)
        ? raw.required_slots
        : []
    const response = raw.responses?.default ?? raw.responses?.prompt ?? ''
    const conditionKeys = raw.conditions ? Object.keys(raw.conditions) : []

    const actions = raw.actions ?? []
    const knownAction = actions.find((a) => ACTION_NAMES.has(a))

    const { required_slots: _rs, max_turns: _mt, ...extraParams } = params as Record<string, unknown>
    const hasExtraParams = Object.keys(extraParams).length > 0

    return {
      id: nameToId.get(name)!,
      type,
      position: pos,
      data: {
        label: raw.name ?? name,
        ko_name: raw.ko_name ?? '',
        description: raw.description ?? '',
        response: response || undefined,
        slots: slots.length > 0 ? slots : undefined,
        conditions: conditionKeys.length > 0 ? conditionKeys : undefined,
        callbacks: actions.length > 0 ? actions : undefined,
        max_turns: typeof params.max_turns === 'number'
          ? params.max_turns
          : typeof raw.max_turns === 'number'
            ? raw.max_turns
            : undefined,
        branchExpr: type === 'branch' ? conditionKeys.join(' | ') : undefined,
        actionType: type === 'action' && knownAction ? (knownAction as import('../types/flow').ActionType) : undefined,
        capabilityConfig: type === 'action' && hasExtraParams
          ? Object.fromEntries(Object.entries(extraParams).map(([k, v]) => [k, String(v)]))
          : undefined,
        params: hasExtraParams && type !== 'action'
          ? Object.fromEntries(Object.entries(extraParams).map(([k, v]) => [k, String(v)]))
          : undefined,
      },
    }
  })

  // Build edges
  const flowEdges: Edge[] = []
  for (const name of names) {
    const srcId = nameToId.get(name)!
    const seen = new Set<string>()
    for (const raw of nodeMap.get(name)?.next_nodes ?? []) {
      const next = resolveNextNodeName(raw)
      if (seen.has(next)) continue
      seen.add(next)
      const tgtId = nameToId.get(next)
      if (tgtId) {
        flowEdges.push({ id: `e-${srcId}-${tgtId}`, source: srcId, target: tgtId })
      }
    }
  }

  // Setup
  const setup: ScenarioSetup = {
    name: meta.name ?? '',
    ko_name: meta.ko_name ?? '',
    description: meta.description ?? '',
    language: meta.language ?? 'ko',
    version: meta.version ?? '1.0.0',
    agentRole: meta.agent_role ?? '',
    conversationGoal: meta.conversation_goal ?? '',
    toneStyle: meta.tone_style ?? '',
    systemGuidance: meta.system_prompt ?? '',
    nluGuidance: meta.nlu_system_prompt ?? '',
  }

  const domain: DomainConfig = importDomainConfig(raw.domain_config)

  return {
    prompt: `[imported] ${meta.name ?? ''}`,
    setup,
    domain,
    graph: { nodes: flowNodes, edges: flowEdges },
  }
}
