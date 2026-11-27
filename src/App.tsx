
import { useState } from 'react'
import './App.css'

const modules = [
  { icon: '🤖', name: 'AI Assistant', desc: 'Understand code and errors', tag: 'AI' },
  { icon: '🛡️', name: 'CyberSafe', desc: 'Learn cybersecurity safely', tag: 'SECURITY' },
  { icon: '🔐', name: 'Privacy Guard', desc: 'Explore your online privacy', tag: 'PRIVACY' },
  { icon: '🩺', name: 'Repo Doctor', desc: 'Check your GitHub projects', tag: 'DEVELOPER' },
  { icon: '📚', name: 'Learn AI', desc: 'Learn programming step by step', tag: 'LEARNING' },
  { icon: '⚡', name: 'Daily Tools', desc: 'Useful tools for everyday work', tag: 'TOOLS' },
]

function App() {
  const [activeTool, setActiveTool] = useState(false)
  const [json, setJson] = useState('{\n  "name": "NEXORA",\n  "status": "building"\n}')
  const [output, setOutput] = useState('')
  const [message, setMessage] = useState('')

  function processJSON(mode: 'format' | 'minify' | 'validate') {
    try {
      const parsed = JSON.parse(json)

      if (mode === 'minify') {
        setOutput(JSON.stringify(parsed))
      } else {
        setOutput(JSON.stringify(parsed, null, 2))
      }

      setMessage('✓ Valid JSON! Your data is correct.')
    } catch (error) {
      setOutput('')
      setMessage(
        '✕ Invalid JSON: ' +
        (error instanceof Error ? error.message : 'Unknown error')
      )
    }
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(output)
      setMessage('✓ Copied to clipboard!')
    } catch {
      setMessage('Copy unavailable. Please select and copy the result.')
    }
  }

  return (
    <main className="app">
      <header className="navbar">
        <a className="brand" href="#">
          <span className="brand-icon">N</span>
          NEXORA<span className="dot">.</span>
        </a>
        <button className="menu" onClick={() => setActiveTool(false)}>
          {activeTool ? '← Home' : '☰'}
        </button>
      </header>

      {activeTool ? (
        <section className="tool-page">
          <span className="eyebrow">NEXORA / DAILY TOOLS</span>
          <h1>JSON <span>Formatter</span></h1>
          <p>Format, validate and minify your JSON data.</p>

          <label className="field-label">INPUT JSON</label>
          <textarea
            className="json-area"
            value={json}
            onChange={(e) => setJson(e.target.value)}
            placeholder='Paste your JSON here...'
            spellCheck={false}
          />

          <div className="tool-buttons">
            <button onClick={() => processJSON('format')}>Format JSON</button>
            <button onClick={() => processJSON('validate')}>Validate</button>
            <button onClick={() => processJSON('minify')}>Minify</button>
          </div>

          {message && <p className="tool-message">{message}</p>}

          <label className="field-label">OUTPUT</label>
          <textarea
            className="json-area output-area"
            value={output}
            readOnly
            placeholder="Your result will appear here..."
            spellCheck={false}
          />

          <button className="primary copy-button" disabled={!output} onClick={copyResult}>
            Copy Result
          </button>
        </section>
      ) : (
        <>
          <section className="hero">
            <span className="eyebrow">✦ YOUR DIGITAL UNIVERSE</span>
            <h1>Everything you need.<br />
              <span>One platform.</span>
            </h1>
            <p>Smarter coding, safer internet and better learning. Welcome to your open-source digital workspace.</p>
            <button className="primary" onClick={() => document.getElementById('modules')?.scrollIntoView({ behavior: 'smooth' })}>
              Explore NEXORA ↗
            </button>
            <div className="status">● FREE & OPEN SOURCE</div>
          </section>

          <section className="modules" id="modules">
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR WORKSPACE</span>
                <h2>Explore Modules</h2>
              </div>
              <span className="count">06 MODULES</span>
            </div>

            <div className="module-grid">
              {modules.map((item) => (
                <article className="module-card" key={item.name}>
                  <div className="card-top">
                    <span className="module-icon">{item.icon}</span>
                    <span className="tag">{item.tag}</span>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.desc}</p>
                  {item.name === 'Daily Tools' ? (
                    <button className="card-link" onClick={() => setActiveTool(true)}>
                      Open JSON Tool ↗
                    </button>
                  ) : (
                    <span className="card-arrow">Coming soon</span>
                  )}
                </article>
              ))}
            </div>
          </section>

          <footer>
            <div className="brand"><span className="brand-icon">N</span> NEXORA<span className="dot">.</span></div>
            <p>Built for everyone. Powered by open source.</p>
            <span>© 2026 NEXORA · Apache 2.0</span>
          </footer>
        </>
      )}
    </main>
  )
}

export default App


