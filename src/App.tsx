import { useEffect, useState } from 'react'
import { Dept_deptcasesService, Dept_deptcasesModel } from './generated'
import { logIfFailed } from './errorTable.ts'
import './App.css'

type DeptCase = Dept_deptcasesModel.Dept_deptcases
type LoadState = 'loading' | 'ready' | 'error'

function App() {
  const [cases, setCases] = useState<DeptCase[]>([])
  const [state, setState] = useState<LoadState>('loading')
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [opened, setOpened] = useState<DeptCase>()

  async function load() {
    setState('loading')
    const result = logIfFailed(await Dept_deptcasesService.getAll(), 'load cases')
    if (result.success && result.data) {
      setCases(result.data)
      setState('ready')
    } else {
      setError(result.error?.message ?? 'Dataverse returned no data.')
      setState('error')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function addCase() {
    if (!title.trim()) return
    const result = logIfFailed(
      await Dept_deptcasesService.create({ dept_name: title.trim(), statecode: 0 }),
      'create case',
    )
    if (result.success) {
      setTitle('')
      await load()
    } else {
      setError(result.error?.message ?? 'Create failed.')
      setState('error')
    }
  }

  async function openCase(id: string) {
    const result = logIfFailed(await Dept_deptcasesService.get(id), 'open case')
    if (result.success && result.data) {
      setOpened(result.data)
      setError('')
      return
    }

    setOpened(undefined)
    setError(result.error?.message ?? 'Case not found.')
    setState('error')
  }

  return (
    <main className="app">
      <h1>Dept Case App</h1>
      <p className="hint">
        Runs under the signed-in user's permissions. Without the Dept App User role, the first call to
        Dataverse fails.
      </p>

      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          void addCase()
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New case title"
          aria-label="New case title"
        />
        <button type="submit">Register case</button>
      </form>

      {state === 'loading' && <p>Loading cases…</p>}
      {state === 'error' && <p className="error">Dataverse error: {error}</p>}
      {state === 'ready' && cases.length === 0 && <p>No cases yet.</p>}
      {state === 'ready' && cases.length > 0 && (
        <ul>
          {cases.map((c) => (
            <li key={c.dept_deptcaseid}>
              <button type="button" className="link" onClick={() => void openCase(c.dept_deptcaseid)}>
                {c.dept_name ?? '(untitled)'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {opened && (
        <section className="opened">
          <h2>{opened.dept_name ?? '(untitled)'}</h2>
          <p>Status: {opened.statecodename ?? 'Unknown'}</p>
        </section>
      )}
    </main>
  )
}

export default App
