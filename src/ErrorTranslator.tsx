import { useState } from 'react'

type ErrorInfo = {
  title: string
  meaning: string
  cause: string
  solution: string
}

const errorDatabase: Record<string, ErrorInfo> = {
  ReferenceError: {
    title: 'Reference Error',
    meaning: 'Your code is trying to use a variable that JavaScript cannot find.',
    cause: 'The variable may not have been declared, may have a spelling mistake, or may be outside its scope.',
    solution: 'Check the variable name and make sure it is declared before you use it.',
  },
  TypeError: {
    title: 'Type Error',
    meaning: 'Your code is trying to perform an operation that is not valid for that value.',
    cause: 'You may be using an incorrect data type or accessing a property that does not exist.',
    solution: 'Check the value and its data type before performing the operation.',
  },
  SyntaxError: {
    title: 'Syntax Error',
    meaning: 'JavaScript cannot understand the structure of your code.',
    cause: 'There may be a missing bracket, quotation mark, comma, or an incorrect keyword.',
    solution: 'Check the line mentioned in the error and review your brackets, quotes, and punctuation.',
  },
  RangeError: {
    title: 'Range Error',
    meaning: 'A value is outside the range that a JavaScript operation accepts.',
    cause: 'A number or value may be too large, too small, or outside an allowed range.',
    solution: 'Check the allowed range and provide a valid value.',
  },
  URIError: {
    title: 'URI Error',
    meaning: 'JavaScript could not process a Uniform Resource Identifier correctly.',
    cause: 'A URI encoding or decoding operation may contain invalid characters.',
    solution: 'Check the URI string and use valid encoding before processing it.',
  },
  EvalError: {
    title: 'Eval Error',
    meaning: 'This error is associated with the eval() function.',
    cause: 'A problem may have occurred while using eval().',
    solution: 'Review the expression and consider safer alternatives to eval().',
  },
}

function identifyError(input: string): ErrorInfo | null {
  const match = input.match(
    /\b(ReferenceError|TypeError|SyntaxError|RangeError|URIError|EvalError)\b/i
  )

  if (!match) return null

  const key = Object.keys(errorDatabase).find(
    (name) => name.toLowerCase() === match[1].toLowerCase()
  )

  return key ? errorDatabase[key] : null
}

function ErrorTranslator() {
  const [errorInput, setErrorInput] = useState('')
  const [result, setResult] = useState<ErrorInfo | null>(null)
  const [message, setMessage] = useState('')

  function translateError() {
    if (!errorInput.trim()) {
      setResult(null)
      setMessage('Please paste a JavaScript error first.')
      return
    }

    const detected = identifyError(errorInput)

    if (!detected) {
      setResult(null)
      setMessage('Error type not recognized yet. Try a common JavaScript error.')
      return
    }

    setResult(detected)
    setMessage('Error type detected successfully.')
  }

  async function copyExplanation() {
    if (!result) return

    const explanation =
      `${result.title}\n\nMeaning: ${result.meaning}\n\nPossible cause: ${result.cause}\n\nSuggested solution: ${result.solution}`

    try {
      await navigator.clipboard.writeText(explanation)
      setMessage('Explanation copied successfully!')
    } catch {
      setMessage('Clipboard unavailable. Please copy the explanation manually.')
    }
  }

  function clearTranslator() {
    setErrorInput('')
    setResult(null)
    setMessage('')
  }

  return (
    <section className="tool-page">
      <span className="eyebrow">NEXORA / DEVELOPER TOOLS</span>
      <h1>Error <span>Translator</span></h1>
      <p>Understand common JavaScript errors in simple English.</p>

      <label className="field-label">PASTE YOUR ERROR</label>

      <textarea
        className="json-area error-input"
        value={errorInput}
        onChange={(event) => {
          setErrorInput(event.target.value)
          setMessage('')
          setResult(null)
        }}
        placeholder={'Example: ReferenceError: username is not defined'}
        spellCheck={false}
      />

      <div className="tool-buttons">
        <button onClick={translateError}>Translate Error</button>
        <button onClick={clearTranslator}>Clear</button>
      </div>

      {message && <p className="tool-message">{message}</p>}

      {result && (
        <article className="error-result">
          <div className="error-result-heading">
            <span className="eyebrow">DETECTED ERROR</span>
            <span className="error-status">Recognized</span>
          </div>

          <h2>{result.title}</h2>

          <div className="error-detail">
            <h3>What does it mean?</h3>
            <p>{result.meaning}</p>
          </div>

          <div className="error-detail">
            <h3>Possible cause</h3>
            <p>{result.cause}</p>
          </div>

          <div className="error-detail">
            <h3>Suggested solution</h3>
            <p>{result.solution}</p>
          </div>

          <button className="primary error-copy" onClick={copyExplanation}>
            Copy Explanation
          </button>
        </article>
      )}

      <p className="error-note">
        Note: This is a basic offline translator. It recognizes selected
        JavaScript error types and does not execute or debug your code.
      </p>
    </section>
  )
}

export default ErrorTranslator
