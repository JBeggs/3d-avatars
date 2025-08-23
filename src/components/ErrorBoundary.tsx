import { Component, type ReactNode, type ErrorInfo } from 'react'
import { Html } from '@react-three/drei'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Model loading error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <Html center>
            <div className="error-boundary">
              <h3>⚠️ Model Loading Error</h3>
              <p>There was an error loading the 3D model.</p>
              <details>
                <summary>Error Details</summary>
                <pre>{this.state.error?.toString()}</pre>
              </details>
              <button onClick={() => this.setState({ hasError: false, error: undefined })}>
                Try Again
              </button>
            </div>
          </Html>
        )
      )
    }

    return this.props.children
  }
}
