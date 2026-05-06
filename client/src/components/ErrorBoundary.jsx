import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        if (import.meta.env.DEV) {
            console.error('Route render failed:', error, info);
        }
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="card" style={{ margin: 'var(--space-xl)' }}>
                    <h2>Something went wrong</h2>
                    <p style={{ color: 'var(--text-secondary)', margin: 'var(--space-sm) 0 var(--space-lg)' }}>
                        This page could not render. Please refresh and try again.
                    </p>
                    <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
                        Reload Page
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
