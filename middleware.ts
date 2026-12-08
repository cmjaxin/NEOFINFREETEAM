import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL === 'your_supabase_project_url') {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname
  const isLoginPage   = pathname.startsWith('/login')
  const isWebhook     = pathname.startsWith('/api/webhooks/')
  const isInternalApi = pathname.startsWith('/api/')
  const isPublicPage  = pathname.startsWith('/open-house/') || pathname.startsWith('/listing-presentation/') || pathname.startsWith('/sign-rider/') || pathname.startsWith('/seller-advantage/') || pathname.startsWith('/affordability/') || pathname.startsWith('/calculator') || pathname.startsWith('/partner/')

  if (!user && !isLoginPage && !isWebhook && !isInternalApi && !isPublicPage) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|neo-logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
