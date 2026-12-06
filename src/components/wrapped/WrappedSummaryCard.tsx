import type { RefObject } from 'react';
import type { SeasonWrappedData } from '../../utils/seasonWrapped';

interface WrappedSummaryCardProps {
    data: SeasonWrappedData;
    cardRef?: RefObject<HTMLDivElement | null>;
    compact?: boolean;
}

export function WrappedSummaryCard({ data, cardRef, compact = false }: WrappedSummaryCardProps) {
    const champion = data.champion;

    return (
        <div
            ref={cardRef}
            className={`relative overflow-hidden border border-[#15171C] bg-[#08090C] text-white ${
                compact ? 'w-full p-5' : 'w-[540px] p-8'
            }`}
            style={{ fontFamily: 'Formula1, sans-serif' }}
        >
            {/* Top red telemetry accent */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#E10600]" />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#15171C] pb-4">
                <div className="border-l-4 border-[#E10600] pl-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#E10600]">
                        {data.mode === 'community' ? 'COMMUNITY VERDICT' : 'SEASON WRAPPED'}
                    </div>
                    <div className={`${compact ? 'text-2xl' : 'text-4xl'} font-black uppercase tracking-tight leading-none mt-1`}>
                        {data.season} <span className="text-[#55575E]">SEASON</span>
                    </div>
                </div>
                <div
                    className="border border-[#2A2C32] bg-[#0F1116] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.18em]"
                    style={{
                        borderLeftWidth: '3px',
                        borderLeftColor: data.persona.accentColor,
                        color: data.persona.accentColor,
                    }}
                >
                    {data.persona.title}
                </div>
            </div>

            {/* Champion Block */}
            {champion && (
                <div
                    className={`border border-[#15171C] bg-[#0F1116] ${compact ? 'my-4 p-3.5' : 'my-5 p-4'}`}
                    style={{ borderLeft: `4px solid ${champion.teamColor}` }}
                >
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-[0.24em] text-[#55575E]">
                                DRIVER OF THE YEAR
                            </div>
                            <div className={`${compact ? 'text-lg' : 'text-2xl'} font-black uppercase tracking-tight truncate mt-0.5`}>
                                {champion.driverName}
                            </div>
                            <div className="text-[10px] uppercase tracking-[0.16em] text-[#8E9196] truncate">
                                {champion.constructorName}
                            </div>
                            <div className="mt-2.5 flex items-baseline gap-1.5">
                                <span
                                    className={`${compact ? 'text-2xl' : 'text-3xl'} font-black tabular-nums leading-none text-[#F2D13D]`}
                                >
                                    {champion.averageRating.toFixed(2)}
                                </span>
                                <span className="text-[10px] uppercase tracking-wider text-[#55575E]">/ 10 AVG</span>
                            </div>
                        </div>

                        {champion.portraitUrl && (
                            <img
                                src={champion.portraitUrl}
                                alt={champion.driverName}
                                crossOrigin="anonymous"
                                className={`${compact ? 'h-20 w-20' : 'h-28 w-28'} object-cover object-top shrink-0`}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Top 5 Hairline Table */}
            <div className="border border-[#15171C] bg-[#0F1116]">
                <div className="border-b border-[#15171C] bg-[#050608] px-3 py-1.5 text-[9px] uppercase tracking-[0.24em] text-[#55575E]">
                    TOP 5 RANKED DRIVERS
                </div>
                <div className="divide-y divide-[#15171C]">
                    {data.top5.map((driver, index) => (
                        <div
                            key={driver.driverId}
                            className="flex items-center justify-between gap-3 px-3 py-2"
                            style={{ borderLeft: `3px solid ${driver.teamColor}` }}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <span
                                    className="w-5 text-xs font-black tabular-nums"
                                    style={{
                                        color: index === 0 ? '#F2D13D' : index === 1 ? '#D1D5DB' : index === 2 ? '#CD7F32' : '#55575E',
                                    }}
                                >
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <span className={`${compact ? 'text-xs' : 'text-sm'} font-bold uppercase truncate`}>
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

            {/* 4-Cell Telemetry Strip */}
            <div className={`grid grid-cols-4 gap-px bg-[#15171C] border border-[#15171C] ${compact ? 'mt-4' : 'mt-5'}`}>
                <div className="bg-[#0F1116] p-2.5">
                    <div className="text-[8px] uppercase tracking-[0.2em] text-[#55575E]">
                        {data.isQuickRateOnly ? 'MODE' : 'RACES'}
                    </div>
                    <div className="mt-1 text-base font-black tabular-nums text-white">
                        {data.isQuickRateOnly ? 'QR' : data.overview.racesRated}
                    </div>
                </div>
                <div className="bg-[#0F1116] p-2.5">
                    <div className="text-[8px] uppercase tracking-[0.2em] text-[#55575E]">RATINGS</div>
                    <div className="mt-1 text-base font-black tabular-nums text-white">
                        {data.overview.totalRatingsCast}
                    </div>
                </div>
                <div className="bg-[#0F1116] p-2.5">
                    <div className="text-[8px] uppercase tracking-[0.2em] text-[#55575E]">MEAN</div>
                    <div className="mt-1 text-base font-black tabular-nums text-[#F2D13D]">
                        {data.overview.overallAverage.toFixed(2)}
                    </div>
                </div>
                <div className="bg-[#0F1116] p-2.5">
                    <div className="text-[8px] uppercase tracking-[0.2em] text-[#55575E]">
                        {data.communityClash ? 'CONSENSUS' : '10/10s'}
                    </div>
                    <div className="mt-1 text-base font-black tabular-nums text-white">
                        {data.communityClash ? `${data.communityClash.alignmentScore}%` : data.overview.tenCount}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-5 flex items-center justify-between border-t border-[#15171C] pt-3 text-[9px] uppercase tracking-[0.22em] text-[#55575E]">
                <span>F1 DRIVER RATING</span>
                <span>{data.season} TELEMETRY DOSSIER</span>
            </div>
        </div>
    );
}
