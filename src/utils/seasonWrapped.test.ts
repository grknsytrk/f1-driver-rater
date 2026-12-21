import { describe, expect, it } from 'vitest';
import type { DriverRating, SeasonRatings } from '../types';
import type { CommunityRating } from './communityRatings';
import { buildSeasonWrapped, getSeasonWrappedAvailability } from './seasonWrapped';

function makeRace(round: string, raceName: string, ratings: Array<[string, string, string, string, number]>) {
    return {
        round,
        raceName,
        date: `2026-0${round}-01`,
        completed: true,
        ratings: ratings.map(([driverId, driverName, constructorId, constructorName, rating]) => ({
            driverId,
            driverName,
            constructorId,
            constructorName,
            rating,
        })),
    };
}

describe('buildSeasonWrapped', () => {
    it('returns empty state when no personal ratings exist', () => {
        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces: null,
            quickRatings: [],
        });

        expect(result.hasData).toBe(false);
        expect(result.champion).toBeNull();
        expect(result.podium).toEqual([]);
        expect(result.overview.totalRatingsCast).toBe(0);
    });

    it('computes full race-by-race overview, champion, podium, favorite team, highlights, and 10 club', () => {
        const personalRaces: SeasonRatings = {
            season: '2026',
            races: [
                makeRace('1', 'Australian Grand Prix', [
                    ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 10],
                    ['norris', 'Lando Norris', 'mclaren', 'McLaren', 8],
                    ['max_verstappen', 'Max Verstappen', 'red_bull', 'Red Bull', 9],
                    ['hamilton', 'Lewis Hamilton', 'ferrari', 'Ferrari', 8],
                ]),
                makeRace('2', 'Chinese Grand Prix', [
                    ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 9],
                    ['norris', 'Lando Norris', 'mclaren', 'McLaren', 8],
                    ['max_verstappen', 'Max Verstappen', 'red_bull', 'Red Bull', 4],
                    ['hamilton', 'Lewis Hamilton', 'ferrari', 'Ferrari', 8],
                ]),
                makeRace('3', 'Japanese Grand Prix', [
                    ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 10],
                    ['norris', 'Lando Norris', 'mclaren', 'McLaren', 8],
                    ['max_verstappen', 'Max Verstappen', 'red_bull', 'Red Bull', 10],
                    ['hamilton', 'Lewis Hamilton', 'ferrari', 'Ferrari', 9],
                ]),
            ],
        };

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces,
            quickRatings: [],
        });

        expect(result.hasData).toBe(true);
        expect(result.isQuickRateOnly).toBe(false);
        expect(result.overview.racesRated).toBe(3);
        expect(result.overview.totalRatingsCast).toBe(12);
        expect(result.overview.tenCount).toBe(3);
        expect(result.champion?.driverId).toBe('leclerc');
        expect(result.champion?.averageRating).toBe(9.67);
        expect(result.podium.map(d => d.driverId)).toEqual(['leclerc', 'hamilton', 'norris']);
        expect(result.favoriteTeam?.constructorId).toBe('ferrari');
        expect(result.raceHighlights.bestRace?.shortName).toBe('Japanese');
        expect(result.raceHighlights.toughestRace?.shortName).toBe('Chinese');
        expect(result.raceHighlights.mostConsistent?.driverId).toBe('norris');
        expect(result.raceHighlights.biggestRollercoaster?.driverId).toBe('max_verstappen');
        expect(result.tenClub[0]).toMatchObject({ driverId: 'leclerc', count: 2 });
    });

    it('falls back to quick ratings when no race-by-race ratings exist', () => {
        const quickRatings: DriverRating[] = [
            { driverId: 'piastri', driverName: 'Oscar Piastri', constructorId: 'mclaren', constructorName: 'McLaren', rating: 9 },
            { driverId: 'russell', driverName: 'George Russell', constructorId: 'mercedes', constructorName: 'Mercedes', rating: 8 },
            { driverId: 'alonso', driverName: 'Fernando Alonso', constructorId: 'aston_martin', constructorName: 'Aston Martin', rating: 7 },
        ];

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces: null,
            quickRatings,
        });

        expect(result.hasData).toBe(true);
        expect(result.isQuickRateOnly).toBe(true);
        expect(result.overview.racesRated).toBe(0);
        expect(result.overview.totalRatingsCast).toBe(3);
        expect(result.champion?.driverId).toBe('piastri');
        expect(result.podium).toHaveLength(3);
    });

    it('computes community clash alignment, biggest stan, harshest take, and contrarian persona', () => {
        const personalRaces: SeasonRatings = {
            season: '2026',
            races: [
                makeRace('1', 'Bahrain Grand Prix', [
                    ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 10],
                    ['max_verstappen', 'Max Verstappen', 'red_bull', 'Red Bull', 4],
                    ['norris', 'Lando Norris', 'mclaren', 'McLaren', 7],
                ]),
            ],
        };

        const communityRaceRatings: CommunityRating[] = [
            { driverId: 'leclerc', round: '1', averageRating: 7.5, voteCount: 25 },
            { driverId: 'max_verstappen', round: '1', averageRating: 8.5, voteCount: 30 },
            { driverId: 'norris', round: '1', averageRating: 7.2, voteCount: 20 },
        ];

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces,
            quickRatings: [],
            communityRaceRatings,
        });

        expect(result.communityClash).not.toBeNull();
        expect(result.communityClash?.biggestStan?.driverId).toBe('leclerc');
        expect(result.communityClash?.biggestStan?.delta).toBe(2.5);
        expect(result.communityClash?.harshestTake?.driverId).toBe('max_verstappen');
        expect(result.communityClash?.harshestTake?.delta).toBe(-4.5);
        expect(result.communityClash?.alignmentScore).toBeLessThan(65);
        expect(result.persona.id).toBe('contrarian');
    });

    it('classifies ruthless critic persona when scores are consistently low', () => {
        const personalRaces: SeasonRatings = {
            season: '2026',
            races: [
                makeRace('1', 'Monaco Grand Prix', [
                    ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 5],
                    ['norris', 'Lando Norris', 'mclaren', 'McLaren', 4],
                    ['hamilton', 'Lewis Hamilton', 'ferrari', 'Ferrari', 3],
                ]),
            ],
        };

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces,
            quickRatings: [],
        });

        expect(result.persona.id).toBe('ruthless');
    });

    it('builds community mode wrapped from community ratings and driver identities', () => {
        const communityRaceRatings: CommunityRating[] = [
            { driverId: 'norris', round: '1', averageRating: 8.9, voteCount: 40 },
            { driverId: 'leclerc', round: '1', averageRating: 8.4, voteCount: 35 },
            { driverId: 'piastri', round: '1', averageRating: 8.1, voteCount: 30 },
        ];
        const identities = new Map([
            ['norris', { driverName: 'Lando Norris', constructorId: 'mclaren', constructorName: 'McLaren' }],
            ['leclerc', { driverName: 'Charles Leclerc', constructorId: 'ferrari', constructorName: 'Ferrari' }],
            ['piastri', { driverName: 'Oscar Piastri', constructorId: 'mclaren', constructorName: 'McLaren' }],
        ]);

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces: null,
            quickRatings: [],
            communityRaceRatings,
            mode: 'community',
            driverIdentities: identities,
        });

        expect(result.hasData).toBe(true);
        expect(result.mode).toBe('community');
        expect(result.champion?.driverId).toBe('norris');
        expect(result.champion?.driverName).toBe('Lando Norris');
        expect(result.favoriteTeam?.constructorId).toBe('mclaren');
    });

    it('excludes low-race reserve drivers below the 50% threshold in community mode rankings', () => {
        const communityRaceRatings: CommunityRating[] = [];
        for (let round = 1; round <= 23; round += 1) {
            const r = String(round);
            communityRaceRatings.push(
                { driverId: 'antonelli', round: r, averageRating: 8.46, voteCount: 10 },
                { driverId: 'max_verstappen', round: r, averageRating: 8.36, voteCount: 10 },
                { driverId: 'hamilton', round: r, averageRating: 7.83, voteCount: 10 },
                { driverId: 'norris', round: r, averageRating: 7.62, voteCount: 10 },
                { driverId: 'leclerc', round: r, averageRating: 7.50, voteCount: 10 },
            );
        }
        // Part-time / reserve driver below 50% of 23 rounds (needs >= 12)
        for (let round = 1; round <= 5; round += 1) {
            communityRaceRatings.push({ driverId: 'hirakawa', round: String(round), averageRating: 7.67, voteCount: 5 });
        }

        const identities = new Map([
            ['antonelli', { driverName: 'Andrea Kimi Antonelli', constructorId: 'mercedes', constructorName: 'Mercedes' }],
            ['max_verstappen', { driverName: 'Max Verstappen', constructorId: 'red_bull', constructorName: 'Red Bull' }],
            ['hamilton', { driverName: 'Lewis Hamilton', constructorId: 'ferrari', constructorName: 'Ferrari' }],
            ['norris', { driverName: 'Lando Norris', constructorId: 'mclaren', constructorName: 'McLaren' }],
            ['leclerc', { driverName: 'Charles Leclerc', constructorId: 'ferrari', constructorName: 'Ferrari' }],
            ['hirakawa', { driverName: 'Ryo Hirakawa', constructorId: 'haas', constructorName: 'Haas' }],
        ]);

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces: null,
            quickRatings: [],
            communityRaceRatings,
            mode: 'community',
            driverIdentities: identities,
        });

        expect(result.top5.map(d => d.driverId)).toEqual([
            'antonelli',
            'max_verstappen',
            'hamilton',
            'norris',
            'leclerc',
        ]);
        expect(result.champion?.driverId).toBe('antonelli');
        expect(result.overview.uniqueDriversRated).toBe(6);
    });

    it('excludes drivers below the 50% threshold in personal mode rankings', () => {
        const races = [];
        for (let round = 1; round <= 10; round += 1) {
            const ratings: Array<[string, string, string, string, number]> = [
                ['leclerc', 'Charles Leclerc', 'ferrari', 'Ferrari', 8],
                ['norris', 'Lando Norris', 'mclaren', 'McLaren', 7],
            ];
            if (round <= 4) {
                ratings.push(['hirakawa', 'Ryo Hirakawa', 'haas', 'Haas', 10]);
            }
            races.push(makeRace(String(round), `Round ${round} Grand Prix`, ratings));
        }

        const result = buildSeasonWrapped({
            season: '2026',
            personalRaces: { season: '2026', races },
            quickRatings: [],
        });

        expect(result.champion?.driverId).toBe('leclerc');
        expect(result.top5.map(d => d.driverId)).toEqual(['leclerc', 'norris']);
    });
});

