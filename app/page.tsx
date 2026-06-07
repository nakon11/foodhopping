'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import dynamic from 'next/dynamic'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
const MapComponent = dynamic(() => import('@/app/components/map'), { ssr: false })

export default function Home() {
  const [restaurants, setRestaurants] = useState([])
  const [user, setUser] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    supabase.from('restaurants').select('*').then(({ data }) => {
      if (data) setRestaurants(data)
    })
  }, [])

  return (
    <main style={{ minHeight: '100vh', background: '#f9fafb', fontFamily: 'sans-serif' }}>
      <nav style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f97316', margin: 0 }}>🍽️ Foodhopping</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          {user ? (
            <>
              <Link href="/dashboard" style={{ padding: '8px 16px', background: '#f97316', color: 'white', borderRadius: '999px', fontSize: '14px', fontWeight: '500', textDecoration: 'none' }}>Mój profil</Link>
              <button onClick={() => supabase.auth.signOut().then(() => setUser(null))} style={{ padding: '8px 16px', border: '1px solid #d1d5db', borderRadius: '999px', fontSize: '14px', background: 'white', cursor: 'pointer' }}>Wyloguj</button>
            </>
          ) : (
            <Link href="/login" style={{ padding: '8px 16px', background: '#f97316', color: 'white', borderRadius: '999px', fontSize: '14px', fontWeight: '500', textDecoration: 'none' }}>Zaloguj się</Link>
          )}
        </div>
      </nav>
      <div style={{ height: 'calc(100vh - 64px)' }}>
        <MapComponent restaurants={restaurants} user={user} />
      </div>
    </main>
  )
}