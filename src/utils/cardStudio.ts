import type { CardRace, SeasonCardMode } from '../components/season-card/SeasonCardArtwork';
import type { SupportedFlagCode } from './countryCodes';

export interface CardStudioRace {
    id: string;
    countryCode: SupportedFlagCode;
    label: string;
    result: string;
    sprint: string;
}

export interface CardStudioTeamPreset {
    id: string;
    name: string;
    accent: string;
    whiteLogo?: boolean;
}

export interface CardStudioCountryOption {
    code: SupportedFlagCode;
    name: string;
    keywords: string;
}

export interface CardStudioCalendarPreset {
    id: string;
    label: string;
    season: string;
    races: Array<{ countryCode: SupportedFlagCode; label: string }>;
}

export interface CardStudioDraft {
    mode: SeasonCardMode;
    season: string;
    firstName: string;
    lastName: string;
    teamId: string;
    teamName: string;
    teamColor: string;
    logoInvertWhite: boolean;
    wdcOverride: string;
    ptsOverride: string;
    polesOverride: string;
    avgOverride: string;
    showSprints: boolean;
    portraitPositionX: number;
    portraitPositionY: number;
    portraitZoom: number;
    portraitBrightness: number;
    races: CardStudioRace[];
}

export interface CardStudioPortraitPreset {
    id: string;
    name: string;
    teamId: string;
    url: string;
}

export const STUDIO_PORTRAIT_PRESETS: CardStudioPortraitPreset[] = [
    { id: 'leclerc-card', name: 'Charles Leclerc', teamId: 'ferrari', url: '/images/drivers/card-portraits/charles-leclerc-2026.webp' },
    { id: 'hamilton-card', name: 'Lewis Hamilton', teamId: 'ferrari', url: '/images/drivers/card-portraits/lewis-hamilton-2026.webp' },
    { id: 'verstappen-card', name: 'Max Verstappen', teamId: 'red_bull', url: '/images/drivers/card-portraits/max-verstappen-2026.webp' },
    { id: 'russell-card', name: 'George Russell', teamId: 'mercedes', url: '/images/drivers/card-portraits/george-russell-2026.webp' },
    { id: 'antonelli-card', name: 'Kimi Antonelli', teamId: 'mercedes', url: '/images/drivers/card-portraits/kimi-antonelli-2026.webp' },
    { id: 'norris-card', name: 'Lando Norris', teamId: 'mclaren', url: '/images/drivers/card-portraits/lando-norris-2026.webp' },
    { id: 'piastri-card', name: 'Oscar Piastri', teamId: 'mclaren', url: '/images/drivers/card-portraits/oscar-piastri-2026.webp' },
    { id: 'sainz-2026', name: 'Carlos Sainz', teamId: 'williams', url: '/images/drivers/2026/sainz.webp' },
    { id: 'alonso-2026', name: 'Fernando Alonso', teamId: 'aston_martin', url: '/images/drivers/2026/alonso.webp' },
    { id: 'albon-2026', name: 'Alex Albon', teamId: 'williams', url: '/images/drivers/2026/albon.webp' },
    { id: 'gasly-2026', name: 'Pierre Gasly', teamId: 'alpine', url: '/images/drivers/2026/gasly.webp' },
    { id: 'ocon-2026', name: 'Esteban Ocon', teamId: 'haas', url: '/images/drivers/2026/ocon.webp' },
    { id: 'bearman-2026', name: 'Oliver Bearman', teamId: 'haas', url: '/images/drivers/2026/bearman.webp' },
    { id: 'hadjar-2026', name: 'Isack Hadjar', teamId: 'red_bull', url: '/images/drivers/2026/hadjar.webp' },
    { id: 'hulkenberg-2026', name: 'Nico Hulkenberg', teamId: 'audi', url: '/images/drivers/2026/hulkenberg.webp' },
    { id: 'bortoleto-2026', name: 'Gabriel Bortoleto', teamId: 'audi', url: '/images/drivers/2026/bortoleto.webp' },
    { id: 'lawson-2026', name: 'Liam Lawson', teamId: 'racing_bulls', url: '/images/drivers/2026/lawson.webp' },
    { id: 'stroll-2026', name: 'Lance Stroll', teamId: 'aston_martin', url: '/images/drivers/2026/stroll.webp' },
    { id: 'colapinto-2026', name: 'Franco Colapinto', teamId: 'alpine', url: '/images/drivers/2026/colapinto.webp' },
    { id: 'bottas-2026', name: 'Valtteri Bottas', teamId: 'cadillac', url: '/images/drivers/2026/bottas.webp' },
    { id: 'perez-2026', name: 'Sergio Perez', teamId: 'cadillac', url: '/images/drivers/2026/perez.webp' },
];

