import type { Edge, Node } from 'reactflow'
import type { ConversationNodeData } from '../types/flow'

export type ValidationIssue = {
  level: 'error' | 'warning'
  nodeId?: string
  message: string
}

export function validateGraph(
  nodes: Node<ConversationNodeData>[],
  edges: Edge[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  const startNodes = nodes.filter((n) => n.type === 'start')
  if (startNodes.length === 0) {
    issues.push({ level: 'error', message: 'Scenario has no Start node.' })
  } else if (startNodes.length > 1) {
    issues.push({ level: 'error', message: 'Scenario has multiple Start nodes — only one is allowed.' })
  }

  if (nodes.filter((n) => n.type === 'end').length === 0) {
    issues.push({ level: 'error', message: 'Scenario has no End node.' })
  }

  for (const n of nodes) {
    if (n.type === 'slots' || n.type === 'params') continue  // capability nodes validated separately
    if (n.type === 'action' && !n.data.actionType) {
      issues.push({ level: 'error', nodeId: n.id, message: `Action node "${n.data.label}" is missing an action type.` })
    }
    if (n.type === 'branch' && !n.data.branchExpr && !n.data.conditions?.length) {
      issues.push({ level: 'warning', nodeId: n.id, message: `Branch node "${n.data.label}" has no condition expression.` })
    }
    if (n.type === 'dialogue' && (n.data.slots?.length ?? 0) > 0 && !n.data.response) {
      issues.push({ level: 'warning', nodeId: n.id, message: `Dialogue node "${n.data.label}" collects slots but has no response text.` })
    }
  }

  // Reachability from start
  if (startNodes.length === 1) {
    const outgoing = new Map<string, string[]>()
    for (const e of edges) {
      const arr = outgoing.get(e.source) ?? []
      arr.push(e.target)
      outgoing.set(e.source, arr)
    }
    const visited = new Set<string>()
    const stack = [startNodes[0].id]
    while (stack.length > 0) {
      const id = stack.pop()!
      if (visited.has(id)) continue
      visited.add(id)
      for (const next of outgoing.get(id) ?? []) stack.push(next)
    }
    for (const n of nodes) {
      if (n.type === 'slots' || n.type === 'params') continue  // capability nodes not in flow
      if (!visited.has(n.id)) {
        issues.push({ level: 'warning', nodeId: n.id, message: `Node "${n.data.label}" is unreachable from Start.` })
      }
    }
  }

  // Disconnected nodes (exclude capability nodes — they connect via right-handle edges)
  const flowNodes = nodes.filter((n) => n.type !== 'slots' && n.type !== 'params')
  const connected = new Set<string>()
  for (const e of edges) { connected.add(e.source); connected.add(e.target) }
  for (const n of flowNodes) {
    if (!connected.has(n.id) && flowNodes.length > 1) {
      issues.push({ level: 'warning', nodeId: n.id, message: `Node "${n.data.label}" has no connections.` })
    }
  }

  return issues
}
