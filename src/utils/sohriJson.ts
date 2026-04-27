import type { Edge, Node } from 'reactflow'
import type { ConversationNodeData } from '../types/flow'
import type { DomainConfig, ScenarioSetup } from '../types/project'

// ---------------------------------------------------------------------------
// Sohri scenario JSON shape
// ---------------------------------------------------------------------------

export type SohriScenarioJson = {
  scenario_id: string
  name: string
  ko_name: string
  domain: string
  version: string
  metadata: {
    name: string
    ko_name: string
    description: string
    language: string
    version: string
    agent_role: string
    conversation_goal: string
    tone_style: string
    system_prompt: string
    nlu_system_prompt: string
  }
  domain_config: Record<string, Record<string, unknown>> | null
  graph: Record<string, SohriGraphNodeJson>
}

export type SohriGraphNodeJson = {
  name: string
  ko_name: string
  description: string
  responses: Record<string, string>
  actions: string[]
  params: Record<string, unknown>
  next_nodes: string[]
  conditions?: Record<string, unknown>
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildDomainConfig(domain: DomainConfig): Record<string, Record<string, unknown>> | null {
  if (domain.sections.length === 0) return null
  const out: Record<string, Record<string, unknown>> = {}
  for (const section of domain.sections) {
    const data: Record<string, unknown> = {}
    for (const f of section.fields) {
      data[f.key] = f.type === 'tags'
        ? f.value.split(',').map((t) => t.trim()).filter(Boolean)
        : f.value
    }
    out[section.key] = data
  }
  return out
}

function toNodeKey(label: string, fallbackId: string): string {
  const key = label.toLowerCase().replace(/[^a-z0-9가-힣_\s]/g, '').trim().replace(/\s+/g, '_')
  return key || fallbackId
}

// ---------------------------------------------------------------------------
// Builder: SohriProject → Sohri JSON
// ---------------------------------------------------------------------------

export function buildSohriJson(
  setup: ScenarioSetup,
  nodes: Node<ConversationNodeData>[],
  edges: Edge[],
  domain: DomainConfig,
): SohriScenarioJson {
  // Separate capability edges (right-handle attachments) from flow edges
  const capEdges = edges.filter((e) => e.sourceHandle === 'capability-out')
  const flowEdges = edges.filter((e) => e.sourceHandle !== 'capability-out')

  // Flow: source → [target] map
  const outgoingById = new Map<string, string[]>()
  for (const e of flowEdges) {
    const arr = outgoingById.get(e.source) ?? []
    arr.push(e.target)
    outgoingById.set(e.source, arr)
  }

  // Capability: parent node id → [capability node]
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const capByParent = new Map<string, Node<ConversationNodeData>[]>()
  for (const e of capEdges) {
    const cap = nodeById.get(e.target)
    if (!cap) continue
    const arr = capByParent.get(e.source) ?? []
    arr.push(cap)
    capByParent.set(e.source, arr)
  }

  const idToKey = new Map<string, string>()
  const usedKeys = new Set<string>()
  for (const n of nodes) {
    let key = toNodeKey(n.data.label, n.id)
    if (usedKeys.has(key)) key = `${key}_${n.id.slice(0, 6)}`
    usedKeys.add(key)
    idToKey.set(n.id, key)
  }

  const graph: Record<string, SohriGraphNodeJson> = {}

  for (const n of nodes) {
    const type = n.type ?? 'dialogue'

    // Capability nodes are merged into their parent — skip them in the graph output
    if (type === 'slots' || type === 'params') continue

    const d = n.data
    const key = idToKey.get(n.id)!

    const responses: Record<string, string> = {}
    if (d.response) responses.default = d.response

    // callbacks are the sohri `actions` array
    const actions: string[] = d.callbacks ?? []
    if (type === 'action' && d.actionType) actions.push(d.actionType)

    const params: Record<string, unknown> = { ...(d.params ?? {}) }
    if (d.slots?.length) params.required_slots = [...d.slots]
    if (d.max_turns != null) params.max_turns = d.max_turns
    if (type === 'branch' && d.branchExpr) params.expression = d.branchExpr
    if (type === 'action' && d.capabilityConfig) {
      Object.assign(params, d.capabilityConfig)
    }

    // Merge attached capability nodes
    for (const cap of capByParent.get(n.id) ?? []) {
      if (cap.type === 'slots') {
        const capSlots = cap.data.slots ?? []
        if (capSlots.length) {
          const existing = Array.isArray(params.required_slots) ? (params.required_slots as string[]) : []
          params.required_slots = [...existing, ...capSlots]
        }
        if (cap.data.max_turns != null) params.max_turns = cap.data.max_turns
      }
      if (cap.type === 'params') {
        Object.assign(params, cap.data.params ?? {})
      }
    }

    // conditions dict: build from conditions array
    const conditions: Record<string, unknown> | undefined =
      d.conditions?.length
        ? Object.fromEntries(d.conditions.map((c) => [c, { field: c, operator: 'equals', value: true }]))
        : undefined

    const nextIds = outgoingById.get(n.id) ?? []
    const next_nodes = nextIds.map((id) => idToKey.get(id) ?? id)

    graph[key] = {
      name: key,
      ko_name: d.ko_name ?? '',
      description: d.description ?? '',
      responses,
      actions,
      params,
      next_nodes,
      ...(conditions ? { conditions } : {}),
    }
  }

  const stableId = `scenario_${setup.name.replace(/\s+/g, '_').toLowerCase() || 'untitled'}_v${setup.version || '1'}`

  return {
    scenario_id: stableId,
    name: setup.name,
    ko_name: setup.ko_name,
    domain: domain.template,
    version: setup.version,
    metadata: {
      name: setup.name,
      ko_name: setup.ko_name,
      description: setup.description,
      language: setup.language,
      version: setup.version,
      agent_role: setup.agentRole,
      conversation_goal: setup.conversationGoal,
      tone_style: setup.toneStyle,
      system_prompt: setup.systemGuidance,
      nlu_system_prompt: setup.nluGuidance,
    },
    domain_config: buildDomainConfig(domain),
    graph,
  }
}

export function toSohriGraphBuilderInput(json: SohriScenarioJson) {
  return { metadata: json.metadata, graph: json.graph }
}
