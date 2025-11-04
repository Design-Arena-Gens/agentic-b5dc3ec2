'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

export default function Home() {
  const [originalImage, setOriginalImage] = useState<string | null>(null)
  const [processedImage, setProcessedImage] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [modelLoaded, setModelLoaded] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const modelRef = useRef<any>(null)

  useEffect(() => {
    const loadModel = async () => {
      try {
        const tf = await import('@tensorflow/tfjs')
        const deeplab = await import('@tensorflow-models/deeplab')
        await tf.ready()
        modelRef.current = await deeplab.load()
        setModelLoaded(true)
      } catch (err) {
        console.error('Failed to load model:', err)
        setError('Failed to initialize AI model')
      }
    }
    loadModel()
  }, [])

  const removeBackground = async (imageUrl: string) => {
    try {
      setProcessing(true)
      setError(null)

      if (!modelRef.current) {
        throw new Error('Model not loaded')
      }

      const img = new Image()
      img.crossOrigin = 'anonymous'
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = imageUrl
      })

      const segmentation = await modelRef.current.segment(img)

      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')

      if (!ctx) throw new Error('Canvas context not available')

      ctx.drawImage(img, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      for (let i = 0; i < segmentation.segmentationMap.length; i++) {
        if (segmentation.segmentationMap[i] === 0) {
          data[i * 4 + 3] = 0
        }
      }

      ctx.putImageData(imageData, 0, 0)

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob)
          setProcessedImage(url)
        }
      }, 'image/png')

    } catch (err) {
      console.error('Error removing background:', err)
      setError('Failed to remove background. Please try another image.')
    } finally {
      setProcessing(false)
    }
  }

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size should be less than 10MB')
      return
    }

    if (!modelLoaded) {
      setError('AI model is still loading, please wait...')
      return
    }

    setError(null)
    const url = URL.createObjectURL(file)
    setOriginalImage(url)
    setProcessedImage(null)
    removeBackground(url)
  }, [modelLoaded])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)

    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const downloadImage = () => {
    if (!processedImage) return

    const link = document.createElement('a')
    link.href = processedImage
    link.download = `removed-background-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const reset = () => {
    setOriginalImage(null)
    setProcessedImage(null)
    setProcessing(false)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="container">
      <div className="header">
        <h1>✨ Background Remover</h1>
        <p>Remove image backgrounds instantly with AI</p>
      </div>

      <div className="main-card">
        {!modelLoaded && !error ? (
          <div className="processing">
            <div className="spinner"></div>
            <div className="processing-text">Loading AI model...</div>
          </div>
        ) : !originalImage ? (
          <div
            className={`upload-area ${dragging ? 'dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <div className="upload-icon">📸</div>
            <div className="upload-text">Click or drag image here</div>
            <div className="upload-hint">Supports JPG, PNG, WebP (Max 10MB)</div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInput}
              className="hidden-input"
            />
          </div>
        ) : (
          <>
            {processing ? (
              <div className="processing">
                <div className="spinner"></div>
                <div className="processing-text">Removing background...</div>
              </div>
            ) : (
              <div className="preview-container">
                <div className="preview-card">
                  <h3>Original Image</h3>
                  <div className="image-wrapper">
                    <img src={originalImage} alt="Original" className="preview-image" />
                  </div>
                </div>

                {processedImage && (
                  <div className="preview-card">
                    <h3>Background Removed</h3>
                    <div className="image-wrapper">
                      <img src={processedImage} alt="Processed" className="preview-image" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && <div className="error">{error}</div>}

            <div className="button-group">
              <button
                className="btn btn-primary"
                onClick={downloadImage}
                disabled={!processedImage || processing}
              >
                ⬇️ Download PNG
              </button>
              <button
                className="btn btn-secondary"
                onClick={reset}
                disabled={processing}
              >
                🔄 New Image
              </button>
            </div>
          </>
        )}

        {error && !originalImage && <div className="error">{error}</div>}
      </div>
    </div>
  )
}
