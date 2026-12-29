/**
 * Resolves the publicly accessible verification URL for member QR codes.
 *
 * CRITICAL FIX:
 * Never emit "localhost" or "127.0.0.1" inside generated QR codes. When scanned by
 * an external mobile device (iPhone / Android), "localhost" resolves to the phone itself,
 * causing Safari's "cannot connect to the server" error.
 */

export function getPublicVerificationUrl(tokenOrId: string): string {
  const clean = encodeURIComponent(String(tokenOrId || '').trim());

  // 1. Explicit public verification URL (client-facing website, e.g. https://hrsjm.org/verify)
  const explicitVerificationUrl = (import.meta.env.VITE_PUBLIC_VERIFICATION_URL || '').trim();
  if (
    explicitVerificationUrl &&
    !explicitVerificationUrl.includes('localhost') &&
    !explicitVerificationUrl.includes('127.0.0.1')
  ) {
    const base = explicitVerificationUrl.replace(/\/+$/, '');
    return base.toLowerCase().endsWith('/verify')
      ? `${base}/${clean}`
      : `${base}/verify/${clean}`;
  }

  // 2. Fallback: if running on a genuine public domain, use its own origin
  if (typeof window !== 'undefined' && window.location.origin) {
    const host = window.location.hostname;
    if (
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      !host.startsWith('192.168.') &&
      !host.startsWith('10.') &&
      !host.endsWith('.local')
    ) {
      return `${window.location.origin}/verify/${clean}`;
    }
  }

  // 3. Fallback to VITE_PUBLIC_APP_URL if configured
  const appUrl = (import.meta.env.VITE_PUBLIC_APP_URL || '').trim();
  if (appUrl && !appUrl.includes('localhost') && !appUrl.includes('127.0.0.1')) {
    const base = appUrl.replace(/\/+$/, '');
    return `${base}/verify/${clean}`;
  }

  // 4. In local development, use the accessible LAN network IP so smartphones on the Wi-Fi connect
  const localLanIp = (import.meta.env.VITE_LOCAL_NETWORK_IP || '192.168.0.127').trim();
  const port = typeof window !== 'undefined' && window.location.port ? `:${window.location.port}` : ':5173';

  return `http://${localLanIp}${port}/verify/${clean}`;
}
