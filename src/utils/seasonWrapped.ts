import { getTeamColor, type DriverRating, type SeasonRatings } from '../types';
import type { CommunityRating } from './communityRatings';
import { getDriverPortrait } from './driverPortraits';
import { validRatings } from './ratingData';
import { getCountryCode } from './storage';

export type WrappedMode = 'personal' | 'community';

export type WrappedPersonaId =
    | 'steward'
    | 'ruthless'
    | 'hype'
    | 'chaos'
    | 'contrarian'
    | 'purist';

export interface WrappedPersona {
    id: WrappedPersonaId;
    title: string;
    subtitle: string;
    description: string;
    accentColor: string;
    traits: string[];
}

export interface WrappedDriverStat {
    driverId: string;
    driverName: string;
    constructorId: string;
    constructorName: string;
    averageRating: number;
    totalRaces: number;
    bestScore: number;
    worstScore: number;
    tenCount: number;
    bestRaceName: string | null;
    portraitUrl: string | null;
    teamColor: string;
}

export interface WrappedTeamStat {
    constructorId: string;
    constructorName: string;
    averageRating: number;
    totalRatings: number;
    teamColor: string;
    topDriverName: string;
}

export interface WrappedRaceHighlight {
    round: string;
    raceName: string;
    shortName: string;
    averageRating: number;
    standOutDriverName: string;
    standOutScore: number;
    countryCode: string;
}

export interface WrappedHotTake {
    driverId: string;
    driverName: string;
    constructorId: string;
    constructorName: string;
    userAverage: number;
    communityAverage: number;
    delta: number;
    portraitUrl: string | null;
    teamColor: string;
}

export interface WrappedDistributionBin {
    score: number;
    count: number;
    pct: number;
}

export interface WrappedOverview {
    racesRated: number;
    totalRatingsCast: number;
    uniqueDriversRated: number;
    overallAverage: number;
    mostCommonScore: number;
    tenCount: number;
    lowCount: number;
    stdDev: number;
    distribution: WrappedDistributionBin[];
}

export interface WrappedRaceHighlights {
    bestRace: WrappedRaceHighlight | null;
    toughestRace: WrappedRaceHighlight | null;
    mostConsistent: (WrappedDriverStat & { stdDev: number }) | null;
    biggestRollercoaster: (WrappedDriverStat & { spread: number }) | null;
}

export interface WrappedTenClubEntry {
    driverId: string;
    driverName: string;
    constructorId: string;
    count: number;
    teamColor: string;
}

export interface WrappedCommunityClash {
    alignmentScore: number;
    totalMatchedDrivers: number;
    biggestStan: WrappedHotTake | null;
    harshestTake: WrappedHotTake | null;
}

export interface SeasonWrappedData {
    season: string;
    mode: WrappedMode;
    hasData: boolean;
    isQuickRateOnly: boolean;
    overview: WrappedOverview;
    persona: WrappedPersona;
    champion: WrappedDriverStat | null;
    podium: WrappedDriverStat[];
    top5: WrappedDriverStat[];
    favoriteTeam: WrappedTeamStat | null;
    raceHighlights: WrappedRaceHighlights;
    tenClub: WrappedTenClubEntry[];
    communityClash: WrappedCommunityClash | null;
}

export interface WrappedDriverIdentity {
    driverName: string;
    constructorId: string;
    constructorName: string;
}

export interface BuildSeasonWrappedParams {
    season: string;
    personalRaces: SeasonRatings | null;
    quickRatings: DriverRating[];
    communityRaceRatings?: CommunityRating[];
    communityQuickRatings?: CommunityRating[];
    mode?: WrappedMode;
    driverIdentities?: Map<string, WrappedDriverIdentity>;
}

function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

