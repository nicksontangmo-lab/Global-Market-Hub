import React from 'react';

export default class AppErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('The app could not render.', error, info);
  }

  render() {
    if (this.state.error) {
      return <main className="auth-wrap"><section className="panel auth" role="alert">
        <h1>The page could not load</h1>
        <p>{this.state.error.message || 'An unexpected display error occurred.'}</p>
        <button className="button" onClick={() => window.location.reload()}>Reload page</button>
      </section></main>;
    }
    return this.props.children;
  }
}
