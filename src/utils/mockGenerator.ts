import type { Edge } from 'reactflow'
import type { ConversationFlowNode } from '../types/flow'
import type {
  DomainConfig,
  DomainSection,
  ScenarioSetup,
  SohriProject,
} from '../types/project'

// ---------------------------------------------------------------------------
// Template detection
// ---------------------------------------------------------------------------

type Template = 'health_check' | 'dental_interview' | 'card_issuance' | 'general'

function detectTemplate(prompt: string): Template {
  const p = prompt.toLowerCase()
  if (/건강|어르신|시니어|health|senior|헬스/.test(p)) return 'health_check'
  if (/치과|임상|면담|학생|dent|interview|simulation/.test(p)) return 'dental_interview'
  if (/카드|발급|상담|card|issu/.test(p)) return 'card_issuance'
  return 'general'
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let _counter = 0
function id(prefix: string) {
  _counter += 1
  return `${prefix}-${_counter.toString(36)}`
}

function node(
  type: ConversationFlowNode['type'],
  x: number,
  y: number,
  data: ConversationFlowNode['data'],
): ConversationFlowNode {
  return { id: id(type ?? 'n'), type, position: { x, y }, data }
}

function edge(source: string, target: string): Edge {
  return { id: `e-${source}-${target}`, source, target }
}

function chain(nodes: ConversationFlowNode[]): Edge[] {
  return nodes.slice(1).map((n, i) => edge(nodes[i].id, n.id))
}

// ---------------------------------------------------------------------------
// Health-check template
// ---------------------------------------------------------------------------

function healthCheck(prompt: string): SohriProject {
  const nodes: ConversationFlowNode[] = [
    node('start', 0, 0, { label: 'greeting_introduction', ko_name: '인사및소개', description: '어르신께 인사드리고 대화 가능 여부 확인', callbacks: ['log_session_start', 'init_conversation'] }),
    node('dialogue', 280, 0, { label: 'daily_life_check', ko_name: '안부묻기', response: '요즘 어떻게 지내세요?', slots: ['daily_life'], conditions: ['positive_response', 'negative_response'], callbacks: ['assess_daily_life', 'log_response'], max_turns: 3 }),
    node('dialogue', 560, 0, { label: 'meal_check', ko_name: '식사챙기기', response: '오늘 식사는 잘 챙겨 드셨나요?', slots: ['meal_status'], conditions: ['meal_skipped', 'meal_adequate'], callbacks: ['assess_meal_status'] }),
    node('dialogue', 840, 0, { label: 'health_check', ko_name: '건강챙기기', response: '요즘 몸은 어떠세요?', slots: ['health_status', 'pain_level'], conditions: ['health_complaint', 'health_ok'], callbacks: ['assess_health_status', 'show_empathy'] }),
    node('action', 1120, 0, { label: 'normalize_data', ko_name: '데이터 정규화', actionType: 'clinical_normalize', capabilityConfig: { input_source: 'health_status' } }),
    node('dialogue', 1400, 0, { label: 'general_conversation', ko_name: '일반대화', response: '오늘 대화 나눠주셔서 감사해요.', conditions: ['user_wants_to_end', 'continue_conversation'], callbacks: ['engage_conversation', 'show_empathy'] }),
    node('end', 1680, 0, { label: 'conversation_closure', ko_name: '대화마무리', description: '대화를 마무리합니다.', callbacks: ['log_conversation_end', 'schedule_next_meeting'] }),
  ]

  const setup: ScenarioSetup = {
    name: 'Senior Health Check',
    ko_name: '어르신 건강 체크',
    description: '어르신과 대화하며 건강 상태를 체크하는 시나리오',
    language: 'ko',
    version: '1.0.0',
    agentRole: '건강 체크 도우미',
    conversationGoal: '어르신의 전반적 건강 상태와 증상을 파악',
    toneStyle: '공손하고 따뜻한 말투, 존댓말 사용',
    systemGuidance: '대화를 통해 어르신의 건강 상태를 자연스럽게 파악합니다.',
    nluGuidance: '어르신 특유의 표현과 비표준 표현도 잘 인식해야 합니다.',
  }

  const domain: DomainConfig = {
    template: 'health_check',
    sections: healthDomainSections(),
  }

  return { prompt, setup, domain, graph: { nodes, edges: chain(nodes) } }
}

function healthDomainSections(): DomainSection[] {
  return [
    {
      key: 'service_identity',
      title: 'Service Identity',
      description: 'Define the agent persona and service context',
      fields: [
        { key: 'agent_name', label: 'Agent Name', type: 'text', value: '건강 도우미', placeholder: 'e.g. 건강 도우미' },
        { key: 'organization', label: 'Organization', type: 'text', value: '', placeholder: 'e.g. 서울시 복지센터' },
      ],
    },
    {
      key: 'conversation_style',
      title: 'Conversation Style',
      fields: [
        { key: 'tone', label: 'Tone', type: 'select', value: 'warm', options: ['warm', 'neutral', 'professional'] },
        { key: 'honorific', label: 'Honorific Level', type: 'select', value: 'formal', options: ['formal', 'polite', 'casual'] },
      ],
    },
    {
      key: 'health_focus',
      title: 'Health Check Focus',
      description: 'What health areas should the agent cover?',
      fields: [
        { key: 'focus_areas', label: 'Focus Areas', type: 'tags', value: 'general_condition,symptoms,medication,sleep,appetite', placeholder: 'Comma-separated' },
        { key: 'screening_type', label: 'Screening Type', type: 'select', value: 'general', options: ['general', 'mental_health', 'chronic_disease', 'post_surgery'] },
      ],
    },
    {
      key: 'slots',
      title: 'Key Slots / Information to Collect',
      fields: [
        { key: 'required_slots', label: 'Required Slots', type: 'tags', value: 'general_condition,symptoms', placeholder: 'Comma-separated slot names' },
        { key: 'optional_slots', label: 'Optional Slots', type: 'tags', value: 'medication,sleep_quality,appetite', placeholder: 'Comma-separated' },
      ],
    },
    {
      key: 'closure',
      title: 'Follow-up / Closure',
      fields: [
        { key: 'closure_message', label: 'Closure Message', type: 'textarea', value: '오늘 체크가 끝났습니다. 건강하세요!', placeholder: 'Final message to user' },
        { key: 'escalation_rule', label: 'Escalation Rule', type: 'text', value: 'severity >= high', placeholder: 'When to escalate to human' },
      ],
    },
  ]
}

// ---------------------------------------------------------------------------
// Dental-interview template
// ---------------------------------------------------------------------------

function dentalInterview(prompt: string): SohriProject {
  const nodes: ConversationFlowNode[] = [
    node('start', 0, 0, { label: 'introduction', ko_name: '소개', description: '환자 프로필 소개 및 면담 시작' }),
    node('dialogue', 280, 0, { label: 'patient_info', ko_name: '환자 정보', response: '안녕하세요. 저는 오늘 치과에 처음 방문한 환자입니다. 이가 좀 아파서 왔어요.' }),
    node('dialogue', 560, 0, { label: 'chief_complaint', ko_name: '주소 질문', response: '어디가 불편하신지 자세히 말씀해 주세요.', slots: ['chief_complaint'], conditions: ['complaint_identified', 'needs_followup'] }),
    node('dialogue', 840, 0, { label: 'dental_history', ko_name: '병력 질문', response: '이전에 치과 치료를 받으신 적이 있으신가요?', slots: ['dental_history'] }),
    node('branch', 1120, 0, { label: 'check_followup', ko_name: '추가 질문 필요', branchExpr: 'slot.chief_complaint.needs_followup === true', conditions: ['needs_followup', 'skip_followup'] }),
    node('action', 1400, 0, { label: 'knowledge_query', ko_name: '지식 조회', actionType: 'knowledge_query', capabilityConfig: { source_type: 'vector_db', mode: 'semantic' } }),
    node('dialogue', 1680, 0, { label: 'feedback', ko_name: '피드백', response: '좋은 질문이었습니다. 주소(chief complaint) 파악을 잘 하셨네요.' }),
    node('end', 1960, 0, { label: 'end_session', ko_name: '면담 종료', description: '면담 시뮬레이션 완료' }),
  ]

  const setup: ScenarioSetup = {
    name: 'Dental Clinical Interview Simulation',
    ko_name: '치과 임상면담 시뮬레이션',
    description: '학생이 가상 환자와 임상 면담을 연습하는 시나리오',
    language: 'ko',
    version: '1.0.0',
    agentRole: '가상 치과 환자',
    conversationGoal: '학생의 임상면담 역량 훈련',
    toneStyle: '환자 역할에 맞는 자연스러운 말투',
    systemGuidance: '환자 역할을 수행하며, 학생의 질문에 따라 적절한 정보를 제공합니다.',
    nluGuidance: '의료 용어와 일상 표현 모두 인식합니다.',
  }

  const domain: DomainConfig = {
    template: 'dental_interview',
    sections: dentalDomainSections(),
  }

  return { prompt, setup, domain, graph: { nodes, edges: chain(nodes) } }
}

function dentalDomainSections(): DomainSection[] {
  return [
    {
      key: 'patient_profile',
      title: 'Patient Profile',
      description: 'Virtual patient persona for the simulation',
      fields: [
        { key: 'age', label: 'Age', type: 'text', value: '35', placeholder: 'e.g. 35' },
        { key: 'gender', label: 'Gender', type: 'select', value: 'male', options: ['male', 'female', 'other'] },
        { key: 'chief_complaint', label: 'Chief Complaint', type: 'textarea', value: '왼쪽 아래 어금니가 2주 전부터 차가운 것에 시림', placeholder: 'Patient\'s main complaint' },
      ],
    },
    {
      key: 'personality',
      title: 'Personality / Behavior',
      fields: [
        { key: 'personality', label: 'Personality', type: 'select', value: 'cooperative', options: ['cooperative', 'anxious', 'reluctant', 'talkative'] },
        { key: 'pain_level', label: 'Pain Level (1-10)', type: 'text', value: '6' },
      ],
    },
    {
      key: 'learning_goals',
      title: 'Learning Goals',
      description: 'What should the student learn from this simulation?',
      fields: [
        { key: 'goals', label: 'Learning Goals', type: 'tags', value: 'chief_complaint_identification,history_taking,differential_diagnosis', placeholder: 'Comma-separated' },
        { key: 'difficulty', label: 'Difficulty', type: 'select', value: 'intermediate', options: ['beginner', 'intermediate', 'advanced'] },
      ],
    },
    {
      key: 'expected_questions',
      title: 'Expected Questions',
      fields: [
        { key: 'questions', label: 'Key Questions Student Should Ask', type: 'textarea', value: '통증 부위, 기간, 양상, 악화/완화 요인, 과거 병력', placeholder: 'List of expected interview questions' },
      ],
    },
    {
      key: 'scaffolding',
      title: 'Scaffolding',
      fields: [
        { key: 'hints_enabled', label: 'Enable Hints', type: 'select', value: 'yes', options: ['yes', 'no'] },
        { key: 'hint_delay_turns', label: 'Hint After N Turns', type: 'text', value: '3' },
      ],
    },
    {
      key: 'feedback',
      title: 'Feedback Settings',
      fields: [
        { key: 'feedback_timing', label: 'Feedback Timing', type: 'select', value: 'end', options: ['realtime', 'end', 'both'] },
        { key: 'scoring', label: 'Scoring Criteria', type: 'textarea', value: '질문 다양성, 핵심 질문 포함 여부, 환자 대응 적절성', placeholder: 'How to evaluate' },
      ],
    },
  ]
}

// ---------------------------------------------------------------------------
// Card-issuance template
// ---------------------------------------------------------------------------

function cardIssuance(prompt: string): SohriProject {
  const nodes: ConversationFlowNode[] = [
    node('start', 0, 0, { label: 'welcome', ko_name: '환영 인사', description: '카드 발급 상담 시작' }),
    node('dialogue', 280, 0, { label: 'verify_identity', ko_name: '본인 확인', response: '본인 확인을 위해 성함과 생년월일을 말씀해 주세요.', slots: ['name', 'birthdate'], conditions: ['identity_verified', 'identity_failed'] }),
    node('dialogue', 560, 0, { label: 'select_card_type', ko_name: '카드 종류 선택', response: '어떤 카드를 발급받으시겠어요? (신용카드 / 체크카드)', slots: ['card_type'] }),
    node('branch', 840, 0, { label: 'check_eligibility', ko_name: '자격 확인', branchExpr: 'slot.identity.verified === true', conditions: ['eligible', 'not_eligible'] }),
    node('action', 1120, 0, { label: 'save_application', ko_name: '신청 저장', actionType: 'save_snapshot', capabilityConfig: { snapshot_key: 'card_application' } }),
    node('dialogue', 1400, 0, { label: 'confirmation', ko_name: '발급 안내', response: '카드 신청이 완료되었습니다. 7-10일 내에 배송될 예정입니다.' }),
    node('end', 1680, 0, { label: 'end_consultation', ko_name: '종료', description: '상담 종료' }),
  ]

  const setup: ScenarioSetup = {
    name: 'Card Issuance Consultation',
    ko_name: '카드 발급 상담',
    description: '카드 발급을 안내하고 신청을 처리하는 상담 시나리오',
    language: 'ko',
    version: '1.0.0',
    agentRole: '카드 발급 상담원',
    conversationGoal: '카드 신청 접수 및 발급 안내',
    toneStyle: '친절하고 전문적인 상담원 말투',
    systemGuidance: '고객의 본인확인 후 카드 종류를 안내하고 신청을 접수합니다.',
    nluGuidance: '금융 상품 관련 용어와 구어체 표현을 인식합니다.',
  }

  const domain: DomainConfig = {
    template: 'card_issuance',
    sections: [
      {
        key: 'service_identity',
        title: 'Service Identity',
        fields: [
          { key: 'company', label: 'Company Name', type: 'text', value: '', placeholder: 'e.g. 한국카드' },
          { key: 'service_channel', label: 'Channel', type: 'select', value: 'chat', options: ['chat', 'voice', 'app'] },
        ],
      },
      {
        key: 'card_products',
        title: 'Card Products',
        fields: [
          { key: 'available_cards', label: 'Available Cards', type: 'tags', value: 'credit_basic,credit_premium,debit_basic', placeholder: 'Comma-separated product codes' },
          { key: 'default_card', label: 'Default Recommendation', type: 'text', value: 'credit_basic' },
        ],
      },
      {
        key: 'verification',
        title: 'Verification Flow',
        fields: [
          { key: 'id_method', label: 'ID Method', type: 'select', value: 'name_birthdate', options: ['name_birthdate', 'phone_otp', 'id_card'] },
          { key: 'max_retries', label: 'Max Retries', type: 'text', value: '3' },
        ],
      },
    ],
  }

  return { prompt, setup, domain, graph: { nodes, edges: chain(nodes) } }
}

// ---------------------------------------------------------------------------
// General fallback template
// ---------------------------------------------------------------------------

function generalConversation(prompt: string): SohriProject {
  const nodes: ConversationFlowNode[] = [
    node('start', 0, 0, { label: 'start', ko_name: '시작', description: '대화 시작' }),
    node('dialogue', 280, 0, { label: 'greeting', ko_name: '인사', response: '안녕하세요! 무엇을 도와드릴까요?', slots: ['intent'], conditions: ['intent_identified'] }),
    node('dialogue', 560, 0, { label: 'main_response', ko_name: '응답', response: '알겠습니다. 도움을 드리겠습니다.' }),
    node('end', 840, 0, { label: 'end', ko_name: '종료', description: '대화 종료' }),
  ]

  const setup: ScenarioSetup = {
    name: 'General Conversation',
    ko_name: '일반 대화',
    description: prompt || '일반적인 대화 시나리오',
    language: 'ko',
    version: '1.0.0',
    agentRole: '대화 도우미',
    conversationGoal: '사용자 요청에 응답',
    toneStyle: '친절하고 자연스러운 말투',
    systemGuidance: '',
    nluGuidance: '',
  }

  const domain: DomainConfig = { template: 'general', sections: [] }

  return { prompt, setup, domain, graph: { nodes, edges: chain(nodes) } }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function generateDraft(prompt: string): SohriProject {
  _counter = 0
  const template = detectTemplate(prompt)
  switch (template) {
    case 'health_check':
      return healthCheck(prompt)
    case 'dental_interview':
      return dentalInterview(prompt)
    case 'card_issuance':
      return cardIssuance(prompt)
    case 'general':
      return generalConversation(prompt)
  }
}

export function generateBlank(): SohriProject {
  _counter = 0
  const nodes: ConversationFlowNode[] = [
    node('start', 0, 0, { label: 'start', ko_name: '시작', description: '' }),
    node('end', 400, 0, { label: 'end', ko_name: '종료', description: '' }),
  ]
  return {
    prompt: '',
    setup: {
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
    },
    domain: { template: 'general', sections: [] },
    graph: { nodes, edges: chain(nodes) },
  }
}
