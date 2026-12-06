import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
    Award,
    ChevronLeft,
    ChevronRight,
    Download,
    Flame,
    Gauge,
    Pause,
    Play,
    RotateCcw,
    Shield,
    Sparkles,
    TrendingDown,
    TrendingUp,
    Trophy,
    Users,
    X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { SeasonWrappedData, WrappedMode } from '../../utils/seasonWrapped';
import { CountryFlag } from '../../utils/countryFlags';
import { WrappedBackground, type WrappedTheme } from './WrappedBackground';
import { WrappedCounter } from './WrappedCounter';
import { WrappedSummaryCard } from './WrappedSummaryCard';

const SLIDE_DURATION_MS = 7500;

type SlideId =
    | 'intro'
    | 'numbers'
    | 'persona'
    | 'champion'
    | 'podium'
    | 'highlights'
    | 'community'
    | 'summary';

interface SlideDescriptor {
    id: SlideId;
    theme: WrappedTheme;
    accentColor?: string;
}

export interface SeasonWrappedExperienceProps {
    data: SeasonWrappedData;
    hasCommunityFallback: boolean;
    onChangeMode: (mode: WrappedMode) => void;
    onClose: () => void;
    onStartRating: () => void;
}

const SLIDE_VARIANTS = {
    enter: (direction: number) => ({
        opacity: 0,
        x: direction >= 0 ? 48 : -48,
        scale: 0.96,
    }),
    center: {
        opacity: 1,
        x: 0,
        scale: 1,
    },
    exit: (direction: number) => ({
        opacity: 0,
        x: direction >= 0 ? -48 : 48,
        scale: 0.96,
    }),
};

