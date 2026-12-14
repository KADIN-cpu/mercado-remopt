// Ilustrações dos produtos em SVG, desenhadas no código (sem fotos).
// A embalagem é escolhida pelo nome do produto: pacote, garrafa, caixa de leite ou bala.

type Shape = 'pouch' | 'bottle' | 'carton' | 'candy';

interface Look {
  shape: Shape;
  color: string;
  ink: string;
}

const LOOKS: Array<[RegExp, Look]> = [
  [/arroz/i, { shape: 'pouch', color: '#E4D3AE', ink: '#5B4521' }],
  [/feij/i, { shape: 'pouch', color: '#8B4A2F', ink: '#FFFFFF' }],
  [/caf[eé]/i, { shape: 'pouch', color: '#4B2E22', ink: '#FFFFFF' }],
  [/a[cç][uú]car/i, { shape: 'pouch', color: '#3D74C4', ink: '#FFFFFF' }],
  [/macarr/i, { shape: 'pouch', color: '#E7B53A', ink: '#5A3B00' }],
  [/sab[aã]o/i, { shape: 'pouch', color: '#2E9CC1', ink: '#FFFFFF' }],
  [/p[aã]o/i, { shape: 'pouch', color: '#C98B4B', ink: '#FFFFFF' }],
  [/azeite/i, { shape: 'bottle', color: '#5E7D2C', ink: '#FFFFFF' }],
  [/[oó]leo/i, { shape: 'bottle', color: '#E6C548', ink: '#5A4500' }],
  [/leite/i, { shape: 'carton', color: '#2F6DB5', ink: '#FFFFFF' }],
  [/bala/i, { shape: 'candy', color: '#DD5579', ink: '#FFFFFF' }],
  [/chiclete/i, { shape: 'candy', color: '#5DB46A', ink: '#FFFFFF' }],
];

const FALLBACK: Look = { shape: 'pouch', color: '#9AA59E', ink: '#FFFFFF' };

export function ProductArt({ name, soldOut = false, size = 160 }: { name: string; soldOut?: boolean; size?: number }) {
  const look = LOOKS.find(([pattern]) => pattern.test(name))?.[1] ?? FALLBACK;
  const label = name.split(' ')[0];
  const unit = name.match(/(\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l))$/i)?.[1] ?? '';

  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Ilustração: ${name}`}
      // Até "size" px, mas encolhe junto com o cartão em telas pequenas.
      style={{ width: '100%', maxWidth: size, height: 'auto', filter: soldOut ? 'grayscale(1)' : undefined, opacity: soldOut ? 0.55 : 1 }}
    >
      <ellipse cx="100" cy="182" rx="58" ry="7" fill="#000" opacity="0.08" />
      {look.shape === 'pouch' && <Pouch look={look} label={label} unit={unit} />}
      {look.shape === 'bottle' && <Bottle look={look} label={label} unit={unit} />}
      {look.shape === 'carton' && <Carton look={look} label={label} unit={unit} />}
      {look.shape === 'candy' && <Candy look={look} label={label} />}
    </svg>
  );
}

interface PartProps {
  look: Look;
  label: string;
  unit?: string;
}

function Label({ x, y, width, label, unit, color }: { x: number; y: number; width: number; label: string; unit?: string; color: string }) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={unit ? 44 : 30} rx="5" fill="#FFFFFF" opacity="0.94" />
      <text x={x + width / 2} y={y + 20} textAnchor="middle" fontSize="15" fontWeight="700" fill={color} fontFamily="system-ui, sans-serif">
        {label}
      </text>
      {unit && (
        <text x={x + width / 2} y={y + 36} textAnchor="middle" fontSize="11" fill="#5A645E" fontFamily="system-ui, sans-serif">
          {unit}
        </text>
      )}
    </g>
  );
}

function Pouch({ look, label, unit }: PartProps) {
  return (
    <g>
      <path d="M52 44 h96 l6 126 a8 8 0 0 1 -8 8 h-92 a8 8 0 0 1 -8 -8 z" fill={look.color} />
      <rect x="50" y="30" width="100" height="18" rx="3" fill={look.color} />
      <path d="M50 44 h100" stroke="#000" strokeOpacity="0.15" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M70 60 v108" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="8" strokeLinecap="round" />
      <Label x={62} y={92} width={76} label={label} unit={unit} color={look.ink === '#FFFFFF' ? look.color : look.ink} />
    </g>
  );
}

function Bottle({ look, label, unit }: PartProps) {
  return (
    <g>
      <rect x="86" y="18" width="28" height="14" rx="3" fill="#2B2B2B" />
      <rect x="89" y="32" width="22" height="22" fill={look.color} />
      <path d="M89 54 c-22 10 -30 22 -30 40 v76 a8 8 0 0 0 8 8 h66 a8 8 0 0 0 8 -8 v-76 c0 -18 -8 -30 -30 -40 z" fill={look.color} />
      <path d="M72 96 v72" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="7" strokeLinecap="round" />
      <Label x={66} y={108} width={68} label={label} unit={unit} color={look.ink === '#FFFFFF' ? look.color : look.ink} />
    </g>
  );
}

function Carton({ look, label, unit }: PartProps) {
  return (
    <g>
      <path d="M60 58 l20 -28 h40 l20 28 z" fill="#E9EEF5" />
      <rect x="88" y="20" width="24" height="12" rx="2" fill="#E9EEF5" />
      <rect x="60" y="58" width="80" height="120" rx="4" fill="#FFFFFF" stroke="#D8DEDA" />
      <rect x="60" y="120" width="80" height="58" rx="4" fill={look.color} />
      <Label x={68} y={72} width={64} label={label} unit={unit} color={look.color} />
    </g>
  );
}

function Candy({ look, label }: PartProps) {
  return (
    <g>
      <path d="M40 100 l-22 -22 v44 z" fill={look.color} opacity="0.8" />
      <path d="M160 100 l22 -22 v44 z" fill={look.color} opacity="0.8" />
      <rect x="40" y="66" width="120" height="68" rx="34" fill={look.color} />
      <path d="M62 80 h70" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
      <text x="100" y="112" textAnchor="middle" fontSize="18" fontWeight="700" fill={look.ink} fontFamily="system-ui, sans-serif">
        {label}
      </text>
    </g>
  );
}
