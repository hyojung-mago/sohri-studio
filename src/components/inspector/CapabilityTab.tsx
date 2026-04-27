import { useCallback } from 'react'
import type { Node } from 'reactflow'
import {
  ACTION_LABELS,
  ACTION_TYPES,
  type ActionType,
  type ConversationNodeData,
  isConversationType,
} from '../../types/flow'
import { Field, INPUT, SectionHeader, Separator } from './shared'

type Props = {
  node: Node<ConversationNodeData>
  onUpdate: (id: string, patch: Partial<ConversationNodeData>) => void
}

const CAPABILITY_FIELDS: Record<ActionType, { key: string; label: string; placeholder: string }[]> = {
  clinical_normalize: [
    { key: 'input_source', label: 'Input Source', placeholder: 'e.g. slot.symptoms' },
  ],
  save_snapshot: [
    { key: 'snapshot_key', label: 'Snapshot Key', placeholder: 'e.g. intake_v1' },
  ],
  fhir_export: [
    { key: 'target', label: 'Target', placeholder: 'HAPI / GCP' },
    { key: 'resource_type', label: 'Resource Type', placeholder: 'e.g. Observation' },
  ],
  knowledge_query: [
    { key: 'source_type', label: 'Source Type', placeholder: 'e.g. vector_db' },
    { key: 'mode', label: 'Mode', placeholder: 'e.g. semantic' },
  ],
}

function NonActionEmpty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-lg">
        🔌
      </div>
      <p className="text-[13px] font-medium text-slate-500">No capabilities here</p>
      <p className="text-[11px] leading-relaxed text-slate-400">
        Domain capabilities (clinical normalization, FHIR export, etc.) are attached through <strong>Action</strong> nodes.
        Select an Action node to configure its integration.
      </p>
    </div>
  )
}

export function CapabilityTab({ node, onUpdate }: Props) {
  const type = isConversationType(node.type) ? node.type : 'dialogue'
  const { id, data } = node

  const updateCap = useCallback(
    (key: string, value: string) => {
      onUpdate(id, {
        capabilityConfig: { ...(data.capabilityConfig ?? {}), [key]: value },
      })
    },
    [id, data.capabilityConfig, onUpdate],
  )

  if (type !== 'action') return <NonActionEmpty />

  const actionType = data.actionType
  const fields = actionType ? CAPABILITY_FIELDS[actionType] ?? [] : []

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">
      <SectionHeader title="Action Integration" />

      <Field label="Action Type">
        <select
          className={`${INPUT} cursor-pointer`}
          value={actionType ?? ''}
          onChange={(e) => onUpdate(id, { actionType: e.target.value as ActionType })}
        >
          {ACTION_TYPES.map((at) => (
            <option key={at} value={at}>{ACTION_LABELS[at]}</option>
          ))}
        </select>
      </Field>

      {fields.length > 0 && (
        <>
          <Separator />
          <SectionHeader title={`${ACTION_LABELS[actionType!]} Config`} />
          {fields.map((f) => (
            <Field key={f.key} label={f.label}>
              <input
                className={INPUT}
                value={data.capabilityConfig?.[f.key] ?? ''}
                onChange={(e) => updateCap(f.key, e.target.value)}
                placeholder={f.placeholder}
              />
            </Field>
          ))}
        </>
      )}

      <Separator />
      <p className="text-[10.5px] leading-relaxed text-slate-400">
        Capabilities are optional domain extensions executed by the Sohri runtime.
        They are independent from core scenario logic.
      </p>
    </div>
  )
}
