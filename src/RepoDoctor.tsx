import { useState } from 'react'

type RepoData = {
  name: string
  full_name: string
  description: string | null
  html_url: string
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  language: string | null
  default_branch: string
  created_at: string
  updated_at: string
}

function RepoDoctor() {
  const [repoUrl, setRepoUrl] = useState('')
  const [repo, setRepo] = useState<RepoData | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function inspectRepository() {
    setMessage('')
    setRepo(null)

    const match = repoUrl.trim().match(
      /^https:\/\/github\.com\/([^/\s]+)\/([^/\s?#]+)\/?$/
    )

    if (!match) {
      setMessage('Enter a valid public GitHub repository URL.')
      return
    }

    const [, owner, repository] = match
    setLoading(true)

    try {
      const response = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`
      )

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? 'Repository not found or it is private.'
            : `GitHub API error: ${response.status}`
        )
      }

      const data: RepoData = await response.json()
      setRepo(data)
      setMessage('Repository information loaded successfully.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to inspect this repository.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="tool-page repo-doctor">
      <span className="eyebrow">NEXORA / DEVELOPER TOOLS</span>

      <h1>Repo <span>Doctor</span></h1>

      <p>
        Inspect public GitHub repositories and understand their basic health.
      </p>

      <label className="field-label">GITHUB REPOSITORY URL</label>

      <input
        className="repo-input"
        type="url"
        value={repoUrl}
        onChange={(event) => setRepoUrl(event.target.value)}
        placeholder="https://github.com/username/repository"
      />

      <button
        className="primary-btn"
        onClick={inspectRepository}
        disabled={loading}
      >
        {loading ? 'Inspecting...' : 'Inspect Repository'}
      </button>

      {message && (
        <p className="repo-message" role="status">
          {message}
        </p>
      )}

      {repo && (
        <div className="repo-result">
          <div className="repo-result-heading">
            <span className="eyebrow">REPOSITORY FOUND</span>
            <h2>{repo.full_name}</h2>
            <p>{repo.description || 'No description available.'}</p>
            <a href={repo.html_url} target="_blank" rel="noreferrer">
              Open on GitHub ↗
            </a>
          </div>

          <div className="repo-stats">
            <div>
              <strong>{repo.stargazers_count}</strong>
              <span>Stars</span>
            </div>
            <div>
              <strong>{repo.forks_count}</strong>
              <span>Forks</span>
            </div>
            <div>
              <strong>{repo.open_issues_count}</strong>
              <span>Open Issues</span>
            </div>
          </div>

          <div className="repo-details">
            <p><strong>Language:</strong> {repo.language || 'Not specified'}</p>
            <p><strong>Default branch:</strong> {repo.default_branch}</p>
            <p><strong>Created:</strong> {new Date(repo.created_at).toLocaleDateString()}</p>
            <p><strong>Last updated:</strong> {new Date(repo.updated_at).toLocaleDateString()}</p>
          </div>
        </div>
      )}

      <p className="repo-note">
        This initial version reads public repository information only.
        It does not modify repositories or perform a security audit.
      </p>
    </section>
  )
}

export default RepoDoctor
