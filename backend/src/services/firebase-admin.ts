import * as admin from 'firebase-admin';

class FirebaseAdminService {
  private app: admin.app.App | null = null;
  private allowedDomain: string;

  constructor() {
    this.allowedDomain = process.env.ALLOWED_DOMAIN || 'reclaimprotocol.org';
    this.initializeApp();
  }

  private initializeApp() {
    try {
      // Initialize Firebase Admin with service account JSON file or environment credentials
      if (!admin.apps.length) {
        let credential: admin.credential.Credential;

        // Try to load from service account JSON file first
        try {
          const serviceAccountPath = './reclaim-logs-explorer-firebase-adminsdk-fbsvc-1cbd778cb9.json';
          credential = admin.credential.cert(serviceAccountPath);
          console.log('🔧 Loading Firebase Admin from service account JSON file');
        } catch (jsonError) {
          // Fall back to environment variables
          if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
            console.log('🔒 Firebase Admin credentials not found - using client-side auth only');
            return;
          }

          const firebaseConfig: admin.ServiceAccount = {
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          };

          credential = admin.credential.cert(firebaseConfig);
          console.log('🔧 Loading Firebase Admin from environment variables');
        }

        this.app = admin.initializeApp({
          credential: credential,
        });

        console.log('✅ Firebase Admin initialized successfully');
      } else {
        this.app = admin.apps[0] as admin.app.App;
      }
    } catch (error) {
      console.error('❌ Firebase Admin initialization failed:', error);
      // Continue without Firebase auth - will fall back to client-side only
    }
  }

  async verifyToken(idToken: string): Promise<{
    valid: boolean;
    user?: {
      uid: string;
      email: string;
      email_verified: boolean;
    };
    error?: string;
  }> {
    if (!this.app) {
      return {
        valid: false,
        error: 'Firebase Admin not initialized - server-side verification disabled'
      };
    }

    try {
      // Verify the ID token
      const decodedToken = await admin.auth().verifyIdToken(idToken, true);
      
      // Check if email is verified
      if (!decodedToken.email_verified) {
        return {
          valid: false,
          error: 'Email not verified'
        };
      }

      // Check domain restriction
      if (!decodedToken.email || !decodedToken.email.endsWith(`@${this.allowedDomain}`)) {
        return {
          valid: false,
          error: `Access restricted to ${this.allowedDomain} domain only`
        };
      }

      return {
        valid: true,
        user: {
          uid: decodedToken.uid,
          email: decodedToken.email,
          email_verified: decodedToken.email_verified
        }
      };

    } catch (error: any) {
      console.error('JWT verification error:', error.message);
      
      // Handle specific Firebase Auth errors
      if (error.code === 'auth/id-token-expired') {
        return {
          valid: false,
          error: 'Token expired'
        };
      } else if (error.code === 'auth/id-token-revoked') {
        return {
          valid: false,
          error: 'Token revoked'
        };
      } else if (error.code === 'auth/invalid-id-token') {
        return {
          valid: false,
          error: 'Invalid token'
        };
      }

      return {
        valid: false,
        error: 'Token verification failed'
      };
    }
  }

  isInitialized(): boolean {
    return this.app !== null;
  }

  getAllowedDomain(): string {
    return this.allowedDomain;
  }
}

// Export singleton instance
export const firebaseAdmin = new FirebaseAdminService();