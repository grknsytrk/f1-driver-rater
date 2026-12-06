import { useEffect, useState } from 'react';

interface WrappedCounterProps {
    value: number;
    decimals?: number;
    durationMs?: number;
    prefix?: string;
    suffix?: string;
    className?: string;
}

export function WrappedCounter({
    value,
    decimals = 0,
    durationMs = 1100,
    prefix = '',
    suffix = '',
    className = '',
}: WrappedCounterProps) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined') {
            setDisplayValue(value);
            return;
        }

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion || durationMs <= 0) {
            setDisplayValue(value);
            return;
        }

        let rafId = 0;
        let startTime: number | null = null;

        const tick = (timestamp: number) => {
            if (startTime === null) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(1, elapsed / durationMs);
            // Ease-out expo for dramatic Spotify-style stat count-up
            const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            setDisplayValue(value * eased);

            if (progress < 1) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                setDisplayValue(value);
            }
        };

        rafId = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(rafId);
    }, [value, durationMs]);

    const formatted = decimals > 0
        ? displayValue.toFixed(decimals)
        : Math.round(displayValue).toLocaleString();

    return (
        <span className={`tabular-nums ${className}`}>
            {prefix}{formatted}{suffix}
        </span>
    );
}
