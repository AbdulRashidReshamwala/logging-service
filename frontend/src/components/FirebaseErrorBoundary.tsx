import React from 'react';

interface FirebaseErrorBoundaryProps {
    children: React.ReactNode;
}

interface FirebaseErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}

class FirebaseErrorBoundary extends React.Component<
    FirebaseErrorBoundaryProps,
    FirebaseErrorBoundaryState
> {
    constructor(props: FirebaseErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error('Firebase configuration error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError && this.state.error?.message.includes('Firebase Configuration Error')) {
            return (
                <div className="min-h-screen bg-gray-50 dark:bg-grafana-dark flex items-center justify-center px-4">
                    <div className="max-w-2xl w-full">
                        <div className="bg-white dark:bg-grafana-panel rounded-lg shadow-lg border border-red-200 dark:border-red-800">
                            <div className="px-6 py-8">
                                {/* Error Icon */}
                                <div className="flex justify-center mb-6">
                                    <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                                        <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.96-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Title */}
                                <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-grafana-text mb-4">
                                    🔥 Firebase Configuration Required
                                </h1>

                                {/* Error Message */}
                                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
                                    <pre className="text-sm text-red-800 dark:text-red-200 whitespace-pre-wrap font-mono">
                                        {this.state.error?.message}
                                    </pre>
                                </div>

                                {/* Instructions */}
                                <div className="space-y-4">
                                    <h2 className="text-lg font-semibold text-gray-900 dark:text-grafana-text">
                                        Quick Setup Instructions:
                                    </h2>

                                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                                        <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800 dark:text-blue-200">
                                            <li>Visit <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="underline">Firebase Console</a></li>
                                            <li>Create a new project or select an existing one</li>
                                            <li>Go to Project Settings → General → Your apps</li>
                                            <li>Add a web app (if you haven't already)</li>
                                            <li>Copy the configuration values</li>
                                            <li>Update your <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">.env</code> file with the actual values</li>
                                            <li>Enable Authentication → Sign-in method → Google</li>
                                            <li>Restart your development server</li>
                                        </ol>
                                    </div>

                                    <button
                                        onClick={() => window.location.reload()}
                                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                        Reload Page After Configuration
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default FirebaseErrorBoundary; 