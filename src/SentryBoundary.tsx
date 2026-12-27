'use client';

import { captureException, isInitialized } from '@sentry/browser';
import { Component, type ReactNode } from 'react';

export default class SentryBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (isInitialized()) captureException(error, { tags: { boundary: 'react' } });
  }

  render() {
    const { failed } = this.state;
    const { children } = this.props;
    if (!failed) return children;
    return (
      <section role="alert" dir="rtl" lang="fa">
        <p>در نمایش این بخش مشکلی پیش آمد.</p>
        <button type="button" onClick={() => this.setState({ failed: false })}>
          تلاش مجدد
        </button>
      </section>
    );
  }
}
