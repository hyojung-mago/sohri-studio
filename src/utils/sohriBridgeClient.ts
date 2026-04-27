import type { SohriBuildResult } from '../types/sohriBridge'
import type { SohriScenarioJson } from './sohriJson'
import { toSohriGraphBuilderInput } from './sohriJson'

export const BRIDGE_URL = import.meta.env.VITE_BRIDGE_URL ?? 'http://localhost:8377'

const BUILD_TIMEOUT_MS = 30_000
const DEFAULT_TIMEOUT_MS = 10_000

export async function buildWithSohri(
  json: SohriScenarioJson,
): Promise<SohriBuildResult> {
  const payload = toSohriGraphBuilderInput(json)

  const res = await fetch(`${BRIDGE_URL}/build`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(BUILD_TIMEOUT_MS),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Bridge returned ${res.status}: ${text}`)
  }

  return res.json()
}

export async function checkBridgeHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${BRIDGE_URL}/health`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

export async function saveScenarioToBridge(
  scenario: SohriScenarioJson,
): Promise<{ ok: boolean; id: string }> {
  const res = await fetch(`${BRIDGE_URL}/scenarios/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenario }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Save failed (${res.status}): ${text}`)
  }
  return res.json()
}

export async function deleteScenarioFromBridge(id: string): Promise<void> {
  const res = await fetch(`${BRIDGE_URL}/scenarios/${id}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`Delete failed (${res.status})`)
}
