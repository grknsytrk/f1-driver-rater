import { useEffect, useMemo, useRef, useState } from 'react';
import { m, useScroll, useSpring, useTransform } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
    ArrowDown,
    ArrowUp,
    Download,
    TrendingDown,
    TrendingUp,
    Trophy,
    Users,
} from 'lucide-react';
import { toast } from 'sonner';
import type { SeasonWrappedData, WrappedMode } from '../../utils/seasonWrapped';
import { CountryFlag } from '../../utils/countryFlags';
import { WrappedCounter } from './WrappedCounter';
import { WrappedSummaryCard } from './WrappedSummaryCard';

export interface SeasonWrappedExperienceProps {
    data: SeasonWrappedData;
    hasCommunityFallback: boolean;
    onChangeMode: (mode: WrappedMode) => void;
    onClose: () => void;
    onStartRating: () => void;
}

interface ChapterItem {
    id: string;
    code: string;
    label: string;
}

const EASE_TELEMETRY = [0.16, 1, 0.3, 1] as const;

function ChampionPortraitStage({
    portraitUrl,
    driverName,
    teamColor,
}: {
    portraitUrl: string | null;
    driverName: string;
    teamColor: string;
}) {
    const stageRef = useRef<HTMLDivElement | null>(null);
    const { scrollYProgress } = useScroll({
        target: stageRef,
        offset: ['start end', 'end start'],
    });
    const y = useTransform(scrollYProgress, [0, 1], [32, -32]);

    return (
        <div
            ref={stageRef}
            className="relative flex min-h-[320px] md:min-h-[420px] items-end justify-center overflow-hidden border border-[var(--border-color)] bg-[var(--bg-panel)]"
            style={{ borderTop: `3px solid ${teamColor}` }}
        >
            {/* Subtle directional team telemetry wash */}
            <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                    background: `linear-gradient(180deg, ${teamColor} 0%, transparent 65%)`,
                }}
            />
            <div
                className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                }}
            />

            {portraitUrl ? (
                <m.img
                    src={portraitUrl}
                    alt={driverName}
                    style={{ y }}
                    className="relative z-10 h-72 w-72 md:h-96 md:w-96 object-cover object-top drop-shadow-[0_18px_36px_rgba(0,0,0,0.85)]"
                />
            ) : (
                <div className="relative z-10 my-auto flex flex-col items-center gap-3 text-[var(--text-muted)]">
                    <Trophy size={56} style={{ color: teamColor }} />
                    <span className="font-oxanium text-[10px] uppercase tracking-[0.26em]">
                        NO PORTRAIT AVAILABLE
                    </span>
                </div>
            )}
        </div>
    );
}

