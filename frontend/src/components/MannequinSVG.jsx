import { useState } from 'react'

function MannequinSVG({ gender = 'unisex', heightCm = 170, weightKg = 70, lockedSlots, activeSlot, onSlotClick, onSlotHover, outfit }) {
  // Validate inputs and provide defaults
  const validHeightCm = typeof heightCm === 'number' && heightCm > 0 ? heightCm : 170
  const validWeightKg = typeof weightKg === 'number' && weightKg > 0 ? weightKg : 70
  const validGender = ['male', 'female', 'unisex'].includes(gender) ? gender : 'unisex'

  // Interpolate shoulder and waist width based on weightKg
  const slimWeight = 45
  const slimShoulder = 120
  const slimWaist = 80
  const averageWeight = 70
  const averageShoulder = 130
  const averageWaist = 95
  const fullWeight = 120
  const fullShoulder = 150
  const fullWaist = 125

  let shoulderWidth, waistWidth
  if (validWeightKg <= slimWeight) {
    shoulderWidth = slimShoulder
    waistWidth = slimWaist
  } else if (validWeightKg <= averageWeight) {
    const t = (validWeightKg - slimWeight) / (averageWeight - slimWeight)
    shoulderWidth = slimShoulder + t * (averageShoulder - slimShoulder)
    waistWidth = slimWaist + t * (averageWaist - slimWaist)
  } else if (validWeightKg <= fullWeight) {
    const t = (validWeightKg - averageWeight) / (fullWeight - averageWeight)
    shoulderWidth = averageShoulder + t * (fullShoulder - averageShoulder)
    waistWidth = averageWaist + t * (fullWaist - averageWaist)
  } else {
    shoulderWidth = fullShoulder
    waistWidth = fullWaist
  }

  const scaleY = validHeightCm / 170

  const torsoPath = validGender === 'female'
    ? `M ${100 - shoulderWidth/2} 78 L ${100 - waistWidth/2} 260 Q ${100 - waistWidth/2 + 10} 320 ${100} 320 Q ${100 + waistWidth/2 - 10} 320 ${100 + waistWidth/2} 260 L ${100 + shoulderWidth/2} 78 Z`
    : `M ${100 - shoulderWidth/2} 78 L ${100 - waistWidth/2} 320 L ${100 + waistWidth/2} 320 L ${100 + shoulderWidth/2} 78 Z`

  const zones = [
    { name: 'accessory', x: 75, y: 20, width: 50, height: 55, top: '8%' },
    { name: 'top', x: 20, y: 70, width: 160, height: 190, top: '30%' },
    { name: 'bottom', x: 30, y: 255, width: 140, height: 165, top: '58%' },
    { name: 'shoes', x: 50, y: 415, width: 100, height: 75, top: '82%' },
  ]

  return (
    <div className="relative w-full h-auto">
      {/* Left-side indicator for active/hovered slot */}
      {zones.map((zone) => (
        <div
          key={`dot-${zone.name}`}
          className="absolute left-[-32px] w-[8px] h-[8px] bg-[#C8B89A] rounded-full transition-opacity duration-200"
          style={{ 
            top: zone.top, 
            transform: 'translateY(-50%)',
            opacity: activeSlot === zone.name ? 1 : 0 
          }}
        />
      ))}

      {/* Lock indicators on the right side */}
      {zones.map((zone) => (
        lockedSlots[zone.name] && (
          <div
            key={`lock-${zone.name}`}
            className="absolute right-[-36px] w-[28px] h-[28px] bg-black rounded-full flex items-center justify-center cursor-pointer z-10"
            style={{ 
              top: zone.top, 
              transform: 'translateY(-50%)' 
            }}
            onClick={() => onSlotClick(zone.name)}
            title="Click to unlock"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
        )
      ))}

      <svg viewBox="0 0 200 500" className="w-full h-auto">
        <g transform={`scale(1, ${scaleY})`}>
          {/* Silhouette */}
          <circle cx="100" cy="50" r="30" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="88" y="78" width="24" height="20" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <path d={torsoPath} fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="60" y="100" width="20" height="120" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="120" y="100" width="20" height="120" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="70" y="320" width="20" height="170" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="110" y="320" width="20" height="170" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
        </g>

        {/* Clothing overlays */}
        {outfit.top && (
          <image
            href={outfit.top.image_url}
            x="20"
            y="70"
            width="160"
            height="190"
            preserveAspectRatio="xMidYMid meet"
          />
        )}
        {outfit.bottom && (
          <image
            href={outfit.bottom.image_url}
            x="30"
            y="255"
            width="140"
            height="165"
            preserveAspectRatio="xMidYMid meet"
          />
        )}
        {outfit.shoes && (
          <image
            href={outfit.shoes.image_url}
            x="50"
            y="415"
            width="100"
            height="75"
            preserveAspectRatio="xMidYMid meet"
          />
        )}
        {outfit.accessory && (
          <image
            href={outfit.accessory.image_url}
            x="75"
            y="20"
            width="50"
            height="55"
            preserveAspectRatio="xMidYMid meet"
          />
        )}

        {/* Interactive zones */}
        {zones.map((zone) => {
          const isLocked = lockedSlots[zone.name]
          const isActive = activeSlot === zone.name
          let fillColor = 'transparent'
          let fillOpacity = 0
          if (isLocked) {
            fillColor = '#C8B89A'
            fillOpacity = 0.35
          } else if (isActive) {
            fillColor = 'rgba(59, 130, 246, 0.5)' // Soft blue
            fillOpacity = 0.25
          }

          return (
            <rect
              key={zone.name}
              x={zone.x}
              y={zone.y}
              width={zone.width}
              height={zone.height}
              fill={fillColor}
              fillOpacity={fillOpacity}
              stroke="none"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => onSlotHover(zone.name)}
              onMouseLeave={() => onSlotHover(null)}
              onClick={() => onSlotClick(zone.name)}
            />
          )
        })}
      </svg>
    </div>
  )
}

export default MannequinSVG