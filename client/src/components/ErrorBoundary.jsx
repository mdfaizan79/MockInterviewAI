import { Component } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

/**
 * Catches render-time errors so a single broken page does not blank the
 * whole application. The captured error is logged to the console and shown
 * to the user with recovery actions.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    this.setState({ info })
    console.error('Unhandled UI error:', error, info)
  }

  handleReset = () => {
    this.setState({ error: null, info: null })
    window.location.assign('/')
  }

  render() {
    const { error, info } = this.state
    if (!error) return this.props.children

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-red-100 dark:border-red-900/50 rounded-3xl p-8 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Something went wrong</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            This page hit an unexpected error. You can go back to the home page and try again.
          </p>
          <pre className="text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 mb-6 overflow-auto max-h-40 text-red-600 dark:text-red-400 whitespace-pre-wrap">
            {error?.message || String(error)}
            {info?.componentStack ? `\n${info.componentStack.split('\n').slice(0, 6).join('\n')}` : ''}
          </pre>
          <div className="flex gap-3">
            <button onClick={this.handleReset} className="btn-primary flex items-center gap-2">
              <Home className="w-4 h-4" /> Go Home
            </button>
            <button onClick={() => window.location.reload()} className="btn-secondary flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> Reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}