describe('getSeasonWrappedAvailability', () => {
    const seasonRaces = [{ round: '1' }, { round: '2' }, { round: '3' }];

    it('hides wrapped when neither personal nor all community races are rated', () => {
        const availability = getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: null,
            quickRatings: [],
            communityRaceRatings: [
                { driverId: 'leclerc', round: '1', averageRating: 8, voteCount: 10 },
                { driverId: 'leclerc', round: '2', averageRating: 7, voteCount: 8 },
            ],
        });

        expect(availability.hasPersonalRatings).toBe(false);
        expect(availability.hasAllCommunityRaces).toBe(false);
        expect(availability.communityRatedRaceCount).toBe(2);
        expect(availability.totalSeasonRaces).toBe(3);
        expect(availability.isAvailable).toBe(false);
    });

    it('shows wrapped when community has rated all races in the season', () => {
        const availability = getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: null,
            quickRatings: [],
            communityRaceRatings: [
                { driverId: 'leclerc', round: '1', averageRating: 8, voteCount: 10 },
                { driverId: 'leclerc', round: '2', averageRating: 7, voteCount: 8 },
                { driverId: 'leclerc', round: '3', averageRating: 9, voteCount: 12 },
            ],
        });

        expect(availability.hasPersonalRatings).toBe(false);
        expect(availability.hasAllCommunityRaces).toBe(true);
        expect(availability.isAvailable).toBe(true);
    });

    it('ignores zero-vote community rows when checking full coverage', () => {
        const availability = getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: null,
            quickRatings: [],
            communityRaceRatings: [
                { driverId: 'leclerc', round: '1', averageRating: 8, voteCount: 10 },
                { driverId: 'leclerc', round: '2', averageRating: 7, voteCount: 8 },
                { driverId: 'leclerc', round: '3', averageRating: 9, voteCount: 0 },
            ],
        });

        expect(availability.hasAllCommunityRaces).toBe(false);
        expect(availability.isAvailable).toBe(false);
    });

    it('shows wrapped when user has personal race ratings even if community is incomplete', () => {
        const availability = getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: {
                season: '2024',
                races: [
                    makeRace('1', 'Bahrain Grand Prix', [
                        ['max_verstappen', 'Max Verstappen', 'red_bull', 'Red Bull', 9],
                    ]),
                ],
            },
            quickRatings: [],
            communityRaceRatings: [],
        });

        expect(availability.hasPersonalRatings).toBe(true);
        expect(availability.hasAllCommunityRaces).toBe(false);
        expect(availability.isAvailable).toBe(true);
    });

    it('shows wrapped when user has personal quick ratings even if community is incomplete', () => {
        const availability = getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: null,
            quickRatings: [
                {
                    driverId: 'leclerc',
                    driverName: 'Charles Leclerc',
                    constructorId: 'ferrari',
                    constructorName: 'Ferrari',
                    rating: 9,
                },
            ],
            communityRaceRatings: [],
        });

        expect(availability.hasPersonalRatings).toBe(true);
        expect(availability.hasAllCommunityRaces).toBe(false);
        expect(availability.isAvailable).toBe(true);
    });
});
