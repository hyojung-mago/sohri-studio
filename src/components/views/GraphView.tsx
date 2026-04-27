import { useCallback, useEffect, useMemo, useState } from 'react'
import { useEdgesState, useNodesState, type Edge, type Node } from 'reactflow'

import { FlowCanvas } from '../FlowCanvas'
import { NodePalette } from '../NodePalette'
import { Inspector } from '../Inspector'
import { BottomPanel } from '../BottomPanel'
import type { ConversationFlowNode, ConversationNodeData } from '../../types/flow'
import type { ScenarioSetup } from '../../types/project'
import type { SohriScenarioJson } from '../../utils/sohriJson'
import type { ValidationIssue } from '../../utils/validation'
import type { SohriBuildResult } from '../../types/sohriBridge'

type Props = {
  initialNodes: ConversationFlowNode[]
  initialEdges: Edge[]
  setup: ScenarioSetup
  sohriJson: SohriScenarioJson
  validationIssues: ValidationIssue[]
  onGraphChange: (nodes: Node<ConversationNodeData>[], edges: Edge[]) => void
  sohriBuildResult?: SohriBuildResult | null
  sohriBuildLoading?: boolean
  sohriBuildError?: string | null
  bridgeOnline?: boolean
  onSohriBuild?: () => void
}

export function GraphView({
  initialNodes: initN,
  initialEdges: initE,
  setup,
  sohriJson,
  validationIssues,
  onGraphChange,
  sohriBuildResult = null,
  sohriBuildLoading = false,
  sohriBuildError = null,
  bridgeOnline = false,
  onSohriBuild,
}: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ConversationNodeData>(initN)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initE)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const onSelectionChange = useCallback(
    (params: { nodes: Node<ConversationNodeData>[] }) => {
      setSelectedId(params.nodes[0]?.id ?? null)
    },
    [],
  )

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId],
  )

  const updateNodeData = useCallback(
    (nodeId: string, patch: Partial<ConversationNodeData>) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n,
        ),
      )
    },
    [setNodes],
  )

  useEffect(() => {
    onGraphChange(nodes, edges)
  }, [nodes, edges, onGraphChange])

  return (
    <div className="flex min-h-0 flex-1">
      <NodePalette />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <FlowCanvas
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          setNodes={setNodes}
          setEdges={setEdges}
          onSelectionChange={onSelectionChange}
        />
        <BottomPanel
          scenarioName={setup.name}
          validationIssues={validationIssues}
          nodes={nodes}
          selectedId={selectedId}
          sohriJsonOverride={sohriJson}
          sohriBuildResult={sohriBuildResult}
          sohriBuildLoading={sohriBuildLoading}
          sohriBuildError={sohriBuildError}
          bridgeOnline={bridgeOnline}
          onSohriBuild={onSohriBuild}
        />
      </div>
      <Inspector selected={selectedNode} onUpdateData={updateNodeData} sohriBuildResult={sohriBuildResult} />
    </div>
  )
}
