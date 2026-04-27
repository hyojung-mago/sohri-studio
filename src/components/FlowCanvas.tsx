import { useCallback, useRef, type DragEvent, type Dispatch, type SetStateAction } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  addEdge,
  type Connection,
  type Edge,
  type Node,
  type OnEdgesChange,
  type OnNodesChange,
  type OnSelectionChangeFunc,
  type ReactFlowInstance,
} from 'reactflow'
import 'reactflow/dist/style.css'

import { conversationNodeTypes } from './flow/nodeTypesMap'
import { newDroppedNode } from './flow/defaultNodeData'
import type { ConversationNodeData, ConversationNodeType } from '../types/flow'

const MINIMAP_COLORS: Record<string, string> = {
  start:    '#34d399',
  dialogue: '#60a5fa',
  branch:   '#fbbf24',
  action:   '#fb923c',
  slots:    '#a78bfa',
  params:   '#2dd4bf',
  end:      '#fb7185',
}

type FlowCanvasProps = {
  nodes: Node<ConversationNodeData>[]
  edges: Edge[]
  onNodesChange: OnNodesChange
  onEdgesChange: OnEdgesChange
  setNodes: Dispatch<SetStateAction<Node<ConversationNodeData>[]>>
  setEdges: Dispatch<SetStateAction<Edge[]>>
  onSelectionChange: OnSelectionChangeFunc
}

export function FlowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  setNodes,
  setEdges,
  onSelectionChange,
}: FlowCanvasProps) {
  const rfInstance = useRef<ReactFlowInstance | null>(null)

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfInstance.current = instance
  }, [])

  const onConnect = useCallback(
    (connection: Connection) => {
      const isCapability = connection.sourceHandle === 'capability-out'
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            animated: !isCapability,
            style: isCapability
              ? { stroke: '#8b5cf6', strokeWidth: 1.5, strokeDasharray: '5,4' }
              : { stroke: '#94a3b8', strokeWidth: 1.5 },
          },
          eds,
        ),
      )
    },
    [setEdges],
  )

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault()
      const inst = rfInstance.current
      if (!inst) return
      const raw = e.dataTransfer.getData('application/reactflow')
      if (!raw) return
      const type = raw as ConversationNodeType
      const position = inst.screenToFlowPosition({ x: e.clientX, y: e.clientY })
      const id = `${type}-${crypto.randomUUID().slice(0, 8)}`
      setNodes((nds) => [...nds, newDroppedNode(type, id, position)])
    },
    [setNodes],
  )

  const minimapNodeColor = useCallback((node: Node) => {
    return MINIMAP_COLORS[node.type ?? ''] ?? '#94a3b8'
  }, [])

  return (
    <div
      className="relative h-full min-h-0 flex-1 bg-[#fafaf9]"
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={onSelectionChange}
        onInit={onInit}
        nodeTypes={conversationNodeTypes}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        defaultEdgeOptions={{
          style: { stroke: '#94a3b8', strokeWidth: 1.5 },
          animated: true,
        }}
        proOptions={{ hideAttribution: true }}
        className="!bg-[#fafaf9]"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#e0e0dd"
        />
        <Controls
          className="!overflow-hidden !rounded-xl !border !border-slate-200/60 !bg-white/90 !shadow-sm !backdrop-blur-sm"
          showInteractive={false}
        />
        <MiniMap
          className="!overflow-hidden !rounded-xl !border !border-slate-200/60 !bg-white/90 !backdrop-blur-sm"
          maskColor="rgba(15, 23, 42, 0.05)"
          nodeColor={minimapNodeColor}
          pannable
          zoomable
        />
      </ReactFlow>
    </div>
  )
}
