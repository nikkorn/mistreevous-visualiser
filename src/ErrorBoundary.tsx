import React from 'react';

import Alert from '@mui/material/Alert/Alert';

export type ErrorBoundaryProps = {
    /** When this value changes, any caught error is cleared and children are rendered again. */
    resetKey?: unknown;
    children?: React.ReactNode;
};

export type ErrorBoundaryState = {
    error: Error | null;
};

/**
 * Catches render errors in its children so that they don't unmount the whole app.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    public state: ErrorBoundaryState = { error: null };

    public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { error };
    }

    public componentDidUpdate(prevProps: ErrorBoundaryProps): void {
        if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
            this.setState({ error: null });
        }
    }

    public render(): React.ReactNode {
        if (this.state.error) {
            return <Alert severity="error">{`Failed to render the tree: ${this.state.error.message}`}</Alert>;
        }

        return this.props.children;
    }
}
