import { cn } from "@/lib/utils";

const ROUTE_PATH =
  "M156 386C246 392 292 330 338 296C396 252 398 214 450 186C462 179 472 166 486 152";

/**
 * Власна ілюстрація маршруту: стилізована мапа міста, точки А/Б
 * та автомобіль, що рухається вздовж маршруту.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 520"
      role="img"
      aria-label="Схема маршруту поїздки від точки А до точки Б"
      className={cn("h-auto w-full", className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="hero-grid"
          width="34"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1.5" cy="1.5" r="1.2" fill="var(--brand)" opacity="0.12" />
        </pattern>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4f7ff" />
          <stop offset="100%" stopColor="#e9f0ff" />
        </linearGradient>
        <filter
          id="hero-shadow"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="14"
            floodColor="#0f1b3d"
            floodOpacity="0.12"
          />
        </filter>
        <path id="hero-route" d={ROUTE_PATH} />
      </defs>

      <rect width="640" height="520" rx="36" fill="url(#hero-sky)" />
      <rect width="640" height="520" rx="36" fill="url(#hero-grid)" />

      {/* Квартали */}
      <g opacity="0.9">
        <rect x="48" y="64" width="132" height="96" rx="18" fill="#ffffff" opacity="0.72" />
        <rect x="210" y="46" width="118" height="82" rx="16" fill="#ffffff" opacity="0.55" />
        <rect x="360" y="72" width="96" height="64" rx="14" fill="#ffffff" opacity="0.6" />
        <rect x="512" y="46" width="92" height="104" rx="18" fill="#ffffff" opacity="0.7" />
        <rect x="58" y="292" width="104" height="88" rx="18" fill="#ffffff" opacity="0.62" />
        <rect x="92" y="418" width="140" height="76" rx="18" fill="#ffffff" opacity="0.7" />
        <rect x="286" y="420" width="112" height="70" rx="16" fill="#ffffff" opacity="0.55" />
        <rect x="470" y="346" width="134" height="120" rx="20" fill="#ffffff" opacity="0.72" />
      </g>

      {/* Дороги */}
      <g stroke="var(--background)" strokeLinecap="round">
        <path
          d="M-24 236C96 220 168 160 286 156C404 152 470 214 664 206"
          strokeWidth="30"
        />
        <path
          d="M438 -24C420 96 462 196 452 320C446 400 470 470 486 544"
          strokeWidth="24"
        />
        <path
          d="M-30 440C110 414 180 452 286 512"
          strokeWidth="18"
        />
      </g>
      <g
        stroke="var(--border)"
        strokeWidth="1.5"
        strokeDasharray="8 12"
        strokeLinecap="round"
      >
        <path d="M-24 236C96 220 168 160 286 156C404 152 470 214 664 206" />
        <path d="M438 -24C420 96 462 196 452 320C446 400 470 470 486 544" />
      </g>

      {/* Маршрут */}
      <use
        href="#hero-route"
        stroke="var(--brand)"
        strokeWidth="14"
        strokeLinecap="round"
        opacity="0.12"
      />
      <use
        href="#hero-route"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <use
        href="#hero-route"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1 13"
        className="route-dash"
        opacity="0.95"
      />

      {/* Точка А */}
      <g filter="url(#hero-shadow)">
        <circle cx="156" cy="386" r="26" fill="var(--foreground)" />
        <text
          x="156"
          y="393"
          textAnchor="middle"
          fontSize="20"
          fontWeight="700"
          fill="var(--background)"
        >
          А
        </text>
      </g>
      <text
        x="156"
        y="442"
        textAnchor="middle"
        fontSize="15"
        fontWeight="600"
        fill="var(--muted-foreground)"
      >
        Звідки
      </text>

      {/* Точка Б */}
      <g filter="url(#hero-shadow)">
        <circle cx="486" cy="152" r="26" fill="var(--brand)" />
        <text
          x="486"
          y="159"
          textAnchor="middle"
          fontSize="20"
          fontWeight="700"
          fill="var(--background)"
        >
          Б
        </text>
      </g>
      <text
        x="486"
        y="108"
        textAnchor="middle"
        fontSize="15"
        fontWeight="600"
        fill="var(--muted-foreground)"
      >
        Куди
      </text>

      {/* Автомобіль у русі */}
      <g className="motion-only">
        <g>
          <animateMotion
            dur="11s"
            repeatCount="indefinite"
            rotate="auto"
            keyPoints="0;1"
            keyTimes="0;1"
            calcMode="spline"
            keySplines="0.45 0.05 0.55 0.95"
          >
            <mpath href="#hero-route" />
          </animateMotion>
          <CarGlyph />
        </g>
      </g>

      {/* Нерухомий автомобіль для prefers-reduced-motion */}
      <g className="reduced-motion-only" transform="translate(396 232) rotate(-38)">
        <CarGlyph />
      </g>
    </svg>
  );
}

function CarGlyph() {
  return (
    <g filter="url(#hero-shadow)">
      <rect
        x="-19"
        y="-11"
        width="38"
        height="22"
        rx="8"
        fill="var(--foreground)"
      />
      <rect x="-8" y="-8" width="16" height="16" rx="4" fill="#dbe6ff" />
      <rect x="10" y="-6" width="5" height="12" rx="2" fill="var(--brand)" />
      <rect x="-15" y="-6" width="4" height="12" rx="2" fill="#ffffff" opacity="0.35" />
    </g>
  );
}