function calcMean(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function calcStdDev(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = calcMean(values);
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    return Math.sqrt(variance);
}

function formatShortRaceName(raceName: string): string {
    return raceName.replace(/\s+Grand Prix$/i, '').replace(/\s+GP$/i, '').trim() || raceName;
}

function humanizeDriverId(driverId: string): string {
    return driverId
        .split('_')
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function buildDistribution(scores: number[]): {
    distribution: WrappedDistributionBin[];
    mostCommonScore: number;
    tenCount: number;
    lowCount: number;
} {
    const counts = new Map<number, number>();
    for (let s = 1; s <= 10; s++) counts.set(s, 0);

    let tenCount = 0;
    let lowCount = 0;
    for (const raw of scores) {
        const rounded = Math.max(1, Math.min(10, Math.round(raw)));
        counts.set(rounded, (counts.get(rounded) ?? 0) + 1);
        if (rounded === 10) tenCount += 1;
        if (rounded <= 3) lowCount += 1;
    }

    const total = scores.length;
    let mostCommonScore = 7;
    let maxCount = -1;
    const distribution: WrappedDistributionBin[] = [];

    for (let s = 1; s <= 10; s++) {
        const count = counts.get(s) ?? 0;
        if (count > maxCount || (count === maxCount && s > mostCommonScore)) {
            maxCount = count;
            mostCommonScore = s;
        }
        distribution.push({
            score: s,
            count,
            pct: total > 0 ? Math.round((count / total) * 100) : 0,
        });
    }

    return { distribution, mostCommonScore, tenCount, lowCount };
}

function buildPersona(params: {
    overallAverage: number;
    stdDev: number;
    tenCount: number;
    lowCount: number;
    totalRatingsCast: number;
    communityClash: WrappedCommunityClash | null;
    mode: WrappedMode;
}): WrappedPersona {
    const { overallAverage, stdDev, tenCount, lowCount, totalRatingsCast, communityClash, mode } = params;
    const avgTrait = `AVG ${overallAverage.toFixed(2)}`;
    const tenTrait = tenCount === 1 ? '1 PERFECT 10' : `${tenCount} PERFECT 10s`;
    const consensusTrait = communityClash ? `${communityClash.alignmentScore}% CONSENSUS` : `σ ${stdDev.toFixed(2)} SPREAD`;

    if (mode === 'community') {
        return {
            id: 'steward',
            title: 'THE PADDOCK CONSENSUS',
            subtitle: 'COLLECTIVE GRID VERDICT',
            description: 'Every overtake, strategy gamble, and Sunday masterclass distilled into the community voice of the season.',
            accentColor: '#F2D13D',
            traits: [avgTrait, tenTrait, `${totalRatingsCast} ENTRIES`],
        };
    }

    if (communityClash && communityClash.alignmentScore < 65) {
        return {
            id: 'contrarian',
            title: 'THE PADDOCK CONTRARIAN',
            subtitle: 'UNBOTHERED BY CONSENSUS',
            description: 'You watch the race through your own telemetry. While the paddock zigged, your scores boldly zagged.',
            accentColor: '#A855F7',
            traits: [consensusTrait, avgTrait, tenTrait],
        };
    }

    if (stdDev >= 2.2 && tenCount > 0 && lowCount > 0) {
        return {
            id: 'chaos',
            title: 'THE CHAOS AGENT',
            subtitle: 'ALL-OR-NOTHING TELEMETRY',
            description: 'Masterclasses get instant 10s and off-days feel the wrath. Your ratings swing like a wet-weather lap.',
            accentColor: '#FF6B00',
            traits: [`σ ${stdDev.toFixed(2)} SPREAD`, tenTrait, `${lowCount} HARSH ≤3s`],
        };
    }

    if (overallAverage <= 5.9 || (totalRatingsCast > 0 && lowCount / totalRatingsCast >= 0.22)) {
        return {
            id: 'ruthless',
            title: 'THE RUTHLESS CRITIC',
            subtitle: 'NO FREE POINTS ON THIS GRID',
            description: 'Respect is earned on track, not handed out. A high score from you is a genuine badge of honor.',
            accentColor: '#E10600',
            traits: [avgTrait, `${lowCount} HARSH ≤3s`, consensusTrait],
        };
    }

    if (overallAverage >= 7.6 || (totalRatingsCast > 0 && tenCount / totalRatingsCast >= 0.18)) {
        return {
            id: 'hype',
            title: 'THE HYPE ENGINEER',
            subtitle: 'MAXIMUM ATTACK OPTIMISM',
            description: 'You celebrate bold overtakes, heroic drives, and Sunday brilliance with generous scores all season long.',
            accentColor: '#00FF88',
            traits: [avgTrait, tenTrait, consensusTrait],
        };
    }

    if (tenCount > 0 && totalRatingsCast > 0 && tenCount / totalRatingsCast <= 0.05) {
        return {
            id: 'purist',
            title: 'THE PURIST',
            subtitle: 'SURGICAL PRECISION',
            description: 'A 10/10 from you is rarer than a Monaco overtake. Measured, disciplined, and razor-sharp.',
            accentColor: '#00D2BE',
            traits: [avgTrait, tenTrait, consensusTrait],
        };
    }

    return {
        id: 'steward',
        title: 'THE STEWARD',
        subtitle: 'BALANCED RACE CONTROL',
        description: 'Cool-headed, fair, and consistent from lights out to the checkered flag. You call the grid as you see it.',
        accentColor: '#F2D13D',
        traits: [avgTrait, consensusTrait, tenTrait],
    };
}

const MIN_QUALIFIED_RACE_SHARE = 0.5;

function getMinQualifiedRaces(racesRated: number): number {
    if (racesRated <= 0) return 0;
    return Math.ceil(racesRated * MIN_QUALIFIED_RACE_SHARE);
}

export interface SeasonWrappedAvailability {
    hasPersonalRatings: boolean;
    hasAllCommunityRaces: boolean;
    communityRatedRaceCount: number;
    totalSeasonRaces: number;
    isAvailable: boolean;
}

function normalizeRound(round: string): string {
    const parsed = Number.parseInt(round, 10);
    return Number.isFinite(parsed) ? String(parsed) : round.trim();
}

export function getSeasonWrappedAvailability(params: {
    seasonRaces: Array<{ round: string }>;
    personalRaces: SeasonRatings | null;
    quickRatings: DriverRating[] | null | undefined;
    communityRaceRatings: CommunityRating[];
}): SeasonWrappedAvailability {
    const { seasonRaces, personalRaces, quickRatings, communityRaceRatings } = params;
    const hasPersonalRaceRatings = (personalRaces?.races ?? [])
        .some(race => race.completed && validRatings(race.ratings).length > 0);
    const hasPersonalRatings = hasPersonalRaceRatings || validRatings(quickRatings ?? []).length > 0;

    const calendarRounds = [...new Set(seasonRaces.map(r => normalizeRound(r.round)).filter(Boolean))];
    const communityRounds = new Set(
        communityRaceRatings
            .filter(r => r.round && r.voteCount > 0 && Number.isFinite(r.averageRating))
            .map(r => normalizeRound(r.round!)),
    );
    const communityRatedRaceCount = calendarRounds.filter(round => communityRounds.has(round)).length;
    const hasAllCommunityRaces = calendarRounds.length > 0
        && communityRatedRaceCount === calendarRounds.length;

    return {
        hasPersonalRatings,
        hasAllCommunityRaces,
        communityRatedRaceCount,
        totalSeasonRaces: calendarRounds.length,
        isAvailable: hasPersonalRatings || hasAllCommunityRaces,
    };
}

function aggregateCommunityByDriver(
    communityRaceRatings: CommunityRating[] | undefined,
    communityQuickRatings: CommunityRating[] | undefined,
): Map<string, { averageRating: number; races: number; votes: number }> {
    const map = new Map<string, { sum: number; races: number; votes: number }>();
    const raceRows = (communityRaceRatings ?? []).filter(r => r.voteCount > 0 && Number.isFinite(r.averageRating));

    if (raceRows.length > 0) {
        for (const row of raceRows) {
            const cur = map.get(row.driverId) ?? { sum: 0, races: 0, votes: 0 };
            cur.sum += row.averageRating;
            cur.races += 1;
            cur.votes += row.voteCount;
            map.set(row.driverId, cur);
        }
    } else {
        const quickRows = (communityQuickRatings ?? []).filter(r => r.voteCount > 0 && Number.isFinite(r.averageRating));
        for (const row of quickRows) {
            const cur = map.get(row.driverId) ?? { sum: 0, races: 0, votes: 0 };
            cur.sum += row.averageRating;
            cur.races += 1;
            cur.votes += row.voteCount;
            map.set(row.driverId, cur);
        }
    }

    const result = new Map<string, { averageRating: number; races: number; votes: number }>();
    for (const [driverId, stats] of map) {
        result.set(driverId, {
            averageRating: round2(stats.sum / stats.races),
            races: stats.races,
            votes: stats.votes,
        });
    }
    return result;
}

function emptyWrapped(season: string, mode: WrappedMode): SeasonWrappedData {
    return {
        season,
        mode,
        hasData: false,
        isQuickRateOnly: false,
        overview: {
            racesRated: 0,
            totalRatingsCast: 0,
            uniqueDriversRated: 0,
            overallAverage: 0,
            mostCommonScore: 0,
            tenCount: 0,
            lowCount: 0,
            stdDev: 0,
            distribution: Array.from({ length: 10 }, (_, idx) => ({ score: idx + 1, count: 0, pct: 0 })),
        },
        persona: buildPersona({
            overallAverage: 0,
            stdDev: 0,
            tenCount: 0,
            lowCount: 0,
            totalRatingsCast: 0,
            communityClash: null,
            mode,
        }),
        champion: null,
        podium: [],
        top5: [],
        favoriteTeam: null,
        raceHighlights: {
            bestRace: null,
            toughestRace: null,
            mostConsistent: null,
            biggestRollercoaster: null,
        },
        tenClub: [],
        communityClash: null,
    };
}

export function buildSeasonWrapped(params: BuildSeasonWrappedParams): SeasonWrappedData {
    const {
        season,
        personalRaces,
        quickRatings,
        communityRaceRatings = [],
        communityQuickRatings = [],
        mode = 'personal',
        driverIdentities,
    } = params;

    if (mode === 'community') {
        const communityByDriver = aggregateCommunityByDriver(communityRaceRatings, communityQuickRatings);
        if (communityByDriver.size === 0) {
            return emptyWrapped(season, 'community');
        }

        const raceRows = communityRaceRatings.filter(r => r.voteCount > 0 && Number.isFinite(r.averageRating));
        const uniqueRounds = new Set(raceRows.map(r => r.round).filter(Boolean));
        const allScores = raceRows.length > 0
            ? raceRows.map(r => r.averageRating)
            : Array.from(communityByDriver.values()).map(v => v.averageRating);

        const totalVotes = Array.from(communityByDriver.values()).reduce((sum, v) => sum + v.votes, 0);
        const overallAverage = round2(calcMean(allScores));
        const stdDev = round2(calcStdDev(allScores));
        const { distribution, mostCommonScore, tenCount, lowCount } = buildDistribution(allScores);

        const driverStats: WrappedDriverStat[] = [];
        for (const [driverId, stats] of communityByDriver.entries()) {
            const identity = driverIdentities?.get(driverId);
            const constructorId = identity?.constructorId ?? 'unknown';
            const constructorName = identity?.constructorName ?? 'F1 Grid';
            const driverName = identity?.driverName ?? humanizeDriverId(driverId);
            const driverRaceRows = raceRows.filter(r => r.driverId === driverId);
            const scores = driverRaceRows.length > 0
                ? driverRaceRows.map(r => r.averageRating)
                : [stats.averageRating];

            driverStats.push({
                driverId,
                driverName,
                constructorId,
                constructorName,
                averageRating: stats.averageRating,
                totalRaces: stats.races,
                bestScore: round2(Math.max(...scores)),
                worstScore: round2(Math.min(...scores)),
                tenCount: scores.filter(s => Math.round(s) === 10).length,
                bestRaceName: null,
                portraitUrl: getDriverPortrait(season, driverId, constructorId),
                teamColor: getTeamColor(constructorId),
            });
        }

        const racesRated = uniqueRounds.size;
        const minQualifiedRaces = getMinQualifiedRaces(racesRated);
        const qualifiedDrivers = driverStats.filter(d => d.totalRaces >= minQualifiedRaces);
        const rankingPool = qualifiedDrivers.length > 0 ? qualifiedDrivers : driverStats;

        const sorted = [...rankingPool].sort((a, b) =>
            b.averageRating - a.averageRating || b.totalRaces - a.totalRaces,
        );

        const teamMap = new Map<string, { name: string; sum: number; count: number; topDriver: string; topAvg: number }>();
        for (const d of sorted) {
            if (d.constructorId === 'unknown') continue;
            const cur = teamMap.get(d.constructorId) ?? {
                name: d.constructorName,
                sum: 0,
                count: 0,
                topDriver: d.driverName,
                topAvg: d.averageRating,
            };
            cur.sum += d.averageRating * d.totalRaces;
            cur.count += d.totalRaces;
            if (d.averageRating > cur.topAvg) {
                cur.topDriver = d.driverName;
                cur.topAvg = d.averageRating;
            }
            teamMap.set(d.constructorId, cur);
        }

        const favoriteTeamEntry = Array.from(teamMap.entries())
            .map(([constructorId, t]) => ({
                constructorId,
                constructorName: t.name,
                averageRating: round2(t.sum / t.count),
                totalRatings: t.count,
                teamColor: getTeamColor(constructorId),
                topDriverName: t.topDriver,
            }))
            .sort((a, b) => b.averageRating - a.averageRating)[0] ?? null;

        return {
            season,
            mode: 'community',
            hasData: true,
            isQuickRateOnly: raceRows.length === 0,
            overview: {
                racesRated,
                totalRatingsCast: totalVotes,
                uniqueDriversRated: driverStats.length,
                overallAverage,
                mostCommonScore,
                tenCount,
                lowCount,
                stdDev,
                distribution,
            },
            persona: buildPersona({
                overallAverage,
                stdDev,
                tenCount,
                lowCount,
                totalRatingsCast: totalVotes,
                communityClash: null,
                mode: 'community',
            }),
            champion: sorted[0] ?? null,
            podium: sorted.slice(0, 3),
            top5: sorted.slice(0, 5),
            favoriteTeam: favoriteTeamEntry,
            raceHighlights: {
                bestRace: null,
                toughestRace: null,
                mostConsistent: null,
                biggestRollercoaster: null,
            },
            tenClub: [],
            communityClash: null,
        };
    }

    // Personal mode
    const completedRaces = (personalRaces?.races ?? [])
        .map(race => ({ ...race, ratings: validRatings(race.ratings) }))
        .filter(race => race.completed && race.ratings.length > 0)
        .sort((a, b) => Number.parseInt(a.round, 10) - Number.parseInt(b.round, 10));

    const validQuick = validRatings(quickRatings);
    const isQuickRateOnly = completedRaces.length === 0 && validQuick.length > 0;

    if (completedRaces.length === 0 && validQuick.length === 0) {
        return emptyWrapped(season, 'personal');
    }

    interface DriverAccumulator {
        driverId: string;
        driverName: string;
        constructorId: string;
        constructorName: string;
        scores: number[];
        bestScore: number;
        worstScore: number;
        bestRaceName: string | null;
        tenCount: number;
    }

    const driverMap = new Map<string, DriverAccumulator>();
    const teamMap = new Map<string, { name: string; scores: number[]; driverTotals: Map<string, { name: string; sum: number; count: number }> }>();
    const allScores: number[] = [];
    const raceHighlightsList: WrappedRaceHighlight[] = [];

    if (!isQuickRateOnly) {
        for (const race of completedRaces) {
            const raceScores: number[] = [];
            let bestInRace: DriverRating | null = null;
            let worstInRace: DriverRating | null = null;

            for (const entry of race.ratings) {
                allScores.push(entry.rating);
                raceScores.push(entry.rating);

                if (!bestInRace || entry.rating > bestInRace.rating) bestInRace = entry;
                if (!worstInRace || entry.rating < worstInRace.rating) worstInRace = entry;

                const existing = driverMap.get(entry.driverId);
                if (!existing) {
                    driverMap.set(entry.driverId, {
                        driverId: entry.driverId,
                        driverName: entry.driverName,
                        constructorId: entry.constructorId,
                        constructorName: entry.constructorName,
                        scores: [entry.rating],
                        bestScore: entry.rating,
                        worstScore: entry.rating,
                        bestRaceName: race.raceName,
                        tenCount: entry.rating === 10 ? 1 : 0,
                    });
                } else {
                    existing.driverName = entry.driverName;
                    existing.constructorId = entry.constructorId;
                    existing.constructorName = entry.constructorName;
                    existing.scores.push(entry.rating);
                    if (entry.rating > existing.bestScore) {
                        existing.bestScore = entry.rating;
                        existing.bestRaceName = race.raceName;
                    }
                    if (entry.rating < existing.worstScore) {
                        existing.worstScore = entry.rating;
                    }
                    if (entry.rating === 10) existing.tenCount += 1;
                }

                const team = teamMap.get(entry.constructorId) ?? {
                    name: entry.constructorName,
                    scores: [] as number[],
                    driverTotals: new Map<string, { name: string; sum: number; count: number }>(),
                };
                team.name = entry.constructorName;
                team.scores.push(entry.rating);
                const dt = team.driverTotals.get(entry.driverId) ?? { name: entry.driverName, sum: 0, count: 0 };
                dt.name = entry.driverName;
                dt.sum += entry.rating;
                dt.count += 1;
                team.driverTotals.set(entry.driverId, dt);
                teamMap.set(entry.constructorId, team);
            }

            if (raceScores.length > 0 && bestInRace) {
                raceHighlightsList.push({
                    round: race.round,
                    raceName: race.raceName,
                    shortName: formatShortRaceName(race.raceName),
                    averageRating: round2(calcMean(raceScores)),
                    standOutDriverName: bestInRace.driverName,
                    standOutScore: bestInRace.rating,
                    countryCode: getCountryCode(race.raceName),
                });
            }
        }
    } else {
        for (const entry of validQuick) {
            allScores.push(entry.rating);
            driverMap.set(entry.driverId, {
                driverId: entry.driverId,
                driverName: entry.driverName,
                constructorId: entry.constructorId,
                constructorName: entry.constructorName,
                scores: [entry.rating],
                bestScore: entry.rating,
                worstScore: entry.rating,
                bestRaceName: null,
                tenCount: entry.rating === 10 ? 1 : 0,
            });

            const team = teamMap.get(entry.constructorId) ?? {
                name: entry.constructorName,
                scores: [] as number[],
                driverTotals: new Map<string, { name: string; sum: number; count: number }>(),
            };
            team.name = entry.constructorName;
            team.scores.push(entry.rating);
            team.driverTotals.set(entry.driverId, { name: entry.driverName, sum: entry.rating, count: 1 });
            teamMap.set(entry.constructorId, team);
        }
    }

    const driverStats: WrappedDriverStat[] = Array.from(driverMap.values()).map(d => ({
        driverId: d.driverId,
        driverName: d.driverName,
        constructorId: d.constructorId,
        constructorName: d.constructorName,
        averageRating: round2(calcMean(d.scores)),
        totalRaces: d.scores.length,
        bestScore: d.bestScore,
        worstScore: d.worstScore,
        tenCount: d.tenCount,
        bestRaceName: d.bestRaceName ? formatShortRaceName(d.bestRaceName) : null,
        portraitUrl: getDriverPortrait(season, d.driverId, d.constructorId),
        teamColor: getTeamColor(d.constructorId),
    }));

    const racesRated = completedRaces.length;
    const minQualifiedRaces = getMinQualifiedRaces(racesRated);
    const qualifiedDrivers = driverStats.filter(d => d.totalRaces >= minQualifiedRaces);
    const rankingPool = qualifiedDrivers.length > 0 ? qualifiedDrivers : driverStats;

    const sortedDrivers = [...rankingPool].sort(
        (a, b) => b.averageRating - a.averageRating || b.totalRaces - a.totalRaces || b.tenCount - a.tenCount,
    );

    // Favorite team
    const minTeamRatings = racesRated >= 4 ? Math.min(4, racesRated) : 1;
    const teamCandidates = Array.from(teamMap.entries()).map(([constructorId, t]) => {
        let topDriverName = '';
        let topDriverAvg = -1;
        for (const dt of t.driverTotals.values()) {
            const avg = dt.sum / dt.count;
            if (avg > topDriverAvg) {
                topDriverAvg = avg;
                topDriverName = dt.name;
            }
        }
        return {
            constructorId,
            constructorName: t.name,
            averageRating: round2(calcMean(t.scores)),
            totalRatings: t.scores.length,
            teamColor: getTeamColor(constructorId),
            topDriverName,
        };
    });
    const qualifiedTeams = teamCandidates.filter(t => t.totalRatings >= minTeamRatings);
    const favoriteTeam = [...(qualifiedTeams.length > 0 ? qualifiedTeams : teamCandidates)]
        .sort((a, b) => b.averageRating - a.averageRating || b.totalRatings - a.totalRatings)[0] ?? null;

    // Race highlights
    let bestRace: WrappedRaceHighlight | null = null;
    let toughestRace: WrappedRaceHighlight | null = null;
    if (raceHighlightsList.length >= 2) {
        const byAvg = [...raceHighlightsList].sort((a, b) => b.averageRating - a.averageRating);
        bestRace = byAvg[0];
        toughestRace = byAvg[byAvg.length - 1];
        if (toughestRace.round === bestRace.round) {
            toughestRace = null;
        }
    } else if (raceHighlightsList.length === 1) {
        bestRace = raceHighlightsList[0];
    }

    // Most consistent & biggest rollercoaster (>= 3 races)
    const multiRaceDrivers = Array.from(driverMap.values())
        .filter(d => d.scores.length >= 3)
        .map(d => {
            const stat = driverStats.find(s => s.driverId === d.driverId)!;
            return {
                ...stat,
                stdDev: round2(calcStdDev(d.scores)),
                spread: d.bestScore - d.worstScore,
            };
        });

    const mostConsistent = multiRaceDrivers.length > 0
        ? [...multiRaceDrivers].sort((a, b) => a.stdDev - b.stdDev || b.averageRating - a.averageRating)[0]
        : null;

    const biggestRollercoaster = multiRaceDrivers.length > 1
        ? [...multiRaceDrivers]
            .filter(d => d.driverId !== mostConsistent?.driverId)
            .sort((a, b) => b.spread - a.spread || b.stdDev - a.stdDev)[0] ?? null
        : null;

    // 10/10 Club
    const tenClub: WrappedTenClubEntry[] = driverStats
        .filter(d => d.tenCount > 0)
        .sort((a, b) => b.tenCount - a.tenCount || b.averageRating - a.averageRating)
        .slice(0, 4)
        .map(d => ({
            driverId: d.driverId,
            driverName: d.driverName,
            constructorId: d.constructorId,
            count: d.tenCount,
            teamColor: d.teamColor,
        }));

    // Community clash / Hot Takes
    const communityByDriver = aggregateCommunityByDriver(communityRaceRatings, communityQuickRatings);
    let communityClash: WrappedCommunityClash | null = null;
    if (communityByDriver.size > 0) {
        const comparisons: WrappedHotTake[] = [];
        for (const driver of sortedDrivers) {
            const community = communityByDriver.get(driver.driverId);
            if (!community) continue;
            comparisons.push({
                driverId: driver.driverId,
                driverName: driver.driverName,
                constructorId: driver.constructorId,
                constructorName: driver.constructorName,
                userAverage: driver.averageRating,
                communityAverage: community.averageRating,
                delta: round2(driver.averageRating - community.averageRating),
                portraitUrl: driver.portraitUrl,
                teamColor: driver.teamColor,
            });
        }

        if (comparisons.length >= 3) {
            const meanAbsDiff = calcMean(comparisons.map(c => Math.abs(c.delta)));
            const alignmentScore = Math.max(0, Math.min(100, Math.round(100 - meanAbsDiff * 25)));
            const positive = comparisons.filter(c => c.delta >= 0.15).sort((a, b) => b.delta - a.delta);
            const negative = comparisons.filter(c => c.delta <= -0.15).sort((a, b) => a.delta - b.delta);

            communityClash = {
                alignmentScore,
                totalMatchedDrivers: comparisons.length,
                biggestStan: positive[0] ?? null,
                harshestTake: negative[0] ?? null,
            };
        }
    }

    const overallAverage = round2(calcMean(allScores));
    const stdDev = round2(calcStdDev(allScores));
    const { distribution, mostCommonScore, tenCount, lowCount } = buildDistribution(allScores);

    const persona = buildPersona({
        overallAverage,
        stdDev,
        tenCount,
        lowCount,
        totalRatingsCast: allScores.length,
        communityClash,
        mode: 'personal',
    });

    return {
        season,
        mode: 'personal',
        hasData: true,
        isQuickRateOnly,
        overview: {
            racesRated,
            totalRatingsCast: allScores.length,
            uniqueDriversRated: driverStats.length,
            overallAverage,
            mostCommonScore,
            tenCount,
            lowCount,
            stdDev,
            distribution,
        },
        persona,
        champion: sortedDrivers[0] ?? null,
        podium: sortedDrivers.slice(0, 3),
        top5: sortedDrivers.slice(0, 5),
        favoriteTeam,
        raceHighlights: {
            bestRace,
            toughestRace,
            mostConsistent,
            biggestRollercoaster,
        },
        tenClub,
        communityClash,
    };
}
