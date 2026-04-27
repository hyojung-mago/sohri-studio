import type { Edge } from 'reactflow'
import type { ConversationFlowNode } from './flow'

// ---------------------------------------------------------------------------
// Scenario Setup — maps to Sohri metadata
// ---------------------------------------------------------------------------

export type ScenarioSetup = {
  name: string
  ko_name: string
  description: string
  language: string
  version: string
  agentRole: string
  conversationGoal: string
  toneStyle: string
  systemGuidance: string
  nluGuidance: string
}

export const EMPTY_SETUP: ScenarioSetup = {
  name: '',
  ko_name: '',
  description: '',
  language: 'ko',
  version: '1.0.0',
  agentRole: '',
  conversationGoal: '',
  toneStyle: '',
  systemGuidance: '',
  nluGuidance: '',
}

// ---------------------------------------------------------------------------
// Domain Config — structured sections rendered as forms
// ---------------------------------------------------------------------------

export type DomainFieldType = 'text' | 'textarea' | 'select' | 'tags'

export type DomainField = {
  key: string
  label: string
  type: DomainFieldType
  value: string
  placeholder?: string
  options?: string[]
}

export type DomainSection = {
  key: string
  title: string
  description?: string
  fields: DomainField[]
}

export type DomainTemplate = 'health_check' | 'dental_interview' | 'card_issuance' | 'general'

export type DomainConfig = {
  template: DomainTemplate
  sections: DomainSection[]
}

export const EMPTY_DOMAIN: DomainConfig = {
  template: 'general',
  sections: [],
}

// ---------------------------------------------------------------------------
// Graph data
// ---------------------------------------------------------------------------

export type GraphData = {
  nodes: ConversationFlowNode[]
  edges: Edge[]
}

// ---------------------------------------------------------------------------
// Full project model — single source of truth
// ---------------------------------------------------------------------------

export type SohriProject = {
  prompt: string
  setup: ScenarioSetup
  domain: DomainConfig
  graph: GraphData
}
