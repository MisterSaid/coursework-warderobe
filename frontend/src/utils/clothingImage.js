export function getClothingImage(name, colorHex) {
  const n = name.toLowerCase()
  const c = colorHex.replace('#', '')

  // Определяем тип одежды по ключевым словам в названии
  let svgContent = ''

  if (n.includes('худи') || n.includes('hoodie') || n.includes('hooded')) {
    svgContent = HOODIE_PATH
  } else if (n.includes('рубашка') || n.includes('shirt') || n.includes('блузка') || n.includes('blouse') || n.includes('tshirt') || n.includes('t-shirt') || n.includes('tee')) {
    svgContent = SHIRT_PATH
  } else if (n.includes('блейзер') || n.includes('blazer') || n.includes('пиджак') || n.includes('jacket')) {
    svgContent = BLAZER_PATH
  } else if (n.includes('свитер') || n.includes('sweater') || n.includes('pullover') || n.includes('crewneck')) {
    svgContent = TURTLENECK_PATH
  } else if (n.includes('юбка макси') || n.includes('maxi skirt')) {
    svgContent = SKIRT_MAXI_PATH
  } else if (n.includes('юбка') || n.includes('skirt')) {
    svgContent = SKIRT_MINI_PATH
  } else if (n.includes('шорты') || n.includes('shorts')) {
    svgContent = SHORTS_PATH
  } else if (n.includes('леггинсы') || n.includes('leggings')) {
    svgContent = LEGGINGS_PATH
  } else if (n.includes('джинсы') || n.includes('jeans') || n.includes('брюки') || n.includes('pants') || n.includes('trousers') || n.includes('slacks')) {
    svgContent = PANTS_PATH
  } else if (n.includes('ботинки') || n.includes('boots')) {
    svgContent = BOOTS_PATH
  } else if (n.includes('кроссовки') || n.includes('sneakers')) {
    svgContent = SNEAKERS_PATH
  } else if (n.includes('туфли') || n.includes('heels') || n.includes('shoes') || n.includes('loafers') || n.includes('oxford')) {
    svgContent = HEELS_PATH
  } else if (n.includes('сандалии') || n.includes('sandals')) {
    svgContent = SANDALS_PATH
  } else if (n.includes('шляпа') || n.includes('hat') || n.includes('кепка') || n.includes('cap') || n.includes('beanie')) {
    svgContent = HAT_PATH
  } else if (n.includes('очки') || n.includes('sunglasses') || n.includes('glasses')) {
    svgContent = GLASSES_PATH
  } else if (n.includes('ремень') || n.includes('belt')) {
    svgContent = BELT_PATH
  } else if (n.includes('сумка') || n.includes('bag') || n.includes('purse') || n.includes('backpack')) {
    svgContent = BAG_PATH
  } else if (n.includes('часы') || n.includes('watch')) {
    svgContent = WATCH_PATH
  } else {
    // Default fallback - generic shape
    svgContent = DEFAULT_PATH
  }

  return makeSvg(svgContent, c)
}

