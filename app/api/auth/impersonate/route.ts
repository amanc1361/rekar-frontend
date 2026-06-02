
import { NextResponse } from 'next/server';
import { getToken, encode } from 'next-auth/jwt';
import { cookies } from 'next/headers';
import { defaultRouteForRole, isAdmin } from '@/app/types/role';
import { API_BASE_URL } from '@/app/config/apiConfig';

const SECRET = process.env.NEXTAUTH_SECRET!;

// --- Helper Functions ---

function toMs(v: unknown): number {
  if (v == null) return 0;
  if (typeof v === "number") return v < 1e12 ? v * 1000 : v;
  if (typeof v === "string") {
    const n = Number(v);
    if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
    const d = Date.parse(v);
    return Number.isNaN(d) ? 0 : d;
  }
  const d = Date.parse(String(v));
  return Number.isNaN(d) ? 0 : d;
}

// Helper function to resolve API base URL
function resolveApiBase() {
  const internalUrl = process.env.INTERNAL_GO_API_URL || '';
  const publicUrl = API_BASE_URL || '/api/go';

  // If running server-side and INTERNAL_GO_API_URL is set, use it
  if (internalUrl) {
    return internalUrl.endsWith('/api/go') ? internalUrl : `${internalUrl}/api/go`;
  }

  // Otherwise use public URL
  return publicUrl.startsWith('http') ? publicUrl : `http://localhost:3000${publicUrl}`;
}

async function getJSON<T>(url: string, accessToken?: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function resolveActiveSubscription(accessToken: string, apiBase: string): Promise<{
  status: "active" | "trial" | "none";
  expiresAt: string | number | null;
}> {
  type UserSub = { expiresAt?: string | number | null } | Record<string, any>;

  // 1. Try to fetch active subscriptions list
  const list1 = await getJSON<UserSub[]>(
    `${apiBase}/user-subscription/fetch-user-subscriptions`,
    accessToken
  );
  const list = list1 ?? (await getJSON<UserSub[]>(`${apiBase}/user-subscription/list`, accessToken));

  if (Array.isArray(list) && list.length) {
    const maxMs = list.reduce((mx, it) => {
      const t = toMs((it as any)?.expiresAt);
      return t > mx ? t : mx;
    }, 0);
    if (maxMs > Date.now()) {
      return { status: "active", expiresAt: maxMs };
    }
  }

  // 2. Fallback to user profile (if it contains subscription data)
  const prof = await getJSON<{ subscriptionStatus?: string; subscriptionExpiresAt?: any }>(
    `${apiBase}/user/fetch-user`,
    accessToken
  );
  if (prof) {
    const st = (prof.subscriptionStatus as any) ?? "none";
    const ex = prof.subscriptionExpiresAt ?? null;
    const exMs = toMs(ex);
    if ((st === "active" || st === "trial") && exMs > Date.now()) {
      return { status: st === "trial" ? "trial" : "active", expiresAt: ex };
    }
  }

  return { status: "none", expiresAt: null };
}

// --- Main Route Handler ---

export async function POST(req: Request) {
  try {
    // Step 1: Check admin session
    const adminSession = await getToken({ req: req as any, secret: SECRET });

    if (!adminSession || !isAdmin(adminSession.role)) {
      return NextResponse.json({
        error: 'Unauthorized',
        details: 'Admin verification failed',
        receivedRole: (adminSession as any)?.role,
        isAdminResult: isAdmin((adminSession as any)?.role),
        sessionKeys: adminSession ? Object.keys(adminSession) : 'null'
      }, { status: 403 });
    }

    // Step 2: Get target user ID
    const body = await req.json().catch(() => ({}));
    const targetUserId = body.userId;

    if (!targetUserId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Step 3: Call backend impersonation endpoint directly with admin's token
    const backendUrl = resolveApiBase();
    const endpoint = `${backendUrl}/user/users/${targetUserId}/impersonate`;
    const adminToken = (adminSession as any)?.accessToken;

    if (!adminToken) {
      return NextResponse.json({ error: 'Admin authentication failed' }, { status: 401 });
    }

    const backendResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`,
      },
      cache: 'no-store',
    });

    if (!backendResponse.ok) {
      const errorBody = await backendResponse.json().catch(() => ({}));
      return NextResponse.json({
        success: false,
        error: 'Backend impersonation failed',
        details: errorBody.message || `Status: ${backendResponse.status}`
      }, { status: backendResponse.status });
    }

    const { impersonationToken, user } = await backendResponse.json();

    // Step 4: Resolve Subscription Status using the new token
    // This is crucial because the user object from 'impersonate' endpoint might not have subscription info.
    const subData = await resolveActiveSubscription(impersonationToken, backendUrl);

    // Step 5: Create impersonated payload (User Session)
    const impersonatedPayload = {
      id: String(user.id),
      accessToken: impersonationToken,
      refreshToken: '', // No refresh token available in impersonation
      name: user.fullName,
      email: user.phone,
      role: user.role,
      user: user,
      impersonating: true,
      accessTokenExpires: Date.now() + 24 * 60 * 60 * 1000,
      subscriptionStatus: subData.status,
      subscriptionExpiresAt: subData.expiresAt,
    };

    // Step 6: Create Admin Backup Payload (for restoration)
    // To avoid 502 Bad Gateway (Header Overflow), we ONLY store the Refresh Token.
    // We will use this token to regenerate the session in stop-impersonation.
    const adminRefreshToken = (adminSession as any)?.refreshToken;

    if (!adminRefreshToken) {
      // Fallback if no refresh token (should not happen for valid admin)
      // We can't backup efficiently. 
      console.warn("No refresh token for admin, impersonation session restoration might fail.");
    }

    const adminBackupPayload = {
      rt: adminRefreshToken, // Short key to save space
      originalAdminToken: true
    } as any;

    // Encode tokens
    const encryptedUserToken = await encode({ // New User Session
      token: impersonatedPayload,
      secret: SECRET,
    });

    const encryptedAdminBackup = await encode({ // Backup Admin Refresh Token
      token: adminBackupPayload,
      secret: SECRET,
    });

    // Determine cookie names
    const isProd = process.env.NODE_ENV === 'production';
    const tempCookieName = isProd ? '__Secure-next-auth.session-token' : 'next-auth.session-token';
    const backupCookieName = isProd ? '__Secure-nerkhin-impersonator' : 'nerkhin-impersonator';

    // Set cookies
    const cookieStore = await cookies();

    // 1. Set the new user session as the MAIN session cookie
    cookieStore.set(tempCookieName, encryptedUserToken, {
      httpOnly: true,
      secure: isProd,
      path: '/',
      sameSite: 'lax',
    });

    // 2. Set the backup admin cookie
    cookieStore.set(backupCookieName, encryptedAdminBackup, {
      httpOnly: true,
      secure: isProd,
      path: '/',
      sameSite: 'lax',
    });

    const redirectUrl = defaultRouteForRole(user.role);
    return NextResponse.json({ success: true, redirectUrl });

  } catch (error) {
    console.error("Impersonation error:", error);
    return NextResponse.json({
      success: false,
      error: 'Impersonation failed',
      details: (error as Error).message
    }, { status: 500 });
  }
}