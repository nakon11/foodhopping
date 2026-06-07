'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [visited, setVisited] = useState([])
  const [wantToVisit, setWantToVisit] = useState([])
  const [reviews, setReviews] = useState([])
  const [activeTab, setActiveTab] = useState('visited')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return router.push('/login')
      setUser(data.user)
      loadData(data.user.id)
    })
  }, [])

  const loadData = async (userId) => {
    const [profileRes, listsRes, reviewsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('user_lists').select('*, restaurants(*)').eq('user_id', userId),
      supabase.from('reviews').select('*, restaurants(name, cuisine_type)').eq('user_id', userId).order('created_at', { ascending: false })
    ])
    if (profileRes.data) setProfile(profileRes.data)
    if (listsRes.data) {
      setVisited(listsRes.data.filter(l => l.list_type === 'visited'))
      setWantToVisit(listsRes.data.filter(l => l.list_type === 'want_to_visit'))
    }
    if (reviewsRes.data) setReviews(reviewsRes.data)
    setLoading(false)
  }

  const removeFromList = async (id, type) => {
    await supabase.from('user_lists').delete().eq('id', id)
    if (type === 'visited') setVisited(prev => prev.filter(l => l.id !== id))
    else setWantToVisit(prev => prev.filter(l => l.id !== id))
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', color: '#9ca3af' }}>
      Ładowanie...
    </div>
  )

  const tabStyle = (tab) => ({
    padding: '10px 24px', borderRadius: '999px', fontSize: '14px', fontWeight: '500',
    border: 'none', cursor: 'pointer',
    background: activeTab === tab ? '#f97316' : 'white',
    color: activeTab === tab ? 'white' : '#6b7280',
    boxShadow: activeTab === tab ? 'none' : '0 1px 3px rgba(0,0,0,0.1)'
  })

  const currentList = activeTab === 'visited' ? visited : activeTab === 'want' ? wantToVisit : reviews

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', fontFamily: 'sans-serif' }}>
      <nav style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: '22px', fontWeight: '700', color: '#f97316', textDecoration: 'none' }}>🍽️ Foodhopping</Link>
        <button onClick={handleSignOut} style={{ padding: '8px 16px', border: '1px solid #d1d5db', borderRadius: '999px', fontSize: '14px', background: 'white', cursor: 'pointer' }}>Wyloguj</button>
      </nav>

      <div style={{ maxWidth: '680px', margin: '0 auto', padding: '32px 16px' }}>

        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', marginBottom: '16px', border: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
            👤
          </div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>{profile?.username || user?.email}</h1>
            <p style={{ fontSize: '14px', color: '#9ca3af' }}>{user?.email}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
          {[['🍽️', visited.length, 'Odwiedzone'], ['📋', wantToVisit.length, 'W planach'], ['⭐', reviews.length, 'Recenzje']].map(([icon, count, label]) => (
            <div key={label} style={{ background: 'white', borderRadius: '12px', padding: '16px', textAlign: 'center', border: '1px solid #f3f4f6' }}>
              <p style={{ fontSize: '24px', marginBottom: '4px' }}>{icon}</p>
              <p style={{ fontSize: '24px', fontWeight: '700', color: '#f97316', marginBottom: '2px' }}>{count}</p>
              <p style={{ fontSize: '12px', color: '#9ca3af' }}>{label}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button style={tabStyle('visited')} onClick={() => setActiveTab('visited')}>Odwiedzone ({visited.length})</button>
          <button style={tabStyle('want')} onClick={() => setActiveTab('want')}>W planach ({wantToVisit.length})</button>
          <button style={tabStyle('reviews')} onClick={() => setActiveTab('reviews')}>Recenzje ({reviews.length})</button>
        </div>

        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #f3f4f6' }}>
          {activeTab !== 'reviews' && (
            <>
              {currentList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                  <p style={{ fontSize: '32px', marginBottom: '8px' }}>{activeTab === 'visited' ? '🍽️' : '📋'}</p>
                  <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                    {activeTab === 'visited' ? 'Nie odwiedziłeś jeszcze żadnej restauracji.' : 'Nie masz żadnych restauracji w planach.'}
                  </p>
                  <Link href="/" style={{ display: 'inline-block', marginTop: '12px', color: '#f97316', fontSize: '14px' }}>Przeglądaj mapę →</Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {currentList.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f9fafb', borderRadius: '12px' }}>
                      <div>
                        <Link href={`/restaurant/${item.restaurant_id}`} style={{ fontWeight: '500', color: '#1f2937', textDecoration: 'none', fontSize: '15px' }}>
                          {item.restaurants?.name}
                        </Link>
                        <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '2px' }}>{item.restaurants?.cuisine_type}</p>
                      </div>
                      <button onClick={() => removeFromList(item.id, item.list_type)} style={{ background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer', fontSize: '18px', padding: '4px 8px' }}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'reviews' && (
            <>
              {reviews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                  <p style={{ fontSize: '32px', marginBottom: '8px' }}>⭐</p>
                  <p style={{ color: '#9ca3af', fontSize: '14px' }}>Nie napisałeś jeszcze żadnej recenzji.</p>
                  <Link href="/" style={{ display: 'inline-block', marginTop: '12px', color: '#f97316', fontSize: '14px' }}>Przeglądaj mapę →</Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {reviews.map(r => (
                    <div key={r.id} style={{ padding: '12px 16px', background: '#f9fafb', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <Link href={`/restaurant/${r.restaurant_id}`} style={{ fontWeight: '500', color: '#1f2937', textDecoration: 'none', fontSize: '15px' }}>{r.restaurants?.name}</Link>
                        <span style={{ color: '#eab308', fontWeight: '600' }}>★ {r.rating_overall}/5</span>
                      </div>
                      <p style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>{r.restaurants?.cuisine_type}</p>
                      {r.comment && <p style={{ fontSize: '14px', color: '#4b5563' }}>{r.comment}</p>}
                      <p style={{ fontSize: '12px', color: '#d1d5db', marginTop: '4px' }}>{new Date(r.created_at).toLocaleDateString('pl-PL')}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}