function makeSvg(svgContent, colorHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" width="120" height="140">
    <g fill="#${colorHex}" stroke="none">
      ${svgContent}
    </g>
  </svg>`

  return `data:image/svg+xml;base64,${btoa(svg)}`
}

// SVG silhouette fragments from the provided preview asset
const HOODIE_PATH = `
  <path d="M25,25 L5,45 L20,52 L20,110 L75,110 L75,52 L90,45 L70,25 L58,12 Q48,2 38,12 L28,25 Z M38,12 Q48,22 58,12 L60,38 Q48,46 38,40 Z" />
`

const SHIRT_PATH = `
  <path d="M25,25 L5,45 L20,52 L20,110 L75,110 L75,52 L90,45 L70,25 L60,15 Q48,6 38,15 Z M38,15 Q48,24 60,15 L60,40 Q48,46 38,40 Z" />
  <path d="M48,15 L42,30 L48,36 L54,30 Z" fill="#000000" opacity="0.25" />
`

const BLAZER_PATH = `
  <path d="M25,25 L5,45 L20,52 L20,110 L75,110 L75,52 L90,45 L70,25 L60,15 Q48,6 38,15 Z" />
  <path d="M48,15 L40,50 L48,110 L48,15 Z" fill="#000000" opacity="0.15" />
  <path d="M48,15 L56,50 L48,110 L48,15 Z" fill="#000000" opacity="0.15" />
`

const TURTLENECK_PATH = `
  <path d="M25,25 L5,45 L20,52 L20,110 L75,110 L75,52 L90,45 L70,25 L60,18 Q48,10 38,18 Z M38,18 Q48,26 60,18 L60,32 Q48,36 38,32 Z" />
  <rect x="38" y="13" width="22" height="16" rx="6" fill="#000000" opacity="0.18" />
`

const PANTS_PATH = `
  <path d="M10,0 L90,0 L90,8 Q70,16 62,25 L67,120 L47,120 L43,65 L40,120 L20,120 L25,25 Q18,16 10,8 Z" />
`

const SKIRT_MAXI_PATH = `
  <path d="M18,0 L72,0 L72,8 Q80,30 85,70 L88,120 L2,120 L5,70 Q10,30 18,8 Z" />
`

const SKIRT_MINI_PATH = `
  <path d="M15,0 L75,0 L75,6 Q80,20 82,55 L8,55 Q10,20 15,6 Z" />
`

const SHORTS_PATH = `
  <path d="M10,0 L80,0 L80,6 Q65,14 57,22 L60,65 L45,65 L42,38 L39,65 L24,65 L27,22 Q18,14 10,6 Z" />
`

const LEGGINGS_PATH = `
  <path d="M15,0 L75,0 L75,8 Q60,16 54,26 L56,120 L43,120 L40,68 L37,120 L24,120 L26,26 Q20,16 15,8 Z" />
`

const SNEAKERS_PATH = `
  <path d="M5,35 Q5,12 22,8 L65,8 Q88,8 100,22 L104,35 Q104,48 95,50 L8,50 Q0,48 5,35 Z" />
  <rect x="18" y="8" width="50" height="18" rx="4" fill="#000000" opacity="0.2" />
`

const HEELS_PATH = `
  <path d="M5,40 Q2,20 20,12 L70,12 Q90,14 95,30 L95,42 Q95,50 85,52 L8,52 Q0,50 5,40 Z" />
  <path d="M80,12 L80,50" stroke="#000000" stroke-width="3" fill="none" opacity="0.2" />
`

const BOOTS_PATH = `
  <path d="M5,38 Q5,10 22,6 L55,6 L55,28 Q72,28 88,36 L90,46 Q90,55 80,57 L8,57 Q0,54 5,38 Z" />
  <rect x="22" y="3" width="35" height="30" rx="3" fill="#000000" opacity="0.18" />
`

const SANDALS_PATH = `
  <rect x="5" y="35" width="90" height="16" rx="5" />
  <rect x="20" y="12" width="12" height="28" rx="3" fill="#000000" opacity="0.18" />
  <rect x="68" y="12" width="12" height="28" rx="3" fill="#000000" opacity="0.18" />
  <rect x="35" y="18" width="30" height="8" rx="3" fill="#000000" opacity="0.18" />
`

const HAT_PATH = `
  <path d="M5,30 Q5,5 45,5 Q85,5 85,30 L85,38 L5,38 Z" />
  <rect x="0" y="32" width="90" height="12" rx="3" fill="#000000" opacity="0.18" />
`

const BAG_PATH = `
  <path d="M30,8 Q30,0 45,0 Q60,0 60,8" fill="none" stroke="#000000" stroke-width="4" opacity="0.22" />
  <rect x="10" y="8" width="70" height="50" rx="6" />
  <line x1="10" y1="28" x2="80" y2="28" stroke="#000000" stroke-width="1.5" opacity="0.15" />
`

const GLASSES_PATH = `
  <circle cx="22" cy="18" r="12" fill="none" stroke="#000000" stroke-width="3" />
  <circle cx="68" cy="18" r="12" fill="none" stroke="#000000" stroke-width="3" />
  <line x1="34" y1="18" x2="46" y2="18" stroke="#000000" stroke-width="3" />
  <line x1="0" y1="18" x2="12" y2="18" stroke="#000000" stroke-width="2" />
  <line x1="88" y1="18" x2="100" y2="18" stroke="#000000" stroke-width="2" />
`

const BELT_PATH = `
  <rect x="0" y="8" width="90" height="12" rx="3" />
  <rect x="0" y="4" width="16" height="20" rx="2" fill="#000000" opacity="0.22" />
  <rect x="6" y="9" width="6" height="10" rx="1" fill="#000000" opacity="0.22" />
`

const WATCH_PATH = `
  <rect x="28" y="0" width="34" height="10" rx="3" />
  <rect x="18" y="8" width="54" height="44" rx="7" />
  <rect x="28" y="52" width="34" height="10" rx="3" fill="#000000" opacity="0.18" />
  <circle cx="45" cy="30" r="15" fill="none" stroke="#000000" stroke-width="1.5" opacity="0.22" />
  <line x1="45" y1="20" x2="45" y2="30" stroke="#000000" stroke-width="1.5" />
  <line x1="45" y1="30" x2="52" y2="35" stroke="#000000" stroke-width="1.5" />
`

const DEFAULT_PATH = `
  <path d="M34 20 L86 20 L86 140 L34 140 Z" />
`