export function SeasonWrappedExperience({
    data,
    hasCommunityFallback,
    onChangeMode,
    onClose,
    onStartRating,
}: SeasonWrappedExperienceProps) {
    const [activeChapter, setActiveChapter] = useState('chapter-intro');
    const [downloading, setDownloading] = useState(false);
    const exportCardRef = useRef<HTMLDivElement | null>(null);

    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 180,
        damping: 28,
        restDelta: 0.001,
    });

    const showHighlights = Boolean(
        !data.isQuickRateOnly
        && (data.raceHighlights.bestRace || data.raceHighlights.mostConsistent || data.tenClub.length > 0),
    );
    const showCommunity = Boolean(data.mode === 'personal' && data.communityClash);

    const chapters = useMemo<ChapterItem[]>(() => {
        if (!data.hasData) return [];
        const list: ChapterItem[] = [
            { id: 'chapter-intro', code: '01', label: 'LIGHTS OUT' },
            { id: 'chapter-numbers', code: '02', label: 'TELEMETRY' },
            { id: 'chapter-persona', code: '03', label: 'VERDICT' },
        ];
        if (data.champion) list.push({ id: 'chapter-champion', code: '04', label: 'CHAMPION' });
        if (data.podium.length > 0) list.push({ id: 'chapter-podium', code: '05', label: 'PODIUM' });
        if (showHighlights) list.push({ id: 'chapter-highlights', code: '06', label: 'EXTREMES' });
        if (showCommunity) list.push({ id: 'chapter-community', code: '07', label: 'PADDOCK CLASH' });
        list.push({ id: 'chapter-summary', code: String(list.length + 1).padStart(2, '0'), label: 'DOSSIER' });
        return list;
    }, [data.hasData, data.champion, data.podium.length, showHighlights, showCommunity]);

    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined' || chapters.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter(e => e.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
                if (visible[0]?.target.id) {
                    setActiveChapter(visible[0].target.id);
                }
            },
            { threshold: [0.25, 0.5, 0.75] },
        );

        for (const ch of chapters) {
            const el = document.getElementById(ch.id);
            if (el) observer.observe(el);
        }

        return () => observer.disconnect();
    }, [chapters]);

    async function handleDownloadPng() {
        if (!exportCardRef.current || downloading) return;
        setDownloading(true);
        try {
            const dataUrl = await toPng(exportCardRef.current, {
                pixelRatio: 2,
                cacheBust: true,
                backgroundColor: '#08090C',
            });
            const link = document.createElement('a');
            link.download = `f1-${data.season}-wrapped-${data.mode}.png`;
            link.href = dataUrl;
            link.click();
            toast.success('Wrapped dossier PNG downloaded');
        } catch {
            toast.error('Failed to export Wrapped PNG');
        } finally {
            setDownloading(false);
        }
    }

    function scrollToChapter(id: string) {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (!data.hasData) {
        return (
            <div className="mx-auto max-w-3xl py-16 md:py-24">
                <div className="border border-[var(--border-color)] border-l-4 border-l-[var(--accent-red)] bg-[var(--bg-panel)] p-8 md:p-12">
                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-red)]">
                        SEASON RECAP // TELEMETRY LOCKED
                    </div>
                    <h1 className="mt-3 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                        NO {data.season} RATINGS YET
                    </h1>
                    <p className="mt-4 max-w-lg font-ui text-sm text-[var(--text-secondary)] leading-relaxed">
                        Rate at least one Grand Prix or submit Quick Ratings for the {data.season} season to generate your personal telemetry story.
                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={onStartRating}
                            className="border border-[var(--accent-red)] bg-[var(--accent-red)] px-6 py-3 font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#ff1810]"
                        >
                            START RATING {data.season}
                        </button>
                        {hasCommunityFallback && data.mode === 'personal' && (
                            <button
                                type="button"
                                onClick={() => onChangeMode('community')}
                                className="inline-flex items-center gap-2 border border-[var(--border-sharp)] bg-[var(--bg-darker)] px-6 py-3 font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent-yellow)] transition-colors hover:border-[var(--accent-yellow)]"
                            >
                                <Users size={14} />
                                VIEW COMMUNITY WRAPPED
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    let chapterNum = 0;
    const nextCode = () => String(++chapterNum).padStart(2, '0');
    const cIntro = nextCode();
    const cNumbers = nextCode();
    const cPersona = nextCode();
    const cChampion = data.champion ? nextCode() : '';
    const cPodium = data.podium.length > 0 ? nextCode() : '';
    const cHighlights = showHighlights ? nextCode() : '';
    const cCommunity = showCommunity ? nextCode() : '';
    const cSummary = nextCode();

    return (
        <div className="relative">
            {/* Sticky top red telemetry scroll progress bar */}
            <div className="fixed top-16 left-0 right-0 z-30 h-[2px] bg-[var(--border-color)]">
                <m.div
                    style={{ scaleX, transformOrigin: '0% 50%' }}
                    className="h-full bg-[var(--accent-red)]"
                />
            </div>

            {/* Desktop right-side telemetry chapter rail */}
            <nav
                aria-label="Wrapped chapters"
                className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-1.5 xl:flex"
            >
                {chapters.map(ch => {
                    const isActive = activeChapter === ch.id;
                    return (
                        <button
                            key={ch.id}
                            type="button"
                            onClick={() => scrollToChapter(ch.id)}
                            className="group flex items-center justify-end gap-2 py-0.5 text-right"
                        >
                            <span
                                className={`font-oxanium text-[9px] uppercase tracking-[0.2em] transition-opacity ${
                                    isActive
                                        ? 'text-white opacity-100'
                                        : 'text-[var(--text-muted)] opacity-0 group-hover:opacity-100'
                                }`}
                            >
                                {ch.label}
                            </span>
                            <span
                                className={`h-4 w-[3px] transition-all ${
                                    isActive
                                        ? 'bg-[var(--accent-red)] h-6'
                                        : 'bg-[var(--border-sharp)] group-hover:bg-white/50'
                                }`}
                            />
                        </button>
                    );
                })}
            </nav>

            <div className="mx-auto max-w-5xl divide-y divide-[var(--border-color)]">
                {/* CHAPTER 01: LIGHTS OUT HERO */}
                <section
                    id="chapter-intro"
                    className="flex min-h-[78vh] flex-col justify-center py-12 md:py-20"
                >
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
                        {/* F1 5-Red-Lights Telemetry Housing */}
                        <div className="inline-flex items-center gap-3 border border-[var(--border-color)] bg-[var(--bg-darker)] px-4 py-2.5">
                            {[0, 1, 2, 3, 4].map(light => (
                                <m.span
                                    key={light}
                                    initial={{ backgroundColor: '#1F2229', boxShadow: '0 0 0px transparent' }}
                                    animate={{
                                        backgroundColor: ['#1F2229', '#E10600', '#E10600', '#1F2229'],
                                        boxShadow: [
                                            '0 0 0px transparent',
                                            '0 0 14px #E10600',
                                            '0 0 14px #E10600',
                                            '0 0 0px transparent',
                                        ],
                                    }}
                                    transition={{
                                        duration: 2.2,
                                        delay: light * 0.18,
                                        times: [0, 0.25, 0.78, 1],
                                    }}
                                    className="h-3 w-3 rounded-full"
                                />
                            ))}
                        </div>

                        {hasCommunityFallback && (
                            <div className="inline-flex border border-[var(--border-color)] bg-[var(--bg-darker)] p-1">
                                <button
                                    type="button"
                                    onClick={() => onChangeMode('personal')}
                                    className={`px-3 py-1.5 font-oxanium text-[10px] font-bold uppercase tracking-widest transition-colors ${
                                        data.mode === 'personal'
                                            ? 'bg-[var(--accent-red)] text-white'
                                            : 'text-[var(--text-secondary)] hover:text-white'
                                    }`}
                                >
                                    MY WRAPPED
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onChangeMode('community')}
                                    className={`px-3 py-1.5 font-oxanium text-[10px] font-bold uppercase tracking-widest transition-colors ${
                                        data.mode === 'community'
                                            ? 'bg-[var(--accent-yellow)] text-black'
                                            : 'text-[var(--text-secondary)] hover:text-white'
                                    }`}
                                >
                                    COMMUNITY
                                </button>
                            </div>
                        )}
                    </div>

                    <m.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, ease: EASE_TELEMETRY }}
                        className="border-l-4 border-[var(--accent-red)] pl-5 md:pl-8"
                    >
                        <div className="font-oxanium text-[11px] font-bold uppercase tracking-[0.32em] text-[var(--accent-red)]">
                            CHAPTER {cIntro} // LIGHTS OUT
                        </div>
                        <h1 className="mt-3 font-display text-5xl sm:text-7xl md:text-8xl font-black uppercase leading-[0.92] tracking-tight text-white">
                            {data.season}
                            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-white to-[#55575E]">
                                WRAPPED
                            </span>
                        </h1>
                        <p className="mt-6 max-w-xl font-ui text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
                            {data.mode === 'community'
                                ? `The collective grid verdict across ${data.overview.totalRatingsCast.toLocaleString()} community votes. Scroll down to unpack the season.`
                                : `Every Grand Prix rated, every 10/10 masterclass, and every contrarian call from your ${data.season} telemetry log.`}
                        </p>
                    </m.div>

                    <m.button
                        type="button"
                        onClick={() => scrollToChapter('chapter-numbers')}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.8 }}
                        className="mt-14 inline-flex w-fit items-center gap-3 border border-[var(--border-color)] bg-[var(--bg-panel)] px-4 py-2.5 font-oxanium text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-red)] hover:text-white"
                    >
                        <span>SCROLL TO EXPLORE</span>
                        <ArrowDown size={13} className="text-[var(--accent-red)]" />
                    </m.button>
                </section>

                {/* CHAPTER 02: SEASON TELEMETRY (NUMBERS & DISTRIBUTION) */}
                <section
                    id="chapter-numbers"
                    className="flex min-h-[76vh] flex-col justify-center py-16 md:py-24"
                >
                    <m.div
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.65, ease: EASE_TELEMETRY }}
                    >
                        <div className="border-l-4 border-[var(--accent-red)] pl-4">
                            <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-red)]">
                                CHAPTER {cNumbers} // SEASON TELEMETRY
                            </div>
                            <h2 className="mt-1.5 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                                YOUR YEAR IN NUMBERS
                            </h2>
                        </div>

                        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-px border border-[var(--border-color)] bg-[var(--border-color)]">
                            <div className="bg-[var(--bg-panel)] p-6">
                                <div className="font-oxanium text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                    {data.isQuickRateOnly ? 'DRIVERS RATED' : 'RACES RATED'}
                                </div>
                                <div className="mt-2 font-display text-4xl md:text-5xl text-white">
                                    <WrappedCounter value={data.isQuickRateOnly ? data.overview.uniqueDriversRated : data.overview.racesRated} />
                                </div>
                            </div>
                            <div className="bg-[var(--bg-panel)] p-6">
                                <div className="font-oxanium text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                    {data.mode === 'community' ? 'TOTAL VOTES' : 'SCORES CAST'}
                                </div>
                                <div className="mt-2 font-display text-4xl md:text-5xl text-white">
                                    <WrappedCounter value={data.overview.totalRatingsCast} />
                                </div>
                            </div>
                            <div className="bg-[var(--bg-panel)] p-6">
                                <div className="font-oxanium text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                    SEASON MEAN
                                </div>
                                <div className="mt-2 font-display text-4xl md:text-5xl text-[var(--accent-yellow)]">
                                    <WrappedCounter value={data.overview.overallAverage} decimals={2} />
                                </div>
                            </div>
                        </div>

                        {/* Sharp 1-10 Telemetry Score Distribution */}
                        <div className="mt-6 border border-[var(--border-color)] bg-[var(--bg-panel)] p-5 md:p-7">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-4 mb-6">
                                <span className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-secondary)]">
                                    SCORE DISTRIBUTION (1 – 10)
                                </span>
                                <div className="flex items-center gap-4 font-oxanium text-[10px] uppercase tracking-wider">
                                    <span className="text-[var(--text-muted)]">
                                        MODE: <strong className="text-white">{data.overview.mostCommonScore}/10</strong>
                                    </span>
                                    <span className="text-[var(--text-muted)]">
                                        PERFECT 10s: <strong className="text-[var(--accent-yellow)]">{data.overview.tenCount}</strong>
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-10 gap-2 md:gap-3 h-48 items-end">
                                {(() => {
                                    const maxCount = Math.max(1, ...data.overview.distribution.map(d => d.count));
                                    return data.overview.distribution.map((bin, idx) => {
                                        const heightPct = bin.count === 0 ? 4 : Math.max(8, Math.round((bin.count / maxCount) * 100));
                                        const isMode = bin.score === data.overview.mostCommonScore && bin.count > 0;
                                        return (
                                            <div key={bin.score} className="flex h-full flex-col items-center justify-end">
                                                <span className="mb-1.5 font-oxanium text-[9px] tabular-nums text-[var(--text-muted)]">
                                                    {bin.count > 0 ? bin.count : ''}
                                                </span>
                                                <m.div
                                                    initial={{ scaleY: 0 }}
                                                    whileInView={{ scaleY: 1 }}
                                                    viewport={{ once: true, amount: 0.3 }}
                                                    transition={{
                                                        delay: idx * 0.045,
                                                        duration: 0.6,
                                                        ease: EASE_TELEMETRY,
                                                    }}
                                                    style={{
                                                        height: `${heightPct}%`,
                                                        transformOrigin: 'bottom',
                                                        backgroundColor: isMode
                                                            ? '#E10600'
                                                            : bin.score === 10
                                                                ? '#F2D13D'
                                                                : '#2A2C32',
                                                    }}
                                                    className="w-full"
                                                />
                                                <span
                                                    className={`mt-2 font-oxanium text-[11px] tabular-nums ${
                                                        isMode ? 'font-bold text-[var(--accent-red)]' : 'text-[var(--text-secondary)]'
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
                    </m.div>
                </section>

                {/* CHAPTER 03: RACE CONTROL VERDICT (JUDGE PERSONA) */}
                <section
                    id="chapter-persona"
                    className="flex min-h-[70vh] flex-col justify-center py-16 md:py-24"
                >
                    <m.div
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.7, ease: EASE_TELEMETRY }}
                        className="border border-[var(--border-color)] bg-[var(--bg-panel)] p-6 md:p-12"
                        style={{ borderLeft: `4px solid ${data.persona.accentColor}` }}
                    >
                        <div
                            className="font-oxanium text-[10px] font-bold uppercase tracking-[0.3em]"
                            style={{ color: data.persona.accentColor }}
                        >
                            CHAPTER {cPersona} // RACE CONTROL VERDICT
                        </div>
                        <h2 className="mt-3 font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase leading-none tracking-tight text-white">
                            {data.persona.title}
                        </h2>
                        <div className="mt-2 font-oxanium text-xs uppercase tracking-[0.22em] text-[var(--text-secondary)]">
                            {data.persona.subtitle}
                        </div>
                        <p className="mt-6 max-w-2xl font-ui text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
                            {data.persona.description}
                        </p>

                        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-px border border-[var(--border-color)] bg-[var(--border-color)]">
                            {data.persona.traits.map((trait, idx) => (
                                <m.div
                                    key={trait}
                                    initial={{ opacity: 0, y: 12 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.3 }}
                                    transition={{ delay: 0.15 + idx * 0.08, duration: 0.5 }}
                                    className="bg-[var(--bg-darker)] px-4 py-3 font-oxanium text-xs font-bold uppercase tracking-[0.18em] text-white"
                                >
                                    {trait}
                                </m.div>
                            ))}
                        </div>
                    </m.div>
                </section>

                {/* CHAPTER 04: DRIVER OF THE YEAR (CHAMPION) */}
                {data.champion && (
                    <section
                        id="chapter-champion"
                        className="flex min-h-[80vh] flex-col justify-center py-16 md:py-24"
                    >
                        <m.div
                            initial={{ opacity: 0, y: 28 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.7, ease: EASE_TELEMETRY }}
                            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
                        >
                            <div
                                className="lg:col-span-7 flex flex-col justify-between border border-[var(--border-color)] bg-[var(--bg-panel)] p-6 md:p-10"
                                style={{ borderLeft: `4px solid ${data.champion.teamColor}` }}
                            >
                                <div>
                                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--accent-yellow)]">
                                        CHAPTER {cChampion} // DRIVER OF THE YEAR
                                    </div>
                                    <h2 className="mt-3 font-display text-4xl md:text-6xl font-black uppercase leading-[0.95] tracking-tight text-white">
                                        {data.champion.driverName}
                                    </h2>
                                    <div
                                        className="mt-2 font-oxanium text-xs font-bold uppercase tracking-[0.22em]"
                                        style={{ color: data.champion.teamColor }}
                                    >
                                        {data.champion.constructorName}
                                    </div>
                                </div>

                                <div className="my-8 border-y border-[var(--border-color)] py-6 flex items-baseline gap-3">
                                    <WrappedCounter
                                        value={data.champion.averageRating}
                                        decimals={2}
                                        className="font-display text-6xl md:text-7xl font-black text-[var(--accent-yellow)] leading-none"
                                    />
                                    <span className="font-oxanium text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                        / 10 SEASON AVG
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-px border border-[var(--border-color)] bg-[var(--border-color)]">
                                    <div className="bg-[var(--bg-darker)] p-4">
                                        <div className="font-oxanium text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                                            RACES
                                        </div>
                                        <div className="mt-1 font-display text-2xl text-white tabular-nums">
                                            {data.champion.totalRaces}
                                        </div>
                                    </div>
                                    <div className="bg-[var(--bg-darker)] p-4">
                                        <div className="font-oxanium text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                                            PEAK SCORE
                                        </div>
                                        <div className="mt-1 font-display text-2xl text-[#00FF88] tabular-nums">
                                            {data.champion.bestScore}
                                        </div>
                                    </div>
                                    <div className="bg-[var(--bg-darker)] p-4">
                                        <div className="font-oxanium text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                                            PERFECT 10s
                                        </div>
                                        <div className="mt-1 font-display text-2xl text-[var(--accent-yellow)] tabular-nums">
                                            {data.champion.tenCount}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-5">
                                <ChampionPortraitStage
                                    portraitUrl={data.champion.portraitUrl}
                                    driverName={data.champion.driverName}
                                    teamColor={data.champion.teamColor}
                                />
                            </div>
                        </m.div>
                    </section>
                )}

                {/* CHAPTER 05: CHAMPIONSHIP PODIUM & CONSTRUCTOR */}
                {data.podium.length > 0 && (
                    <section
                        id="chapter-podium"
                        className="flex min-h-[78vh] flex-col justify-center py-16 md:py-24"
                    >
                        <div className="border-l-4 border-[var(--accent-yellow)] pl-4 mb-10">
                            <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-yellow)]">
                                CHAPTER {cPodium} // CHAMPIONSHIP PODIUM
                            </div>
                            <h2 className="mt-1.5 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                                YOUR TOP 3 ON THE GRID
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            {[1, 0, 2].map((podiumIdx, colIdx) => {
                                const driver = data.podium[podiumIdx];
                                if (!driver) return null;
                                const isFirst = podiumIdx === 0;
                                const isSecond = podiumIdx === 1;
                                const medalColor = isFirst ? '#F2D13D' : isSecond ? '#D1D5DB' : '#CD7F32';
                                const minHeightClass = isFirst ? 'md:min-h-[340px]' : isSecond ? 'md:min-h-[280px]' : 'md:min-h-[240px]';

                                return (
                                    <m.div
                                        key={driver.driverId}
                                        initial={{ opacity: 0, y: 36 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.25 }}
                                        transition={{ delay: colIdx * 0.12, duration: 0.65, ease: EASE_TELEMETRY }}
                                        className={`flex flex-col justify-between border border-[var(--border-color)] bg-[var(--bg-panel)] p-5 ${minHeightClass}`}
                                        style={{ borderTop: `4px solid ${driver.teamColor}` }}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <span
                                                className="font-display text-3xl font-black leading-none"
                                                style={{ color: medalColor }}
                                            >
                                                P{podiumIdx + 1}
                                            </span>
                                            <span
                                                className="font-display text-2xl font-black tabular-nums leading-none"
                                                style={{ color: medalColor }}
                                            >
                                                {driver.averageRating.toFixed(2)}
                                            </span>
                                        </div>

                                        {driver.portraitUrl && (
                                            <div className="my-4 flex justify-center">
                                                <img
                                                    src={driver.portraitUrl}
                                                    alt={driver.driverName}
                                                    className={`${isFirst ? 'h-32 w-32' : 'h-24 w-24'} object-cover object-top`}
                                                />
                                            </div>
                                        )}

                                        <div className="border-t border-[var(--border-color)] pt-3">
                                            <div className="font-display text-lg uppercase text-white truncate">
                                                {driver.driverName}
                                            </div>
                                            <div className="font-oxanium text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] truncate">
                                                {driver.constructorName} · {driver.totalRaces}R
                                            </div>
                                        </div>
                                    </m.div>
                                );
                            })}
                        </div>

                        {data.favoriteTeam && (
                            <m.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.3 }}
                                transition={{ duration: 0.6, ease: EASE_TELEMETRY }}
                                className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[var(--border-color)] bg-[var(--bg-panel)] p-5 md:p-6"
                                style={{ borderLeft: `4px solid ${data.favoriteTeam.teamColor}` }}
                            >
                                <div>
                                    <div className="font-oxanium text-[10px] uppercase tracking-[0.26em] text-[var(--text-muted)]">
                                        TOP-RATED CONSTRUCTOR
                                    </div>
                                    <div className="mt-1 font-display text-2xl uppercase text-white">
                                        {data.favoriteTeam.constructorName}
                                    </div>
                                    <div className="font-oxanium text-xs text-[var(--text-secondary)]">
                                        Led by {data.favoriteTeam.topDriverName}
                                    </div>
                                </div>
                                <div className="sm:text-right">
                                    <div
                                        className="font-display text-4xl font-black tabular-nums leading-none"
                                        style={{ color: data.favoriteTeam.teamColor }}
                                    >
                                        {data.favoriteTeam.averageRating.toFixed(2)}
                                    </div>
                                    <div className="mt-1 font-oxanium text-[9px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                        CONSTRUCTOR AVG
                                    </div>
                                </div>
                            </m.div>
                        )}
                    </section>
                )}

                {/* CHAPTER 06: PEAKS & CHAOS */}
                {showHighlights && (
                    <section
                        id="chapter-highlights"
                        className="flex min-h-[76vh] flex-col justify-center py-16 md:py-24"
                    >
                        <div className="border-l-4 border-[var(--accent-red)] pl-4 mb-10">
                            <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-red)]">
                                CHAPTER {cHighlights} // SEASON EXTREMES
                            </div>
                            <h2 className="mt-1.5 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                                PEAKS &amp; CHAOS
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-px border border-[var(--border-color)] bg-[var(--border-color)]">
                            {data.raceHighlights.bestRace && (
                                <m.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.25 }}
                                    transition={{ duration: 0.6, ease: EASE_TELEMETRY }}
                                    className="bg-[var(--bg-panel)] p-6 border-l-4 border-l-[#00FF88]"
                                >
                                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[#00FF88]">
                                        HIGHEST RATED GRAND PRIX
                                    </div>
                                    <div className="mt-3 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <CountryFlag country={data.raceHighlights.bestRace.countryCode} size="md" />
                                            <div className="font-display text-2xl uppercase text-white truncate">
                                                {data.raceHighlights.bestRace.shortName} GP
                                            </div>
                                        </div>
                                        <span className="font-display text-3xl font-black text-[#00FF88] tabular-nums">
                                            {data.raceHighlights.bestRace.averageRating.toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="mt-3 font-oxanium text-xs text-[var(--text-secondary)]">
                                        Standout: <span className="text-white">{data.raceHighlights.bestRace.standOutDriverName}</span> ({data.raceHighlights.bestRace.standOutScore}/10)
                                    </div>
                                </m.div>
                            )}

                            {data.raceHighlights.toughestRace && (
                                <m.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.25 }}
                                    transition={{ delay: 0.1, duration: 0.6, ease: EASE_TELEMETRY }}
                                    className="bg-[var(--bg-panel)] p-6 border-l-4 border-l-[var(--accent-red)]"
                                >
                                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--accent-red)]">
                                        TOUGHEST GRAND PRIX
                                    </div>
                                    <div className="mt-3 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <CountryFlag country={data.raceHighlights.toughestRace.countryCode} size="md" />
                                            <div className="font-display text-2xl uppercase text-white truncate">
                                                {data.raceHighlights.toughestRace.shortName} GP
                                            </div>
                                        </div>
                                        <span className="font-display text-3xl font-black text-[var(--accent-red)] tabular-nums">
                                            {data.raceHighlights.toughestRace.averageRating.toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="mt-3 font-oxanium text-xs text-[var(--text-secondary)]">
                                        Lowest average grid score of your season
                                    </div>
                                </m.div>
                            )}

                            {data.raceHighlights.mostConsistent && (
                                <div
                                    className="bg-[var(--bg-panel)] p-6"
                                    style={{ borderLeft: `4px solid ${data.raceHighlights.mostConsistent.teamColor}` }}
                                >
                                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">
                                        MR. CONSISTENT
                                    </div>
                                    <div className="mt-2 font-display text-2xl uppercase text-white">
                                        {data.raceHighlights.mostConsistent.driverName}
                                    </div>
                                    <div className="mt-1 font-oxanium text-xs text-[var(--text-secondary)] tabular-nums">
                                        ±{data.raceHighlights.mostConsistent.stdDev.toFixed(2)} rating variance across {data.raceHighlights.mostConsistent.totalRaces} races
                                    </div>
                                </div>
                            )}

                            {data.raceHighlights.biggestRollercoaster && (
                                <div
                                    className="bg-[var(--bg-panel)] p-6"
                                    style={{ borderLeft: `4px solid ${data.raceHighlights.biggestRollercoaster.teamColor}` }}
                                >
                                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--accent-orange)]">
                                        BIGGEST ROLLERCOASTER
                                    </div>
                                    <div className="mt-2 font-display text-2xl uppercase text-white">
                                        {data.raceHighlights.biggestRollercoaster.driverName}
                                    </div>
                                    <div className="mt-1 font-oxanium text-xs text-[var(--text-secondary)] tabular-nums">
                                        Swung from {data.raceHighlights.biggestRollercoaster.worstScore}/10 to {data.raceHighlights.biggestRollercoaster.bestScore}/10
                                    </div>
                                </div>
                            )}
                        </div>

                        {data.tenClub.length > 0 && (
                            <div className="mt-6 border border-[var(--border-color)] bg-[var(--bg-panel)] p-5">
                                <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--accent-yellow)] mb-3">
                                    THE 10/10 CLUB
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border-color)] border border-[var(--border-color)]">
                                    {data.tenClub.map(entry => (
                                        <div
                                            key={entry.driverId}
                                            className="flex items-center justify-between gap-2 bg-[var(--bg-darker)] px-3.5 py-2.5"
                                            style={{ borderLeft: `3px solid ${entry.teamColor}` }}
                                        >
                                            <span className="font-ui text-xs font-bold uppercase text-white truncate">
                                                {entry.driverName.split(' ').slice(-1)[0]}
                                            </span>
                                            <span className="font-display text-sm font-black text-[var(--accent-yellow)] tabular-nums">
                                                ×{entry.count}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* CHAPTER 07: YOU VS THE PADDOCK (COMMUNITY CLASH) */}
                {showCommunity && data.communityClash && (
                    <section
                        id="chapter-community"
                        className="flex min-h-[76vh] flex-col justify-center py-16 md:py-24"
                    >
                        <div className="border-l-4 border-[var(--accent-yellow)] pl-4 mb-10">
                            <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-yellow)]">
                                CHAPTER {cCommunity} // YOU VS THE PADDOCK
                            </div>
                            <h2 className="mt-1.5 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                                COMMUNITY CLASH
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                            <div className="lg:col-span-5 flex flex-col items-center justify-center border border-[var(--border-color)] bg-[var(--bg-panel)] p-8">
                                <div className="relative flex h-44 w-44 items-center justify-center">
                                    <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                                        <circle
                                            cx="60"
                                            cy="60"
                                            r="50"
                                            fill="none"
                                            stroke="#15171C"
                                            strokeWidth="8"
                                        />
                                        <m.circle
                                            cx="60"
                                            cy="60"
                                            r="50"
                                            fill="none"
                                            stroke="#F2D13D"
                                            strokeWidth="8"
                                            strokeDasharray={2 * Math.PI * 50}
                                            initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                                            whileInView={{
                                                strokeDashoffset:
                                                    2 * Math.PI * 50 * (1 - data.communityClash.alignmentScore / 100),
                                            }}
                                            viewport={{ once: true, amount: 0.4 }}
                                            transition={{ duration: 1.2, ease: EASE_TELEMETRY }}
                                        />
                                    </svg>
                                    <div className="absolute text-center">
                                        <WrappedCounter
                                            value={data.communityClash.alignmentScore}
                                            suffix="%"
                                            className="font-display text-4xl font-black text-white"
                                        />
                                        <div className="font-oxanium text-[9px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                                            CONSENSUS
                                        </div>
                                    </div>
                                </div>
                                <p className="mt-4 text-center font-oxanium text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                                    Matched across {data.communityClash.totalMatchedDrivers} drivers
                                </p>
                            </div>

                            <div className="lg:col-span-7 flex flex-col gap-4 justify-center">
                                {data.communityClash.biggestStan && (
                                    <m.div
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true, amount: 0.3 }}
                                        transition={{ duration: 0.6, ease: EASE_TELEMETRY }}
                                        className="border border-[var(--border-color)] border-l-4 border-l-[#00FF88] bg-[var(--bg-panel)] p-6"
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            <div>
                                                <div className="inline-flex items-center gap-1.5 font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[#00FF88]">
                                                    <TrendingUp size={13} />
                                                    BIGGEST STAN
                                                </div>
                                                <div className="mt-1 font-display text-2xl uppercase text-white">
                                                    {data.communityClash.biggestStan.driverName}
                                                </div>
                                                <div className="mt-1 font-oxanium text-xs text-[var(--text-secondary)] tabular-nums">
                                                    You {data.communityClash.biggestStan.userAverage.toFixed(2)} vs Paddock {data.communityClash.biggestStan.communityAverage.toFixed(2)}
                                                </div>
                                            </div>
                                            <div className="font-display text-3xl font-black text-[#00FF88] tabular-nums">
                                                +{data.communityClash.biggestStan.delta.toFixed(2)}
                                            </div>
                                        </div>
                                    </m.div>
                                )}

                                {data.communityClash.harshestTake && (
                                    <m.div
                                        initial={{ opacity: 0, x: 20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true, amount: 0.3 }}
                                        transition={{ delay: 0.1, duration: 0.6, ease: EASE_TELEMETRY }}
                                        className="border border-[var(--border-color)] border-l-4 border-l-[var(--accent-red)] bg-[var(--bg-panel)] p-6"
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            <div>
                                                <div className="inline-flex items-center gap-1.5 font-oxanium text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--accent-red)]">
                                                    <TrendingDown size={13} />
                                                    HARSHEST CRITIC
                                                </div>
                                                <div className="mt-1 font-display text-2xl uppercase text-white">
                                                    {data.communityClash.harshestTake.driverName}
                                                </div>
                                                <div className="mt-1 font-oxanium text-xs text-[var(--text-secondary)] tabular-nums">
                                                    You {data.communityClash.harshestTake.userAverage.toFixed(2)} vs Paddock {data.communityClash.harshestTake.communityAverage.toFixed(2)}
                                                </div>
                                            </div>
                                            <div className="font-display text-3xl font-black text-[var(--accent-red)] tabular-nums">
                                                {data.communityClash.harshestTake.delta.toFixed(2)}
                                            </div>
                                        </div>
                                    </m.div>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* CHAPTER 08: FINAL DOSSIER & PNG EXPORT */}
                <section
                    id="chapter-summary"
                    className="flex min-h-[80vh] flex-col justify-center py-16 md:py-24"
                >
                    <div className="border-l-4 border-[var(--accent-red)] pl-4 mb-10">
                        <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent-red)]">
                            CHAPTER {cSummary} // SEASON DOSSIER
                        </div>
                        <h2 className="mt-1.5 font-display text-3xl md:text-5xl uppercase tracking-tight text-white leading-none">
                            SHARE YOUR {data.season} WRAPPED
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-7">
                            <WrappedSummaryCard data={data} compact />
                        </div>

                        <div className="lg:col-span-5 flex flex-col gap-3 border border-[var(--border-color)] bg-[var(--bg-panel)] p-6">
                            <div className="font-oxanium text-[10px] uppercase tracking-[0.24em] text-[var(--text-muted)]">
                                EXPORT &amp; NAVIGATION
                            </div>
                            <p className="font-ui text-xs text-[var(--text-secondary)] leading-relaxed mb-2">
                                Download a high-resolution PNG of your {data.season} telemetry dossier to share with friends.
                            </p>

                            <button
                                type="button"
                                disabled={downloading}
                                onClick={() => void handleDownloadPng()}
                                className="flex w-full items-center justify-center gap-2 border border-[var(--accent-red)] bg-[var(--accent-red)] px-5 py-3.5 font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#ff1810] disabled:opacity-60"
                            >
                                <Download size={15} />
                                {downloading ? 'GENERATING PNG...' : 'DOWNLOAD PNG CARD'}
                            </button>

                            <button
                                type="button"
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="flex w-full items-center justify-center gap-2 border border-[var(--border-color)] bg-[var(--bg-darker)] px-5 py-3 font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)] transition-colors hover:border-white hover:text-white"
                            >
                                <ArrowUp size={14} />
                                BACK TO TOP
                            </button>

                            <button
                                type="button"
                                onClick={onClose}
                                className="flex w-full items-center justify-center gap-2 border border-[var(--border-color)] bg-[var(--bg-darker)] px-5 py-3 font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-yellow)] hover:text-[var(--accent-yellow)]"
                            >
                                VIEW FULL RESULTS
                            </button>
                        </div>
                    </div>
                </section>
            </div>

            {/* Off-screen high-DPI PNG export card */}
            <div className="pointer-events-none fixed -left-[9999px] top-0">
                <WrappedSummaryCard data={data} cardRef={exportCardRef} />
            </div>
        </div>
    );
}
