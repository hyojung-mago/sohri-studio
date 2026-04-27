import { useCallback, useState } from 'react'
import type { SohriProject } from './types/project'
import { StartScreen } from './components/StartScreen'
import { AppShell } from './components/AppShell'

export default function App() {
  const [project, setProject] = useState<SohriProject | null>(null)

  const handleProjectReady = useCallback((p: SohriProject) => {
    setProject(p)
  }, [])

  const handleProjectChange = useCallback((p: SohriProject) => {
    setProject(p)
  }, [])

  if (!project) {
    return <StartScreen onProjectReady={handleProjectReady} />
  }

  return <AppShell project={project} onProjectChange={handleProjectChange} onExit={() => setProject(null)} />
}
