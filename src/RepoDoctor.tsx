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

type ReadmeCheck = {
  label: string
  passed: boolean
  detail: string
}

type ReadmeReport = {
  status: 'found' | 'missing' | 'unavailable'
  checks: ReadmeCheck[]
  score: number
}

type LinkCheck = {
  url: string
  status: 'working' | 'broken' | 'unverified'
  detail: string
}

type Dependency = {
  name: string
  version: string
  latestVersion: string | null
  status: 'latest' | 'different' | 'unavailable'
}

type DependencyReport = {
  status: 'found' | 'missing' | 'unavailable'
  production: Dependency[]
  development: Dependency[]
}

function extractReadmeLinks(markdown: string): string[] {
  const links = new Set<string>()

  const markdownLinks = /\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g
  const plainUrls = /https?:\/\/[^\s<>)\]]+/g

  for (const match of markdown.matchAll(markdownLinks)) {
    links.add(match[1])
  }

  for (const match of markdown.matchAll(plainUrls)) {
    links.add(match[0].replace(/[.,!?;:]+$/, ''))
  }


  return [...links]
}

async function checkReadmeLinks(
  markdown: string
): Promise<LinkCheck[]> {
  const urls = extractReadmeLinks(markdown)

  return urls.map((url): LinkCheck => ({
    url,
    status: 'unverified',
    detail: 'Automatic link verification is unavailable. Open the URL to check it manually.'
  }))
}


function RepoDoctor() {

  const [repoUrl, setRepoUrl] = useState('')
  const [repo, setRepo] = useState<RepoData | null>(null)
  const [readmeReport, setReadmeReport] = useState<ReadmeReport | null>(null)
const [linkReport, setLinkReport] = useState<LinkCheck[]>([])  
const [dependencyReport, setDependencyReport] =
  useState<DependencyReport | null>(null)
const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

function isVersionWithinRange(
  declared: string,
  latest: string
): boolean | null {
  const clean = (value: string) =>
    value.replace(/^[=v]/, '').split('+')[0]

  const parse = (value: string) => {
    const match = clean(value).match(
      /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/
    )

    if (!match) return null

    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3]),
      prerelease: Boolean(match[4])
    }
  }

  const current = parse(latest)

  if (!current) return null

  const range = declared.trim()

  if (range === '*' || /^[xX]$/.test(range)) {
    return true
  }

  const operator = range[0]
  const versionText =
    operator === '^' || operator === '~'
      ? range.slice(1)
      : range

  const target = parse(versionText)

  if (!target) return null

  const currentValue = [
    current.major,
    current.minor,
    current.patch
  ]

  const targetValue = [
    target.major,
    target.minor,
    target.patch
  ]

  const compare = (
    a: number[],
    b: number[]
  ) => {
    for (let i = 0; i < 3; i++) {
      if (a[i] > b[i]) return 1
      if (a[i] < b[i]) return -1
    }
    return 0
  }

  if (
  !range.startsWith('^') &&
  !range.startsWith('~')
) {
  return compare(currentValue, targetValue) === 0
}

  if (operator === '^') {
    if (compare(currentValue, targetValue) < 0) return false

    let upper: number[]

    if (target.major > 0) {
      upper = [target.major + 1, 0, 0]
    } else if (target.minor > 0) {
      upper = [0, target.minor + 1, 0]
    } else {
      upper = [0, 0, target.patch + 1]
    }

    return compare(currentValue, upper) < 0
  }

  if (operator === '~') {
    return (
      compare(currentValue, targetValue) >= 0 &&
      compare(currentValue, [
        target.major,
        target.minor + 1,
        0
      ]) < 0
    )
  }

  return null
}

async function checkDependencyVersion(
  name: string,
  version: unknown
): Promise<Dependency> {
  const declaredVersion = String(version).trim()

  if (
    /^(workspace:|file:|link:|git\+|https?:|github:|bitbucket:|gitlab:|npm:)/i.test(
      declaredVersion
    )
  ) {
    return {
      name,
      version: declaredVersion,
      latestVersion: null,
      status: 'unavailable'
    }
  }

  try {
    const response = await fetch(
      `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`
    )

    if (!response.ok) {
      throw new Error('npm registry request failed')
    }

    const data = await response.json()
    const latestVersion =
      typeof data.version === 'string' ? data.version : null

    if (!latestVersion) {
      throw new Error('Latest version unavailable')
    }

    const compatible = isVersionWithinRange(
      declaredVersion,
      latestVersion
    )

    return {
      name,
      version: declaredVersion,
      latestVersion,
      status:
        compatible === true
          ? 'latest'
          : 'different'
    }
  } catch {
    return {
      name,
      version: declaredVersion,
      latestVersion: null,
      status: 'unavailable'
    }
  }
}

