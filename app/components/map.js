'use client'
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

export default function Map({ restaurants, user }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const [selected, setSelected] = useState(null)
  const [userLists, setUserLists] = useState([])

  useEffect(() => {
    if (user) {
      supabase.from('user_lists').select('*').eq('user_id', user.id).then(({ data }) => {
        if (data) setUserLists(data)
      })
    }
  }, [user])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (mapInstance.current) return
    if (!mapRef.current) return
    import('leaflet').then((L) => {
      if (mapInstance.current) return
      if (mapRef.current._leaflet_id) return
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      })
      const map = L.map(mapRef.current, { preferCanvas: true }).setView([54.372158, 18.638306], 13)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(map)
      mapInstance.current = map
    })
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mapInstance.current || restaurants.length === 0) return
    import('leaflet').then((L) => {
      restaurants.forEach((r) => {
        const marker = L.marker([r.lat, r.lng]).addTo(mapInstance.current)
        marker.on('click', () => { console.log('klik!', r.name); setSelected(r) })
      })
    })
  }, [restaurants])

  const isInList = (restaurantId, type) =>
    userLists.some(l => l.restaurant_id === restaurantId && l.list_type === type)

  const toggleList = async (restaurantId, type) => {
    if (!user) return
    if (isInList(restaurantId, type)) {
      await supabase.from('user_lists').delete()
        .eq('user_id', user.id).eq('restaurant_id', restaurantId).eq('list_type', type)
      setUserLists(prev => prev.filter(l => !(l.restaurant_id === restaurantId && l.list_type === type)))
    } else {
      const { data } = await supabase.from('user_lists').insert({
        user_id: user.id, restaurant_id: restaurantId, list_type: type
      }).select().single()
      if (data) setUserLists(prev => [...prev, data])
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      {selected && (
        <div style={{
          position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
          background: 'white', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
          padding: '20px', width: '320px', zIndex: 9999, pointerEvents: 'all'
        }}>
          <button onClick={() => setSelected(null)} style={{ position: 'absolute', top: '10px', right: '14px', background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#999' }}>×</button>
          <div style={{ display: 'inline-block', background: '#fff7ed', color: '#ea580c', fontSize: '12px', fontWeight: '500', padding: '2px 10px', borderRadius: '999px', marginBottom: '8px' }}>{selected.cuisine_type}</div>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>{selected.name}</h2>
          <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>{selected.address}</p>
          {selected.avg_rating_overall > 0 && (
            <p style={{ fontSize: '14px', color: '#eab308', fontWeight: '500', marginBottom: '12px' }}>★ {selected.avg_rating_overall} / 5</p>
          )}
          {user ? (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button onClick={() => toggleList(selected.id, 'visited')} style={{ flex: 1, padding: '8px', borderRadius: '999px', fontSize: '12px', fontWeight: '500', border: '1px solid', cursor: 'pointer', background: isInList(selected.id, 'visited') ? '#22c55e' : 'white', color: isInList(selected.id, 'visited') ? 'white' : '#4b5563', borderColor: isInList(selected.id, 'visited') ? '#22c55e' : '#d1d5db' }}>
                {isInList(selected.id, 'visited') ? '✓ Odwiedzone' : 'Odwiedzone'}
              </button>
              <button onClick={() => toggleList(selected.id, 'want_to_visit')} style={{ flex: 1, padding: '8px', borderRadius: '999px', fontSize: '12px', fontWeight: '500', border: '1px solid', cursor: 'pointer', background: isInList(selected.id, 'want_to_visit') ? '#3b82f6' : 'white', color: isInList(selected.id, 'want_to_visit') ? 'white' : '#4b5563', borderColor: isInList(selected.id, 'want_to_visit') ? '#3b82f6' : '#d1d5db' }}>
                {isInList(selected.id, 'want_to_visit') ? '✓ W planach' : 'Chcę odwiedzić'}
              </button>
            </div>
          ) : (
            <p style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '12px' }}>Zaloguj się aby dodawać restauracje do list</p>
          )}
          <Link href={`/restaurant/${selected.id}`} style={{ display: 'block', textAlign: 'center', background: '#f97316', color: 'white', padding: '10px', borderRadius: '999px', fontSize: '14px', fontWeight: '500', textDecoration: 'none' }}>
            Zobacz szczegóły →
          </Link>
        </div>
      )}
    </div>
  )
}