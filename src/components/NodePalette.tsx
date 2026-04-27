import type { DragEvent } from 'react'
import type { ConversationNodeType } from '../types/flow'

type PaletteItem = { type: ConversationNodeType; title: string; description: string; icon: string }
type PaletteSection = { heading: string; items: PaletteItem[] }

const SECTIONS: PaletteSection[] = [
  {
    heading: 'Structure',
    items: [
      { type: 'start',   title: 'Start',   description: 'Scenario entry point', icon: '▶' },
      { type: 'end',     title: 'End',     description: 'Terminate scenario',   icon: '⏹' },
    ],
  },
  {
    heading: 'Dialogue',
    items: [
      { type: 'dialogue', title: 'Dialogue', description: 'Bot turn — response, slots, conditions', icon: '💬' },
      { type: 'branch',   title: 'Branch',   description: 'Pure routing — no bot response',         icon: '🔀' },
    ],
  },
  {
    heading: 'Capabilities',
    items: [
      { type: 'action',  title: 'Action',  description: 'External service call (FHIR, API…)', icon: '⚡' },
      { type: 'slots',   title: 'Slots',   description: 'Required slots + max_turns — attach to right handle', icon: '📥' },
      { type: 'params',  title: 'Params',  description: 'Custom key-value params — attach to right handle',    icon: '⚙️' },
    ],
  },
]

const ACCENT: Record<ConversationNodeType, string> = {
  start:   'border-l-emerald-400',
  dialogue:'border-l-blue-400',
  branch:  'border-l-amber-400',
  action:  'border-l-orange-400',
  slots:   'border-l-violet-400',
  params:  'border-l-teal-400',
  end:     'border-l-rose-400',
}

export function NodePalette() {
  const onDragStart = (event: DragEvent, nodeType: ConversationNodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <aside className="flex w-[224px] shrink-0 flex-col border-r border-slate-200/80 bg-white">
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Node Library
        </h2>
        <p className="mt-0.5 text-[10.5px] leading-snug text-slate-400">
          Drag blocks onto the canvas
        </p>
      </div>
      <div className="flex-1 overflow-y-auto px-2.5 pb-4 pt-1.5">
        {SECTIONS.map((section) => (
          <div key={section.heading} className="mt-3 first:mt-1.5">
            <h3 className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
              {section.heading}
            </h3>
            <ul className="flex flex-col gap-1.5">
              {section.items.map(({ type, title, description, icon }) => (
                <li key={type}>
                  <div
                    draggable
                    onDragStart={(e) => onDragStart(e, type)}
                    className={`cursor-grab rounded-lg border border-l-[3px] border-slate-200/80 bg-slate-50/60 px-3 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all active:cursor-grabbing active:scale-[0.98] hover:border-slate-300/80 hover:bg-white hover:shadow-[0_2px_6px_rgba(0,0,0,0.07)] ${ACCENT[type]}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm leading-none">{icon}</span>
                      <span className="text-[13px] font-medium text-slate-800">{title}</span>
                    </div>
                    <p className="mt-0.5 pl-[26px] text-[10.5px] leading-snug text-slate-400">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  )
}
