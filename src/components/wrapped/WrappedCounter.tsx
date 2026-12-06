import { useEffect, useRef, useState } from 'react';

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
    const ref = useRef<HTMLSpanElement | null>(null);
    const [hasEntered, setHasEntered] = useState(false);
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
            setHasEntered(true);
            return;
        }
        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some(entry => entry.isIntersecting)) {
                    setHasEntered(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.25 },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!hasEntered) return;

        const prefersReducedMotion = typeof window !== 'undefined'
            && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
    }, [hasEntered, value, durationMs]);

    const formatted = decimals > 0
        ? displayValue.toFixed(decimals)
        : Math.round(displayValue).toLocaleString();

    return (
        <span ref={ref} className={`tabular-nums ${className}`}>
            {prefix}{formatted}{suffix}
        </span>
    );
}
