import { NextResponse, type NextRequest } from 'next/server'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
    const type = req.nextUrl.searchParams.get('type')
    const destination = type === 'siswa' ? '/mobile-siswa/login' : '/login'
    
    const response = NextResponse.redirect(new URL(destination, req.nextUrl))
    
    // Clear all auth cookies
    const cookieNames = [
        'authjs.session-token',
        '__Secure-authjs.session-token',
        'authjs.csrf-token',
        '__Host-authjs.csrf-token',
        'authjs.callback-url',
        '__Secure-authjs.callback-url',
    ]
    
    for (const name of cookieNames) {
        response.cookies.set(name, '', { maxAge: 0, path: '/' })
    }
    
    return response
}
