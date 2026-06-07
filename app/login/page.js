'use client'
import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handle = async () => {
    setLoading(true)
    setError('')
    let result
    if (isRegister) {
      result = await supabase.auth.signUp({ email, password })
    } else {
      result = await supabase.auth.signInWithPassword({ email, password })
    }
    if (result.error) {
      setError(result.error.message)
    } else {
      router.push('/')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '400px', border: '1px solid #f3f4f6', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
        <Link href="/" style={{ fontSize: '22px', fontWeight: '700', color: '#f97316', textDecoration: 'none', display: 'block', textAlign: 'center', marginBottom: '24px' }}>🍽️ Foodhopping</Link>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1f2937', textAlign: 'center', marginBottom: '24px' }}>{isRegister ? 'Utwórz konto' : 'Zaloguj się'}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', outline: 'none' }}
          />
          <input
            type="password"
            placeholder="Hasło (min. 6 znaków)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', outline: 'none' }}
          />
          {error && <p style={{ color: '#ef4444', fontSize: '14px' }}>{error}</p>}
          <button
            onClick={handle}
            disabled={loading}
            style={{ background: '#f97316', color: 'white', padding: '12px', borderRadius: '12px', fontWeight: '500', border: 'none', cursor: 'pointer', fontSize: '15px', opacity: loading ? 0.5 : 1 }}
          >
            {loading ? 'Ładowanie...' : isRegister ? 'Zarejestruj się' : 'Zaloguj się'}
          </button>
          <button
            onClick={() => setIsRegister(!isRegister)}
            style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: '14px', cursor: 'pointer', padding: '4px' }}
          >
            {isRegister ? 'Masz już konto? Zaloguj się' : 'Nie masz konta? Zarejestruj się'}
          </button>
        </div>
      </div>
    </div>
  )
}