export const CARD_STUDIO_STORAGE_KEY = 'f1_card_studio_draft_v1';

export const STUDIO_TEAM_PRESETS: CardStudioTeamPreset[] = [
    { id: 'ferrari', name: 'Ferrari', accent: '#e10600' },
    { id: 'mercedes', name: 'Mercedes', accent: '#00d2be' },
    { id: 'red_bull', name: 'Red Bull', accent: '#1e41ff' },
    { id: 'mclaren', name: 'McLaren', accent: '#ff8700' },
    { id: 'aston_martin', name: 'Aston Martin', accent: '#006f62', whiteLogo: true },
    { id: 'alpine', name: 'Alpine', accent: '#0090ff' },
    { id: 'williams', name: 'Williams', accent: '#00a0de' },
    { id: 'racing_bulls', name: 'Racing Bulls', accent: '#5376a8' },
    { id: 'audi', name: 'Audi', accent: '#bb0a30' },
    { id: 'haas', name: 'Haas', accent: '#d1001f' },
    { id: 'cadillac', name: 'Cadillac', accent: '#c5a26a', whiteLogo: true },
    { id: 'custom', name: 'My Team', accent: '#e10600' },
];

export const STUDIO_COUNTRY_OPTIONS: CardStudioCountryOption[] = [
    { code: 'AU', name: 'Australia', keywords: 'aus melbourne albert park' },
    { code: 'BH', name: 'Bahrain', keywords: 'bhr sakhir' },
    { code: 'SA', name: 'Saudi Arabia', keywords: 'sau jeddah' },
    { code: 'CN', name: 'China', keywords: 'chn shanghai' },
    { code: 'JP', name: 'Japan', keywords: 'jpn suzuka' },
    { code: 'US', name: 'United States', keywords: 'usa miami austin cota las vegas' },
    { code: 'IT', name: 'Italy', keywords: 'ita monza imola emilia romagna' },
    { code: 'MC', name: 'Monaco', keywords: 'mco monte carlo' },
    { code: 'ES', name: 'Spain', keywords: 'esp barcelona catalunya madrid' },
    { code: 'CA', name: 'Canada', keywords: 'can montreal gilles villeneuve' },
    { code: 'AT', name: 'Austria', keywords: 'aut spielberg red bull ring styria' },
    { code: 'GB', name: 'Great Britain', keywords: 'gbr uk silverstone british' },
    { code: 'HU', name: 'Hungary', keywords: 'hun budapest hungaroring' },
    { code: 'BE', name: 'Belgium', keywords: 'bel spa francorchamps' },
    { code: 'NL', name: 'Netherlands', keywords: 'nld dutch zandvoort' },
    { code: 'AZ', name: 'Azerbaijan', keywords: 'aze baku' },
    { code: 'SG', name: 'Singapore', keywords: 'sgp marina bay' },
    { code: 'MX', name: 'Mexico', keywords: 'mex mexico city' },
    { code: 'BR', name: 'Brazil', keywords: 'bra interlagos sao paulo' },
    { code: 'QA', name: 'Qatar', keywords: 'qat lusail' },
    { code: 'AE', name: 'UAE / Abu Dhabi', keywords: 'uae yas marina' },
    { code: 'FR', name: 'France', keywords: 'fra paul ricard magny cours' },
    { code: 'DE', name: 'Germany', keywords: 'deu hockenheim nurburgring' },
    { code: 'PT', name: 'Portugal', keywords: 'prt portimao' },
    { code: 'TR', name: 'Turkey', keywords: 'tur istanbul park' },
    { code: 'MY', name: 'Malaysia', keywords: 'mys sepang' },
    { code: 'KR', name: 'South Korea', keywords: 'kor yeongam' },
    { code: 'IN', name: 'India', keywords: 'ind buddh' },
    { code: 'ZA', name: 'South Africa', keywords: 'zaf kyalami' },
    { code: 'AR', name: 'Argentina', keywords: 'arg buenos aires' },
    { code: 'RU', name: 'Russia', keywords: 'rus sochi' },
    { code: 'SE', name: 'Sweden', keywords: 'swe anderstorp' },
    { code: 'CH', name: 'Switzerland', keywords: 'che' },
    { code: 'DK', name: 'Denmark', keywords: 'dnk' },
    { code: 'FI', name: 'Finland', keywords: 'fin' },
    { code: 'IE', name: 'Ireland', keywords: 'irl' },
    { code: 'PL', name: 'Poland', keywords: 'pol' },
    { code: 'CZ', name: 'Czech Republic', keywords: 'cze' },
    { code: 'NZ', name: 'New Zealand', keywords: 'nzl' },
    { code: 'ID', name: 'Indonesia', keywords: 'idn' },
    { code: 'TH', name: 'Thailand', keywords: 'tha' },
    { code: 'IL', name: 'Israel', keywords: 'isr' },
    { code: 'MA', name: 'Morocco', keywords: 'mar' },
    { code: 'CO', name: 'Colombia', keywords: 'col' },
    { code: 'CL', name: 'Chile', keywords: 'chl' },
    { code: 'UY', name: 'Uruguay', keywords: 'ury' },
    { code: 'VE', name: 'Venezuela', keywords: 'ven' },
    { code: 'EE', name: 'Estonia', keywords: 'est' },
    { code: 'ZW', name: 'Zimbabwe', keywords: 'zwe' },
];

