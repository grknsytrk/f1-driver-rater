import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Flag, ImageDown, Timer } from 'lucide-react';
import type {
    DriverSeasonStats,
    SeasonQualifyingResult,
    SeasonRaceResult,
    SeasonSprintResult,
} from '../api/f1Api';
import type { Race } from '../types';
import { TEAM_COLORS } from '../types';
import { COUNTRY_CODES } from '../utils/countryCodes';
import { getCountryCode } from '../utils/storage';
import {
    ART_WIDTH,
    BOTTOM_PADDING,
    HEADER_HEIGHT,
    ROW_HEIGHT,
    SeasonCardArtwork,
    TEAM_ACCENTS,
    type CardRace,
    type SeasonCardMode,
} from './season-card/SeasonCardArtwork';

export type { SeasonCardMode };

interface DriverSeasonCardGeneratorProps {
    season: string;
    driverId: string;
    driverName: string;
    fallbackConstructorId: string;
    fallbackConstructorName: string;
    stats: DriverSeasonStats | null;
    calendar: Race[];
    raceResults: SeasonRaceResult[];
    qualiResults?: SeasonQualifyingResult[];
    sprintResults: SeasonSprintResult[];
    portraitUrl: string | null;
}

const CARD_PORTRAIT_OVERRIDES: Record<string, string> = {
    leclerc: '/images/drivers/card-portraits/charles-leclerc-2026.webp',
    hamilton: '/images/drivers/card-portraits/lewis-hamilton-2026.webp',
    max_verstappen: '/images/drivers/card-portraits/max-verstappen-2026.webp',
    antonelli: '/images/drivers/card-portraits/kimi-antonelli-2026.webp',
    russell: '/images/drivers/card-portraits/george-russell-2026.webp',
    norris: '/images/drivers/card-portraits/lando-norris-2026.webp',
    piastri: '/images/drivers/card-portraits/oscar-piastri-2026.webp',
};

function normalizeRound(round: string): string {
    return String(Number.parseInt(round, 10));
}

function useSeasonCardRaces(
    driverId: string,
    calendar: Race[],
    raceResults: SeasonRaceResult[],
    sprintResults: SeasonSprintResult[],
): CardRace[] {
    return useMemo(() => {
        const raceByRound = new Map<string, SeasonRaceResult>();
        const sprintByRound = new Map<string, SeasonSprintResult>();
        const roundsWithRaceResults = new Set<string>();

        for (const result of raceResults) {
            const round = normalizeRound(result.round);
            roundsWithRaceResults.add(round);
            if (result.driverId === driverId) raceByRound.set(round, result);
        }
        for (const result of sprintResults) {
            if (result.driverId === driverId) sprintByRound.set(normalizeRound(result.round), result);
        }

        return [...calendar]
            .sort((a, b) => Number.parseInt(a.round, 10) - Number.parseInt(b.round, 10))
            .map(race => {
                const round = normalizeRound(race.round);
                const result = raceByRound.get(round);
                const sprint = sprintByRound.get(round);
                const hasAnyResult = roundsWithRaceResults.has(round);
                const raceCountryCode = getCountryCode(race.raceName);
                return {
                    round,
                    raceName: race.raceName,
                    countryCode: raceCountryCode !== 'XX'
                        ? raceCountryCode
                        : COUNTRY_CODES[race.Circuit.Location.country] ?? 'XX',
                    // A missing row in an active calendar means the event has not run yet.
                    // In a completed season, an absent driver result is shown as an em dash.
                    position: result
                        ? result.position
                        : hasAnyResult ? '—' : undefined,
                    positionText: result?.positionText,
                    status: result?.status,
                    started: result?.started,
                    sprintPosition: sprint ? sprint.position : undefined,
                    sprintPositionText: sprint?.positionText,
                    sprintStatus: sprint?.status,
                };
            });
    }, [driverId, calendar, raceResults, sprintResults]);
}

function useSeasonCardQualifying(
    driverId: string,
    calendar: Race[],
    qualiResults: SeasonQualifyingResult[],
    raceResults: SeasonRaceResult[],
): CardRace[] {
    return useMemo(() => {
        const qualiByRound = new Map<string, SeasonQualifyingResult>();
        const raceByRound = new Map<string, SeasonRaceResult>();
        const roundsWithQualiResults = new Set<string>();
        const roundsWithRaceResults = new Set<string>();

        for (const result of qualiResults) {
            const round = normalizeRound(result.round);
            roundsWithQualiResults.add(round);
            if (result.driverId === driverId) qualiByRound.set(round, result);
        }
        for (const result of raceResults) {
            const round = normalizeRound(result.round);
            roundsWithRaceResults.add(round);
            if (result.driverId === driverId) raceByRound.set(round, result);
        }

        return [...calendar]
            .sort((a, b) => Number.parseInt(a.round, 10) - Number.parseInt(b.round, 10))
            .map(race => {
                const round = normalizeRound(race.round);
                const quali = qualiByRound.get(round);
                const raceRes = raceByRound.get(round);
                const hasQualiRound = roundsWithQualiResults.has(round);
                const hasRaceRound = roundsWithRaceResults.has(round);
                const raceCountryCode = getCountryCode(race.raceName);

                let position: number | null | undefined | '—';
                if (quali && quali.position > 0) {
                    position = quali.position;
                } else if (!hasQualiRound && raceRes?.gridPosition && raceRes.gridPosition > 0) {
                    position = raceRes.gridPosition;
                } else if (hasQualiRound || hasRaceRound) {
                    position = '—';
                } else {
                    position = undefined;
                }

                return {
                    round,
                    raceName: race.raceName,
                    countryCode: raceCountryCode !== 'XX'
                        ? raceCountryCode
                        : COUNTRY_CODES[race.Circuit.Location.country] ?? 'XX',
                    position,
                    sprintPosition: undefined,
                };
            });
    }, [driverId, calendar, qualiResults, raceResults]);
}

