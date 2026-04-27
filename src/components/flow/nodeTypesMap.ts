import type { NodeTypes } from 'reactflow'
import { ActionNode, BranchNode, DialogueNode, EndNode, ParamsNode, SlotsNode, StartNode } from './nodeTypes'

export const conversationNodeTypes = {
  start: StartNode,
  dialogue: DialogueNode,
  branch: BranchNode,
  action: ActionNode,
  slots: SlotsNode,
  params: ParamsNode,
  end: EndNode,
} satisfies NodeTypes