export function SeasonWrappedExperience({
    data,
    hasCommunityFallback,
    onChangeMode,
    onClose,
    onStartRating,
}: SeasonWrappedExperienceProps) {
    const slides = useMemo<SlideDescriptor[]>(() => {
        if (!data.hasData) return [];

        const list: SlideDescriptor[] = [
            { id: 'intro', theme: 'red' },
            { id: 'numbers', theme: 'cyan' },
            { id: 'persona', theme: 'custom', accentColor: data.persona.accentColor },
        ];

        if (data.champion) {
            list.push({ id: 'champion', theme: 'custom', accentColor: data.champion.teamColor });
        }

        if (data.podium.length > 0) {
            list.push({ id: 'podium', theme: 'gold' });
        }

        if (
            !data.isQuickRateOnly
            && (data.raceHighlights.bestRace || data.raceHighlights.mostConsistent || data.tenClub.length > 0)
        ) {
            list.push({ id: 'highlights', theme: 'emerald' });
        }

        if (data.mode === 'personal' && data.communityClash) {
            list.push({ id: 'community', theme: 'purple' });
        }

        list.push({
            id: 'summary',
            theme: 'custom',
            accentColor: data.champion?.teamColor ?? '#E10600',
        });

        return list;
    }, [data]);

    const [activeIndex, setActiveIndex] = useState(0);
    const [direction, setDirection] = useState(1);
    const [isPaused, setIsPaused] = useState(false);
    const [isHolding, setIsHolding] = useState(false);
    const [progress, setProgress] = useState(0);
    const [downloading, setDownloading] = useState(false);

    const exportCardRef = useRef<HTMLDivElement | null>(null);
    const touchStartXRef = useRef<number | null>(null);
    const progressRef = useRef(0);

    // Reset slide index when mode or dataset changes
    useEffect(() => {
        setActiveIndex(0);
        setDirection(1);
        setProgress(0);
        progressRef.current = 0;
    }, [data.mode, data.season, slides.length]);

    const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
    const currentSlide = slides[safeIndex];
    const isLastSlide = safeIndex === slides.length - 1;

    const goNext = useCallback(() => {
        if (slides.length === 0) return;
        setDirection(1);
        setActiveIndex(prev => {
            if (prev >= slides.length - 1) return prev;
            progressRef.current = 0;
            setProgress(0);
            return prev + 1;
        });
    }, [slides.length]);

    const goPrev = useCallback(() => {
        if (slides.length === 0) return;
        setDirection(-1);
        setActiveIndex(prev => {
            if (prev <= 0) {
                progressRef.current = 0;
                setProgress(0);
                return 0;
            }
            progressRef.current = 0;
            setProgress(0);
            return prev - 1;
        });
    }, [slides.length]);

    const jumpToSlide = useCallback((idx: number) => {
        if (idx < 0 || idx >= slides.length) return;
        setDirection(idx >= safeIndex ? 1 : -1);
        progressRef.current = 0;
        setProgress(0);
        setActiveIndex(idx);
    }, [safeIndex, slides.length]);

    const handleReplay = useCallback(() => {
        setDirection(-1);
        progressRef.current = 0;
        setProgress(0);
        setIsPaused(false);
        setActiveIndex(0);
    }, []);

    // Auto-advance progress loop (pauses on last slide, manual pause, or pointer hold)
    useEffect(() => {
        if (!data.hasData || slides.length === 0 || isPaused || isHolding || isLastSlide) {
            return;
        }

        let rafId = 0;
        let lastTs: number | null = null;

        const tick = (ts: number) => {
            if (lastTs === null) lastTs = ts;
            const delta = ts - lastTs;
            lastTs = ts;

            const nextProgress = progressRef.current + delta / SLIDE_DURATION_MS;
            if (nextProgress >= 1) {
                progressRef.current = 0;
                setProgress(0);
                setDirection(1);
                setActiveIndex(prev => Math.min(slides.length - 1, prev + 1));
                return;
            }

            progressRef.current = nextProgress;
            setProgress(nextProgress);
            rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(rafId);
    }, [data.hasData, slides.length, safeIndex, isPaused, isHolding, isLastSlide]);

    // Keyboard shortcuts
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            } else if (event.key === 'ArrowRight' || event.key === ' ') {
                event.preventDefault();
                goNext();
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                goPrev();
            } else if (event.key.toLowerCase() === 'p') {
                event.preventDefault();
                setIsPaused(prev => !prev);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [goNext, goPrev, onClose]);

    async function handleDownloadPng() {
        if (!exportCardRef.current || downloading) return;
        setDownloading(true);
        try {
            const dataUrl = await toPng(exportCardRef.current, {
                pixelRatio: 2,
                cacheBust: true,
                backgroundColor: '#07080C',
            });
            const link = document.createElement('a');
            link.download = `f1-${data.season}-wrapped-${data.mode}.png`;
            link.href = dataUrl;
            link.click();
            toast.success('Wrapped Story card downloaded', {
                description: 'Ready to share on Instagram Stories, X, or WhatsApp.',
            });
        } catch {
            toast.error('Could not generate Wrapped image');
        } finally {
            setDownloading(false);
        }
    }

    function handleStageClick(event: React.MouseEvent<HTMLDivElement>) {
        const target = event.target as HTMLElement | null;
        if (target?.closest('button, a, [data-interactive="true"]')) return;

        const rect = event.currentTarget.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width;
        if (relX < 0.3) {
            goPrev();
        } else {
            goNext();
        }
    }

    function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
        touchStartXRef.current = event.touches[0]?.clientX ?? null;
        setIsHolding(true);
    }

    function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
        setIsHolding(false);
        const startX = touchStartXRef.current;
        const endX = event.changedTouches[0]?.clientX ?? null;
        touchStartXRef.current = null;
        if (startX === null || endX === null) return;
        const diff = endX - startX;
        if (Math.abs(diff) > 45) {
            if (diff < 0) goNext();
            else goPrev();
        }
    }

    const activeTheme: WrappedTheme = currentSlide?.theme ?? 'red';
    const activeAccent = currentSlide?.accentColor;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#050608] select-none"
            role="dialog"
            aria-modal="true"
            aria-label={`${data.season} F1 Season Wrapped`}
        >
            {/* Desktop ambient blurred backdrop */}
            <div className="pointer-events-none fixed inset-0 hidden sm:block opacity-45 blur-3xl scale-110">
                <WrappedBackground theme={activeTheme} accentColor={activeAccent} />
            </div>

            {/* Desktop left navigation button */}
            {data.hasData && safeIndex > 0 && (
                <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous slide"
                    className="hidden sm:flex mr-5 h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur-md transition-all hover:scale-105 hover:border-white/40 hover:bg-white/10 z-20"
                >
                    <ChevronLeft size={22} />
                </button>
            )}

            {/* Main 9:16 Story Stage */}
            <div
                onClick={handleStageClick}
                onMouseDown={() => setIsHolding(true)}
                onMouseUp={() => setIsHolding(false)}
                onMouseLeave={() => setIsHolding(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#06070A] sm:h-[min(850px,94dvh)] sm:max-w-[430px] sm:rounded-2xl sm:border sm:border-white/15 sm:shadow-[0_0_90px_rgba(0,0,0,0.85)] z-10"
            >
                <WrappedBackground theme={activeTheme} accentColor={activeAccent} />

                {/* Top Progress Bars + Chrome */}
                <div className="relative z-30 px-3.5 pt-3.5 pb-2">
                    {data.hasData && slides.length > 0 && (
                        <div className="mb-3 flex gap-1.5" role="tablist" aria-label="Wrapped slides">
                            {slides.map((slide, idx) => {
                                const fillPct = idx < safeIndex
                                    ? 100
                                    : idx === safeIndex
                                        ? (isLastSlide ? 100 : Math.min(100, progress * 100))
                                        : 0;
                                return (
                                    <button
                                        key={slide.id}
                                        type="button"
                                        data-interactive="true"
                                        onClick={() => jumpToSlide(idx)}
                                        aria-label={`Go to slide ${idx + 1}`}
                                        className="h-1 flex-1 overflow-hidden rounded-full bg-white/20 transition-opacity hover:bg-white/30"
                                    >
                                        <div
                                            className="h-full rounded-full bg-white"
                                            style={{ width: `${fillPct}%` }}
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-oxanium text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                                <Sparkles size={11} className="text-[#F2D13D]" />
                                {data.season} WRAPPED
                            </span>
                            {data.mode === 'community' && (
                                <span className="rounded-full border border-[#F2D13D]/40 bg-[#F2D13D]/15 px-2 py-0.5 font-oxanium text-[9px] font-bold uppercase tracking-wider text-[#F2D13D]">
                                    COMMUNITY
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            {data.hasData && !isLastSlide && (
                                <button
                                    type="button"
                                    data-interactive="true"
                                    onClick={() => setIsPaused(prev => !prev)}
                                    aria-label={isPaused ? 'Resume story' : 'Pause story'}
                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/10"
                                >
                                    {isPaused ? <Play size={14} /> : <Pause size={14} />}
                                </button>
                            )}
                            <button
                                type="button"
                                data-interactive="true"
                                onClick={onClose}
                                aria-label="Close Season Wrapped"
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-colors hover:border-[#E10600] hover:bg-[#E10600]/20"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Slide Content Area */}
                <div className="relative z-20 flex-1 overflow-y-auto px-5 pb-6 pt-2 flex flex-col justify-center">
                    {!data.hasData ? (
                        <div className="flex flex-col items-center text-center px-2">
                            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E10600]/40 bg-[#E10600]/15 text-[#E10600]">
                                <Sparkles size={30} />
                            </div>
                            <h2 className="font-display text-2xl text-white uppercase tracking-tight">
                                NO {data.season} RATINGS YET
                            </h2>
                            <p className="mt-3 font-ui text-xs text-white/65 leading-relaxed max-w-xs">
                                Rate at least one race or use Quick Rate to unlock your personalized {data.season} F1 Season Wrapped story.
                            </p>
                            <div className="mt-7 flex w-full flex-col gap-2.5">
                                <button
                                    type="button"
                                    data-interactive="true"
                                    onClick={onStartRating}
                                    className="w-full rounded-xl bg-[#E10600] px-4 py-3 font-ui text-xs font-bold uppercase tracking-widest text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    Start Rating {data.season}
                                </button>
                                {hasCommunityFallback && data.mode === 'personal' && (
                                    <button
                                        type="button"
                                        data-interactive="true"
                                        onClick={() => onChangeMode('community')}
                                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F2D13D]/40 bg-[#F2D13D]/10 px-4 py-3 font-ui text-xs font-bold uppercase tracking-widest text-[#F2D13D] transition-colors hover:bg-[#F2D13D]/20"
                                    >
                                        <Users size={15} />
                                        Watch Community Wrapped
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <AnimatePresence mode="wait" custom={direction}>
                            {currentSlide?.id === 'intro' && (
                                <m.div
                                    key="slide-intro"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col items-center text-center"
                                >
                                    {/* F1 5-Red-Lights Start Sequence */}
                                    <div className="mb-8 flex items-center gap-2.5 rounded-full border border-white/10 bg-black/50 px-4 py-2.5 backdrop-blur-md">
                                        {[0, 1, 2, 3, 4].map(light => (
                                            <m.span
                                                key={light}
                                                initial={{ backgroundColor: '#27272A', boxShadow: '0 0 0px transparent' }}
                                                animate={{
                                                    backgroundColor: ['#27272A', '#E10600', '#E10600', '#27272A'],
                                                    boxShadow: [
                                                        '0 0 0px transparent',
                                                        '0 0 16px #E10600',
                                                        '0 0 16px #E10600',
                                                        '0 0 0px transparent',
                                                    ],
                                                }}
                                                transition={{
                                                    duration: 2.2,
                                                    delay: light * 0.18,
                                                    times: [0, 0.25, 0.78, 1],
                                                }}
                                                className="h-3.5 w-3.5 rounded-full"
                                            />
                                        ))}
                                    </div>

                                    <m.p
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.35 }}
                                        className="font-oxanium text-xs font-bold uppercase tracking-[0.35em] text-[#E10600]"
                                    >
                                        LIGHTS OUT AND AWAY WE GO
                                    </m.p>

                                    <m.h1
                                        initial={{ opacity: 0, scale: 0.85, y: 18 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        transition={{ delay: 0.55, type: 'spring', stiffness: 180, damping: 18 }}
                                        className="mt-4 font-display text-6xl font-black leading-none tracking-tight text-white"
                                    >
                                        {data.season}
                                    </m.h1>

                                    <m.div
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.75 }}
                                        className="mt-2 bg-gradient-to-r from-white via-[#F2D13D] to-[#E10600] bg-clip-text font-display text-3xl font-black uppercase tracking-tight text-transparent"
                                    >
                                        SEASON WRAPPED
                                    </m.div>

                                    <m.p
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 1.0 }}
                                        className="mt-5 max-w-[280px] font-ui text-xs text-white/70 leading-relaxed"
                                    >
                                        {data.mode === 'community'
                                            ? `The collective paddock verdict across ${data.overview.totalRatingsCast.toLocaleString()} community votes.`
                                            : `Every overtake, heartbreak, and 10/10 masterclass from your ${data.season} telemetry.`}
                                    </m.p>

                                    <m.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: [0.35, 0.9, 0.35] }}
                                        transition={{ delay: 1.3, duration: 2, repeat: Infinity }}
                                        className="mt-10 font-oxanium text-[10px] uppercase tracking-[0.26em] text-white/50"
                                    >
                                        TAP RIGHT TO CONTINUE →
                                    </m.div>
                                </m.div>
                            )}

                            {currentSlide?.id === 'numbers' && (
                                <m.div
                                    key="slide-numbers"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col"
                                >
                                    <p className="font-oxanium text-[10px] font-bold uppercase tracking-[0.3em] text-[#00D2BE]">
                                        SEASON TELEMETRY
                                    </p>
                                    <h2 className="mt-1.5 font-display text-2xl uppercase leading-tight text-white">
                                        YOUR YEAR IN NUMBERS
                                    </h2>

                                    <div className="mt-5 grid grid-cols-3 gap-2">
                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm">
                                            <div className="font-display text-2xl font-black text-white">
                                                <WrappedCounter value={data.isQuickRateOnly ? data.overview.uniqueDriversRated : data.overview.racesRated} />
                                            </div>
                                            <div className="mt-1 font-oxanium text-[9px] uppercase tracking-wider text-white/55">
                                                {data.isQuickRateOnly ? 'DRIVERS' : 'RACES RATED'}
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm">
                                            <div className="font-display text-2xl font-black text-[#00D2BE]">
                                                <WrappedCounter value={data.overview.totalRatingsCast} />
                                            </div>
                                            <div className="mt-1 font-oxanium text-[9px] uppercase tracking-wider text-white/55">
                                                {data.mode === 'community' ? 'TOTAL VOTES' : 'SCORES CAST'}
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm">
                                            <div className="font-display text-2xl font-black text-[#F2D13D]">
                                                <WrappedCounter value={data.overview.overallAverage} decimals={2} />
                                            </div>
                                            <div className="mt-1 font-oxanium text-[9px] uppercase tracking-wider text-white/55">
                                                MEAN SCORE
                                            </div>
                                        </div>
                                    </div>

                                    {/* Animated 1-10 Rating Equalizer */}
                                    <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur-md">
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="font-oxanium text-[10px] uppercase tracking-[0.2em] text-white/60">
                                                SCORE DISTRIBUTION
                                            </span>
                                            <span className="rounded-full bg-[#00D2BE]/15 px-2 py-0.5 font-oxanium text-[10px] font-bold text-[#00D2BE]">
                                                FAVORITE: {data.overview.mostCommonScore}/10
                                            </span>
                                        </div>

                                        <div className="flex h-36 items-end gap-1.5 pt-4">
                                            {(() => {
                                                const maxCount = Math.max(1, ...data.overview.distribution.map(d => d.count));
                                                return data.overview.distribution.map((bin, idx) => {
                                                    const heightPct = Math.max(6, Math.round((bin.count / maxCount) * 100));
                                                    const isMode = bin.score === data.overview.mostCommonScore && bin.count > 0;
                                                    return (
                                                        <div key={bin.score} className="flex flex-1 flex-col items-center h-full justify-end">
                                                            <m.div
                                                                initial={{ height: '0%' }}
                                                                animate={{ height: `${heightPct}%` }}
                                                                transition={{
                                                                    delay: 0.25 + idx * 0.05,
                                                                    type: 'spring',
                                                                    stiffness: 160,
                                                                    damping: 18,
                                                                }}
                                                                className="w-full rounded-t-md"
                                                                style={{
                                                                    background: isMode
                                                                        ? 'linear-gradient(180deg, #00FF88 0%, #00D2BE 100%)'
                                                                        : bin.score === 10
                                                                            ? 'linear-gradient(180deg, #F2D13D 0%, #FF6B00 100%)'
                                                                            : 'rgba(255,255,255,0.22)',
                                                                    boxShadow: isMode ? '0 0 18px rgba(0,210,190,0.45)' : 'none',
                                                                }}
                                                            />
                                                            <span
                                                                className={`mt-1.5 font-oxanium text-[10px] tabular-nums ${
                                                                    isMode ? 'font-bold text-[#00FF88]' : 'text-white/50'
                                                                }`}
                                                            >
                                                                {bin.score}
                                                            </span>
                                                        </div>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                                        <span className="font-ui text-xs text-white/70">Perfect 10s awarded</span>
                                        <span className="font-display text-lg font-black text-[#F2D13D] tabular-nums">
                                            {data.overview.tenCount}
                                        </span>
                                    </div>
                                </m.div>
                            )}

                            {currentSlide?.id === 'persona' && (
                                <m.div
                                    key="slide-persona"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col items-center text-center"
                                >
                                    <p
                                        className="font-oxanium text-[10px] font-bold uppercase tracking-[0.32em]"
                                        style={{ color: data.persona.accentColor }}
                                    >
                                        YOUR JUDGE ARCHETYPE
                                    </p>

                                    <m.div
                                        initial={{ scale: 0.5, rotate: -15, opacity: 0 }}
                                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                        transition={{ delay: 0.2, type: 'spring', stiffness: 190, damping: 16 }}
                                        className="my-6 flex h-24 w-24 items-center justify-center rounded-3xl border-2"
                                        style={{
                                            borderColor: `${data.persona.accentColor}88`,
                                            backgroundColor: `${data.persona.accentColor}20`,
                                            boxShadow: `0 0 50px ${data.persona.accentColor}44`,
                                            color: data.persona.accentColor,
                                        }}
                                    >
                                        {data.persona.id === 'chaos' ? (
                                            <Flame size={44} />
                                        ) : data.persona.id === 'ruthless' ? (
                                            <Gauge size={44} />
                                        ) : data.persona.id === 'hype' ? (
                                            <Sparkles size={44} />
                                        ) : (
                                            <Shield size={44} />
                                        )}
                                    </m.div>

                                    <m.h2
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.35 }}
                                        className="font-display text-3xl font-black uppercase leading-tight tracking-tight text-white"
                                    >
                                        {data.persona.title}
                                    </m.h2>

                                    <m.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 0.5 }}
                                        className="mt-1.5 font-oxanium text-[11px] font-bold uppercase tracking-[0.22em]"
                                        style={{ color: data.persona.accentColor }}
                                    >
                                        {data.persona.subtitle}
                                    </m.div>

                                    <m.p
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.65 }}
                                        className="mt-5 max-w-[310px] font-ui text-xs leading-relaxed text-white/75"
                                    >
                                        {data.persona.description}
                                    </m.p>

                                    <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                                        {data.persona.traits.map((trait, idx) => (
                                            <m.span
                                                key={trait}
                                                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                transition={{ delay: 0.8 + idx * 0.1 }}
                                                className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 font-oxanium text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm"
                                            >
                                                {trait}
                                            </m.span>
                                        ))}
                                    </div>
                                </m.div>
                            )}

                            {currentSlide?.id === 'champion' && data.champion && (
                                <m.div
                                    key="slide-champion"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col items-center text-center"
                                >
                                    <p className="font-oxanium text-[10px] font-bold uppercase tracking-[0.32em] text-[#F2D13D]">
                                        YOUR DRIVER OF THE YEAR
                                    </p>

                                    <div className="relative my-5 flex items-center justify-center">
                                        <m.div
                                            initial={{ scale: 0.6, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 0.6 }}
                                            transition={{ duration: 0.7 }}
                                            className="absolute h-48 w-48 rounded-full blur-[55px]"
                                            style={{ backgroundColor: data.champion.teamColor }}
                                        />
                                        {data.champion.portraitUrl ? (
                                            <m.img
                                                src={data.champion.portraitUrl}
                                                alt={data.champion.driverName}
                                                initial={{ opacity: 0, y: 28, scale: 0.9 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                transition={{ delay: 0.2, type: 'spring', stiffness: 150, damping: 18 }}
                                                className="relative z-10 h-48 w-48 object-cover object-top drop-shadow-[0_14px_30px_rgba(0,0,0,0.85)]"
                                            />
                                        ) : (
                                            <div
                                                className="relative z-10 flex h-36 w-36 items-center justify-center rounded-full border-2 font-display text-4xl font-black text-white"
                                                style={{
                                                    borderColor: data.champion.teamColor,
                                                    backgroundColor: `${data.champion.teamColor}25`,
                                                }}
                                            >
                                                <Trophy size={48} style={{ color: '#F2D13D' }} />
                                            </div>
                                        )}
                                    </div>

                                    <m.h2
                                        initial={{ opacity: 0, y: 14 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.35 }}
                                        className="font-display text-3xl font-black uppercase leading-tight tracking-tight text-white"
                                    >
                                        {data.champion.driverName}
                                    </m.h2>

                                    <div
                                        className="mt-1 inline-flex items-center gap-1.5 font-oxanium text-xs font-bold uppercase tracking-[0.2em]"
                                        style={{ color: data.champion.teamColor }}
                                    >
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{ backgroundColor: data.champion.teamColor }}
                                        />
                                        {data.champion.constructorName}
                                    </div>

                                    <m.div
                                        initial={{ opacity: 0, scale: 0.85 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: 0.5 }}
                                        className="mt-5 flex items-baseline gap-2 rounded-2xl border border-white/15 bg-black/45 px-6 py-3 backdrop-blur-md"
                                    >
                                        <WrappedCounter
                                            value={data.champion.averageRating}
                                            decimals={2}
                                            className="font-display text-4xl font-black text-[#F2D13D]"
                                        />
                                        <span className="font-oxanium text-xs uppercase tracking-widest text-white/55">
                                            / 10 AVG
                                        </span>
                                    </m.div>

                                    <div className="mt-4 grid w-full grid-cols-3 gap-2">
                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                                            <div className="font-display text-lg font-black text-white tabular-nums">
                                                {data.champion.totalRaces}
                                            </div>
                                            <div className="font-oxanium text-[8px] uppercase tracking-wider text-white/50">
                                                RACES
                                            </div>
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                                            <div className="font-display text-lg font-black text-[#00FF88] tabular-nums">
                                                {data.champion.bestScore}
                                            </div>
                                            <div className="font-oxanium text-[8px] uppercase tracking-wider text-white/50">
                                                PEAK SCORE
                                            </div>
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                                            <div className="font-display text-lg font-black text-[#F2D13D] tabular-nums">
                                                {data.champion.tenCount}
                                            </div>
                                            <div className="font-oxanium text-[8px] uppercase tracking-wider text-white/50">
                                                10/10s
                                            </div>
                                        </div>
                                    </div>
                                </m.div>
                            )}

                            {currentSlide?.id === 'podium' && (
                                <m.div
                                    key="slide-podium"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col"
                                >
                                    <p className="text-center font-oxanium text-[10px] font-bold uppercase tracking-[0.3em] text-[#F2D13D]">
                                        CHAMPIONSHIP STANDINGS
                                    </p>
                                    <h2 className="mt-1 text-center font-display text-2xl uppercase text-white">
                                        YOUR TOP 3 PODIUM
                                    </h2>

                                    {/* 3-Step Animated Podium */}
                                    <div className="mt-6 flex items-end justify-center gap-2.5 px-1">
                                        {[1, 0, 2].map((podiumIdx, colIdx) => {
                                            const driver = data.podium[podiumIdx];
                                            if (!driver) return <div key={podiumIdx} className="flex-1" />;

                                            const isFirst = podiumIdx === 0;
                                            const isSecond = podiumIdx === 1;
                                            const medalColor = isFirst ? '#F2D13D' : isSecond ? '#D1D5DB' : '#CD7F32';
                                            const stepHeight = isFirst ? 'h-44' : isSecond ? 'h-32' : 'h-24';

                                            return (
                                                <div key={driver.driverId} className="flex flex-1 flex-col items-center">
                                                    {driver.portraitUrl && (
                                                        <m.img
                                                            src={driver.portraitUrl}
                                                            alt={driver.driverName}
                                                            initial={{ opacity: 0, y: 18 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: 0.35 + colIdx * 0.12 }}
                                                            className={`${isFirst ? 'h-20 w-20' : 'h-16 w-16'} object-cover object-top mb-1 drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)]`}
                                                        />
                                                    )}
                                                    <div className="mb-1.5 text-center">
                                                        <div className="font-ui text-[10px] font-bold uppercase text-white leading-tight line-clamp-1">
                                                            {driver.driverName.split(' ').slice(-1)[0]}
                                                        </div>
                                                        <div
                                                            className="font-oxanium text-xs font-black tabular-nums"
                                                            style={{ color: medalColor }}
                                                        >
                                                            {driver.averageRating.toFixed(2)}
                                                        </div>
                                                    </div>
                                                    <m.div
                                                        initial={{ scaleY: 0, opacity: 0 }}
                                                        animate={{ scaleY: 1, opacity: 1 }}
                                                        transition={{
                                                            delay: 0.18 + colIdx * 0.12,
                                                            type: 'spring',
                                                            stiffness: 150,
                                                            damping: 18,
                                                        }}
                                                        style={{
                                                            transformOrigin: 'bottom',
                                                            borderTop: `3px solid ${driver.teamColor}`,
                                                            background: `linear-gradient(180deg, ${driver.teamColor}33 0%, rgba(15,17,22,0.92) 100%)`,
                                                        }}
                                                        className={`flex w-full ${stepHeight} flex-col items-center justify-between rounded-t-xl border-x border-white/10 p-2.5`}
                                                    >
                                                        <span
                                                            className="font-display text-2xl font-black"
                                                            style={{ color: medalColor }}
                                                        >
                                                            P{podiumIdx + 1}
                                                        </span>
                                                        <span className="font-oxanium text-[8px] uppercase tracking-wider text-white/55 text-center truncate w-full">
                                                            {driver.constructorName}
                                                        </span>
                                                    </m.div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Favorite Constructor Spotlight */}
                                    {data.favoriteTeam && (
                                        <m.div
                                            initial={{ opacity: 0, y: 14 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.65 }}
                                            className="mt-6 rounded-2xl border border-white/15 bg-black/45 p-4 backdrop-blur-md"
                                            style={{ borderLeft: `4px solid ${data.favoriteTeam.teamColor}` }}
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="font-oxanium text-[9px] uppercase tracking-[0.24em] text-white/55">
                                                        FAVORITE CONSTRUCTOR
                                                    </div>
                                                    <div className="mt-0.5 font-display text-lg font-black uppercase text-white truncate">
                                                        {data.favoriteTeam.constructorName}
                                                    </div>
                                                    <div className="font-ui text-[10px] text-white/60">
                                                        Led by {data.favoriteTeam.topDriverName}
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div
                                                        className="font-display text-2xl font-black tabular-nums"
                                                        style={{ color: data.favoriteTeam.teamColor }}
                                                    >
                                                        {data.favoriteTeam.averageRating.toFixed(2)}
                                                    </div>
                                                    <div className="font-oxanium text-[8px] uppercase tracking-wider text-white/45">
                                                        TEAM AVG
                                                    </div>
                                                </div>
                                            </div>
                                        </m.div>
                                    )}
                                </m.div>
                            )}

                            {currentSlide?.id === 'highlights' && (
                                <m.div
                                    key="slide-highlights"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col gap-3"
                                >
                                    <div>
                                        <p className="font-oxanium text-[10px] font-bold uppercase tracking-[0.3em] text-[#00FF88]">
                                            SEASON EXTREMES
                                        </p>
                                        <h2 className="mt-1 font-display text-2xl uppercase text-white">
                                            PEAKS &amp; CHAOS
                                        </h2>
                                    </div>

                                    {data.raceHighlights.bestRace && (
                                        <m.div
                                            initial={{ opacity: 0, x: -16 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.2 }}
                                            className="rounded-2xl border border-[#00FF88]/30 bg-[#00FF88]/[0.07] p-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <CountryFlag
                                                        country={data.raceHighlights.bestRace.countryCode}
                                                        className="h-4 w-6 rounded-xs shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="font-oxanium text-[9px] font-bold uppercase tracking-[0.2em] text-[#00FF88]">
                                                            HIGHEST RATED GP
                                                        </div>
                                                        <div className="font-display text-base font-black uppercase text-white truncate">
                                                            {data.raceHighlights.bestRace.shortName} GP
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="font-display text-2xl font-black text-[#00FF88] tabular-nums">
                                                    {data.raceHighlights.bestRace.averageRating.toFixed(2)}
                                                </div>
                                            </div>
                                            <div className="mt-1.5 font-ui text-[10px] text-white/65">
                                                Star of the race: <span className="text-white font-bold">{data.raceHighlights.bestRace.standOutDriverName}</span> ({data.raceHighlights.bestRace.standOutScore}/10)
                                            </div>
                                        </m.div>
                                    )}

                                    {data.raceHighlights.toughestRace && (
                                        <m.div
                                            initial={{ opacity: 0, x: 16 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.35 }}
                                            className="rounded-2xl border border-[#E10600]/30 bg-[#E10600]/[0.08] p-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <CountryFlag
                                                        country={data.raceHighlights.toughestRace.countryCode}
                                                        className="h-4 w-6 rounded-xs shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="font-oxanium text-[9px] font-bold uppercase tracking-[0.2em] text-[#E10600]">
                                                            TOUGHEST GP TO WATCH
                                                        </div>
                                                        <div className="font-display text-base font-black uppercase text-white truncate">
                                                            {data.raceHighlights.toughestRace.shortName} GP
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="font-display text-2xl font-black text-[#E10600] tabular-nums">
                                                    {data.raceHighlights.toughestRace.averageRating.toFixed(2)}
                                                </div>
                                            </div>
                                        </m.div>
                                    )}

                                    {(data.raceHighlights.mostConsistent || data.raceHighlights.biggestRollercoaster) && (
                                        <div className="grid grid-cols-2 gap-2.5 mt-1">
                                            {data.raceHighlights.mostConsistent && (
                                                <m.div
                                                    initial={{ opacity: 0, y: 12 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: 0.5 }}
                                                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3"
                                                    style={{ borderTop: `2px solid ${data.raceHighlights.mostConsistent.teamColor}` }}
                                                >
                                                    <div className="font-oxanium text-[8px] uppercase tracking-[0.2em] text-[#00D2BE]">
                                                        MR. CONSISTENT
                                                    </div>
                                                    <div className="mt-1 font-ui text-xs font-bold uppercase text-white truncate">
                                                        {data.raceHighlights.mostConsistent.driverName}
                                                    </div>
                                                    <div className="mt-1 font-oxanium text-[10px] text-white/55 tabular-nums">
                                                        ±{data.raceHighlights.mostConsistent.stdDev.toFixed(2)} variance
                                                    </div>
                                                </m.div>
                                            )}

                                            {data.raceHighlights.biggestRollercoaster && (
                                                <m.div
                                                    initial={{ opacity: 0, y: 12 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: 0.6 }}
                                                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3"
                                                    style={{ borderTop: `2px solid ${data.raceHighlights.biggestRollercoaster.teamColor}` }}
                                                >
                                                    <div className="font-oxanium text-[8px] uppercase tracking-[0.2em] text-[#FF6B00]">
                                                        ROLLERCOASTER
                                                    </div>
                                                    <div className="mt-1 font-ui text-xs font-bold uppercase text-white truncate">
                                                        {data.raceHighlights.biggestRollercoaster.driverName}
                                                    </div>
                                                    <div className="mt-1 font-oxanium text-[10px] text-white/55 tabular-nums">
                                                        {data.raceHighlights.biggestRollercoaster.worstScore}→{data.raceHighlights.biggestRollercoaster.bestScore} swing
                                                    </div>
                                                </m.div>
                                            )}
                                        </div>
                                    )}

                                    {data.tenClub.length > 0 && (
                                        <m.div
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.7 }}
                                            className="rounded-xl border border-[#F2D13D]/25 bg-[#F2D13D]/[0.06] p-3"
                                        >
                                            <div className="mb-2 flex items-center gap-1.5 font-oxanium text-[9px] font-bold uppercase tracking-[0.22em] text-[#F2D13D]">
                                                <Award size={12} />
                                                THE 10/10 CLUB
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {data.tenClub.map(entry => (
                                                    <span
                                                        key={entry.driverId}
                                                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-ui text-[10px] font-bold text-white"
                                                    >
                                                        <span
                                                            className="h-2 w-2 rounded-full"
                                                            style={{ backgroundColor: entry.teamColor }}
                                                        />
                                                        {entry.driverName.split(' ').slice(-1)[0]}
                                                        <span className="text-[#F2D13D] tabular-nums">×{entry.count}</span>
                                                    </span>
                                                ))}
                                            </div>
                                        </m.div>
                                    )}
                                </m.div>
                            )}

                            {currentSlide?.id === 'community' && data.communityClash && (
                                <m.div
                                    key="slide-community"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col items-center text-center"
                                >
                                    <p className="font-oxanium text-[10px] font-bold uppercase tracking-[0.3em] text-[#A855F7]">
                                        YOU VS THE PADDOCK
                                    </p>
                                    <h2 className="mt-1 font-display text-2xl uppercase text-white">
                                        COMMUNITY CLASH
                                    </h2>

                                    {/* Animated SVG Consensus Ring */}
                                    <div className="relative my-5 flex h-36 w-36 items-center justify-center">
                                        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                                            <circle
                                                cx="60"
                                                cy="60"
                                                r="50"
                                                fill="none"
                                                stroke="rgba(255,255,255,0.12)"
                                                strokeWidth="10"
                                            />
                                            <m.circle
                                                cx="60"
                                                cy="60"
                                                r="50"
                                                fill="none"
                                                stroke="#A855F7"
                                                strokeWidth="10"
                                                strokeLinecap="round"
                                                strokeDasharray={2 * Math.PI * 50}
                                                initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                                                animate={{
                                                    strokeDashoffset:
                                                        2 * Math.PI * 50 * (1 - data.communityClash.alignmentScore / 100),
                                                }}
                                                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                                            />
                                        </svg>
                                        <div className="absolute flex flex-col items-center">
                                            <WrappedCounter
                                                value={data.communityClash.alignmentScore}
                                                suffix="%"
                                                className="font-display text-3xl font-black text-white"
                                            />
                                            <span className="font-oxanium text-[9px] uppercase tracking-widest text-white/55">
                                                CONSENSUS
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid w-full grid-cols-1 gap-2.5 text-left">
                                        {data.communityClash.biggestStan && (
                                            <m.div
                                                initial={{ opacity: 0, x: -16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.45 }}
                                                className="rounded-xl border border-[#00FF88]/30 bg-[#00FF88]/[0.07] p-3.5"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div>
                                                        <div className="flex items-center gap-1 font-oxanium text-[9px] font-bold uppercase tracking-[0.2em] text-[#00FF88]">
                                                            <TrendingUp size={12} />
                                                            BIGGEST STAN
                                                        </div>
                                                        <div className="mt-0.5 font-display text-base font-black uppercase text-white">
                                                            {data.communityClash.biggestStan.driverName}
                                                        </div>
                                                        <div className="font-oxanium text-[10px] text-white/60 tabular-nums">
                                                            You {data.communityClash.biggestStan.userAverage.toFixed(2)} vs Grid {data.communityClash.biggestStan.communityAverage.toFixed(2)}
                                                        </div>
                                                    </div>
                                                    <div className="font-display text-xl font-black text-[#00FF88] tabular-nums">
                                                        +{data.communityClash.biggestStan.delta.toFixed(2)}
                                                    </div>
                                                </div>
                                            </m.div>
                                        )}

                                        {data.communityClash.harshestTake && (
                                            <m.div
                                                initial={{ opacity: 0, x: 16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.6 }}
                                                className="rounded-xl border border-[#E10600]/30 bg-[#E10600]/[0.08] p-3.5"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div>
                                                        <div className="flex items-center gap-1 font-oxanium text-[9px] font-bold uppercase tracking-[0.2em] text-[#E10600]">
                                                            <TrendingDown size={12} />
                                                            HARSHEST CRITIC
                                                        </div>
                                                        <div className="mt-0.5 font-display text-base font-black uppercase text-white">
                                                            {data.communityClash.harshestTake.driverName}
                                                        </div>
                                                        <div className="font-oxanium text-[10px] text-white/60 tabular-nums">
                                                            You {data.communityClash.harshestTake.userAverage.toFixed(2)} vs Grid {data.communityClash.harshestTake.communityAverage.toFixed(2)}
                                                        </div>
                                                    </div>
                                                    <div className="font-display text-xl font-black text-[#E10600] tabular-nums">
                                                        {data.communityClash.harshestTake.delta.toFixed(2)}
                                                    </div>
                                                </div>
                                            </m.div>
                                        )}
                                    </div>
                                </m.div>
                            )}

                            {currentSlide?.id === 'summary' && (
                                <m.div
                                    key="slide-summary"
                                    custom={direction}
                                    variants={SLIDE_VARIANTS}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex flex-col items-center"
                                >
                                    <WrappedSummaryCard data={data} compact />

                                    <div className="mt-4 flex w-full flex-col gap-2">
                                        <button
                                            type="button"
                                            data-interactive="true"
                                            disabled={downloading}
                                            onClick={() => void handleDownloadPng()}
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E10600] to-[#FF6B00] px-4 py-3 font-ui text-xs font-bold uppercase tracking-widest text-white shadow-[0_8px_24px_rgba(225,6,0,0.35)] transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                                        >
                                            <Download size={15} />
                                            {downloading ? 'GENERATING STORY...' : 'DOWNLOAD STORY PNG'}
                                        </button>

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                data-interactive="true"
                                                onClick={handleReplay}
                                                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2.5 font-ui text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
                                            >
                                                <RotateCcw size={14} />
                                                REPLAY
                                            </button>
                                            <button
                                                type="button"
                                                data-interactive="true"
                                                onClick={onClose}
                                                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2.5 font-ui text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
                                            >
                                                BACK TO RESULTS
                                            </button>
                                        </div>
                                    </div>
                                </m.div>
                            )}
                        </AnimatePresence>
                    )}
                </div>
            </div>

            {/* Desktop right navigation button */}
            {data.hasData && !isLastSlide && (
                <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next slide"
                    className="hidden sm:flex ml-5 h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur-md transition-all hover:scale-105 hover:border-white/40 hover:bg-white/10 z-20"
                >
                    <ChevronRight size={22} />
                </button>
            )}

            {/* Off-screen high-DPI 9:16 export card for html-to-image */}
            {data.hasData && (
                <div className="pointer-events-none fixed -left-[9999px] top-0">
                    <WrappedSummaryCard data={data} cardRef={exportCardRef} />
                </div>
            )}
        </div>
    );
}
