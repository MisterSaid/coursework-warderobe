import { getClothingImage } from '../utils/clothingImage.js'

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
    { name: 'accessory', top: '8%' },
    { name: 'top', top: '30%' },
    { name: 'bottom', top: '58%' },
    { name: 'shoes', top: '82%' },
  ]

  const getOverlayFrame = (slot, item) => {
    if (!item) return { x: 0, y: 0, width: 0, height: 0 }
    const type = (item.name || '').toLowerCase()

    switch (slot) {
      case 'accessory':
        if (type.includes('очки') || type.includes('sunglasses') || type.includes('glasses')) {
          return { x: 55, y: 15, width: 90, height: 28 }
        }
        if (type.includes('шляпа') || type.includes('hat') || type.includes('cap') || type.includes('beanie')) {
          return { x: 42, y: -4, width: 116, height: 40 }
        }
        if (type.includes('ремень') || type.includes('belt')) {
          return { x: 20, y: 188, width: 160, height: 40 }
        }
        if (type.includes('сумка') || type.includes('bag') || type.includes('purse') || type.includes('backpack')) {
          return { x: 60, y: 150, width: 72, height: 90 }
        }
        if (type.includes('часы') || type.includes('watch')) {
          return { x: 80, y: 252, width: 30, height: 30 }
        }
        return { x: 75, y: 20, width: 50, height: 55 }
      case 'top':
        return { x: 18, y: 70, width: 164, height: 170 }
      case 'bottom':
        return { x: 32, y: 238, width: 136, height: 170 }
      case 'shoes':
        return { x: 42, y: 430, width: 116, height: 60 }
      default:
        return { x: 75, y: 20, width: 50, height: 55 }
    }
  }

  return (
    <div className="relative w-full max-w-[260px] mx-auto h-auto">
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
          <path d={torsoPath} fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="60" y="100" width="20" height="120" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="120" y="100" width="20" height="120" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="70" y="320" width="20" height="170" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
          <rect x="110" y="320" width="20" height="170" fill="#E8E0D5" stroke="#C8B89A" strokeWidth="1" />
        </g>

        {/* Clothing overlays */}
        {outfit.top && (() => {
          const frame = getOverlayFrame('top', outfit.top)
          return (
            <image
              href={getClothingImage(outfit.top.name, outfit.top.color_hex)}
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )
        })()}
        {outfit.bottom && (() => {
          const frame = getOverlayFrame('bottom', outfit.bottom)
          return (
            <image
              href={getClothingImage(outfit.bottom.name, outfit.bottom.color_hex)}
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )
        })()}
        {outfit.shoes && (() => {
          const frame = getOverlayFrame('shoes', outfit.shoes)
          return (
            <image
              href={getClothingImage(outfit.shoes.name, outfit.shoes.color_hex)}
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )
        })()}
        {outfit.accessory && (() => {
          const frame = getOverlayFrame('accessory', outfit.accessory)
          return (
            <image
              href={getClothingImage(outfit.accessory.name, outfit.accessory.color_hex)}
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )
        })()}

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