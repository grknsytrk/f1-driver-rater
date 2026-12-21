import { useEffect, useMemo, useState } from 'react';
import { getRaces } from '../api/f1Api';
import type { Race } from '../types';
import {
    getSeasonWrappedAvailability,
    type SeasonWrappedAvailability,
} from '../utils/seasonWrapped';
import { getQuickRatings, getSeasonRatings } from '../utils/storage';
import { useCommunityRatings, useRatingStorage } from './useCommunityRatings';

export function useSeasonWrappedAvailability(
    season: string,
    providedRaces?: Race[],
): SeasonWrappedAvailability {
    const storageSnapshot = useRatingStorage();
    const communityRace = useCommunityRatings('race', season);
    const [fetchedState, setFetchedState] = useState<{ season: string; races: Race[] } | null>(null);

    const hasProvidedRaces = providedRaces !== undefined;

    useEffect(() => {
        if (!season || hasProvidedRaces) return;
        let cancelled = false;
        void getRaces(season)
            .then(races => {
                if (!cancelled) setFetchedState({ season, races });
            })
            .catch(() => {
                if (!cancelled) setFetchedState({ season, races: [] });
            });
        return () => {
            cancelled = true;
        };
    }, [season, hasProvidedRaces]);

    const seasonRaces = useMemo(
        () => (hasProvidedRaces
            ? providedRaces
            : (fetchedState?.season === season ? fetchedState.races : [])),
        [hasProvidedRaces, providedRaces, fetchedState, season],
    );

    return useMemo(() => {
        void storageSnapshot;
        if (!season) {
            return {
                hasPersonalRatings: false,
                hasAllCommunityRaces: false,
                communityRatedRaceCount: 0,
                totalSeasonRaces: 0,
                isAvailable: false,
            };
        }
        return getSeasonWrappedAvailability({
            seasonRaces,
            personalRaces: getSeasonRatings(season),
            quickRatings: getQuickRatings(season),
            communityRaceRatings: communityRace.status === 'ready' ? communityRace.ratings : [],
        });
    }, [season, seasonRaces, storageSnapshot, communityRace.status, communityRace.ratings]);
}
