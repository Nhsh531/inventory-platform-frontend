import React, { useEffect, useRef } from 'react'

// Simple wrapper: today behaves like regular input.
// Later we can wire Google Places here without touching Stores.jsx again.
export default function AddressAutocomplete({ value, onChange, onPlaceSelected, placeholder, className }) {
  const inputRef = useRef(null)

  useEffect(() => {
    // Placeholder for future Google Places integration.
    // For now it is a bare input.
  }, [])

  function handleChange(e) {
    const next = e.target.value
    onChange?.(next)
    // While Google is not wired, we don't have lat/lng – clear any previous selection.
    onPlaceSelected?.({ address: next, lat: null, lng: null })
  }

  return (
    <input
      ref={inputRef}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
      type="text"
    />
  )
}
