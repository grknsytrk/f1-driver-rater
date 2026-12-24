import type { RefObject } from 'react';
import type { DriverSeasonStats } from '../../api/f1Api';
import { TEAM_COLORS } from '../../types';
import { CountryFlag } from '../../utils/countryFlags';

export type SeasonCardMode = 'race' | 'qualifying';

export interface CardRace {
    round: string;
    raceName: string;
    countryCode: string;
    position: number | null | undefined | '—';
    positionText?: string;
    status?: string;
    started?: boolean;
    sprintPosition: number | null | undefined;
    sprintPositionText?: string;
    sprintStatus?: string;
}

export const ART_WIDTH = 1200;
export const HEADER_HEIGHT = 220;
export const ROW_HEIGHT = 106;
export const BOTTOM_PADDING = 110;

export const TEAM_LOGOS: Record<string, string> = {
    red_bull: '/images/teams/red-bull.webp',
    ferrari: '/images/teams/ferrari.webp',
    mercedes: '/images/teams/mercedes.webp',
    mclaren: '/images/teams/mclaren.webp',
    rb: '/images/teams/racing-bulls.webp',
    racing_bulls: '/images/teams/racing-bulls.webp',
    audi: '/images/teams/audi.webp',
    alpine: '/images/teams/alpine.webp',
    haas: '/images/teams/haas.webp',
    williams: '/images/teams/williams.webp',
    aston_martin: '/images/teams/aston-martin.webp',
    cadillac: '/images/teams/cadillac.webp',
};

export const TEAM_ACCENTS: Record<string, string> = {
    red_bull: '#1e41ff', ferrari: '#e10600', mercedes: '#00d2be', mclaren: '#ff8700',
    rb: '#5376a8', racing_bulls: '#5376a8', audi: '#bb0a30', alpine: '#0090ff',
    haas: '#d1001f', williams: '#00a0de', aston_martin: '#006f62', cadillac: '#c5a26a',
};

export const WHITE_LOGOS = new Set(['aston_martin', 'cadillac']);

export function ordinal(position: number | null | undefined | '—'): string {
    if (position === undefined) return '-';
    if (position === '—') return '—';
    if (position === null) return 'DNF';
    if (position % 100 >= 10 && position % 100 <= 20) return `${position}th`;
    const suffix = ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[position % 10] ?? 'th';
    return `${position}${suffix}`;
}

export function cardResultLabel(
    position: number | null | undefined | '—',
    status?: string,
    started?: boolean,
    positionText?: string,
): string {
    if (position === undefined) return '-';
    if (position === '—') return '—';

    const normalizedStatus = status?.trim().toLowerCase() ?? '';
    if (/\b(disqualified|dsq|dq)\b/.test(normalizedStatus)) return 'DSQ';
    if (/\b(excluded)\b/.test(normalizedStatus)) return 'EXC';
    if (/^(did not qualify|failed to qualify|not qualified|dnq|dnpq)\b/.test(normalizedStatus)) return 'DNQ';
    if (/^(withdrew|withdrawn|wdr|wd)\b/.test(normalizedStatus)) return 'WDR';
    if (/^(did not start|not started|dns)\b/.test(normalizedStatus) || started === false) return 'DNS';

    const classificationCode = positionText?.trim().toUpperCase();
    if (classificationCode === 'D') return 'DSQ';
    if (classificationCode === 'E') return 'EXC';
    if (classificationCode === 'W') return 'WDR';
    if (classificationCode === 'F') return 'DNQ';
    if (classificationCode === 'R' || classificationCode === 'N') return 'DNF';

    if (position === null) return 'DNF';
    if (normalizedStatus && !/^(finished|\+\s*\d+\s*lap(?:s)?)$/.test(normalizedStatus)) return 'DNF';
    return ordinal(position);
}

export function cardResultColor(
    position: number | null | undefined | '—',
    status?: string,
    started?: boolean,
    positionText?: string,
): string {
    const label = cardResultLabel(position, status, started, positionText);
    if (['DNF', 'DNS', 'DSQ', 'EXC', 'DNQ', 'WDR'].includes(label)) return '#ff3545';
    return resultColor(position);
}

