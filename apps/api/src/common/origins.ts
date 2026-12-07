import type { Request } from 'express';

function expandOrigin(raw: string): string[] {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned) return [];
  const origins = [cleaned];

  try {
    const url = new URL(cleaned);
    if (url.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) {
      const altHost = url.hostname.startsWith('www.')
        ? url.hostname.slice(4)
        : `www.${url.hostname}`;
      origins.push(`${url.protocol}//${altHost}${url.port ? `:${url.port}` : ''}`);
    }
  } catch {
    // Ignore malformed origin entries
  }

  return origins;
}

export function getAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_URL || 'http://localhost:3000';
  const set = new Set<string>();
  for (const part of raw.split(',')) {
    for (const origin of expandOrigin(part)) {
      set.add(origin);
    }
  }
  return Array.from(set);
}

export function getPrimaryFrontendUrl(req?: Request): string {
  const allowed = getAllowedOrigins();
  if (req) {
    const forwardedHost = req.headers['x-forwarded-host'];
    const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req.get('host') || '')
      .split(',')[0]
      .trim();
    const forwardedProto = req.headers['x-forwarded-proto'];
    const proto = (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || req.protocol || 'https')
      .split(',')[0]
      .trim();

    if (host) {
      const candidate = `${proto}://${host}`;
      if (allowed.includes(candidate)) {
        return candidate;
      }
    }

    const originHeader = req.headers.origin;
    if (typeof originHeader === 'string' && allowed.includes(originHeader)) {
      return originHeader;
    }

    const referer = req.headers.referer;
    if (typeof referer === 'string') {
      try {
        const refOrigin = new URL(referer).origin;
        if (allowed.includes(refOrigin)) {
          return refOrigin;
        }
      } catch {
        // Ignore invalid referer
      }
    }
  }

  return allowed[0] || 'http://localhost:3000';
}

export function getGoogleRedirectUri(req: Request): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;

  const forwardedHost = req.headers['x-forwarded-host'];
  const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req.get('host') || '')
    .split(',')[0]
    .trim();
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || req.protocol || 'https')
    .split(',')[0]
    .trim();

  return `${proto}://${host}/api/auth/google/callback`;
}
