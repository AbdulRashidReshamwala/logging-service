import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const UserProfile: React.FC = () => {
  const { user, signOut } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  if (!user) return null;

  const handleSignOut = async () => {
    try {
      await signOut();
      setIsDropdownOpen(false);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return user.email?.charAt(0).toUpperCase() || 'U';
    return name
      .split(' ')
      .map(n => n.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Function to check if we should show profile image (avoid CORS issues in development)
  const shouldShowProfileImage = (photoURL: string | null): boolean => {
    if (!photoURL) return false;

    // In development (localhost), Google images often have CORS issues
    const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isGoogleImage = photoURL.includes('googleusercontent.com');

    // if (isDevelopment && isGoogleImage) {
    //   console.log('Skipping Google profile image in development due to CORS policy');
    //   return false;
    // }

    return true;
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center space-x-2 text-sm rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-grafana-darker transition-colors"
      >
        {shouldShowProfileImage(user.photoURL) ? (
          <img
            src={user.photoURL!}
            alt={user.displayName || user.email || 'User'}
            className="w-7 h-7 rounded-full border border-gray-200 dark:border-grafana-border"
            referrerPolicy="no-referrer"
            crossOrigin="anonymous"
            onError={(e) => {
              console.log('Profile image failed to load:', user.photoURL);
              // Replace with initials fallback
              const parent = e.currentTarget.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div class="w-7 h-7 bg-grafana-accent text-white rounded-full flex items-center justify-center text-xs font-semibold">
                    ${getInitials(user.displayName)}
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div className="w-7 h-7 bg-grafana-accent text-white rounded-full flex items-center justify-center text-xs font-semibold">
            {getInitials(user.displayName)}
          </div>
        )}

        <div className="hidden sm:block text-left">
          <div className="text-xs font-medium text-gray-900 dark:text-grafana-text truncate max-w-24">
            {user.displayName || user.email?.split('@')[0]}
          </div>
          <div className="text-xs text-gray-500 dark:text-grafana-text-secondary truncate max-w-24">
            {user.email?.split('@')[1]}
          </div>
        </div>

        <svg className="w-3 h-3 text-gray-500 dark:text-grafana-text-secondary" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {isDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsDropdownOpen(false)}
          ></div>

          <div className="absolute right-0 top-full mt-1 w-64 bg-white dark:bg-grafana-panel rounded-lg shadow-lg border border-gray-200 dark:border-grafana-border z-20">
            <div className="p-4 border-b border-gray-200 dark:border-grafana-border">
              <div className="flex items-center space-x-3">
                {shouldShowProfileImage(user.photoURL) ? (
                  <img
                    src={user.photoURL!}
                    alt={user.displayName || user.email || 'User'}
                    className="w-10 h-10 rounded-full border border-gray-200 dark:border-grafana-border"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    onError={(e) => {
                      console.log('Dropdown profile image failed to load:', user.photoURL);
                      // Replace with initials fallback
                      const parent = e.currentTarget.parentElement;
                      if (parent) {
                        const initialsDiv = document.createElement('div');
                        initialsDiv.className = 'w-10 h-10 bg-grafana-accent text-white rounded-full flex items-center justify-center font-semibold';
                        initialsDiv.textContent = getInitials(user.displayName);
                        parent.replaceChild(initialsDiv, e.currentTarget);
                      }
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 bg-grafana-accent text-white rounded-full flex items-center justify-center font-semibold">
                    {getInitials(user.displayName)}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-grafana-text truncate">
                    {user.displayName || 'User'}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-grafana-text-secondary truncate">
                    {user.email}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2">
              <button
                onClick={handleSignOut}
                className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default UserProfile;