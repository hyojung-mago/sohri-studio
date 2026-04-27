import type { ConversationNodeData } from '../types/flow'

export type SohriStage =
  | 'GREETINGS'
  | 'SLOT_FILLING'
  | 'CONFIRMATION'
  | 'COMPLETION'
  | 'GENERAL_CHAT'

export type StageInsight = {
  stage: SohriStage
  reason: string
  warning?: string
}

// Aligned with sohri-graph-builder dm/core/dialog/stages.py keyword patterns
const GREETING_KW = /welcome|greet|hello|hi|환영|인사|소개|start/i
const SLOT_FILLING_KW = /collect|input|select|수집|입력|선택|verification|신청|정보/i
const CONFIRMATION_KW = /confirm|최종|동의|terms|약관|final_confirm/i
const COMPLETION_KW = /completion|complete|process|승인|거절|완료/i

export function classifyStage(data: ConversationNodeData): StageInsight {
  const text = [data.label, data.ko_name, data.description].filter(Boolean).join(' ')

  if (data.slots && data.slots.length > 0) {
    return {
      stage: 'SLOT_FILLING',
      reason: `Has ${data.slots.length} required slot(s): ${data.slots.join(', ')}`,
    }
  }

  if (GREETING_KW.test(text)) {
    return { stage: 'GREETINGS', reason: 'Name / description contains greeting keywords.' }
  }

  if (COMPLETION_KW.test(text)) {
    return { stage: 'COMPLETION', reason: 'Name / description contains completion / closing keywords.' }
  }

  if (CONFIRMATION_KW.test(text)) {
    return { stage: 'CONFIRMATION', reason: 'Name / description contains confirmation keywords.' }
  }

  if (SLOT_FILLING_KW.test(text)) {
    return { stage: 'SLOT_FILLING', reason: 'Name / description contains data collection keywords.' }
  }

  return { stage: 'GENERAL_CHAT', reason: 'No matching heuristic — defaults to general chat.' }
}
