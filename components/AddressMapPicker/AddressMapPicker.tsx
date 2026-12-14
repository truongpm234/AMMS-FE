'use client'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useCallback, useEffect, useState, useRef } from 'react'
import React from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'

// Fix for default marker icon in Leaflet with webpack
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

export interface AddressResult {
  lat: number
  lng: number
  formattedAddress: string
  displayName?: string
}

/*
 * Nominatim (OpenStreetMap) yêu cầu:
 *  - Không quá 1 request/giây (vượt sẽ bị trả 403/429)
 *  - Có header nhận diện ứng dụng
 *
 * KHÔNG gọi thẳng nominatim.openstreetmap.org từ browser nữa: Nominatim
 * chặn request cross-origin nên fetch ném "TypeError: Failed to fetch".
 * Mọi request đi qua Route Handler nội bộ /api/geocode (server-side proxy,
 * xem app/api/geocode/route.ts) — không bị CORS, giữ được User-Agent.
 */
const GEOCODE_ENDPOINT = "/api/geocode";

interface AddressMapPickerProps {
  value?: AddressResult
  onChange?: (address: AddressResult) => void
  height?: number | string
  defaultCenter?: [number, number]
  placeholder?: string
  showMap?: boolean
}

// Component to handle map clicks
function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// Component to recenter map
function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], map.getZoom())
  }, [lat, lng, map])
  return null
}

