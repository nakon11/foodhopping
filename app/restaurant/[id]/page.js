'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

export default function RestaurantPage() {
  const { id } = useParams()
  const router = useRouter()
  const [restaurant, setRestaurant] = useState(null)
  const [reviews, setReviews] = useState([])
  const [user, setUser] = useState(null)
  const [userLists, setUserLists] = useState([])
  const [form, setForm] = useState({ rating_overall: 5, rating_food: 5, rating_service: 5, rating_decor: 5, comment: '' })
  const [submitting, setSubmitting] = useState(false)
  const [userReview, setUserReview] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      if (data.user) {
        supabase.from('user_lists').select('*').eq('user_id', data.user.id).then(({ data: lists }) => {
          if (lists) setUserLists(lists)
        })
        supabase.from('reviews').select('*').eq('restaurant_id', id).eq('user_id', data.user.id).single().then(({ data: review }) => {
          if (review) {
            setUserReview(review)
            setForm({ rating_overall: review.rating_overall, rating_food: review.rating_food, rating_service: review.rating_service, rating_decor: review.rating_decor, comment: review.comment || '' })
          }
        })
      }
    })
    supabase.from('restaurants').select('*').eq('id', id).single().then(({ data }) => setRestaurant(data))
    fetchReviews()
  }, [id])

  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from('reviews')
      .select('*, profiles(username)')
      .eq('restaurant_id', id)
      .order('created_at', { ascending: false })
    console.log('reviews:', data, error)
    if (data) setReviews(data)
  }

  const submitReview = async () => {
    if (!user) return router.push('/login')
    setSubmitting(true)
    await supabase.from('reviews').upsert({ ...form, restaurant_id: id, user_id: user.id })
    const alreadyVisited = userLists.some(l => l.restaurant_id === id && l.list_type === 'visited')
    if (!alreadyVisited) {
      const { data: newEntry } = await supabase.from('user_lists').insert({ user_id: user.id, restaurant_id: id, list_type: 'visited' }).select().single()
      if (newEntry) setUserLists(prev => [...prev, newEntry])
    }
    const wantEntry = userLists.find(l => l.restaurant_id === id && l.list_type === 'want_to_visit')
    if (wantEntry) {
      await supabase.from('user_lists').delete().eq('id', wantEntry.id)
      setUserLists(prev => prev.filter(l => l.id !== wantEntry.id))
    }
    await updateAvgRating()
    await fetchReviews()
    setUserReview(form)
    setSubmitting(false)
  }

  const updateAvgRating = async () => {
    const { data } = await supabase.from('reviews').select('rating_overall, rating_food, rating_service, rating_decor').eq('restaurant_id', id)
    if (!data || data.length === 0) return
    const avg = (arr) => (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)
    await supabase.from('restaurants').update({
      avg_rating_overall: avg(data.map(r => r.rating_overall)),
      avg_rating_food: avg(data.map(r => r.rating_food || r.rating_overall)),
      avg_rating_service: avg(data.map(r => r.rating_service || r.rating_overall)),
      avg_rating_decor: avg(data.map(r => r.rating_decor || r.rating_overall)),
      review_count: data.length
    }).eq('id', id)
  }

  const isInList = (type) => userLists.some(l => l.restaurant_id === id && l.list_type === type)

  const toggleList = async (type) => {
    if (!user) return router.push('/login')
    if (isInList(type)) {
      await supabase.from('user_lists').delete().eq('user_id', user.id).eq('restaurant_id', id).eq('list_type', type)
      setUserLists(prev => prev.filter(l => !(l.restaurant_id === id && l.list_type === type)))
    } else {
      const { data } = await supabase.from('user_lists').insert({ user_id: user.id, restaurant_id: id, list_type: type }).select().single()
      if (data) setUserLists(prev => [...prev, data])
    }
  }

  if (!restaurant) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', color: '#9ca3af' }}>
      Ładowanie...
    </div>
  )

  const visited = isInList('visited')
  const wantToVisit = isInList('want_to_visit')
  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', fontFamily: 'sans-serif' }}>
      <nav style={{ background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" style={{ fontSize: '22px', fontWeight: '700', color: '#f97316', textDecoration: 'none' }}>🍽️ Foodhopping</Link>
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
      <div style={{ maxWidth: '680px', margin: '0 auto', padding: '32px 16px' }}>
        <Link href="/" style={{ fontSize: '14px', color: '#f97316', textDecoration: 'none', display: 'block', marginBottom: '16px' }}>← Wróć do mapy</Link>
        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', marginBottom: '16px', border: '1px solid #f3f4f6' }}>
          <span style={{ display: 'inline-block', background: '#fff7ed', color: '#ea580c', fontSize: '12px', fontWeight: '500', padding: '3px 12px', borderRadius: '999px', marginBottom: '12px' }}>{restaurant.cuisine_type}</span>
          <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>{restaurant.name}</h1>
          <p style={{ color: '#6b7280', marginBottom: '16px' }}>📍 {restaurant.address}</p>
          {restaurant.avg_rating_overall > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '16px' }}>
              {[['Ogólna', restaurant.avg_rating_overall], ['Jedzenie', restaurant.avg_rating_food], ['Obsługa', restaurant.avg_rating_service], ['Wystrój', restaurant.avg_rating_decor]].map(([label, val]) => (
                <div key={label} style={{ background: '#fff7ed', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>{label}</p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#f97316' }}>★ {Number(val).toFixed(1)}</p>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => toggleList('visited')} style={{ flex: 1, padding: '10px', borderRadius: '999px', fontSize: '14px', fontWeight: '500', border: '1px solid', cursor: 'pointer', background: visited ? '#22c55e' : 'white', color: visited ? 'white' : '#4b5563', borderColor: visited ? '#22c55e' : '#d1d5db' }}>
              {visited ? '✓ Odwiedzone' : 'Oznacz jako odwiedzone'}
            </button>
            {!visited && (
              <button onClick={() => toggleList('want_to_visit')} style={{ flex: 1, padding: '10px', borderRadius: '999px', fontSize: '14px', fontWeight: '500', border: '1px solid', cursor: 'pointer', background: wantToVisit ? '#3b82f6' : 'white', color: wantToVisit ? 'white' : '#4b5563', borderColor: wantToVisit ? '#3b82f6' : '#d1d5db' }}>
                {wantToVisit ? '✓ W planach' : 'Chcę odwiedzić'}
              </button>
            )}
          </div>
        </div>
        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', marginBottom: '16px', border: '1px solid #f3f4f6' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '16px' }}>{userReview ? 'Twoja recenzja' : 'Dodaj recenzję'}</h2>
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[['rating_overall', 'Ocena ogólna'], ['rating_food', 'Jedzenie'], ['rating_service', 'Obsługa'], ['rating_decor', 'Wystrój']].map(([key, label]) => (
                <div key={key}>
                  <label style={{ fontSize: '14px', color: '#4b5563', display: 'block', marginBottom: '6px' }}>{label}: <span style={{ fontWeight: '600', color: '#f97316' }}>{form[key]} / 5</span></label>
                  <input type="range" min="1" max="5" value={form[key]} onChange={e => setForm(prev => ({ ...prev, [key]: Number(e.target.value) }))} style={{ width: '100%', accentColor: '#f97316' }} />
                </div>
              ))}
              <textarea placeholder="Napisz recenzję (opcjonalnie)..." value={form.comment} onChange={e => setForm(prev => ({ ...prev, comment: e.target.value }))} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', resize: 'none', height: '96px', outline: 'none' }} />
              <button onClick={submitReview} disabled={submitting} style={{ background: '#f97316', color: 'white', padding: '12px', borderRadius: '12px', fontWeight: '500', border: 'none', cursor: 'pointer', opacity: submitting ? 0.5 : 1 }}>
                {submitting ? 'Zapisywanie...' : userReview ? 'Zaktualizuj recenzję' : 'Dodaj recenzję'}
              </button>
            </div>
          ) : (
            <p style={{ color: '#6b7280', fontSize: '14px' }}>
              <Link href="/login" style={{ color: '#f97316' }}>Zaloguj się</Link> aby dodać recenzję.
            </p>
          )}
        </div>
        <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #f3f4f6' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '16px' }}>Recenzje ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '14px' }}>Brak recenzji. Bądź pierwszy!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {reviews.map(r => (
                <div key={r.id} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '500', fontSize: '14px', color: '#374151' }}>{r.profiles?.username || 'Użytkownik'}</span>
                    <span style={{ color: '#eab308', fontWeight: '500', fontSize: '14px' }}>★ {r.rating_overall}/5</span>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>
                    <span>Jedzenie: {r.rating_food}/5</span>
                    <span>Obsługa: {r.rating_service}/5</span>
                    <span>Wystrój: {r.rating_decor}/5</span>
                  </div>
                  {r.comment && <p style={{ fontSize: '14px', color: '#4b5563' }}>{r.comment}</p>}
                  <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '4px' }}>{new Date(r.created_at).toLocaleDateString('pl-PL')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}