function getSeasonTeam(
    driverId: string,
    raceResults: SeasonRaceResult[],
    qualiResults: SeasonQualifyingResult[],
    fallbackId: string,
    fallbackName: string,
) {
    const counts = new Map<string, { id: string; name: string; count: number; latestRound: number }>();
    const sourceResults = raceResults.some(r => r.driverId === driverId) ? raceResults : qualiResults;
    for (const result of sourceResults) {
        if (result.driverId !== driverId) continue;
        const row = counts.get(result.constructorId) ?? {
            id: result.constructorId,
            name: result.constructorName,
            count: 0,
            latestRound: 0,
        };
        row.count += 1;
        row.latestRound = Math.max(row.latestRound, Number.parseInt(result.round, 10) || 0);
        counts.set(result.constructorId, row);
    }
    const selected = [...counts.values()].sort((a, b) => b.count - a.count || b.latestRound - a.latestRound)[0];
    return selected ?? { id: fallbackId, name: fallbackName, count: 0, latestRound: 0 };
}

export function DriverSeasonCardGenerator(props: DriverSeasonCardGeneratorProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const [cardMode, setCardMode] = useState<SeasonCardMode>('race');
    const [generatingMode, setGeneratingMode] = useState<SeasonCardMode | null>(null);
    const [dotCount, setDotCount] = useState(1);
    const [cardImages, setCardImages] = useState<Partial<Record<SeasonCardMode, string>>>({});
    const cardImagesRef = useRef<Partial<Record<SeasonCardMode, string>>>({});
    const [error, setError] = useState<string | null>(null);
    const qualiResults = props.qualiResults ?? [];
    const raceEntries = useSeasonCardRaces(props.driverId, props.calendar, props.raceResults, props.sprintResults);
    const qualiEntries = useSeasonCardQualifying(props.driverId, props.calendar, qualiResults, props.raceResults);
    const activeEntries = cardMode === 'qualifying' ? qualiEntries : raceEntries;
    const activeCardImage = cardImages[cardMode] ?? null;
    const team = getSeasonTeam(props.driverId, props.raceResults, qualiResults, props.fallbackConstructorId, props.fallbackConstructorName);
    const cardPortraitUrl = CARD_PORTRAIT_OVERRIDES[props.driverId] ?? props.portraitUrl;
    const teamColor = TEAM_ACCENTS[team.id] || TEAM_COLORS[team.id] || '#e10600';
    const isGenerating = generatingMode !== null;

    cardImagesRef.current = cardImages;

    useEffect(() => {
        Object.values(cardImagesRef.current).forEach(url => {
            if (url) URL.revokeObjectURL(url);
        });
        setCardImages({});
        setError(null);
    }, [props.season, props.driverId]);

    useEffect(() => () => {
        Object.values(cardImagesRef.current).forEach(url => {
            if (url) URL.revokeObjectURL(url);
        });
    }, []);

    useEffect(() => {
        if (!isGenerating) {
            setDotCount(1);
            return;
        }
        const timer = window.setInterval(() => {
            setDotCount(prev => (prev % 3) + 1);
        }, 350);
        return () => window.clearInterval(timer);
    }, [isGenerating]);

    async function createCard(mode: SeasonCardMode) {
        const targetEntries = mode === 'qualifying' ? qualiEntries : raceEntries;
        if (targetEntries.length === 0) return;
        setCardMode(mode);
        setGeneratingMode(mode);
        setError(null);
        try {
            await new Promise<void>(resolve => {
                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => resolve());
                });
            });
            if (!cardRef.current) return;
            const targetHeight = Math.max(1200, HEADER_HEIGHT + Math.ceil(targetEntries.length / 2) * ROW_HEIGHT + BOTTOM_PADDING);
            await document.fonts?.ready;
            await Promise.all(Array.from(cardRef.current.querySelectorAll('img')).map(image => image.decode().catch(() => undefined)));
            const { toBlob } = await import('html-to-image');
            const blob = await toBlob(cardRef.current, {
                cacheBust: true,
                pixelRatio: 2,
                width: ART_WIDTH,
                height: targetHeight,
                backgroundColor: '#070b10',
            });
            if (!blob) throw new Error('Generated image blob was empty.');
            const objectUrl = URL.createObjectURL(blob);
            setCardImages(prev => {
                const previousUrl = prev[mode];
                if (previousUrl) URL.revokeObjectURL(previousUrl);
                return { ...prev, [mode]: objectUrl };
            });
        } catch (cause) {
            console.error('Failed to create driver season card:', cause);
            setError('The card could not be created. Please try again.');
        } finally {
            setGeneratingMode(null);
        }
    }

    function handleModeChange(nextMode: SeasonCardMode) {
        if (isGenerating || nextMode === cardMode) return;
        setCardMode(nextMode);
    }

    function downloadCard() {
        if (!activeCardImage) return;
        const link = document.createElement('a');
        const safeDriverName = props.driverName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const suffix = cardMode === 'qualifying' ? 'quali-card' : 'season-card';
        link.download = `f1-${safeDriverName}-${props.season}-${suffix}.png`;
        link.href = activeCardImage;
        link.click();
    }

    return (
        <section id="season-share-card" className="space-y-4 border border-[var(--border-color)] bg-[var(--bg-panel)] p-4 md:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                    <h3 className="font-display text-lg uppercase tracking-wide text-white">GENERATE SEASON CARD</h3>
                    <p className="mt-1 font-oxanium text-xs text-[var(--text-secondary)]">
                        Creates a card for {props.driverName} using the selected {props.season} season.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    <div
                        role="group"
                        aria-label="Season card type"
                        className="inline-grid grid-cols-2 gap-1 border border-[var(--border-color)] bg-[var(--bg-darker)] p-1 min-h-11"
                    >
                        <button
                            type="button"
                            aria-pressed={cardMode === 'race'}
                            disabled={isGenerating}
                            onClick={() => handleModeChange('race')}
                            className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 font-display text-xs uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                cardMode === 'race'
                                    ? 'bg-[var(--accent-red)] text-white'
                                    : 'text-[var(--text-secondary)] hover:text-white'
                            }`}
                        >
                            <Flag size={13} />
                            <span>RACE</span>
                        </button>
                        <button
                            type="button"
                            aria-pressed={cardMode === 'qualifying'}
                            disabled={isGenerating}
                            onClick={() => handleModeChange('qualifying')}
                            className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 font-display text-xs uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                cardMode === 'qualifying'
                                    ? 'bg-[var(--accent-red)] text-white'
                                    : 'text-[var(--text-secondary)] hover:text-white'
                            }`}
                        >
                            <Timer size={13} />
                            <span>QUALI</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => void createCard(cardMode)}
                        disabled={isGenerating || activeEntries.length === 0}
                        className="relative inline-grid min-h-11 items-center justify-items-center whitespace-nowrap border border-[var(--accent-red)] bg-[var(--accent-red)] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span className={`col-start-1 row-start-1 inline-flex items-center gap-2 ${isGenerating ? 'invisible' : ''}`}>
                            <ImageDown size={17} />
                            <span>GENERATE CARD</span>
                        </span>
                        {isGenerating && (
                            <span className="col-start-1 row-start-1 inline-flex items-center">
                                <span className="relative">
                                    <span>GENERATING</span>
                                    <span className="absolute left-full top-0 text-left">{'.'.repeat(dotCount)}</span>
                                </span>
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {error && <p role="alert" className="font-oxanium text-sm text-[var(--accent-red)]">{error}</p>}

            {activeCardImage && (
                <div className="space-y-3 border-t border-[var(--border-color)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-oxanium text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                            {props.season} · {cardMode === 'qualifying' ? 'QUALIFYING' : 'RACE'} · {activeEntries.length} scheduled rounds · future results shown as "-"
                        </p>
                        <button
                            type="button"
                            onClick={downloadCard}
                            className="inline-flex items-center gap-2 border border-[var(--border-color)] bg-[var(--bg-darker)] px-3 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:border-white/60"
                        >
                            <Download size={15} /> DOWNLOAD PNG
                        </button>
                    </div>
                    <img
                        src={activeCardImage}
                        alt={`${props.driverName} ${props.season} ${cardMode} results card`}
                        className="mx-auto block h-auto max-h-[85vh] w-full max-w-[760px] border border-[var(--border-color)] object-contain"
                    />
                </div>
            )}

            {isGenerating && (
                <div aria-hidden="true" className="pointer-events-none fixed left-[-15000px] top-0 z-[-1]">
                    <SeasonCardArtwork
                        cardRef={cardRef}
                        mode={cardMode}
                        season={props.season}
                        driverName={props.driverName}
                        teamId={team.id}
                        teamName={team.name}
                        teamColor={teamColor}
                        stats={props.stats}
                        races={activeEntries}
                        portraitUrl={cardPortraitUrl}
                    />
                </div>
            )}
        </section>
    );
}
