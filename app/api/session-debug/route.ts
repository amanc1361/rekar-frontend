
import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { cookies } from 'next/headers';

const SECRET = process.env.NEXTAUTH_SECRET!;

export async function GET(req: Request) {
  try {
    const session = await getToken({ req: req as any, secret: SECRET });
    const cookieStore = await cookies();

    return NextResponse.json({
      session,
      isAdmin: session ? (session.role === 1 || session.role === 2 || session.role === 'admin') : false,
      roleType: session ? typeof session.role : 'undefined',
      cookies: cookieStore.getAll().map(c => c.name), // List cookie names only for safety
      headers: Object.fromEntries(req.headers.entries()),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message, stack: e.stack });
  }
}