async function fetchDependencyReport(
  apiUrl: string
): Promise<DependencyReport> {
  try {
    const response = await fetch(`${apiUrl}/contents/package.json`)

    if (response.status === 404) {
      return {
        status: 'missing',
        production: [],
        development: []
      }
    }

    if (!response.ok) {
      return {
        status: 'unavailable',
        production: [],
        development: []
      }
    }

    const fileData = await response.json()

    if (fileData.encoding !== 'base64' || !fileData.content) {
      throw new Error('package.json content unavailable.')
    }

    const binary = atob(fileData.content.replace(/\s/g, ''))
    const bytes = Uint8Array.from(
      binary,
      character => character.charCodeAt(0)
    )

    const packageData = JSON.parse(
      new TextDecoder('utf-8').decode(bytes)
    )

    return {
      status: 'found',
      production: await Promise.all(
  Object.entries(packageData.dependencies || {}).map(
    ([name, version]) =>
      checkDependencyVersion(name, version)
  )
),
      development: await Promise.all(
  Object.entries(packageData.devDependencies || {}).map(
    ([name, version]) =>
      checkDependencyVersion(name, version)
  )
)
    }
  } catch {
    return {
      status: 'unavailable',
      production: [],
      development: []
    }
  }
}

  async function inspectRepository() {
    setMessage('')
    setRepo(null)
    setReadmeReport(null)
    setLinkReport([])
    setDependencyReport(null)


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
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`

      const response = await fetch(apiUrl)

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? 'Repository not found or it is private.'
            : `GitHub API error: ${response.status}`
        )
      }

      const data: RepoData = await response.json()
      setRepo(data)
      setDependencyReport(await fetchDependencyReport(apiUrl))
      setMessage('Repository information loaded successfully.')

      // Read README using GitHub's public API.
      try {
        const readmeResponse = await fetch(`${apiUrl}/readme`)

        if (readmeResponse.status === 404) {
          setReadmeReport({
            status: 'missing',
            checks: [],
            score: 0
          })
        } else if (!readmeResponse.ok) {
          setReadmeReport({
            status: 'unavailable',
            checks: [],
            score: 0
          })
        } else {
          const readmeData = await readmeResponse.json()

          if (readmeData.encoding !== 'base64' || !readmeData.content) {
            throw new Error('README content format is unavailable.')
          }

          const binary = atob(readmeData.content.replace(/\s/g, ''))
          const bytes = Uint8Array.from(
            binary,
            (character) => character.charCodeAt(0)
          )
          const readmeText = new TextDecoder('utf-8').decode(bytes)

          setLinkReport(await checkReadmeLinks(readmeText))          

          const checks: ReadmeCheck[] = [
            {
              label: 'Project description',
              passed: /^#{1,2}\s+.+/m.test(readmeText) ||
                Boolean(data.description),
              detail: 'A project heading or repository description should explain the project.'
            },
            {
              label: 'Installation instructions',
              passed: /installation|install|setup|getting started|npm install|pip install/i.test(readmeText),
              detail: 'Look for steps explaining how to install or set up the project.'
            },
            {
              label: 'Usage instructions',
              passed: /usage|how to use|quick start|examples|getting started/i.test(readmeText),
              detail: 'Look for instructions or examples explaining how to use the project.'
            },
            {
              label: 'License information',
              passed: /license|licence|apache-2\.0|mit license|gnu general public/i.test(readmeText),
              detail: 'Look for a license section or license reference in the README.'
            },
            {
              label: 'Contribution guidelines',
              passed: /contribut|pull request|code of conduct|development guidelines/i.test(readmeText),
              detail: 'Look for guidance explaining how people can contribute.'
            }
          ]

          const score = Math.round(
            (checks.filter((check) => check.passed).length / checks.length) * 100
          )

          setReadmeReport({
            status: 'found',
            checks,
            score
          })
        }
      } catch {
        setReadmeReport({
          status: 'unavailable',
          checks: [],
          score: 0
        })
      }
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

{dependencyReport && (
  <div className="readme-check">
    <span className="eyebrow">DEPENDENCY HEALTH CHECK</span>
    <h2>Dependency <span>Analysis</span></h2>

    {dependencyReport.status === 'missing' ? (
      <p className="repo-message">
        No package.json file found in this repository.
      </p>
    ) : dependencyReport.status === 'unavailable' ? (
      <p className="repo-message">
        Dependency information could not be loaded.
      </p>
    ) : (
      <>
        <div className="repo-stats">
          <div>
            <strong>{dependencyReport.production.length}</strong>
            <span>Production</span>
          </div>
          <div>
            <strong>{dependencyReport.development.length}</strong>
            <span>Development</span>
          </div>
          <div>
            <strong>
              {dependencyReport.production.length +
                dependencyReport.development.length}
            </strong>
            <span>Total</span>
          </div>
        </div>

        <h3>Production Dependencies</h3>
        {dependencyReport.production.length === 0 ? (
          <p>No production dependencies found.</p>
        ) : (
          <div className="readme-check-list">
  {dependencyReport.production.map((dependency) => (
    <div className="readme-check-item" key={dependency.name}>
      <strong>{dependency.name}</strong>

      <span>Declared: {dependency.version}</span>

      <span>
        Latest: {dependency.latestVersion ?? 'Unavailable'}
      </span>

      <span>
        Status: {
          dependency.status === 'latest'
            ? 'Within declared range'
            : dependency.status === 'different'
              ? 'Review version range'
              : 'Unavailable'
        }
      </span>
    </div>
  ))}
</div>
        )}

        <h3>Development Dependencies</h3>
        {dependencyReport.development.length === 0 ? (
          <p>No development dependencies found.</p>
        ) : (
          <div className="readme-check-list">
  {dependencyReport.development.map((dependency) => (
    <div className="readme-check-item" key={dependency.name}>
      <strong>{dependency.name}</strong>

      <span>Declared: {dependency.version}</span>

      <span>
        Latest: {dependency.latestVersion ?? 'Unavailable'}
      </span>

      <span>
        Status: {
          dependency.status === 'latest'
            ? 'Within declared range'
            : dependency.status === 'different'
              ? 'Review version range'
              : 'Unavailable'
        }
      </span>
    </div>
  ))}
</div>
        )}
      </>
    )}

    <p className="repo-note">
  Latest versions are retrieved from the npm registry.
  A different version does not automatically mean an update is compatible.
  This tool does not install packages or scan for vulnerabilities.
</p>
  </div>
)}

{readmeReport?.status === 'found' && (
  <div className="link-check">
    <span className="eyebrow">README LINK CHECK</span>
    <h2>Link <span>Analysis</span></h2>

    {linkReport.length === 0 ? (
      <p>No external links found in README.</p>
    ) : (
      <>
        <div className="link-check-summary">
          <span>
            Working: {linkReport.filter(link => link.status === 'working').length}
          </span>
          <span>
            Broken: {linkReport.filter(link => link.status === 'broken').length}
          </span>
          <span>
            Unverified: {linkReport.filter(link => link.status === 'unverified').length}
          </span>
        </div>

        <div className="link-check-list">
          {linkReport.map((link, index) => (
            <div className="link-check-item" key={`${link.url}-${index}`}>
              <div>
                <a href={link.url} target="_blank" rel="noreferrer">
                  {link.url}
                </a>
                <p>{link.detail}</p>
              </div>

              <span className={`link-${link.status}`}>
                {link.status}
              </span>
            </div>
          ))}
        </div>
      </>
    )}

    <p className="repo-note">
     Links are extracted from the README. Their live status is not automatically verified.
     Unverified does not mean broken.
    </p>
  </div>
)}


      {readmeReport && (
        <div className="readme-check">
          <span className="eyebrow">README QUALITY CHECK</span>
          <h2>README <span>Analysis</span></h2>

          {readmeReport.status === 'missing' ? (
            <p className="repo-message">
              README file was not found in this public repository.
            </p>
          ) : readmeReport.status === 'unavailable' ? (
            <p className="repo-message">
              README content could not be inspected. Try again later.
            </p>
          ) : (
            <>
              <div className="readme-score">
                <strong>{readmeReport.score}%</strong>
                <span>README checklist score</span>
              </div>

              <div className="readme-check-list">
                {readmeReport.checks.map((check) => (
                  <div className="readme-check-item" key={check.label}>
                    <div>
                      <strong>{check.label}</strong>
                      <p>{check.detail}</p>
                    </div>
                    <span className={check.passed ? 'check-pass' : 'check-fail'}>
                      {check.passed ? 'Found' : 'Missing'}
                    </span>
                  </div>
                ))}
              </div>

              <p className="repo-note">
                This score is based on simple README text checks. It is not
                a complete quality review or a security audit.
              </p>
            </>
          )}
        </div>
      )}

      <p className="repo-note">
        This tool reads public GitHub repository information only.
        It does not modify repositories or perform a security audit.
      </p>
    </section>
  )
}

export default RepoDoctor
