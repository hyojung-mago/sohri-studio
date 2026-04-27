/** Result shape returned by the Sohri bridge server's /build endpoint. */

export type SohriBridgeNode = {
  name: string
  description?: string
  ko_name?: string
  stage?: string
  [key: string]: unknown
}

export type SohriBridgeEdge = {
  from: string
  to: string
  context?: string
}

export type SohriBuildResult = {
  success: boolean
  load_ok: boolean
  load_error: string | null
  validation: {
    ok: boolean
    errors: string[]
    warnings: string[]
    start_nodes: string[]
    end_nodes: string[]
    isolated_nodes: string[]
    unreachable_nodes: string[]
  } | null
  cycle_detection: {
    is_dag: boolean
    topological_order: string[]
    cyclic_nodes: string[]
    start_nodes: string[]
    end_nodes: string[]
  } | null
  graph_export: {
    nodes: SohriBridgeNode[]
    edges: SohriBridgeEdge[]
    graph_stats: {
      nodes: number
      edges: number
      is_dag: boolean
    }
  } | null
  stage_classification: Record<string, string[]> | null
  metadata: Record<string, unknown>
}
