import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'

type Tab = 'home' | 'tasks' | 'play'
type Filter = 'all' | 'active' | 'done'
type GameState = 'idle' | 'waiting' | 'ready' | 'done'

interface Task {
  id: number
  text: string
  done: boolean
}

function useLocalStorage<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) : initial
    } catch { return initial }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)) }, [key, value])
  return [value, setValue]
}

function useTheme(): [string, () => void] {
  const [theme, setTheme] = useLocalStorage('theme', 'dark')
  useEffect(() => document.documentElement.setAttribute('data-theme', theme), [theme])
  const toggle = useCallback(() => setTheme((t: string) => t === 'dark' ? 'light' : 'dark'), [setTheme])
  return [theme, toggle]
}

function TaskRow({ task, onToggle, onDelete }: { task: Task; onToggle: () => void; onDelete: () => void }) {
  return (
    <div className={`task-row ${task.done ? 'done' : ''}`}>
      <button className={`task-check ${task.done ? 'checked' : ''}`} onClick={onToggle}>
        {task.done && <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7.5L5.5 11L12 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
      </button>
      <span className="task-text">{task.text}</span>
      <button className="task-x" onClick={onDelete}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
      </button>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useLocalStorage<Tab>('tab', 'home')
  const [theme, toggleTheme] = useTheme()
  const [tasks, setTasks] = useLocalStorage<Task[]>('tasks', [])
  const [input, setInput] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [game, setGame] = useState<GameState>('idle')
  const [result, setResult] = useState<number | null>(null)
  const [best, setBest] = useLocalStorage<number | null>('best', null)
  const readyAt = useRef(0)
  const timeoutId = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const addTask = () => {
    const v = input.trim()
    if (!v) return
    setTasks((prev: Task[]) => [...prev, { id: Date.now(), text: v, done: false }])
    setInput('')
  }

  const filtered = tasks.filter((t: Task) => {
    if (filter === 'active') return !t.done
    if (filter === 'done') return t.done
    return true
  })

  const startGame = () => {
    setGame('waiting')
    setResult(null)
    const delay = 1500 + Math.random() * 3000
    timeoutId.current = setTimeout(() => {
      readyAt.current = Date.now()
      setGame('ready')
    }, delay)
  }

  useEffect(() => {
    return () => { clearTimeout(timeoutId.current) }
  }, [])

  const handleGameClick = () => {
    if (game === 'ready') {
      const elapsed = Date.now() - readyAt.current
      setResult(elapsed)
      setGame('done')
      if (best === null || elapsed < best) setBest(elapsed)
    } else if (game === 'waiting') {
      clearTimeout(timeoutId.current)
      setResult(-1)
      setGame('done')
    }
  }

  return (
    <div className="app">
      <nav className="nav">
        <span className="nav-logo">✦ studio</span>
        <div className="nav-tabs">
          {(['home', 'tasks', 'play'] as Tab[]).map(t => (
            <button key={t} className={`nav-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'home' && '🏠'}
              {t === 'tasks' && '📋'}
              {t === 'play' && '🎮'}
              <span>{t.charAt(0).toUpperCase() + t.slice(1)}</span>
            </button>
          ))}
        </div>
        <button className="theme-btn" onClick={toggleTheme}>
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </nav>

      <main className="main">
        {tab === 'home' && (
          <section className="page fade-in">
            <div className="hero">
              <div className="hero-bg" />
              <h1 className="hero-title">
                <span className="gradient-text">Create. Build. Ship.</span>
              </h1>
              <p className="hero-sub">A pure frontend playground — React, TypeScript, Vite</p>
              <div className="hero-stats">
                {[
                  { label: 'Tasks', value: tasks.length },
                  { label: 'Done', value: tasks.filter((t: Task) => t.done).length },
                  { label: 'Best Reflex', value: best ? `${best}ms` : '—' },
                ].map(s => (
                  <div key={s.label} className="stat-card">
                    <span className="stat-val">{s.value}</span>
                    <span className="stat-lbl">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === 'tasks' && (
          <section className="page fade-in tasks-page">
            <h2 className="page-title">Tasks</h2>
            <div className="task-input-row">
              <input
                className="task-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTask()}
                placeholder="Add a task…"
              />
              <button className="btn" onClick={addTask}>Add</button>
            </div>
            <div className="filters">
              {(['all', 'active', 'done'] as Filter[]).map(f => (
                <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div className="task-list">
              {filtered.length === 0 ? (
                <p className="empty-state">
                  {tasks.length === 0 ? 'No tasks yet. Add one above!' : 'No tasks match this filter.'}
                </p>
              ) : (
                filtered.map((t: Task) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    onToggle={() => setTasks((prev: Task[]) => prev.map((x: Task) => x.id === t.id ? { ...x, done: !x.done } : x))}
                    onDelete={() => setTasks((prev: Task[]) => prev.filter((x: Task) => x.id !== t.id))}
                  />
                ))
              )}
            </div>
          </section>
        )}

        {tab === 'play' && (
          <section className="page fade-in play-page">
            <h2 className="page-title">Reaction Speed</h2>
            <p className="play-desc">Wait for the green flash, then click as fast as you can.</p>
            <div className="game-box" onClick={handleGameClick}>
              {game === 'idle' && (
                <div className="game-idle">
                  <p>Ready to test your reflexes?</p>
                  <button className="btn" onClick={e => { e.stopPropagation(); startGame() }}>Start</button>
                </div>
              )}
              {game === 'waiting' && (
                <div className="game-waiting">
                  <div className="spinner" />
                  <p>Wait for it…</p>
                </div>
              )}
              {game === 'ready' && (
                <div className="game-ready">
                  <span className="game-flash">CLICK NOW!</span>
                </div>
              )}
              {game === 'done' && (
                <div className="game-done">
                  {result === -1 ? (
                    <>
                      <p className="result-label fail">Too early!</p>
                      <p className="result-desc">Wait for the green screen.</p>
                    </>
                  ) : (
                    <>
                      <p className="result-label">{result}<small>ms</small></p>
                      {best !== null && result !== null && result <= best && (
                        <p className="result-best">🏆 New personal best!</p>
                      )}
                    </>
                  )}
                  <button className="btn" onClick={e => { e.stopPropagation(); startGame() }}>Try Again</button>
                </div>
              )}
            </div>
            {best !== null && game !== 'ready' && (
              <div className="best-badge">Best: <strong>{best}ms</strong></div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