export const CALENDAR_PRESETS: CardStudioCalendarPreset[] = [
    {
        id: '2026',
        label: '2026 (24 GP)',
        season: '2026',
        races: [
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'CN', label: 'CHN' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'SA', label: 'SAU' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'ES', label: 'BCN' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'HU', label: 'HUN' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'AZ', label: 'AZE' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'US', label: 'USA' },
            { countryCode: 'MX', label: 'MEX' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'US', label: 'LVG' },
            { countryCode: 'QA', label: 'QAT' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '2025',
        label: '2025 (24 GP)',
        season: '2025',
        races: [
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'CN', label: 'CHN' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'SA', label: 'SAU' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'IT', label: 'IMO' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'HU', label: 'HUN' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'AZ', label: 'AZE' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'US', label: 'USA' },
            { countryCode: 'MX', label: 'MEX' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'US', label: 'LVG' },
            { countryCode: 'QA', label: 'QAT' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '2024',
        label: '2024 (24 GP)',
        season: '2024',
        races: [
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'SA', label: 'SAU' },
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'CN', label: 'CHN' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'IT', label: 'IMO' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'HU', label: 'HUN' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'AZ', label: 'AZE' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'US', label: 'USA' },
            { countryCode: 'MX', label: 'MEX' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'US', label: 'LVG' },
            { countryCode: 'QA', label: 'QAT' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '2023',
        label: '2023 (22 GP)',
        season: '2023',
        races: [
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'SA', label: 'SAU' },
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'AZ', label: 'AZE' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'HU', label: 'HUN' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'QA', label: 'QAT' },
            { countryCode: 'US', label: 'USA' },
            { countryCode: 'MX', label: 'MEX' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'US', label: 'LVG' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '2022',
        label: '2022 (22 GP)',
        season: '2022',
        races: [
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'SA', label: 'SAU' },
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'IT', label: 'IMO' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'AZ', label: 'AZE' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'FR', label: 'FRA' },
            { countryCode: 'HU', label: 'HUN' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'US', label: 'USA' },
            { countryCode: 'MX', label: 'MEX' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '16gp',
        label: '16 GP',
        season: 'S1',
        races: [
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'JP', label: 'JPN' },
            { countryCode: 'US', label: 'MIA' },
            { countryCode: 'IT', label: 'IMO' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'ES', label: 'ESP' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'AT', label: 'AUT' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'NL', label: 'NLD' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
    {
        id: '10gp',
        label: '10 GP',
        season: 'S1',
        races: [
            { countryCode: 'BH', label: 'BHR' },
            { countryCode: 'AU', label: 'AUS' },
            { countryCode: 'MC', label: 'MCO' },
            { countryCode: 'CA', label: 'CAN' },
            { countryCode: 'GB', label: 'GBR' },
            { countryCode: 'BE', label: 'BEL' },
            { countryCode: 'IT', label: 'ITA' },
            { countryCode: 'SG', label: 'SGP' },
            { countryCode: 'BR', label: 'BRA' },
            { countryCode: 'AE', label: 'UAE' },
        ],
    },
];

const GP_POINTS: Record<number, number> = {
    1: 25, 2: 18, 3: 15, 4: 12, 5: 10, 6: 8, 7: 6, 8: 4, 9: 2, 10: 1,
};

const SPRINT_POINTS: Record<number, number> = {
    1: 8, 2: 7, 3: 6, 4: 5, 5: 4, 6: 3, 7: 2, 8: 1,
};

export interface ParsedCardResult {
    position: number | null | undefined | '—';
    status?: string;
    positionText?: string;
}

export function parseCardResultInput(raw: string): ParsedCardResult {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '-') {
        return { position: undefined };
    }
    if (trimmed === '—' || trimmed === '--') {
        return { position: '—' };
    }

    const upper = trimmed.toUpperCase();
    if (upper === 'DNF' || upper === 'R' || upper === 'RET' || upper === 'NC') {
        return { position: null, status: 'Retired', positionText: 'R' };
    }
    if (upper === 'DNS') {
        return { position: null, status: 'Did not start', positionText: 'W' };
    }
    if (upper === 'DSQ' || upper === 'DQ') {
        return { position: null, status: 'Disqualified', positionText: 'D' };
    }
    if (upper === 'EXC') {
        return { position: null, status: 'Excluded', positionText: 'E' };
    }
    if (upper === 'DNQ' || upper === 'DNPQ') {
        return { position: null, status: 'Did not qualify', positionText: 'F' };
    }
    if (upper === 'WDR' || upper === 'WD') {
        return { position: null, status: 'Withdrew', positionText: 'W' };
    }

    const numericMatch = upper.match(/^P?(\d{1,2})(?:ST|ND|RD|TH)?$/);
    if (numericMatch) {
        const pos = Number.parseInt(numericMatch[1], 10);
        if (pos >= 1 && pos <= 30) {
            return { position: pos, status: 'Finished' };
        }
    }

    return { position: undefined };
}

export function toCardRaces(
    races: CardStudioRace[],
    mode: SeasonCardMode,
    showSprints: boolean,
): CardRace[] {
    return races.map((race, index) => {
        const parsed = parseCardResultInput(race.result);
        const hasSprint = mode === 'race' && showSprints && race.sprint.trim() !== '';
        const parsedSprint = hasSprint ? parseCardResultInput(race.sprint) : null;
        return {
            round: String(index + 1),
            raceName: race.label || `Round ${index + 1}`,
            countryCode: race.countryCode,
            position: parsed.position,
            status: parsed.status,
            positionText: parsed.positionText,
            sprintPosition: parsedSprint && parsedSprint.position !== '—' ? parsedSprint.position : undefined,
            sprintStatus: parsedSprint?.status,
            sprintPositionText: parsedSprint?.positionText,
        };
    });
}

export function calculateAutoPoints(races: CardStudioRace[], showSprints: boolean): number {
    let total = 0;
    for (const race of races) {
        const parsed = parseCardResultInput(race.result);
        if (typeof parsed.position === 'number') {
            total += GP_POINTS[parsed.position] ?? 0;
        }
        if (showSprints && race.sprint.trim()) {
            const sprint = parseCardResultInput(race.sprint);
            if (typeof sprint.position === 'number') {
                total += SPRINT_POINTS[sprint.position] ?? 0;
            }
        }
    }
    return total;
}

export function calculateAutoQualiStats(races: CardStudioRace[]): { poles: number; avg: string } {
    const positions = races
        .map(race => parseCardResultInput(race.result).position)
        .filter((pos): pos is number => typeof pos === 'number' && Number.isFinite(pos) && pos > 0);
    const poles = positions.filter(pos => pos === 1).length;
    const avg = positions.length > 0
        ? (positions.reduce((sum, pos) => sum + pos, 0) / positions.length).toFixed(1)
        : '—';
    return { poles, avg };
}

export function parseBulkResultsInput(raw: string): string[] {
    return raw
        .split(/[\s,;|\t\r\n]+/)
        .map(token => token.trim())
        .filter(Boolean);
}

export function createRacesFromPreset(preset: CardStudioCalendarPreset): CardStudioRace[] {
    return preset.races.map((item, idx) => ({
        id: `${preset.id}-${idx + 1}-${Date.now()}`,
        countryCode: item.countryCode,
        label: item.label,
        result: '',
        sprint: '',
    }));
}

export function createDefaultCardStudioDraft(): CardStudioDraft {
    const preset = CALENDAR_PRESETS[0];
    return {
        mode: 'race',
        season: preset.season,
        firstName: 'Alex',
        lastName: 'Racer',
        teamId: 'ferrari',
        teamName: 'Ferrari',
        teamColor: '#e10600',
        logoInvertWhite: false,
        wdcOverride: '',
        ptsOverride: '',
        polesOverride: '',
        avgOverride: '',
        showSprints: false,
        portraitPositionX: 50,
        portraitPositionY: 0,
        portraitZoom: 1,
        portraitBrightness: 100,
        races: createRacesFromPreset(preset),
    };
}

export function createExampleCardStudioDraft(): { draft: CardStudioDraft; portraitUrl: string } {
    const preset = CALENDAR_PRESETS[0];
    const sampleResults = [
        '1', '2', '3', '1', '4', '2', '1', 'DNF',
        '3', '2', '1', '2', '1', '1', '3', '4',
        '2', '1', '2', '3', '1', '2', '2', '1',
    ];
    const races = createRacesFromPreset(preset).map((race, idx) => ({
        ...race,
        result: sampleResults[idx] ?? '',
    }));
    return {
        portraitUrl: '/images/drivers/card-portraits/charles-leclerc-2026.webp',
        draft: {
            mode: 'race',
            season: '2026',
            firstName: 'Charles',
            lastName: 'Leclerc',
            teamId: 'ferrari',
            teamName: 'Ferrari',
            teamColor: '#e10600',
            logoInvertWhite: false,
            wdcOverride: '1',
            ptsOverride: '',
            polesOverride: '',
            avgOverride: '',
            showSprints: false,
            portraitPositionX: 50,
            portraitPositionY: 0,
            portraitZoom: 1,
            portraitBrightness: 100,
            races,
        },
    };
}

export function loadCardStudioDraft(): CardStudioDraft {
    if (typeof window === 'undefined') return createDefaultCardStudioDraft();
    try {
        const raw = window.localStorage.getItem(CARD_STUDIO_STORAGE_KEY);
        if (!raw) return createDefaultCardStudioDraft();
        const parsed = JSON.parse(raw) as Partial<CardStudioDraft>;
        if (!parsed || !Array.isArray(parsed.races) || parsed.races.length === 0) {
            return createDefaultCardStudioDraft();
        }
        return {
            ...createDefaultCardStudioDraft(),
            ...parsed,
        };
    } catch {
        return createDefaultCardStudioDraft();
    }
}

export function saveCardStudioDraft(draft: CardStudioDraft): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(CARD_STUDIO_STORAGE_KEY, JSON.stringify(draft));
    } catch {
        // Ignore storage quota or private-mode failures
    }
}
