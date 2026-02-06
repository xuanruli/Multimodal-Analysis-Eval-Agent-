import React from 'react';

export const ModelEvalLogo = ({
    size = 40,
    className = "",
    variant = "standalone"
}: {
    size?: number,
    className?: string,
    variant?: "standalone" | "branded"
}) => {
    const isBranded = variant === "branded";

    const viewBox = isBranded ? "0 0 500 120" : "0 0 200 200";
    const width = isBranded ? size * 4.2 : size;
    const height = isBranded ? size : size;

    return (
        <svg
            width={width}
            height={height}
            viewBox={viewBox}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <defs>
                {/* Glass-like background gradient */}
                <linearGradient id="glassGradient" x1="40" y1="40" x2="160" y2="160">
                    <stop offset="0%" stopColor="white" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="white" stopOpacity="0.1" />
                </linearGradient>

                {/* Ambient background glow */}
                <radialGradient id="ambientGlow" cx="100" cy="100" r="80" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>

                {/* Neon depth filter */}
                <filter id="premiumNeon" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>

                {/* Subtle drop shadow */}
                <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%">
                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#6366f1" floodOpacity="0.2" />
                </filter>
            </defs>

            <g>
                <g transform={isBranded ? "translate(10, 10) scale(0.5)" : ""}>
                    <rect x="10" y="10" width="180" height="180" rx="44" fill="white" filter="url(#shadow)" />
                    <rect x="10" y="10" width="180" height="180" rx="44" fill="url(#ambientGlow)" />
                    <rect x="10" y="10" width="180" height="180" rx="44" fill="url(#glassGradient)" stroke="rgba(255,255,255,0.6)" strokeWidth="1" />

                    {/* Circuit Details */}
                    <g stroke="#818cf8" strokeWidth="2" strokeLinecap="round" opacity="0.4">
                        <path d="M100 50V30M70 55V40M130 55V40" />
                        <path d="M100 150V170M70 145V160M130 145V160" />
                        <path d="M50 100H30M55 70H40M55 130H40" />
                        <path d="M150 100H170M145 70H160M145 130H160" />
                    </g>

                    {/* Central Chip Core */}
                    <g filter="url(#premiumNeon)">
                        <rect x="60" y="60" width="80" height="80" rx="16" fill="#6366f1" />
                        <rect x="72" y="72" width="56" height="56" rx="10" fill="white" fillOpacity="0.8" />
                        <rect x="85" y="85" width="30" height="30" rx="6" fill="#818cf8" />
                        <rect x="94" y="94" width="12" height="12" rx="2" fill="white" />
                    </g>

                    {/* Glare */}
                    <path d="M40 40Q60 25 90 25" stroke="white" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
                </g>

                {/* 2. Text Section (Only for branded version) */}
                {isBranded && (
                    <text
                        x="130"
                        y="75"
                        fontFamily="Georgia, serif"
                        fontWeight="bold"
                        fontSize="72"
                        fill="#0f172a"
                    >
                        EvalAgent
                    </text>
                )}
            </g>
        </svg>
    );
};

export default ModelEvalLogo;
