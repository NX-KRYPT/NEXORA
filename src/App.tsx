import { useEffect, useState } from 'react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { diffWords } from 'diff'
import './App.css'
import ErrorTranslator from './ErrorTranslator'
import RepoDoctor from './RepoDoctor'

type Snippet = {
  id: string
  title: string
  language: string
  code: string
}

const modules = [
  { icon: '🤖', name: 'AI Assistant', desc: 'Understand code and errors', tag: 'AI' },
  { icon: '🛡️', name: 'CyberSafe', desc: 'Learn cybersecurity safely', tag: 'SECURITY' },
  { icon: '🔐', name: 'Privacy Guard', desc: 'Explore your online privacy', tag: 'PRIVACY' },
  { icon: '🩺', name: 'Repo Doctor', desc: 'Check your GitHub projects', tag: 'DEVELOPER' },
  { icon: '📚', name: 'Learn AI', desc: 'Learn programming step by step', tag: 'LEARNING' },
  { icon: '⚡', name: 'Daily Tools', desc: 'Useful tools for everyday work', tag: 'TOOLS' },
]

function App() {
  const [activeTool, setActiveTool] = useState<
    'home' | 'json' | 'markdown' | 'compare' | 'snippets' | 'error' | 'repo'
  >('home')

  const [json, setJson] = useState('{\n  "name": "NEXORA",\n  "status": "building"\n}')
  const [output, setOutput] = useState('')
  const [message, setMessage] = useState('')

  const [markdown, setMarkdown] = useState(
    '# Welcome to NEXORA\n\nThis is **Markdown Preview**.\n\n- Easy to use\n- Live preview\n\nWrite some Markdown here!'
  )

  const [originalText, setOriginalText] = useState('')
  const [modifiedText, setModifiedText] = useState('')
  const [comparison, setComparison] = useState<ReturnType<typeof diffWords>>([])

  const [snippets, setSnippets] = useState<Snippet[]>(() => {
    try {
      const saved = localStorage.getItem('nexora-snippets')
      return saved ? JSON.parse(saved) as Snippet[] : []
    } catch {
      return []
    }
  })

  const [snippetTitle, setSnippetTitle] = useState('')
  const [snippetLanguage, setSnippetLanguage] = useState('JavaScript')
  const [snippetCode, setSnippetCode] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem('nexora-snippets', JSON.stringify(snippets))
    } catch {
      setMessage('Unable to save snippets in this browser.')
    }
  }, [snippets])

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

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown)
      setMessage('✓ Markdown copied!')
    } catch {
      setMessage('Copy unavailable. Please select and copy the text.')
    }
  }

  function compareTexts() {
    const result = diffWords(originalText, modifiedText)
    setComparison(result)
    setMessage('✓ Text comparison completed!')
  }

  function addSnippet() {
    if (!snippetTitle.trim() || !snippetCode.trim()) {
      setMessage('Please enter a title and some code.')
      return
    }

    const newSnippet: Snippet = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: snippetTitle.trim(),
      language: snippetLanguage,
      code: snippetCode,
    }

    setSnippets((current) => [newSnippet, ...current])
    setSnippetTitle('')
    setSnippetCode('')
    setMessage('✓ Snippet saved successfully!')
  }

  async function copySnippet(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setMessage('✓ Snippet copied!')
    } catch {
      setMessage('Copy unavailable. Please select and copy the code.')
    }
  }

  function deleteSnippet(id: string) {
    setSnippets((current) => current.filter((snippet) => snippet.id !== id))
    setMessage('Snippet deleted.')
  }

  const previewHTML = DOMPurify.sanitize(
    marked.parse(markdown, { async: false })
  )

  return (
    <main className="app">
      <header className="navbar">
        <a className="brand" href="#" onClick={() => setActiveTool('home')}>
          <span className="brand-icon">N</span>
          NEXORA<span className="dot">.</span>
        </a>

        <button className="menu" onClick={() => setActiveTool('home')}>
          {activeTool === 'home' ? '☰' : '← Home'}
        </button>
      </header>

      {activeTool === 'repo' ? (
        <RepoDoctor />
      ) : activeTool === 'error' ? (
        <ErrorTranslator />
      ) : activeTool === 'compare' ? (
        <section className="tool-page">
          <span className="eyebrow">NEXORA / DAILY TOOLS</span>
          <h1>Text <span>Comparison</span></h1>
          <p>Compare two text versions and find what changed.</p>

          <label className="field-label">ORIGINAL TEXT</label>
          <textarea
            className="json-area"
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            placeholder="Enter original text..."
            spellCheck={false}
          />

          <label className="field-label">MODIFIED TEXT</label>
          <textarea
            className="json-area"
            value={modifiedText}
            onChange={(e) => setModifiedText(e.target.value)}
            placeholder="Enter modified text..."
            spellCheck={false}
          />

          <div className="tool-buttons">
            <button onClick={compareTexts}>Compare Texts</button>
            <button onClick={() => {
              setOriginalText('')
              setModifiedText('')
              setComparison([])
              setMessage('')
            }}>
              Clear
            </button>
          </div>

          {message && <p className="tool-message">{message}</p>}

          {comparison.length > 0 && (
            <>
              <label className="field-label">COMPARISON RESULT</label>
              <article className="comparison-result">
                {comparison.map((part, index) => (
                  <span
                    key={index}
                    className={
                      part.added
                        ? 'diff-added'
                        : part.removed
                          ? 'diff-removed'
                          : 'diff-unchanged'
                    }
                  >
                    {part.value}
                  </span>
                ))}
              </article>

              <div className="diff-legend">
                <span className="diff-added">Added text</span>
                <span className="diff-removed">Removed text</span>
                <span>Unchanged text</span>
              </div>
            </>
          )}
        </section>
      ) : activeTool === 'json' ? (
        <section className="tool-page">
          <span className="eyebrow">NEXORA / DAILY TOOLS</span>
          <h1>JSON <span>Formatter</span></h1>
          <p>Format, validate and minify your JSON data.</p>

          <label className="field-label">INPUT JSON</label>
          <textarea
            className="json-area"
            value={json}
            onChange={(e) => setJson(e.target.value)}
            placeholder="Paste your JSON here..."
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

          <button
            className="primary copy-button"
            disabled={!output}
            onClick={copyResult}
          >
            Copy Result
          </button>
        </section>
      ) : activeTool === 'markdown' ? (
        <section className="tool-page">
          <span className="eyebrow">NEXORA / DAILY TOOLS</span>
          <h1>Markdown <span>Preview</span></h1>
          <p>Write Markdown and see your formatted result instantly.</p>

          <label className="field-label">MARKDOWN INPUT</label>
          <textarea
            className="json-area markdown-editor"
            value={markdown}
            onChange={(e) => {
              setMarkdown(e.target.value)
              setMessage('')
            }}
            placeholder="Write Markdown here..."
            spellCheck={false}
          />

          <div className="tool-buttons">
            <button onClick={() => {
              setMarkdown('')
              setMessage('')
            }}>
              Clear
            </button>
            <button onClick={copyMarkdown}>Copy Markdown</button>
          </div>

          {message && <p className="tool-message">{message}</p>}

          <label className="field-label">LIVE PREVIEW</label>
          <article
            className="markdown-preview"
            dangerouslySetInnerHTML={{ __html: previewHTML }}
          />
        </section>
      ) : activeTool === 'snippets' ? (
        <section className="tool-page">
          <span className="eyebrow">NEXORA / DAILY TOOLS</span>
          <h1>Code Snippet <span>Manager</span></h1>
          <p>Save, organize and copy your useful code snippets.</p>

          <label className="field-label">SNIPPET TITLE</label>
          <input
            className="snippet-input"
            value={snippetTitle}
            onChange={(e) => setSnippetTitle(e.target.value)}
            placeholder="Example: My JavaScript function"
          />

          <label className="field-label">PROGRAMMING LANGUAGE</label>
          <select
            className="snippet-input"
            value={snippetLanguage}
            onChange={(e) => setSnippetLanguage(e.target.value)}
          >
            <option>JavaScript</option>
            <option>TypeScript</option>
            <option>HTML</option>
            <option>CSS</option>
            <option>Python</option>
            <option>Java</option>
            <option>C</option>
            <option>C++</option>
            <option>PHP</option>
            <option>SQL</option>
            <option>JSON</option>
            <option>Bash</option>
            <option>Other</option>
          </select>

          <label className="field-label">YOUR CODE</label>
          <textarea
            className="json-area snippet-editor"
            value={snippetCode}
            onChange={(e) => setSnippetCode(e.target.value)}
            placeholder="Paste or write your code here..."
            spellCheck={false}
          />

          <div className="tool-buttons">
            <button onClick={addSnippet}>Save Snippet</button>
            <button onClick={() => {
              setSnippetTitle('')
              setSnippetCode('')
              setMessage('')
            }}>
              Clear
            </button>
          </div>

          {message && <p className="tool-message">{message}</p>}

          <div className="snippet-heading">
            <label className="field-label">SAVED SNIPPETS</label>
            <span className="count">{snippets.length} SAVED</span>
          </div>

          {snippets.length === 0 ? (
            <p className="snippet-empty">
              No snippets saved yet. Add your first code snippet above.
            </p>
          ) : (
            <div className="snippet-list">
              {snippets.map((snippet) => (
                <article className="snippet-card" key={snippet.id}>
                  <div className="snippet-card-top">
                    <h3>{snippet.title}</h3>
                    <span className="tag">{snippet.language}</span>
                  </div>

                  <pre className="snippet-code"><code>{snippet.code}</code></pre>

                  <div className="tool-buttons snippet-actions">
                    <button onClick={() => copySnippet(snippet.code)}>
                      Copy Code
                    </button>
                    <button onClick={() => deleteSnippet(snippet.id)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="hero">
            <span className="eyebrow">✦ YOUR DIGITAL UNIVERSE</span>
            <h1>
              Everything you need.<br />
              <span>One platform.</span>
            </h1>
            <p>
              Smarter coding, safer internet and better learning.
              Welcome to your open-source digital workspace.
            </p>
            <button
              className="primary"
              onClick={() => document.getElementById('modules')?.scrollIntoView({ behavior: 'smooth' })}
            >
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
                    <div className="daily-tool-links">
                      <button
                        className="card-link"
                        onClick={() => {
                          setMessage('')
                          setActiveTool('json')
                        }}
                      >
                        JSON Formatter ↗
                      </button>

                      <button
                        className="card-link"
                        onClick={() => {
                          setMessage('')
                          setActiveTool('markdown')
                        }}
                      >
                        Markdown Preview ↗
                      </button>

                      <button
                        className="card-link"
                        onClick={() => {
                          setMessage('')
                          setActiveTool('compare')
                        }}
                      >
                        Text Comparison ↗
                      </button>

                      <button
                        className="card-link"
                        onClick={() => {
                          setMessage('')
                          setActiveTool('snippets')
                        }}
                      >
                        Code Snippet Manager ↗
                      </button>

                      <button
                        className="card-link"
                        onClick={() => {
                          setMessage('')
                          setActiveTool('error')
                        }}
                      >
                        Error Translator ↗
                      </button>
                    </div>
                  ) : item.name === 'Repo Doctor' ? (
                    <button
                      className="card-link"
                      onClick={() => {
                        setMessage('')
                        setActiveTool('repo')
                      }}
                    >
                      Open Repo Doctor ↗
                    </button>
                  ) : (
                    <span className="card-arrow">Coming soon</span>
                  )}
                </article>
              ))}
            </div>
          </section>

          <footer>
            <div className="brand">
              <span className="brand-icon">N</span>
              NEXORA<span className="dot">.</span>
            </div>
            <p>Built for everyone. Powered by open source.</p>
            <span>© 2026 NEXORA · Apache 2.0</span>
          </footer>
        </>
      )}
    </main>
  )
}

export default App