export default function AddressMapPicker({
  value,
  onChange,
  height = 300,
  defaultCenter = [21.028511, 105.804817], // Hanoi
  placeholder = 'Tìm kiếm địa chỉ...',
  showMap = true,
}: AddressMapPickerProps) {
  const [position, setPosition] = useState<[number, number] | null>(
    value ? [value.lat, value.lng] : null
  )
  const [address, setAddress] = useState(value?.formattedAddress || '')
  const [searchQuery, setSearchQuery] = useState(value?.formattedAddress || '')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)

  // Ref to control when to trigger search
  // Prevents search from triggering when we programmatically set the input value
  const shouldSearchRef = React.useRef(true)

  /*
   * Nominatim yêu cầu giãn cách tối thiểu 1s giữa 2 request.
   */
  const abortRef = useRef<AbortController | null>(null)
  const lastRequestAtRef = useRef(0)
  const [searchError, setSearchError] = useState('')

  /** Đảm bảo giãn cách tối thiểu 1s giữa 2 request tới Nominatim. */
  const throttleNominatim = async () => {
    const now = Date.now()
    const wait = 1000 - (now - lastRequestAtRef.current)
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastRequestAtRef.current = Date.now()
  }

  // Reverse geocoding using Nominatim
  const reverseGeocode = useCallback(
    async (lat: number, lng: number) => {
      try {
        await throttleNominatim()
        const response = await fetch(
          `${GEOCODE_ENDPOINT}?lat=${lat}&lon=${lng}`,
          { headers: { Accept: 'application/json' } }
        )
        if (!response.ok) {
          // Đọc message BE proxy trả về để log rõ nguyên nhân
          const errBody = await response.json().catch(() => null)
          throw new Error(errBody?.error || `HTTP ${response.status}`)
        }
        const data = await response.json()
        const formattedAddress = data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`

        // Update input and prevent search
        shouldSearchRef.current = false
        setAddress(formattedAddress)
        setSearchQuery(formattedAddress)

        if (onChange) {
          onChange({
            lat,
            lng,
            formattedAddress,
            displayName: data.display_name,
          })
        }
      } catch (error) {
        console.error('Reverse geocoding error:', error)
        const fallbackAddress = `${lat.toFixed(6)}, ${lng.toFixed(6)}`

        shouldSearchRef.current = false
        setAddress(fallbackAddress)
        setSearchQuery(fallbackAddress)

        if (onChange) {
          onChange({ lat, lng, formattedAddress: fallbackAddress })
        }
      }
    },
    [onChange]
  )

  // Handle map click
  const handleLocationSelect = useCallback(
    (lat: number, lng: number) => {
      setPosition([lat, lng])
      reverseGeocode(lat, lng)
    },
    [reverseGeocode]
  )

  // Search address using Nominatim
  const searchAddress = useCallback(async (query: string) => {
    if (query.trim().length < 3) {
      setSearchResults([])
      setSearchError('')
      return
    }

    // Huỷ request đang bay — tránh kết quả cũ đè kết quả mới
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setIsSearching(true)
    setSearchError('')
    try {
      await throttleNominatim()
      const response = await fetch(
        `${GEOCODE_ENDPOINT}?q=${encodeURIComponent(query)}`,
        { headers: { Accept: 'application/json' }, signal: controller.signal }
      )

      if (!response.ok) {
        /*
         * Proxy trả { error } kèm status gốc (429 = vượt 1 req/s,
         * 502 = không kết nối được Nominatim). Hiện đúng thông báo đó
         * thay vì "Failed to fetch" chung chung.
         */
        const errBody = await response.json().catch(() => null)
        throw new Error(
          errBody?.error ||
            (response.status === 429
              ? 'Bạn tìm quá nhanh, vui lòng chờ 1 giây rồi thử lại.'
              : `Không tìm được địa chỉ (HTTP ${response.status}).`)
        )
      }

      const data = await response.json()
      setSearchResults(Array.isArray(data) ? data : [])
      setShowResults(true)
      if (Array.isArray(data) && data.length === 0) {
        setSearchError('Không tìm thấy địa chỉ phù hợp. Thử nhập ngắn hơn (VD: "12 Nguyễn Huệ, Quận 1").')
      }
    } catch (error) {
      // AbortError là do ta chủ động huỷ -> không phải lỗi
      if ((error as Error)?.name === 'AbortError') return
      console.error('Search error:', error)
      setSearchResults([])
      /*
       * "Failed to fetch" là lỗi mạng/CORS, KHÔNG phải lỗi nghiệp vụ.
       * Hiện nguyên văn "Failed to fetch" ra UI khiến người dùng không hiểu
       * gì. Đổi thành thông báo thân thiện, giữ nguyên các lỗi đã có message
       * rõ ràng (429, 502 từ proxy).
       */
      const isNetworkError =
        error instanceof TypeError && /failed to fetch|networkerror/i.test(error.message)
      setSearchError(
        isNetworkError
          ? 'Không kết nối được dịch vụ tìm địa chỉ. Kiểm tra mạng rồi thử lại.'
          : error instanceof Error
            ? error.message
            : 'Không tìm được địa chỉ, vui lòng thử lại.'
      )
    } finally {
      setIsSearching(false)
    }
  }, [])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery && shouldSearchRef.current) {
        searchAddress(searchQuery)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [searchQuery, searchAddress])

  // Select search result
  const selectSearchResult = (result: any) => {
    const lat = parseFloat(result.lat)
    const lng = parseFloat(result.lon)
    setPosition([lat, lng])
    setAddress(result.display_name)

    // Update input and prevent search
    shouldSearchRef.current = false
    setSearchQuery(result.display_name)

    setShowResults(false)
    setSearchResults([])

    if (onChange) {
      onChange({
        lat,
        lng,
        formattedAddress: result.display_name,
        displayName: result.display_name,
      })
    }
  }

  return (
    <div className='address-map-picker'>
      {/* Search Input */}
      <div className='relative mb-2'>
        <textarea
          rows={2}
          value={searchQuery}
          onChange={(e) => {
            shouldSearchRef.current = true
            setSearchQuery(e.target.value)
          }}
          onFocus={() => searchResults.length > 0 && setShowResults(true)}
          placeholder={placeholder}
          className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
        />
        {isSearching && (
          <div className='absolute right-3 top-1/2 -translate-y-1/2'>
            <div className='w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin'></div>
          </div>
        )}

        {/* Search Results Dropdown */}
        {showResults && searchResults.length > 0 && (
          <div className='absolute z-[1000] w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto'>
            {searchResults.map((result, index) => (
              <div
                key={index}
                onClick={() => selectSearchResult(result)}
                className='px-3 py-2 cursor-pointer hover:bg-blue-50 border-b border-gray-100 last:border-b-0'
              >
                <div className='text-sm text-gray-800'>{result.display_name}</div>
              </div>
            ))}
          </div>
        )}

        {/* Lỗi tìm kiếm — trước đây bị nuốt im lặng nên người dùng tưởng tính năng hỏng */}
        {searchError && !isSearching && (
          <div className='mt-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1'>
            {searchError}
          </div>
        )}
      </div>

      {/* Map Container - conditionally rendered */}
      {showMap && (
        <div style={{ height, width: '100%' }} className='rounded-lg overflow-hidden border border-gray-300'>
          <MapContainer
            center={position || defaultCenter}
            zoom={15}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            />
            <MapClickHandler onLocationSelect={handleLocationSelect} />
            {position && (
              <>
                <Marker position={position} />
                <MapRecenter lat={position[0]} lng={position[1]} />
              </>
            )}
          </MapContainer>
        </div>
      )}

      {/* Selected Address Display - Removed as requested by user to have it in input instead */}
      {/* {address && (
        <div className='mt-2 p-2 bg-green-50 border border-green-200 rounded-lg'>
          <div className='text-xs text-gray-500 mb-1'>Địa chỉ đã chọn:</div>
          <div className='text-sm text-green-800 font-medium'>{address}</div>
        </div>
      )} */}

      {/* Click hint */}
      {showMap && !position && (
        <div className='mt-2 text-xs text-gray-400 text-center'>
          💡 Click vào bản đồ để chọn vị trí hoặc tìm kiếm địa chỉ ở trên
        </div>
      )}
    </div>
  )
}
