import type { RefObject } from 'react';
import type { SeasonWrappedData } from '../../utils/seasonWrapped';

interface WrappedSummaryCardProps {
    data: SeasonWrappedData;
    cardRef?: RefObject<HTMLDivElement | null>;
    compact?: boolean;
}

export function WrappedSummaryCard({ data, cardRef, compact = false }: WrappedSummaryCardProps) {
    const champion = data.champion;
    const accent = champion?.teamColor || data.persona.accentColor || '#E10600';

    return (
        <div
            ref={cardRef}
            className={`relative overflow-hidden text-white ${
                compact
                    ? 'w-full rounded-xl border border-white/15 p-4'
                    : 'w-[420px] h-[746px] p-6 flex flex-col justify-between'
            }`}
            style={{
                background: `radial-gradient(circle at 85% 15%, ${accent}44 0%, transparent 52%), radial-gradient(circle at 10% 90%, #E1060033 0%, transparent 48%), linear-gradient(160deg, #090B10 0%, #11141D 52%, #07080C 100%)`,
                fontFamily: 'Formula1, sans-serif',
            }}
        >
            {/* Top header */}
            <div className="relative z-10 flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                    <div className="text-[9px] font-bold tracking-[0.28em] text-[#E10600] uppercase">
                        {data.mode === 'community' ? 'COMMUNITY EDITION' : 'SEASON WRAPPED'}
                    </div>
                    <div className={`${compact ? 'text-2xl' : 'text-3xl'} font-black tracking-tight leading-none mt-1`}>
                        {data.season} <span className="text-white/50">F1</span>
                    </div>
                </div>
                <div
                    className="rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider border"
                    style={{
                        borderColor: `${data.persona.accentColor}66`,
                        backgroundColor: `${data.persona.accentColor}1A`,
                        color: data.persona.accentColor,
                    }}
                >
                    {data.persona.title}
                </div>
            </div>

            {/* Champion spotlight */}
            {champion && (
                <div
                    className={`relative z-10 ${compact ? 'my-3 p-3' : 'my-4 p-4'} rounded-xl border border-white/10 overflow-hidden`}
                    style={{
                        background: `linear-gradient(135deg, ${champion.teamColor}28 0%, rgba(15,17,22,0.88) 70%)`,
                    }}
                >
                    <div
                        className="absolute left-0 top-0 bottom-0 w-1"
                        style={{ backgroundColor: champion.teamColor }}
                    />
                    <div className="flex items-center justify-between gap-3 pl-2">
                        <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-[0.22em] text-white/60">
                                DRIVER OF THE YEAR
                            </div>
                            <div className={`${compact ? 'text-base' : 'text-xl'} font-black uppercase tracking-tight truncate mt-0.5`}>
                                {champion.driverName}
                            </div>
                            <div className="text-[10px] uppercase tracking-wider text-white/70 truncate">
                                {champion.constructorName}
                            </div>
                            <div className="mt-2 inline-flex items-baseline gap-1.5">
                                <span
                                    className={`${compact ? 'text-2xl' : 'text-3xl'} font-black tabular-nums leading-none`}
                                    style={{ color: '#F2D13D' }}
                                >
                                    {champion.averageRating.toFixed(2)}
                                </span>
                                <span className="text-[10px] text-white/50 uppercase">/ 10 AVG</span>
                            </div>
                        </div>

                        {champion.portraitUrl && (
                            <img
                                src={champion.portraitUrl}
                                alt={champion.driverName}
                                crossOrigin="anonymous"
                                className={`${compact ? 'h-20 w-20' : 'h-28 w-28'} object-cover object-top shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.75)]`}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Top 5 Ranked Drivers */}
            <div className="relative z-10">
                <div className="text-[9px] uppercase tracking-[0.24em] text-white/50 mb-2">
                    TOP 5 RANKED DRIVERS
                </div>
                <div className="space-y-1.5">
                    {data.top5.map((driver, index) => (
                        <div
                            key={driver.driverId}
                            className="flex items-center justify-between gap-2 rounded-md bg-white/[0.04] px-2.5 py-1.5"
                            style={{ borderLeft: `3px solid ${driver.teamColor}` }}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="w-4 text-[11px] font-black tabular-nums"
                                    style={{
                                        color: index === 0 ? '#F2D13D' : index === 1 ? '#D1D5DB' : index === 2 ? '#CD7F32' : '#6B7280',
                                    }}
                                >
                                    {index + 1}
                                </span>
                                <span className={`${compact ? 'text-[11px]' : 'text-xs'} font-bold uppercase truncate`}>
                                    {driver.driverName}
                                </span>
                            </div>
                            <span className="text-xs font-black tabular-nums text-white shrink-0">
                                {driver.averageRating.toFixed(2)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Key Stats Strip */}
            <div className={`relative z-10 grid grid-cols-4 gap-1.5 ${compact ? 'mt-3' : 'mt-4'}`}>
                <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                    <div className="text-sm font-black tabular-nums text-white">
                        {data.isQuickRateOnly ? 'QR' : data.overview.racesRated}
                    </div>
                    <div className="text-[8px] uppercase tracking-wider text-white/50 mt-0.5">
                        {data.isQuickRateOnly ? 'MODE' : 'RACES'}
                    </div>
                </div>
                <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                    <div className="text-sm font-black tabular-nums text-white">
                        {data.overview.totalRatingsCast}
                    </div>
                    <div className="text-[8px] uppercase tracking-wider text-white/50 mt-0.5">
                        RATINGS
                    </div>
                </div>
                <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                    <div className="text-sm font-black tabular-nums text-[#F2D13D]">
                        {data.overview.overallAverage.toFixed(2)}
                    </div>
                    <div className="text-[8px] uppercase tracking-wider text-white/50 mt-0.5">
                        AVG
                    </div>
                </div>
                <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                    <div className="text-sm font-black tabular-nums text-[#00FF88]">
                        {data.communityClash ? `${data.communityClash.alignmentScore}%` : data.overview.tenCount}
                    </div>
                    <div className="text-[8px] uppercase tracking-wider text-white/50 mt-0.5">
                        {data.communityClash ? 'MATCH' : '10/10s'}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className={`relative z-10 flex items-center justify-between border-t border-white/10 ${compact ? 'mt-3 pt-2' : 'mt-4 pt-3'} text-[9px] uppercase tracking-[0.2em] text-white/40`}>
                <span>F1 DRIVER RATING</span>
                <span>{data.season} SEASON</span>
            </div>
        </div>
    );
}
