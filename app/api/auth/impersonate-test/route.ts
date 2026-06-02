import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        message: 'Impersonate route is accessible',
        timestamp: new Date().toISOString()
    });
}