export function resultColor(position: number | null | undefined | '—'): string {
    if (position === undefined) return '#a9b3c0';
    if (position === '—') return '#738092';
    if (position === null) return '#ff3545';
    return ({ 1: '#ffd451', 2: '#d9e1eb', 3: '#c88758' } as Record<number, string>)[position] || '#f2f3f4';
}

export function fittedFontSize(
    text: string,
    fontFamily: string,
    fontWeight: number,
    baseSize: number,
    maxWidth: number,
    letterSpacingEm = 0,
): number {
    if (!text || typeof document === 'undefined') return baseSize;
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return baseSize;

    context.font = `${fontWeight} ${baseSize}px "${fontFamily}"`;
    const measuredWidth = context.measureText(text).width
        + Math.max(0, text.length - 1) * letterSpacingEm * baseSize;
    if (!Number.isFinite(measuredWidth) || measuredWidth <= maxWidth) return baseSize;
    return Math.max(28, Math.floor(baseSize * maxWidth / measuredWidth));
}

export function CardColon({ size = 5, gap = 5 }: { size?: number; gap?: number }) {
    return (
        <span aria-hidden="true" className="inline-flex shrink-0 flex-col items-center justify-center text-current" style={{ gap }}>
            <span className="rounded-full bg-current" style={{ width: size, height: size }} />
            <span className="rounded-full bg-current" style={{ width: size, height: size }} />
        </span>
    );
}

function CardRaceRow({ race }: { race: CardRace }) {
    const position = cardResultLabel(race.position, race.status, race.started, race.positionText);
    const positionColor = cardResultColor(race.position, race.status, race.started, race.positionText);
    const sprintPosition = race.sprintPosition === undefined
        ? null
        : cardResultLabel(race.sprintPosition, race.sprintStatus, undefined, race.sprintPositionText);
    const sprintColor = race.sprintPosition === undefined
        ? undefined
        : cardResultColor(race.sprintPosition, race.sprintStatus, undefined, race.sprintPositionText);
    const country = race.countryCode === 'XX' ? 'US' : race.countryCode;

    return (
        <div className="relative flex h-[106px] items-center" aria-label={`${race.raceName}: ${position}`}>
            <CountryFlag country={country} size="lg" className="!h-[56px] !w-[84px] !rounded-md !border-white/35" />
            <div className="relative ml-5 flex h-[56px] min-w-0 items-center">
                {sprintPosition && (
                    <div className="season-card-bold absolute -top-[18px] left-0 flex items-center gap-[5px] whitespace-nowrap text-[19px] leading-none uppercase tracking-wide text-[#c4ccda]">
                        <span className="inline-flex items-center gap-[2px]">SPRINT<CardColon size={3} gap={2} /></span>
                        <span style={{ color: sprintColor }}>{sprintPosition}</span>
                    </div>
                )}
                <div
                    className={`season-card-bold text-[46px] leading-none ${sprintPosition ? 'translate-y-[3px]' : ''}`}
                    style={{ color: positionColor }}
                >
                    {position}
                </div>
            </div>
        </div>
    );
}

export interface SeasonCardArtworkProps {
    cardRef?: RefObject<HTMLDivElement | null>;
    mode: SeasonCardMode;
    season: string;
    driverName: string;
    teamId: string;
    teamName: string;
    teamColor: string;
    stats: DriverSeasonStats | null;
    races: CardRace[];
    portraitUrl: string | null;
    customLogoUrl?: string | null;
    logoInvertWhite?: boolean;
    portraitPositionX?: number;
    portraitPositionY?: number;
    portraitZoom?: number;
    portraitBrightness?: number;
    badgePrimaryOverride?: string | null;
    badgeSecondaryOverride?: string | null;
}

export function getSeasonCardHeight(raceCount: number): number {
    const rowsPerColumn = Math.ceil(raceCount / 2);
    return Math.max(1200, HEADER_HEIGHT + rowsPerColumn * ROW_HEIGHT + BOTTOM_PADDING);
}

