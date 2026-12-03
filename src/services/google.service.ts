import { OAuth2Client } from 'google-auth-library';
import { ENV } from '../config/env';
import { ApiError } from '../utils/ApiError';

const client = new OAuth2Client(ENV.GOOGLE_CLIENT_ID);

export interface GoogleUserPayload {
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleUserPayload> {
  if (!ENV.GOOGLE_CLIENT_ID) {
    throw new ApiError(500, 'GOOGLE_CLIENT_ID is not configured');
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience: ENV.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw new ApiError(400, 'Invalid Google ID token');
  }

  return {
    googleId: payload.sub,
    email: payload.email,
    name: payload.name ?? payload.email.split('@')[0],
    picture: payload.picture ?? null,
  };
}
