import type { ConversationFlowNode, ConversationNodeData, ConversationNodeType } from '../../types/flow'

export function defaultDataForType(type: ConversationNodeType): ConversationNodeData {
  switch (type) {
    case 'start':
      return { label: 'Start', ko_name: '', description: '' }
    case 'end':
      return { label: 'End', ko_name: '', description: '' }
    case 'dialogue':
      return { label: 'Dialogue', ko_name: '', response: '', slots: [], conditions: [], callbacks: [] }
    case 'branch':
      return { label: 'Branch', ko_name: '', branchExpr: '', conditions: [] }
    case 'action':
      return { label: 'Action', ko_name: '', actionType: 'clinical_normalize', capabilityConfig: {} }
    case 'slots':
      return { label: 'Slots', slots: [] }
    case 'params':
      return { label: 'Params', params: {} }
  }
}

export function newDroppedNode(
  type: ConversationNodeType,
  id: string,
  position: { x: number; y: number },
): ConversationFlowNode {
  return { id, type, position, data: defaultDataForType(type) }
}