export function SeasonCardArtwork({
    cardRef,
    mode,
    season,
    driverName,
    teamId,
    teamName,
    teamColor,
    stats,
    races,
    portraitUrl,
    customLogoUrl = null,
    logoInvertWhite,
    portraitPositionX = 50,
    portraitPositionY = 0,
    portraitZoom = 1,
    portraitBrightness = 100,
    badgePrimaryOverride = null,
    badgeSecondaryOverride = null,
}: SeasonCardArtworkProps) {
    const parts = driverName.trim().split(/\s+/).filter(Boolean);
    const givenName = parts.length > 1 ? parts.slice(0, -1).join(' ') : (parts[0] || driverName);
    const familyName = parts.length > 1 ? parts[parts.length - 1] : '';
    const rowsPerColumn = Math.ceil(races.length / 2);
    const cardHeight = Math.max(1200, HEADER_HEIGHT + rowsPerColumn * ROW_HEIGHT + BOTTOM_PADDING);
    const logo = customLogoUrl || TEAM_LOGOS[teamId];
    const logoNeedsWhite = logoInvertWhite !== undefined ? logoInvertWhite : WHITE_LOGOS.has(teamId);
    const leftRaces = races.slice(0, rowsPerColumn);
    const rightRaces = races.slice(rowsPerColumn);
    const points = stats ? Number(stats.points).toLocaleString() : '—';
    const validQualiPositions = races
        .map(r => r.position)
        .filter((pos): pos is number => typeof pos === 'number' && Number.isFinite(pos) && pos > 0);
    const polesCount = validQualiPositions.length > 0
        ? validQualiPositions.filter(pos => pos === 1).length
        : (stats?.poles ?? 0);
    const avgQuali = validQualiPositions.length > 0
        ? (validQualiPositions.reduce((sum, pos) => sum + pos, 0) / validQualiPositions.length).toFixed(1)
        : '—';
    const accent = teamColor || TEAM_ACCENTS[teamId] || TEAM_COLORS[teamId] || '#e10600';
    const seasonFontSize = fittedFontSize(season, 'Formula1-Black', 900, 86, 300, -0.025);
    const givenNameFontSize = fittedFontSize(givenName, 'Segoe Script', 400, 49, 300);
    const familyNameFontSize = fittedFontSize(familyName.toUpperCase(), 'Formula1-Black', 900, 46, 300, -0.025);

    const rawWdc = badgePrimaryOverride !== null ? badgePrimaryOverride.trim() : '';
    const wdcNumeric = rawWdc
        ? Number.parseInt(rawWdc, 10)
        : (stats?.position ? Number.parseInt(String(stats.position), 10) : Number.NaN);
    const wdcDisplay = rawWdc
        ? (/^\d+$/.test(rawWdc) ? ordinal(Number.parseInt(rawWdc, 10)) : rawWdc)
        : (stats?.position && Number.isFinite(wdcNumeric) && wdcNumeric > 0 ? ordinal(wdcNumeric) : '—');
    const ptsDisplay = badgeSecondaryOverride !== null && badgeSecondaryOverride !== ''
        ? badgeSecondaryOverride
        : points;
    const polesDisplay = badgePrimaryOverride !== null && badgePrimaryOverride !== ''
        ? badgePrimaryOverride
        : String(polesCount);
    const avgDisplay = badgeSecondaryOverride !== null && badgeSecondaryOverride !== ''
        ? badgeSecondaryOverride
        : avgQuali;
    const polesNumeric = Number.parseInt(polesDisplay, 10);
    const portraitCrossOrigin = portraitUrl?.startsWith('data:') ? undefined : 'anonymous';
    const logoCrossOrigin = logo?.startsWith('data:') ? undefined : 'anonymous';

    return (
        <div
            ref={cardRef}
            className="season-share-card relative isolate overflow-hidden text-white"
            style={{
                width: `${ART_WIDTH}px`,
                height: `${cardHeight}px`,
                background: `radial-gradient(ellipse at 82% 22%, ${accent}55 0%, transparent 37%), linear-gradient(115deg, #070b10 0%, #10131d 57%, #101827 100%)`,
                fontFamily: 'Formula1, Arial, sans-serif',
            }}
        >
            {portraitUrl && (
                <div
                    className="absolute right-0 top-0 h-full w-[58%] overflow-hidden"
                    style={{
                        maskImage: 'linear-gradient(90deg, transparent 0%, #000 18%, #000 100%)',
                        WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 18%, #000 100%)',
                    }}
                >
                    <img
                        src={portraitUrl}
                        alt=""
                        crossOrigin={portraitCrossOrigin}
                        className="h-full w-full object-cover"
                        style={{
                            objectPosition: `${portraitPositionX}% ${portraitPositionY}%`,
                            transform: portraitZoom !== 1 ? `scale(${portraitZoom})` : undefined,
                            transformOrigin: `${portraitPositionX}% ${portraitPositionY}%`,
                            filter: portraitBrightness !== 100 ? `brightness(${portraitBrightness}%)` : undefined,
                        }}
                    />
                </div>
            )}
            <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(90deg, #070b10 0%, rgba(7,11,16,.98) 30%, rgba(7,11,16,.90) 40%, rgba(7,11,16,.68) 52%, rgba(7,11,16,.36) 65%, rgba(7,11,16,.08) 86%, rgba(7,11,16,0) 100%)' }}
            />

            <div className="absolute left-[28px] top-[10px] z-10 w-[315px]">
                <div
                    className="season-card-black whitespace-nowrap leading-none tracking-tight"
                    style={{ fontSize: `${seasonFontSize}px` }}
                >
                    {season}
                </div>
                <div
                    className="mt-1 whitespace-nowrap font-['Segoe_Script',cursive] leading-[1.05]"
                    style={{ fontSize: `${givenNameFontSize}px` }}
                >
                    {givenName}
                </div>
                {familyName && (
                    <div
                        className="season-card-black whitespace-nowrap leading-none tracking-tight"
                        style={{ fontSize: `${familyNameFontSize}px` }}
                    >
                        {familyName.toUpperCase()}
                    </div>
                )}
            </div>

            <div className="absolute left-[350px] top-[18px] z-10 flex h-[165px] w-[250px] items-center justify-center">
                {logo ? (
                    <img
                        src={logo}
                        alt={`${teamName} logo`}
                        crossOrigin={logoCrossOrigin}
                        className="max-h-full max-w-full object-contain"
                        style={logoNeedsWhite ? { filter: 'brightness(0) invert(1)' } : undefined}
                    />
                ) : (
                    <div className="season-card-bold max-w-full text-center text-[28px] uppercase leading-tight" style={{ color: accent }}>
                        {teamName}
                    </div>
                )}
            </div>

            <div className="absolute left-[24px] top-[220px] z-10 flex flex-col">
                {leftRaces.map(race => <CardRaceRow key={race.round} race={race} />)}
            </div>
            <div className="absolute left-[354px] top-[220px] z-10 flex flex-col">
                {rightRaces.map(race => <CardRaceRow key={race.round} race={race} />)}
            </div>

            <div
                className="absolute bottom-[38px] right-[34px] z-20 flex h-[150px] w-[420px] flex-col items-center justify-center gap-1 rounded-[34px] border-[3px] border-white bg-black/80 px-3 py-2 text-white"
                style={{ boxShadow: '0 12px 34px rgba(0,0,0,0.24)' }}
            >
                {mode === 'qualifying' ? (
                    <>
                        <div className="season-card-bold flex items-center justify-center gap-2 whitespace-nowrap text-[48px] leading-none">
                            <span className="inline-flex items-center gap-[3px]">Poles<CardColon /></span>
                            <span style={{ color: polesNumeric > 0 ? '#ffd451' : '#f2f3f4' }}>
                                {polesDisplay}
                            </span>
                        </div>
                        <div className="season-card-bold flex items-center justify-center gap-2 whitespace-nowrap text-[48px] leading-none">
                            <span className="inline-flex items-center gap-[3px]">Avg<CardColon /></span>
                            <span>{avgDisplay}</span>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="season-card-bold flex items-center justify-center gap-2 whitespace-nowrap text-[48px] leading-none">
                            <span className="inline-flex items-center gap-[3px]">WDC<CardColon /></span>
                            <span style={{ color: resultColor(Number.isFinite(wdcNumeric) && wdcNumeric > 0 ? wdcNumeric : undefined) }}>
                                {wdcDisplay}
                            </span>
                        </div>
                        <div className="season-card-bold flex items-center justify-center gap-2 whitespace-nowrap text-[48px] leading-none">
                            <span className="inline-flex items-center gap-[3px]">Pts<CardColon /></span>
                            <span>{ptsDisplay}</span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
