
import { NextResponse } from 'next/server';
import { getToken, encode } from 'next-auth/jwt';
import { cookies } from 'next/headers';
import { refreshAccessTokenAPI } from '@/app/services/authapi';
import { API_BASE_URL } from '@/app/config/apiConfig';
import { isAdmin } from '@/app/types/role';

const SECRET = process.env.NEXTAUTH_SECRET!;

// --- Helpers (Duplicated to allow standalone operation) ---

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

function resolveApiBase() {
    const internalUrl = process.env.INTERNAL_GO_API_URL || '';
    const publicUrl = API_BASE_URL || '/api/go';
    if (internalUrl) {
        return internalUrl.endsWith('/api/go') ? internalUrl : `${internalUrl}/api/go`;
    }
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
    const list1 = await getJSON<UserSub[]>(`${apiBase}/user-subscription/fetch-user-subscriptions`, accessToken);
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

    const prof = await getJSON<{ subscriptionStatus?: string; subscriptionExpiresAt?: any }>(
        `${apiBase}/user/fetch-user`, accessToken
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
        const cookieStore = await cookies();
        const isProd = process.env.NODE_ENV === 'production';
        const backupCookieName = isProd ? '__Secure-nerkhin-impersonator' : 'nerkhin-impersonator';

        // Get the backup admin token (which now contains only the Refresh Token)
        const backupTokenEncrypted = cookieStore.get(backupCookieName)?.value;

        if (!backupTokenEncrypted) {
            return NextResponse.json({ error: 'No backup session found' }, { status: 400 });
        }

        // Decode (manually to avoid using request context which might be tricky with custom cookie name for getToken helper)
        // Actually getToken can read from req, but here we read value directly.
        // We can use a trick: pass it as header or simulate req. But simpler: use decode() if available?
        // 'next-auth/jwt' has decode().

        // NOTE: getToken is higher level. let's use decode.
        const { decode } = await import("next-auth/jwt");
        const backupPayload = await decode({
            token: backupTokenEncrypted,
            secret: SECRET
        });

        if (backupPayload) console.log("StopImpersonation: backupPayload", JSON.stringify(backupPayload, null, 2));

        if (!backupPayload || !(backupPayload as any).rt) {
            return NextResponse.json({ error: 'Invalid backup session or refresh token missing' }, { status: 400 });
        }

        const refreshToken = (backupPayload as any).rt as string;

        // 1. Refresh Token -> Get New Access Token
        let refreshResponse;
        try {
            refreshResponse = await refreshAccessTokenAPI(refreshToken);
        } catch (e) {
            console.error("Failed to refresh admin token:", e);
            // If refresh fails, user must log in again
            cookieStore.delete(backupCookieName);
            return NextResponse.json({ redirectUrl: '/auth/login?error=SessionExpired' });
        }

        const { accessToken, accessTokenExpiresAt, user: userFromRefresh } = refreshResponse;
        console.log("StopImpersonation: refreshResponse", JSON.stringify(refreshResponse, null, 2));

        const newRefreshToken = (refreshResponse as any).refreshToken || refreshToken;

        // 2. Fetch User Profile to get full details (role, name, etc.)
        const backendUrl = resolveApiBase();
        const userProfileRaw = await getJSON<any>(`${backendUrl}/user/fetch-user`, accessToken);
        console.log("StopImpersonation: userProfileRaw", JSON.stringify(userProfileRaw, null, 2));

        if (!userProfileRaw) {
            return NextResponse.json({ error: 'Failed to fetch admin profile' }, { status: 500 });
        }

        // Handle wrapped response (e.g. { user: { role: ... } })
        const userProfile = userProfileRaw.user || userProfileRaw;

        // 3. Resolve Subscription Status
        const subData = await resolveActiveSubscription(accessToken, backendUrl);

        // Validate Admin Role
        if (!isAdmin(userProfile.role)) {
            return NextResponse.json({
                error: 'Restored user is not an Admin',
                details: `Role: ${userProfile.role}, ID: ${userProfile.id}, Name: ${userProfile.fullName || userProfile.name}`,
                debugProfile: JSON.stringify(userProfile)
            }, { status: 403 });
        }

        // Fix Expiry (Handle Absolute vs Delta)
        const t = toMs(accessTokenExpiresAt || 3600);
        // If exp is > year 2000 (1e12 ms), treat as absolute. Else treat as delta relative to now.
        const finalExp = t > 1e12 ? t : Date.now() + t;

        // 4. Reconstruct Session Payload
        // Prefer user data from refresh token response if available and valid, otherwise use fetched profile
        const isValidId = (u: any) => u && u.id && u.id !== 'undefined' && u.id !== 'null';
        const targetUser = isValidId(userFromRefresh) ? userFromRefresh : userProfile;

        console.log("StopImpersonation: targetUser", JSON.stringify(targetUser, null, 2));

        if (!targetUser || !isValidId(targetUser) || !isAdmin(targetUser.role)) {
            console.error("Invalid user data for restoration:", targetUser);
            return NextResponse.json({
                error: 'Invalid admin data',
                details: `ID: ${targetUser?.id}, Role: ${targetUser?.role}, TargetUser: ${JSON.stringify(targetUser)}`
            }, { status: 500 });
        }

        const newSession = {
            id: String(targetUser.id),
            name: targetUser.fullName,
            email: targetUser.phone,
            role: targetUser.role as string | number,
            accessToken: accessToken,
            refreshToken: newRefreshToken || refreshToken,
            accessTokenExpires: finalExp,
            subscriptionStatus: subData.status,
            subscriptionExpiresAt: subData.expiresAt,
            user: {
                id: targetUser.id,
                fullName: targetUser.fullName,
                phone: targetUser.phone,
                role: targetUser.role,
            }
        };

        // 5. Encode New Session
        const newSessionJwt = await encode({
            token: newSession,
            secret: SECRET
        });

        // 6. Set Main Cookie & Delete Backup
        const mainCookieName = isProd ? '__Secure-next-auth.session-token' : 'next-auth.session-token';

        cookieStore.set(mainCookieName, newSessionJwt, {
            httpOnly: true,
            secure: isProd,
            path: '/',
            sameSite: 'lax',
        });

        // Explicitly expire the backup cookie
        cookieStore.set(backupCookieName, '', {
            httpOnly: true,
            secure: isProd,
            path: '/',
            sameSite: 'lax',
            maxAge: 0
        });

        return NextResponse.json({ success: true, redirectUrl: '/panel' });

    } catch (error) {
        console.error('Stop impersonation error:', error);
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
}
