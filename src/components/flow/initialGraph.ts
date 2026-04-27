import type { Edge } from 'reactflow'
import type { ConversationFlowNode } from '../../types/flow'

/** Preloaded example: Start → Dialogue (with slots) → Branch → Action → Dialogue → End */
export const initialNodes: ConversationFlowNode[] = [
  {
    id: 'n-start',
    type: 'start',
    position: { x: 0, y: 140 },
    data: {
      label: 'Start',
      ko_name: '시작',
      description: 'Entry point for patient intake flow.',
    },
  },
  {
    id: 'n-question',
    type: 'dialogue',
    position: { x: 280, y: 100 },
    data: {
      label: 'Ask Symptoms',
      ko_name: '증상 질문',
      response: 'Can you describe your main symptoms?',
      slots: ['symptoms'],
      max_turns: 3,
    },
  },
  {
    id: 'n-condition',
    type: 'branch',
    position: { x: 560, y: 100 },
    data: {
      label: 'Check Urgency',
      ko_name: '긴급도 확인',
      branchExpr: 'slot.symptoms.severity >= "high"',
    },
  },
  {
    id: 'n-action',
    type: 'action',
    position: { x: 840, y: 100 },
    data: {
      label: 'Normalize Data',
      ko_name: '데이터 정규화',
      actionType: 'clinical_normalize',
      capabilityConfig: { input_source: 'slot.symptoms' },
    },
  },
  {
    id: 'n-message',
    type: 'dialogue',
    position: { x: 1120, y: 120 },
    data: {
      label: 'Confirmation',
      ko_name: '확인 메시지',
      response: 'Thank you. Your information has been recorded and a specialist will follow up shortly.',
    },
  },
  {
    id: 'n-end',
    type: 'end',
    position: { x: 1400, y: 160 },
    data: {
      label: 'End',
      ko_name: '종료',
      description: 'Conversation complete.',
    },
  },
]

export const initialEdges: Edge[] = [
  { id: 'e1', source: 'n-start', target: 'n-question' },
  { id: 'e2', source: 'n-question', target: 'n-condition' },
  { id: 'e3', source: 'n-condition', target: 'n-action' },
  { id: 'e4', source: 'n-action', target: 'n-message' },
  { id: 'e5', source: 'n-message', target: 'n-end' },
]
