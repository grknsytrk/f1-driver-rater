import { m } from 'framer-motion';

export type WrappedTheme = 'red' | 'cyan' | 'gold' | 'purple' | 'emerald' | 'custom';

interface WrappedBackgroundProps {
    theme: WrappedTheme;
    accentColor?: string;
}

const THEME_PALETTES: Record<Exclude<WrappedTheme, 'custom'>, { primary: string; secondary: string; tertiary: string }> = {
    red: { primary: '#E10600', secondary: '#FF6B00', tertiary: '#7F1D1D' },
    cyan: { primary: '#00D2BE', secondary: '#0090FF', tertiary: '#0F172A' },
    gold: { primary: '#F2D13D', secondary: '#FF8700', tertiary: '#78350F' },
    purple: { primary: '#A855F7', secondary: '#EC4899', tertiary: '#3B0764' },
    emerald: { primary: '#00FF88', secondary: '#00D2BE', tertiary: '#064E3B' },
};

export function WrappedBackground({ theme, accentColor }: WrappedBackgroundProps) {
    const palette = theme === 'custom' && accentColor
        ? { primary: accentColor, secondary: '#E10600', tertiary: '#111827' }
        : THEME_PALETTES[theme === 'custom' ? 'red' : theme];

    return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#06070A]">
            {/* Primary morphing orb */}
            <m.div
                key={`orb-1-${palette.primary}`}
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{
                    opacity: [0.35, 0.55, 0.35],
                    scale: [1, 1.18, 1],
                    x: ['-8%', '6%', '-8%'],
                    y: ['-6%', '8%', '-6%'],
                }}
                transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-24 -left-24 h-80 w-80 rounded-full blur-[90px]"
                style={{ backgroundColor: palette.primary }}
            />

            {/* Secondary morphing orb */}
            <m.div
                key={`orb-2-${palette.secondary}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{
                    opacity: [0.28, 0.45, 0.28],
                    scale: [1.1, 0.92, 1.1],
                    x: ['8%', '-8%', '8%'],
                    y: ['8%', '-6%', '8%'],
                }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full blur-[100px]"
                style={{ backgroundColor: palette.secondary }}
            />

            {/* Subtle telemetry grid */}
            <div
                className="absolute inset-0 opacity-[0.07]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                }}
            />

            {/* Diagonal speed streaks */}
            <div
                className="absolute inset-0 opacity-[0.06]"
                style={{
                    backgroundImage: `repeating-linear-gradient(-45deg, transparent 0px, transparent 18px, ${palette.primary} 18px, ${palette.primary} 19px)`,
                }}
            />

            {/* Vignette for guaranteed text readability */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'radial-gradient(circle at 50% 35%, transparent 15%, rgba(5,6,8,0.72) 78%, rgba(5,6,8,0.94) 100%)',
                }}
            />
        </div>
    );
}
