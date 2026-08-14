export interface GoogleAuthState {
  connected: boolean;
  account: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
}

export class GoogleAuth {
  private state: GoogleAuthState = {
    connected: false,
    account: ""
  };

  getState(): GoogleAuthState {
    return { ...this.state };
  }

  async connect(): Promise<GoogleAuthState> {
    throw new Error("OAuth PKCE requiere Client ID de Google Cloud.");
  }

  async disconnect(): Promise<void> {
    this.state = {
      connected: false,
      account: ""
    };
  }
}
