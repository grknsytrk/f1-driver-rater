import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getRaces, getSeasonDrivers } from '../api/f1Api';
import { SEOHead } from '../components/SEOHead';
import { SeasonWrappedExperience } from '../components/wrapped/SeasonWrappedExperience';
import { useCommunityRatings, useRatingStorage } from '../hooks/useCommunityRatings';
import type { Race } from '../types';
import {
    buildSeasonWrapped,
    getSeasonWrappedAvailability,
    type WrappedDriverIdentity,
    type WrappedMode,
} from '../utils/seasonWrapped';
import { getQuickRatings, getSeasonRatings } from '../utils/storage';

export default function WrappedRoute() {
    const { season } = useParams<{ season: string }>();
    const navigate = useNavigate();
    const storageSnapshot = useRatingStorage();
    const [modeOverride, setModeOverride] = useState<{ season: string; mode: WrappedMode } | null>(null);
    const [driverIdentities, setDriverIdentities] = useState<Map<string, WrappedDriverIdentity>>(new Map());
    const [racesState, setRacesState] = useState<{ season: string; races: Race[] } | null>(null);

    const activeSeason = season ?? '';
    const communityRace = useCommunityRatings('race', activeSeason);
    const communityQuick = useCommunityRatings('quick', activeSeason);

    useEffect(() => {
        if (!activeSeason) return;
        let cancelled = false;
        void Promise.all([
            getSeasonDrivers(activeSeason).catch(() => []),
            getRaces(activeSeason).catch(() => []),
        ]).then(([drivers, races]) => {
            if (cancelled) return;
            const map = new Map<string, WrappedDriverIdentity>();
            for (const d of drivers) {
                map.set(d.driverId, {
                    driverName: `${d.givenName} ${d.familyName}`.trim(),
                    constructorId: d.constructorId,
                    constructorName: d.constructorName,
                });
            }
            setDriverIdentities(map);
            setRacesState({ season: activeSeason, races });
        });
        return () => {
            cancelled = true;
        };
    }, [activeSeason]);

    const seasonRaces = useMemo(
        () => (racesState?.season === activeSeason ? racesState.races : []),
        [racesState, activeSeason],
    );

    const availability = useMemo(() => {
        void storageSnapshot;
        if (!activeSeason) {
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
            personalRaces: getSeasonRatings(activeSeason),
            quickRatings: getQuickRatings(activeSeason),
            communityRaceRatings: communityRace.status === 'ready' ? communityRace.ratings : [],
        });
    }, [activeSeason, seasonRaces, storageSnapshot, communityRace.status, communityRace.ratings]);

    const selectedMode = modeOverride?.season === activeSeason ? modeOverride.mode : null;
    const rawMode: WrappedMode = selectedMode ?? (
        !availability.hasPersonalRatings && availability.hasAllCommunityRaces
            ? 'community'
            : 'personal'
    );
    const effectiveMode: WrappedMode = rawMode === 'community' && !availability.hasAllCommunityRaces
        ? 'personal'
        : rawMode;

    const wrappedData = useMemo(() => {
        void storageSnapshot;
        if (!activeSeason) {
            return buildSeasonWrapped({ season: '', personalRaces: null, quickRatings: [] });
        }
        return buildSeasonWrapped({
            season: activeSeason,
            personalRaces: getSeasonRatings(activeSeason),
            quickRatings: getQuickRatings(activeSeason) ?? [],
            communityRaceRatings: communityRace.status === 'ready' ? communityRace.ratings : [],
            communityQuickRatings: communityQuick.status === 'ready' ? communityQuick.ratings : [],
            mode: effectiveMode,
            driverIdentities,
        });
    }, [
        activeSeason,
        storageSnapshot,
        communityRace.status,
        communityRace.ratings,
        communityQuick.status,
        communityQuick.ratings,
        effectiveMode,
        driverIdentities,
    ]);

    const hasCommunityFallback = availability.hasAllCommunityRaces;

    if (!season) return null;

    return (
        <>
            <SEOHead
                title={`${season} F1 Season Wrapped – Your Personal Rating Story`}
                description={`Relive your ${season} Formula 1 driver ratings in an interactive Spotify-style Season Wrapped story.`}
                path={`/${season}/wrapped`}
                noindex
            />
            <SeasonWrappedExperience
                data={wrappedData}
                hasCommunityFallback={hasCommunityFallback}
                onChangeMode={(nextMode) => setModeOverride({ season: activeSeason, mode: nextMode })}
                onClose={() => navigate(`/${season}/results`)}
                onStartRating={() => navigate(`/${season}`)}
            />
        </>
    );
}
