import * as crypto from 'crypto';

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export interface JaasTokenParams {
  roomId: string;
  userId: string;
  fullName: string;
  email: string;
  isModerator: boolean;
  hiddenMonitor?: boolean;
  expiresInSeconds?: number;
}

export function generateJaasJwt(params: JaasTokenParams): {
  appId: string;
  jwt: string | null;
  devMode: boolean;
} {
  const appId = process.env.JAAS_APP_ID?.trim();
  const apiKeyId = process.env.JAAS_API_KEY_ID?.trim();
  const rawPrivateKey = process.env.JAAS_PRIVATE_KEY?.trim();

  if (!appId || !apiKeyId || !rawPrivateKey) {
    return {
      appId: appId || 'eotc-dev-app',
      jwt: null,
      devMode: true,
    };
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const exp = now + (params.expiresInSeconds ?? 7200);

  const header = {
    alg: 'RS256',
    typ: 'JWT',
    kid: apiKeyId,
  };

  const payload = {
    aud: 'jitsi',
    iss: 'chat',
    iat: now,
    nbf: now - 10,
    exp,
    sub: appId,
    room: params.roomId,
    context: {
      user: {
        id: params.userId,
        name: params.hiddenMonitor ? 'School Monitor' : params.fullName,
        email: params.email,
        moderator: params.isModerator ? 'true' : 'false',
        'hidden-from-recorder': params.hiddenMonitor ? 'true' : 'false',
      },
      features: {
        livestreaming: 'false',
        recording: 'false',
        transcription: 'false',
        'outbound-call': 'false',
        'sip-outbound-call': 'false',
        'file-upload': 'false',
      },
    },
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto.sign('RSA-SHA256', Buffer.from(signingInput), privateKey);
  const jwt = `${signingInput}.${base64UrlEncode(signature)}`;

  return {
    appId,
    jwt,
    devMode: false,
  };
}
