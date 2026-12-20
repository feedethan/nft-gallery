import { Component } from "react";

/**
 * Catches render-time errors in the 3D scene (e.g. a texture load
 * failure) and shows a fallback instead of unmounting the whole app.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Gallery error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>展厅加载失败</h2>
          <p>资源加载出现问题，请刷新页面重试。</p>
          <button onClick={() => window.location.reload()}>刷新</button>
        </div>
      );
    }
    return this.props.children;
  }
}
