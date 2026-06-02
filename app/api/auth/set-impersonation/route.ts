import { NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { cookies } from 'next/headers';

const SECRET = process.env.NEXTAUTH_SECRET!;

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const token = url.searchParams.get('token');
        const userData = url.searchParams.get('user');
        const redirectUrl = url.searchParams.get('redirect');

        if (!token || !userData || !redirectUrl) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
        }

        const user = JSON.parse(userData);

        console.log('🔵 [Set-Impersonation] Creating session for user:', {
            userId: user.id,
            role: user.role,
            name: user.fullName
        });

        // Create impersonated session payload - must include 'id' for NextAuth JWT callback
        const impersonatedPayload = {
            id: String(user.id), // Required for NextAuth session
            accessToken: token,
            refreshToken: '', // Not needed for impersonation
            name: user.fullName,
            email: user.phone,
            role: user.role,
            user: user,
            impersonating: true,
            accessTokenExpires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
            subscriptionStatus: user.subscriptionStatus || 'none',
            subscriptionExpiresAt: user.subscriptionExpiresAt || null,
        };

        // Encode the token
        const encryptedToken = await encode({
            token: impersonatedPayload,
            secret: SECRET,
        });

        // Set the cookie
        const cookieName = process.env.NODE_ENV === 'production'
            ? '__Secure-next-auth.session-token'
            : 'next-auth.session-token';

        (await cookies()).set(cookieName, encryptedToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            sameSite: 'lax',
        });

        // Redirect to the target page
        return NextResponse.redirect(new URL(redirectUrl, req.url));
    } catch (error) {
        console.error('Set impersonation error:', error);
        return NextResponse.json({ error: 'Failed to set impersonation' }, { status: 500 });
    }
}
