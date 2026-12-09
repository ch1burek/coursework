import { cn } from "@/lib/utils";

export type CarVariant = "economy" | "comfort" | "business";

export function carVariantForTariff(name: string): CarVariant {
  const normalized = name.toLowerCase();

  if (normalized.includes("бізнес") || normalized.includes("business")) {
    return "business";
  }

  if (normalized.includes("комфорт") || normalized.includes("comfort")) {
    return "comfort";
  }

  return "economy";
}

const variantLabels: Record<CarVariant, string> = {
  economy: "Автомобіль класу Економ",
  comfort: "Автомобіль класу Комфорт",
  business: "Автомобіль класу Бізнес",
};

type CarIllustrationProps = {
  variant: CarVariant;
  className?: string;
};

export function CarIllustration({ variant, className }: CarIllustrationProps) {
  const colors =
    variant === "business"
      ? {
          body: "var(--foreground)",
          glass: "color-mix(in srgb, var(--brand) 22%, white)",
          accent: "color-mix(in srgb, var(--brand) 58%, white)",
          detail: "color-mix(in srgb, white 24%, transparent)",
        }
      : {
          body:
            variant === "comfort"
              ? "color-mix(in srgb, var(--brand) 34%, white)"
              : "color-mix(in srgb, var(--brand) 19%, white)",
          glass: "color-mix(in srgb, white 84%, var(--brand))",
          accent: "var(--brand)",
          detail: "color-mix(in srgb, var(--foreground) 14%, transparent)",
        };

  return (
    <svg
      viewBox="0 0 360 150"
      role="img"
      aria-label={variantLabels[variant]}
      className={cn("h-auto w-full", className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse
        cx="180"
        cy="133"
        rx="138"
        ry="8"
        fill="var(--foreground)"
        opacity="0.07"
      />

      {variant === "economy" && (
        <>
          <path
            d="M62 109c0-12 5-21 15-27l9-15c4-7 10-11 18-12l64-6c12-1 22 3 29 11l18 21 31 8c7 2 11 8 11 16v6c0 5-4 9-9 9H71c-5 0-9-4-9-9Z"
            fill={colors.body}
          />
          <path
            d="M100 88 112 66c2-4 5-6 9-6l31-3-7 31Z"
            fill={colors.glass}
          />
          <path
            d="m161 57 31-2c6 0 11 2 15 7l14 17-60 9Z"
            fill={colors.glass}
          />
          <path
            d="M160 60v29"
            stroke={colors.detail}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M79 102h238"
            stroke={colors.accent}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <rect x="302" y="85" width="13" height="7" rx="3.5" fill={colors.accent} />
          <rect
            x="62"
            y="90"
            width="7"
            height="6"
            rx="3"
            fill="var(--warning)"
            opacity="0.9"
          />
          <Wheel cx={112} cy={111} />
          <Wheel cx={250} cy={111} />
        </>
      )}

      {variant === "comfort" && (
        <>
          <path
            d="M44 109c0-11 4-20 13-26l17-10 16-15c6-5 13-8 22-9l79-8c15-1 27 3 37 12l24 22 36 10c8 2 12 9 12 17v3c0 5-4 9-9 9H53c-5 0-9-4-9-9Z"
            fill={colors.body}
          />
          <path
            d="M92 84 108 62c2-3 5-5 9-5l33-3-6 30Z"
            fill={colors.glass}
          />
          <path
            d="m160 54 39-3c7 0 13 2 18 7l17 18-67 8Z"
            fill={colors.glass}
          />
          <path
            d="M159 56v31"
            stroke={colors.detail}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M61 102h250"
            stroke={colors.accent}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <rect x="310" y="84" width="14" height="7" rx="3.5" fill={colors.accent} />
          <rect
            x="44"
            y="90"
            width="7"
            height="6"
            rx="3"
            fill="var(--warning)"
            opacity="0.9"
          />
          <Wheel cx={108} cy={111} />
          <Wheel cx={268} cy={111} />
        </>
      )}

      {variant === "business" && (
        <>
          <path
            d="M28 110c0-10 5-18 15-24l25-11 19-18c7-6 15-9 25-10l91-9c18-2 33 2 45 13l28 24 42 12c8 3 13 10 13 19v2c0 6-5 10-10 10H38c-6 0-10-4-10-10Z"
            fill={colors.body}
          />
          <path
            d="M84 82 102 59c3-4 7-6 12-6l38-4-5 31Z"
            fill={colors.glass}
          />
          <path
            d="m158 49 49-4c8-1 15 2 21 8l18 19-83 8Z"
            fill={colors.glass}
          />
          <path
            d="m232 49 16 19-23 2 2-20Z"
            fill={colors.glass}
            opacity="0.7"
          />
          <path
            d="M157 52v31M230 50v22"
            stroke={colors.detail}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M45 102h272"
            stroke={colors.accent}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M76 94h20"
            stroke={colors.detail}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="316" y="83" width="15" height="7" rx="3.5" fill={colors.accent} />
          <rect
            x="28"
            y="89"
            width="7"
            height="6"
            rx="3"
            fill="var(--warning)"
            opacity="0.9"
          />
          <Wheel cx={104} cy={111} />
          <Wheel cx={284} cy={111} />
        </>
      )}
    </svg>
  );
}

function Wheel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="22" fill="var(--foreground)" />
      <circle
        cx={cx}
        cy={cy}
        r="11"
        fill="var(--muted-foreground)"
        opacity="0.45"
      />
      <circle cx={cx} cy={cy} r="4.5" fill="var(--background)" />
    </g>
  );
}
