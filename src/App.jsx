import { useMemo, useState } from 'react'

const GRID_SIZE = 5
const FREE_INDEX = Math.floor((GRID_SIZE * GRID_SIZE) / 2)
const DEFAULT_PHRASES = [
  'Ship it',
  'Quick sync',
  'Low-hanging fruit',
  'Circle back',
  'Action items',
  'Hard stop',
  'Deep dive',
  'Align on scope',
  'Parking lot',
  'Raise the bar',
  'Move the needle',
  'North star',
  'Customer obsession',
  'Strategic bet',
  'Scalable solution',
  'Edge case',
  'Timeline risk',
  'Capacity planning',
  'Tech debt',
  'MVP first',
  'Guardrails',
  'Bandwidth',
  'Blocker',
  'Stretch goal',
  'Retro note',
  'Milestone',
  'Deliverable',
  'Success metric',
  'Experiment',
  'Go-live',
  'Own the outcome',
  'Raise a ticket',
  'Rollout plan',
  'Postmortem',
  'Product-market fit',
  'Stakeholder update',
  'Shipping lane',
  'Quality bar',
  'Impact over effort',
  'Weekly cadence',
]
const STORAGE_KEY = 'bingo-phrases'

const shuffle = (items) => {
  const array = [...items]
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

const parsePhrases = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

const buildPhrasePool = (customPhrases) => {
  const pool = []
  const seen = new Set()
  const combined = [...customPhrases, ...DEFAULT_PHRASES]
  combined.forEach((phrase) => {
    if (!seen.has(phrase)) {
      seen.add(phrase)
      pool.push(phrase)
    }
  })
  return pool
}

const ensurePhraseCount = (phrases, needed) => {
  if (phrases.length >= needed) {
    return phrases
  }
  const expanded = [...phrases]
  while (expanded.length < needed) {
    expanded.push(...shuffle(phrases))
  }
  return expanded
}

const createBoard = (customPhrases) => {
  const needed = GRID_SIZE * GRID_SIZE - 1
  const phrasePool = buildPhrasePool(customPhrases)
  const phrases = ensurePhraseCount(shuffle(phrasePool), needed).slice(0, needed)
  const board = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => {
    if (index === FREE_INDEX) {
      return {
        id: `free-${index}`,
        label: 'FREE',
        marked: true,
        isFree: true,
      }
    }

    const phraseIndex = index > FREE_INDEX ? index - 1 : index
    return {
      id: `${phraseIndex}-${phrases[phraseIndex]}`,
      label: phrases[phraseIndex],
      marked: false,
      isFree: false,
    }
  })

  return board
}

const buildLines = () => {
  const lines = []
  for (let row = 0; row < GRID_SIZE; row += 1) {
    const start = row * GRID_SIZE
    lines.push(
      Array.from({ length: GRID_SIZE }, (_, col) => start + col),
    )
  }
  for (let col = 0; col < GRID_SIZE; col += 1) {
    lines.push(
      Array.from({ length: GRID_SIZE }, (_, row) => row * GRID_SIZE + col),
    )
  }
  lines.push(Array.from({ length: GRID_SIZE }, (_, i) => i * GRID_SIZE + i))
  lines.push(
    Array.from({ length: GRID_SIZE }, (_, i) => i * GRID_SIZE + (GRID_SIZE - 1 - i)),
  )
  return lines
}

const LINES = buildLines()

const getWinningLines = (board) =>
  LINES.filter((line) => line.every((index) => board[index]?.marked))

function App() {
  const [phraseText, setPhraseText] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ?? DEFAULT_PHRASES.join('\n')
  })
  const [phrases, setPhrases] = useState(() => parsePhrases(phraseText))
  const [board, setBoard] = useState(() => createBoard(phrases))
  const winningLines = useMemo(() => getWinningLines(board), [board])
  const winningIndices = useMemo(
    () => new Set(winningLines.flat()),
    [winningLines],
  )
  const hasBingo = winningLines.length > 0

  const toggleSquare = (index) => {
    setBoard((prev) =>
      prev.map((square, squareIndex) => {
        if (squareIndex !== index || square.isFree) {
          return square
        }
        return { ...square, marked: !square.marked }
      }),
    )
  }

  const resetBoard = () => {
    setBoard(createBoard(phrases))
  }

  const applyPhrases = () => {
    const parsed = parsePhrases(phraseText)
    const nextPhrases = parsed.length > 0 ? parsed : DEFAULT_PHRASES
    setPhrases(nextPhrases)
    setPhraseText(nextPhrases.join('\n'))
    localStorage.setItem(STORAGE_KEY, nextPhrases.join('\n'))
    setBoard(createBoard(nextPhrases))
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <p className="eyebrow">Local Bingo</p>
          <h1>CTO Meeting Bingo</h1>
          <p className="subtitle">Mark squares as they happen. First line wins.</p>
        </div>
        <div className="header-actions">
          <button className="reset ghost" onClick={resetBoard} type="button">
            New game
          </button>
          <button className="reset" onClick={applyPhrases} type="button">
            Update phrases
          </button>
        </div>
      </header>

      <section className="settings">
        <div>
          <h2>Phrase list</h2>
          <p className="subtitle">
            Enter one phrase per line. Updates are saved locally.
          </p>
        </div>
        <div className="settings-body">
          <textarea
            value={phraseText}
            onChange={(event) => setPhraseText(event.target.value)}
            rows={6}
            spellCheck={false}
          />
          <div className="settings-meta">
            {parsePhrases(phraseText).length} phrases
          </div>
        </div>
      </section>

      <section className="status" aria-live="polite">
        <span className={hasBingo ? 'bingo on' : 'bingo'}>
          {hasBingo ? 'Bingo!' : 'No bingo yet'}
        </span>
        <span className="status-detail">
          {hasBingo
            ? `${winningLines.length} line${winningLines.length > 1 ? 's' : ''} completed`
            : 'Complete any row, column, or diagonal'}
        </span>
      </section>

      <main className="board" role="grid">
        {board.map((square, index) => {
          const classes = [
            'tile',
            square.marked ? 'marked' : '',
            square.isFree ? 'free' : '',
            winningIndices.has(index) ? 'winning' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={square.id}
              className={classes}
              type="button"
              onClick={() => toggleSquare(index)}
              aria-pressed={square.marked}
              aria-disabled={square.isFree}
            >
              {square.label}
            </button>
          )
        })}
      </main>
    </div>
  )
}

export default App
