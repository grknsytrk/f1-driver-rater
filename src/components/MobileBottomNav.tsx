import { Award, Flag, ImagePlus, LayoutGrid, Medal, Search, Swords, Trophy } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    preloadAwardsRoute,
    preloadCardStudioRoute,
    preloadResultsRoute,
    preloadStandingsRoute,
    preloadTeammateWarsRoute,
} from '../routes/routeChunks';

interface MobileBottomNavProps {
    currentSeason: string | null;
    latestSeason: string;
    onOpenSearch: () => void;
}

interface NavItem {
    id: string;
    label: string;
    icon: typeof Flag;
    active: boolean;
    accent?: 'red' | 'yellow';
    onClick: () => void;
    onPrime?: () => void;
}

export function MobileBottomNav({ currentSeason, latestSeason, onOpenSearch }: MobileBottomNavProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const pathParts = location.pathname.split('/').filter(Boolean);

    const items: NavItem[] = currentSeason
        ? [
            {
                id: 'races',
                label: 'Races',
                icon: Flag,
                active: pathParts.length === 1,
                accent: 'red',
                onClick: () => navigate(`/${currentSeason}`),
            },
            {
                id: 'standings',
                label: 'Standings',
                icon: Medal,
                active: pathParts[1] === 'standings',
                accent: 'yellow',
                onClick: () => navigate(`/${currentSeason}/standings`),
                onPrime: () => preloadStandingsRoute(currentSeason),
            },
            {
                id: 'awards',
                label: 'Awards',
                icon: Award,
                active: pathParts[1] === 'awards',
                accent: 'yellow',
                onClick: () => navigate(`/${currentSeason}/awards`),
                onPrime: () => preloadAwardsRoute(currentSeason),
            },
            {
                id: 'vs',
                label: 'VS',
                icon: Swords,
                active: pathParts[1] === 'teammate-wars',
                accent: 'red',
                onClick: () => navigate(`/${currentSeason}/teammate-wars`),
                onPrime: () => preloadTeammateWarsRoute(currentSeason),
            },
            {
                id: 'results',
                label: 'Results',
                icon: Trophy,
                active: pathParts[1] === 'results',
                accent: 'red',
                onClick: () => navigate(`/${currentSeason}/results`),
                onPrime: () => preloadResultsRoute(currentSeason),
            },
        ]
        : [
            {
                id: 'seasons',
                label: 'Seasons',
                icon: LayoutGrid,
                active: location.pathname === '/',
                accent: 'red',
                onClick: () => navigate('/'),
            },
            {
                id: 'latest',
                label: latestSeason,
                icon: Flag,
                active: false,
                accent: 'yellow',
                onClick: () => navigate(`/${latestSeason}`),
            },
            {
                id: 'studio',
                label: 'Studio',
                icon: ImagePlus,
                active: pathParts[0] === 'card-studio',
                accent: 'red',
                onClick: () => navigate('/card-studio'),
                onPrime: preloadCardStudioRoute,
            },
            {
                id: 'search',
                label: 'Search',
                icon: Search,
                active: false,
                accent: 'red',
                onClick: onOpenSearch,
            },
        ];

    return (
        <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[var(--bg-main)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
        >
            <div className={`grid h-[60px] ${items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
                {items.map(item => {
                    const Icon = item.icon;
                    const activeColor = item.accent === 'yellow' ? 'text-[var(--accent-yellow)]' : 'text-[var(--accent-red)]';
                    const barColor = item.accent === 'yellow' ? 'bg-[var(--accent-yellow)]' : 'bg-[var(--accent-red)]';
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={item.onClick}
                            onMouseEnter={item.onPrime}
                            onFocus={item.onPrime}
                            aria-current={item.active ? 'page' : undefined}
                            className={`relative flex h-full w-full flex-col items-center justify-center gap-1 transition-colors ${
                                item.active ? 'text-white' : 'text-[var(--text-muted)] active:text-white'
                            }`}
                        >
                            {item.active && (
                                <span aria-hidden="true" className={`absolute inset-x-3 top-0 h-[2px] ${barColor}`} />
                            )}
                            <Icon size={18} className={`shrink-0 ${item.active ? activeColor : ''}`} aria-hidden="true" />
                            <span className="font-oxanium text-[9px] font-bold uppercase leading-none tracking-[0.08em]">
                                {item.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
