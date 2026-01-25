import React, { useEffect, useMemo, useRef, useState } from 'react'
import api from '../api'
import { MapPinIcon } from '@heroicons/react/24/solid'
import { useTranslation } from 'react-i18next'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

function MapFallback({ stores, onSelect }) {
  const { t } = useTranslation()
  return (
    <div className="border border-gray-800 rounded p-4 bg-base-surface">
      <div className="text-sm text-base-textSoft mb-3 flex items-center gap-2">
        <MapPinIcon className="w-4 h-4 text-base-textSoft" />
        {t('stores.map.fallback')}
      </div>
      <ul className="space-y-2 max-h-60 overflow-y-auto">
        {stores.map(store => (
          <li key={store.id} className="flex justify-between items-center bg-gray-900 px-3 py-2 rounded border border-gray-800">
            <div>
              <div className="font-medium text-base-textMain">{store.name}</div>
              <div className="text-xs text-base-textSoft">{store.address || t('stores.details.noAddress')}</div>
              {typeof store.latitude === 'number' && typeof store.longitude === 'number' && (
                <div className="text-xs text-base-textSoft">
                  lat {store.latitude.toFixed(4)}, lng {store.longitude.toFixed(4)}
                </div>
              )}
            </div>
            <button
              onClick={() => onSelect?.(store.id)}
              className="text-brand-primary text-xs font-semibold hover:text-brand-primary/80"
            >
              {t('common.view')}
            </button>
          </li>
        ))}
        {!stores.length && <li className="text-xs text-base-textSoft">{t('stores.map.noResults')}</li>}
      </ul>
    </div>
  )
}

// Ensure Leaflet markers look correct when bundled
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl })

export default function StoreMap({ skuId, withStockOnly, onSelectStore }) {
  const [features, setFeatures] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mapError, setMapError] = useState('')
  const [selectedFeatureId, setSelectedFeatureId] = useState(null)
  const { t, i18n } = useTranslation()
  const mapRef = useRef(null)
  const markersRef = useRef([])

  const hasLeaflet = typeof window !== 'undefined' && !!L

  const filterParams = useMemo(() => {
    const params = new URLSearchParams()
    if (withStockOnly) params.set('withStock', 'true')
    if (skuId) params.set('skuId', skuId)
    return params.toString()
  }, [withStockOnly, skuId])

  useEffect(() => {
    async function loadGeojson() {
      setLoading(true)
      setError('')
      try {
        const endpoint = `/stores/map/geojson${filterParams ? `?${filterParams}` : ''}`
        const res = await api.get(endpoint)
        setFeatures(res.data?.features || [])
      } catch (err) {
        setError(err.response?.data?.error || t('stores.map.error'))
      } finally {
        setLoading(false)
      }
    }
    loadGeojson()
  }, [filterParams])

  useEffect(() => {
    if (features.length === 1) {
      setSelectedFeatureId(features[0].properties.id)
    }
  }, [features])

  useEffect(() => {
    if (!hasLeaflet) {
      return
    }

    const mapEl = document.getElementById('store-map-canvas')
    if (!mapEl) return

    if (!mapRef.current) {
      try {
        const defaultCenter = i18n.language === 'he' ? [32.08, 34.78] : [31.78, 35.22]
        mapRef.current = L.map(mapEl, { zoomControl: true }).setView(defaultCenter, 10)
        L.tileLayer(TILE_URL, {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapRef.current)
      } catch (err) {
        console.error('Leaflet init error', err)
        setMapError(t('stores.map.error'))
        return
      }
    }

    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []

    features.forEach(feature => {
      const { coordinates } = feature.geometry || {}
      if (!coordinates) return
      const [lng, lat] = coordinates
      const marker = L.marker([lat, lng]).addTo(mapRef.current)
      marker.bindPopup(
        `<div style="min-width: 180px">
          <strong>${feature.properties.name}</strong><br/>
          ${feature.properties.address || t('stores.details.noAddress')}<br/>
          ${t('stores.map.popupActive')}: ${feature.properties.active_skus}<br/>
          ${t('stores.map.popupUnits')}: ${feature.properties.total_remaining_qty}<br/>
          ${t('stores.map.popupUpdated')}: ${feature.properties.last_seen_at || '—'}
        </div>`
      )
      marker.on('click', () => {
        setSelectedFeatureId(feature.properties.id)
        onSelectStore?.(feature.properties.id)
      })
      markersRef.current.push(marker)
    })

    if (features.length) {
      const bounds = L.latLngBounds(
        features
          .filter(feature => feature.geometry?.coordinates)
          .map(feature => [feature.geometry.coordinates[1], feature.geometry.coordinates[0]])
      )
      if (bounds.isValid()) {
        mapRef.current.fitBounds(bounds.pad(0.2))
      }
    }

    return () => {
      if (markersRef.current.length) {
        markersRef.current.forEach(marker => marker.remove())
        markersRef.current = []
      }
      if (mapRef.current && !features.length) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [hasLeaflet, features, onSelectStore, t, i18n.language])

  if (loading) {
    return <div className="text-sm text-base-textSoft">{t('stores.map.loading')}</div>
  }

  if (error) {
    return <div className="text-sm text-status-error">{error}</div>
  }

  const sortedStores = [...features]
    .map(f => f.properties)
    .sort((a, b) => (b.has_stock === a.has_stock ? b.total_remaining_qty - a.total_remaining_qty : Number(b.has_stock) - Number(a.has_stock)))

  return (
    <div className="space-y-3">
      {mapError && <div className="text-sm text-status-warning">{mapError}</div>}
      {hasLeaflet ? (
        <div id="store-map-canvas" className="w-full h-96 rounded border border-gray-800" />
      ) : (
        <MapFallback stores={sortedStores} onSelect={id => onSelectStore?.(id)} />
      )}
      <div className="bg-base-surface rounded border border-gray-800 p-3">
        <div className="text-sm font-semibold mb-2 text-base-textMain">{t('stores.title')} ({sortedStores.length})</div>
        <div className="grid gap-2 max-h-48 overflow-y-auto text-sm">
          {sortedStores.map(store => (
            <button
              key={store.id}
              onClick={() => onSelectStore?.(store.id)}
              className={`text-left rounded px-3 py-2 border hover:border-brand-primary ${selectedFeatureId === store.id ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-700'}`}
            >
              <div className="flex justify-between items-center">
                <span className="font-medium text-base-textMain">{store.name}</span>
                {store.has_stock ? (
                  <span className="text-xs text-status-success font-semibold">{t('stores.map.badgeActive')}</span>
                ) : (
                  <span className="text-xs text-base-textSoft">{t('stores.map.badgeEmpty')}</span>
                )}
              </div>
              <div className="text-xs text-base-textSoft">{store.address || t('stores.details.noAddress')}</div>
              <div className="text-xs text-base-textSoft">
                {store.total_remaining_qty} {t('stores.map.units')} · {store.active_skus} SKU · {t('stores.map.popupUpdated')} {store.last_seen_at || '—'}
              </div>
            </button>
          ))}
          {!sortedStores.length && <div className="text-xs text-base-textSoft">{t('stores.map.noResults')}</div>}
        </div>
      </div>
    </div>
  )
}
