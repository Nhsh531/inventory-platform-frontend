import React, { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../api'
import { CameraIcon, XMarkIcon } from '@heroicons/react/24/outline'
import jsQR from 'jsqr'

export default function BarcodeScanner() {
  const { t, i18n } = useTranslation()
  const [mode, setMode] = useState('manual') // 'manual' or 'camera'
  const [barcode, setBarcode] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [showCameraModal, setShowCameraModal] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [result, setResult] = useState(null)
  const [searching, setSearching] = useState(false)
  const [userRole, setUserRole] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creatingProduct, setCreatingProduct] = useState(false)
  const [newProductName, setNewProductName] = useState('')
  const [newProductCategory, setNewProductCategory] = useState('')
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const inputRef = useRef(null)
  const scanIntervalRef = useRef(null)

  // Get user role on mount
  useEffect(() => {
    const getUserRole = async () => {
      try {
        const response = await api.get('/auth/me')
        setUserRole(response.data?.role)
      } catch (err) {
        console.error('Failed to get user info:', err)
      }
    }
    getUserRole()
  }, [])

  // Start camera
  const startCamera = async () => {
    setCameraError('')
    setShowCameraModal(true)
    setCameraActive(false) // Start with false until video plays
    
    // Small delay to ensure modal renders first
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        })
        
        if (videoRef.current) {
          console.log('Setting video stream...')
          videoRef.current.srcObject = stream
          streamRef.current = stream
          
          // Play the video
          const playPromise = videoRef.current.play()
          if (playPromise !== undefined) {
            playPromise
              .then(() => {
                console.log('Video is playing')
                setCameraActive(true)
                setTimeout(() => startScanning(), 500)
              })
              .catch(err => {
                console.error('Error playing video:', err)
                setCameraError('לא ניתן לנגן את ווידאו המצלמה')
              })
          }
        }
      } catch (err) {
        setCameraError(err.message || 'לא ניתן לגשת למצלמה')
        console.error('Camera error:', err)
      }
    }, 100)
  }

  // Start barcode scanning loop
  const startScanning = () => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current)
    // Start immediately
    startScanningLoop()
  }

  const startScanningLoop = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    
    if (!video || !canvas) {
      console.error('Video or canvas ref not available')
      return
    }
    
    console.log('Starting scan loop, video:', video, 'canvas:', canvas)
    let frameCount = 0
    
    scanIntervalRef.current = setInterval(() => {
      try {
        if (!video || !canvas) return
        
        frameCount++
        
        // Log video state periodically (every 10 frames)
        if (frameCount % 10 === 0) {
          console.log(`[Frame ${frameCount}] Video ready:`, video.readyState === video.HAVE_ENOUGH_DATA, 'Resolution:', video.videoWidth, 'x', video.videoHeight)
        }
        
        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          const ctx = canvas.getContext('2d', { willReadFrequently: true })
          if (!ctx) return
          
          // Set canvas to video resolution
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          
          // Draw video frame to hidden canvas
          ctx.drawImage(video, 0, 0)
          
          // Get image data and decode
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = jsQR(imageData.data, canvas.width, canvas.height)
          
          if (code && code.data) {
            const digits = code.data.replace(/\D/g, '')
            if ([8, 12, 13].includes(digits.length)) {
              console.log('✅ QR/Barcode detected:', code.data, '→ digits:', digits)
              setBarcode(digits)
              stopScanning()
            }
          }
        }
      } catch (err) {
        console.error('Scanning error:', err)
      }
    }, 100)
  }

  // Stop scanning loop
  const stopScanning = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
      scanIntervalRef.current = null
    }
  }

  // Stop camera
  const stopCamera = () => {
    stopScanning()
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
    setShowCameraModal(false)
    setBarcode('')
  }

  // Create new SKU with barcode
  const createNewSKU = async () => {
    if (!newProductName.trim()) return

    setCreatingProduct(true)
    try {
      const skuData = {
        name: newProductName.trim(),
        barcode_value: result?.barcode,
        category: newProductCategory || 'Other',
        description: ''
      }

      const response = await api.post('/warehouse/sku-types', skuData)
      console.log('SKU created:', response.data)

      // Show success
      setResult({
        found: true,
        sku: response.data,
        barcode: result?.barcode,
        isNewlyCreated: true
      })

      setShowCreateModal(false)
      setNewProductName('')
      setNewProductCategory('')
    } catch (err) {
      console.error('Error creating SKU:', err)
      alert(err.response?.data?.error || 'Failed to create product')
    } finally {
      setCreatingProduct(false)
    }
  }

  // Handle "Create Product" button click
  const handleCreateProductClick = () => {
    if (!['admin', 'manager'].includes(userRole)) {
      alert('Only administrators and managers can create new products')
      return
    }
    setShowCreateModal(true)
    setNewProductName('')
    setNewProductCategory('')
  }

  // Search for SKU by barcode
  const searchBarcode = async (e) => {
    e?.preventDefault()
    if (!barcode.trim()) return

    setSearching(true)
    setResult(null)

    try {
      console.log('Starting search for barcode:', barcode)
      
      // First validate the barcode format
      const validation = await api.post('/warehouse/validate-barcode', { barcode })
      console.log('Validation response:', validation.data)

      if (!validation.data.valid) {
        console.log('Validation failed:', validation.data.error)
        setResult({
          error: validation.data.error,
          barcode: barcode
        })
        setSearching(false)
        return
      }

      // Barcode is valid, now search for the SKU
      const normalized = validation.data.normalized
      console.log('Searching for SKU with normalized barcode:', normalized)
      
      try {
        const response = await api.get(`/warehouse/sku-by-barcode/${normalized}`)
        console.log('SKU found:', response.data)
        
        setResult({
          found: true,
          sku: response.data,
          barcode: normalized
        })
      } catch (searchErr) {
        // 404 means barcode not found
        if (searchErr.response?.status === 404) {
          console.log('Barcode not found in system')
          setResult({
            found: false,
            barcode: normalized,
            message: t('barcode.notFound')
          })
        } else {
          throw searchErr
        }
      }
    } catch (err) {
      console.error('Search error:', err)
      setResult({
        error: err.response?.data?.error || err.message || t('barcode.searchError'),
        barcode: barcode
      })
    } finally {
      setSearching(false)
    }
  }

  // Handle manual barcode input
  const handleBarcodeInput = (e) => {
    const value = e.target.value.replace(/\D/g, '')
    setBarcode(value)
  }

  // Auto-focus input when mode changes
  useEffect(() => {
    if (mode === 'manual' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [mode])

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  const isRTL = i18n.language === 'he'

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-semibold text-base-textMain mb-6">{t('barcode.title')}</h2>

      {/* Mode selector */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => { setMode('manual'); stopCamera() }}
          className={`flex-1 px-4 py-3 rounded-lg font-medium transition ${
            mode === 'manual'
              ? 'bg-brand-primary text-white'
              : 'bg-gray-800 text-base-textSoft hover:bg-gray-700'
          }`}
        >
          {t('barcode.manualMode')}
        </button>
        <button
          onClick={() => setMode('camera')}
          className={`flex-1 px-4 py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${
            mode === 'camera'
              ? 'bg-brand-primary text-white'
              : 'bg-gray-800 text-base-textSoft hover:bg-gray-700'
          }`}
        >
          <CameraIcon className="w-5 h-5" />
          {t('barcode.cameraMode')}
        </button>
      </div>

      {/* Manual mode */}
      {mode === 'manual' && (
        <form onSubmit={searchBarcode} className="bg-base-surface rounded-2xl p-6 border border-gray-800 mb-6">
          <label className="block text-sm font-medium text-base-textSoft mb-2">
            {t('barcode.enterBarcode')}
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={barcode}
              onChange={handleBarcodeInput}
              placeholder={t('barcode.barcodePlaceholder')}
              className="flex-1 px-4 py-3 rounded-lg border border-gray-700 bg-gray-900 text-base-textMain placeholder-base-textSoft focus:border-brand-primary focus:outline-none font-mono text-lg text-center"
              dir={isRTL ? 'rtl' : 'ltr'}
            />
            <button
              type="submit"
              disabled={searching || !barcode.trim()}
              className="px-6 py-3 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {searching ? t('common.loading') : t('barcode.search')}
            </button>
          </div>
          {barcode && (
            <div className="text-xs text-base-textSoft mt-2">
              {barcode.length} {t('sku.barcodeDigits')}
            </div>
          )}
        </form>
      )}

      {/* Camera mode */}
      {mode === 'camera' && (
        <div className="bg-base-surface rounded-2xl p-6 border border-gray-800 mb-6">
          {!cameraActive ? (
            <button
              onClick={startCamera}
              className="w-full px-4 py-8 rounded-lg border-2 border-dashed border-brand-primary/50 text-center hover:border-brand-primary transition flex flex-col items-center justify-center gap-3"
            >
              <CameraIcon className="w-8 h-8 text-brand-primary" />
              <span className="font-medium text-base-textMain">{t('barcode.startCamera')}</span>
              <span className="text-xs text-base-textSoft">{t('barcode.cameraDesc')}</span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="p-3 bg-blue-900/20 border border-blue-700/50 rounded-lg text-xs text-blue-200">
                <strong>{t('barcode.note')}:</strong> סריקת ברקוד עובדת - מצביע את המצלמה על ברקוד
              </div>

              {/* Manual input while camera is on */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-base-textSoft">{t('barcode.manualInputWhileCamera')}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={barcode}
                    onChange={handleBarcodeInput}
                    placeholder={t('barcode.barcodePlaceholder')}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-700 bg-gray-900 text-base-textMain placeholder-base-textSoft focus:border-brand-primary focus:outline-none font-mono"
                    dir={isRTL ? 'rtl' : 'ltr'}
                  />
                  <button
                    onClick={searchBarcode}
                    disabled={searching || !barcode.trim()}
                    className="px-4 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    {searching ? '...' : t('barcode.search')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className={`rounded-2xl p-6 border ${
          result.error
            ? 'bg-status-error/10 border-status-error/30'
            : result.found
              ? 'bg-status-success/10 border-status-success/30'
              : 'bg-amber-900/20 border-amber-700/50'
        }`}>
          {result.error && (
            <div>
              <h3 className="font-semibold text-status-error mb-2">{t('barcode.invalidBarcode')}</h3>
              <p className="text-sm text-base-textSoft mb-2">{result.error}</p>
              <p className="text-xs text-base-textSoft font-mono">{result.barcode}</p>
            </div>
          )}

          {result.found && (
            <div>
              <h3 className="font-semibold text-status-success mb-3">{t('barcode.found')}</h3>
              <div className="space-y-2">
                <div>
                  <span className="text-xs text-base-textSoft">{t('sku.title')}:</span>
                  <p className="text-lg font-medium text-base-textMain">{result.sku.name}</p>
                </div>
                <div>
                  <span className="text-xs text-base-textSoft">{t('barcode.barcode')}:</span>
                  <p className="font-mono text-base-textMain">{result.barcode}</p>
                </div>
                {result.sku.image_url && (
                  <div className="mt-3">
                    <img
                      src={result.sku.image_url}
                      alt={result.sku.name}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {!result.found && !result.error && (
            <div>
              <h3 className="font-semibold text-amber-200 mb-2">⚠️ {t('barcode.notFound')}</h3>
              <p className="text-sm text-base-textSoft mb-3">{t('barcode.noSkuForBarcode')}</p>
              <p className="text-xs text-base-textSoft font-mono mb-4">{result.barcode}</p>
              
              {/* Show create button if user has permission */}
              {['admin', 'manager'].includes(userRole) && (
                <div className="mt-4 p-4 bg-blue-900/20 border border-blue-700/50 rounded-lg">
                  <p className="text-sm text-blue-200 mb-3">💡 אתה יכול ליצור מוצר חדש עם הברקוד הזה</p>
                  <button
                    onClick={handleCreateProductClick}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
                  >
                    ✨ הוסף מוצר חדש
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => {
              setResult(null)
              setBarcode('')
              if (inputRef.current && mode === 'manual') {
                inputRef.current.focus()
              }
            }}
            className="mt-4 px-4 py-2 text-sm bg-gray-800 text-base-textMain rounded-lg hover:bg-gray-700 transition"
          >
            {t('barcode.scanAnother')}
          </button>
        </div>
      )}

      {/* Camera Modal */}
      {showCameraModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          padding: '20px'
        }}>
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '600px',
            backgroundColor: '#0a0a0a',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.95), 0 0 60px -12px rgba(59, 130, 246, 0.2)'
          }}>
            {/* Video Stream */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                display: cameraActive ? 'block' : 'none',
                width: '100%',
                height: 'auto',
                minHeight: '400px',
                backgroundColor: '#000',
                objectFit: 'cover'
              }}
            />
            
            {/* Loading State */}
            {!cameraActive && (
              <div style={{
                width: '100%',
                height: '400px',
                backgroundColor: '#0a0a0a',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '24px',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Animated Background Grid */}
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `
                    repeating-linear-gradient(
                      0deg,
                      transparent,
                      transparent 35px,
                      rgba(59, 130, 246, 0.05) 35px,
                      rgba(59, 130, 246, 0.05) 70px
                    ),
                    repeating-linear-gradient(
                      90deg,
                      transparent,
                      transparent 35px,
                      rgba(59, 130, 246, 0.05) 35px,
                      rgba(59, 130, 246, 0.05) 70px
                    )
                  `,
                  animation: 'scan 3s linear infinite',
                  opacity: 0.5
                }} />
                
                {/* Animated Spinner */}
                <div style={{
                  position: 'relative',
                  width: '80px',
                  height: '80px',
                  zIndex: 10
                }}>
                  {/* Outer rotating ring */}
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: '3px solid transparent',
                    borderTopColor: '#3b82f6',
                    borderRightColor: '#3b82f6',
                    animation: 'spin 2s linear infinite',
                  }} />
                  
                  {/* Middle rotating ring */}
                  <div style={{
                    position: 'absolute',
                    inset: '10px',
                    borderRadius: '50%',
                    border: '2px solid transparent',
                    borderBottomColor: '#60a5fa',
                    animation: 'spin-reverse 3s linear infinite',
                  }} />
                  
                  {/* Camera Icon Center */}
                  <div style={{
                    position: 'absolute',
                    inset: '15px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px'
                  }}>
                    📷
                  </div>
                </div>
                
                {/* Text Status */}
                {cameraError ? (
                  <div style={{ textAlign: 'center', zIndex: 10 }}>
                    <p style={{ color: '#ff6b6b', fontWeight: 'bold', fontSize: '16px', marginBottom: '8px' }}>❌ שגיאה</p>
                    <p style={{ color: '#ef4444', fontSize: '13px', maxWidth: '300px', lineHeight: '1.5' }}>{cameraError}</p>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', zIndex: 10 }}>
                    <p style={{ 
                      color: '#3b82f6', 
                      fontWeight: '600', 
                      fontSize: '16px',
                      marginBottom: '6px',
                      animation: 'pulse 2s ease-in-out infinite'
                    }}>
                      טוען את המצלמה...
                    </p>
                    <p style={{ color: '#64748b', fontSize: '12px' }}>אנא תן הרשאה לגישה למצלמה</p>
                  </div>
                )}
                
                {/* CSS Animations */}
                <style>{`
                  @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                  }
                  @keyframes spin-reverse {
                    from { transform: rotate(360deg); }
                    to { transform: rotate(0deg); }
                  }
                  @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.6; }
                  }
                  @keyframes scan {
                    0% { transform: translateY(-400px); }
                    100% { transform: translateY(400px); }
                  }
                `}</style>
              </div>
            )}
            
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Close button */}
            <button
              onClick={stopCamera}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                backgroundColor: '#dc2626',
                color: 'white',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                zIndex: 20,
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)',
                transition: 'all 0.2s ease',
                hover: {
                  backgroundColor: '#b91c1c'
                }
              }}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = '#b91c1c'
                e.target.style.transform = 'scale(1.1)'
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = '#dc2626'
                e.target.style.transform = 'scale(1)'
              }}
            >
              ✕
            </button>

            {/* Info text */}
            {cameraActive && (
              <div style={{
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderTop: '1px solid rgba(59, 130, 246, 0.3)',
                padding: '12px 16px',
                textAlign: 'center',
                color: '#60a5fa',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                🔍 סרוק ברקוד - סריקה אוטומטית בעיצומה
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create New Product Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 60,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#1a1a2e',
            borderRadius: '16px',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            padding: '32px',
            maxWidth: '500px',
            width: '100%',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.9)'
          }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-base-textMain">✨ מוצר חדש</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-base-textSoft hover:text-base-textMain transition"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Barcode display */}
              <div className="p-3 bg-gray-900 rounded-lg border border-gray-700">
                <p className="text-xs text-base-textSoft mb-1">ברקוד</p>
                <p className="font-mono text-lg text-brand-primary font-semibold">{result?.barcode}</p>
              </div>

              {/* Product name input */}
              <div>
                <label className="block text-sm font-medium text-base-textSoft mb-2">
                  שם המוצר *
                </label>
                <input
                  type="text"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="לדוגמה: סמסונג גלקסי S21"
                  className="w-full px-4 py-2 rounded-lg border border-gray-700 bg-gray-900 text-base-textMain placeholder-base-textSoft focus:border-brand-primary focus:outline-none"
                  dir="rtl"
                  disabled={creatingProduct}
                />
              </div>

              {/* Category input */}
              <div>
                <label className="block text-sm font-medium text-base-textSoft mb-2">
                  קטגוריה
                </label>
                <select
                  value={newProductCategory}
                  onChange={(e) => setNewProductCategory(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-700 bg-gray-900 text-base-textMain focus:border-brand-primary focus:outline-none"
                  disabled={creatingProduct}
                >
                  <option value="">בחר קטגוריה</option>
                  <option value="Electronics">אלקטרוניקה</option>
                  <option value="Food">מזון</option>
                  <option value="Clothing">ביגוד</option>
                  <option value="Other">אחר</option>
                </select>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-800 text-base-textMain rounded-lg font-medium hover:bg-gray-700 transition disabled:opacity-50"
                  disabled={creatingProduct}
                >
                  ביטול
                </button>
                <button
                  onClick={createNewSKU}
                  className="flex-1 px-4 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!newProductName.trim() || creatingProduct}
                >
                  {creatingProduct ? '⏳ יוצר...' : '✅ צור מוצר'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info section */}
      <div className="mt-8 p-4 bg-gray-900 rounded-2xl border border-gray-800">
        <h3 className="font-semibold text-base-textMain mb-2">{t('barcode.formats')}</h3>
        <ul className="text-sm text-base-textSoft space-y-1">
          <li>• <strong>EAN-13:</strong> {t('barcode.ean13Desc')}</li>
          <li>• <strong>UPC-A:</strong> {t('barcode.upcaDesc')}</li>
          <li>• <strong>EAN-8:</strong> {t('barcode.ean8Desc')}</li>
        </ul>
      </div>
    </div>
  )
}
