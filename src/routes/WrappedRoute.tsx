import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSeasonDrivers } from '../api/f1Api';
import { SEOHead } from '../components/SEOHead';
import { SeasonWrappedExperience } from '../components/wrapped/SeasonWrappedExperience';
import { useCommunityRatings, useRatingStorage } from '../hooks/useCommunityRatings';
import {
    buildSeasonWrapped,
    type WrappedDriverIdentity,
    type WrappedMode,
} from '../utils/seasonWrapped';
import { getQuickRatings, getSeasonRatings } from '../utils/storage';

export default function WrappedRoute() {
    const { season } = useParams<{ season: string }>();
    const navigate = useNavigate();
    const storageSnapshot = useRatingStorage();
    const [mode, setMode] = useState<WrappedMode>('personal');
    const [driverIdentities, setDriverIdentities] = useState<Map<string, WrappedDriverIdentity>>(new Map());

    const activeSeason = season ?? '';
    const communityRace = useCommunityRatings('race', activeSeason);
    const communityQuick = useCommunityRatings('quick', activeSeason);

    useEffect(() => {
        if (!activeSeason) return;
        let cancelled = false;
        void getSeasonDrivers(activeSeason).then((drivers) => {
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
        }).catch(() => {
            // Non-critical fallback
        });
        return () => {
            cancelled = true;
        };
    }, [activeSeason]);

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
            mode,
            driverIdentities,
        });
    }, [
        activeSeason,
        storageSnapshot,
        communityRace.status,
        communityRace.ratings,
        communityQuick.status,
        communityQuick.ratings,
        mode,
        driverIdentities,
    ]);

    const hasCommunityFallback = (communityRace.status === 'ready' && communityRace.ratings.length > 0)
        || (communityQuick.status === 'ready' && communityQuick.ratings.length > 0);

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
                onChangeMode={setMode}
                onClose={() => navigate(`/${season}/results`)}
                onStartRating={() => navigate(`/${season}`)}
            />
        </>
    );
}
