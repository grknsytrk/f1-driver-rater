import { describe, expect, it } from 'vitest';
import {
    CALENDAR_PRESETS,
    calculateAutoPoints,
    calculateAutoQualiStats,
    createExampleCardStudioDraft,
    parseBulkResultsInput,
    parseCardResultInput,
    toCardRaces,
    type CardStudioRace,
} from './cardStudio';

describe('parseCardResultInput', () => {
    it('parses numeric positions, ordinals, and P-prefixed values', () => {
        expect(parseCardResultInput('1')).toEqual({ position: 1, status: 'Finished' });
        expect(parseCardResultInput('P2')).toEqual({ position: 2, status: 'Finished' });
        expect(parseCardResultInput('3rd')).toEqual({ position: 3, status: 'Finished' });
        expect(parseCardResultInput('12')).toEqual({ position: 12, status: 'Finished' });
    });

    it('parses non-finish codes and blanks', () => {
        expect(parseCardResultInput('dnf')).toEqual({ position: null, status: 'Retired', positionText: 'R' });
        expect(parseCardResultInput('DNS')).toEqual({ position: null, status: 'Did not start', positionText: 'W' });
        expect(parseCardResultInput('dsq')).toEqual({ position: null, status: 'Disqualified', positionText: 'D' });
        expect(parseCardResultInput('—')).toEqual({ position: '—' });
        expect(parseCardResultInput('')).toEqual({ position: undefined });
        expect(parseCardResultInput('-')).toEqual({ position: undefined });
    });
});

describe('calculateAutoPoints & calculateAutoQualiStats', () => {
    const sample: CardStudioRace[] = [
        { id: '1', countryCode: 'AU', label: 'AUS', result: '1', sprint: '1' },
        { id: '2', countryCode: 'CN', label: 'CHN', result: '2', sprint: '3' },
        { id: '3', countryCode: 'JP', label: 'JPN', result: 'DNF', sprint: '' },
        { id: '4', countryCode: 'GB', label: 'GBR', result: '4', sprint: '' },
    ];

    it('sums GP and sprint points accurately', () => {
        expect(calculateAutoPoints(sample, false)).toBe(25 + 18 + 0 + 12);
        expect(calculateAutoPoints(sample, true)).toBe(25 + 8 + 18 + 6 + 12);
    });

    it('calculates poles and average qualifying position', () => {
        expect(calculateAutoQualiStats(sample)).toEqual({ poles: 1, avg: '2.3' });
    });

    it('omits sprint positions in qualifying mode', () => {
        const qualiRaces = toCardRaces(sample, 'qualifying', true);
        expect(qualiRaces[0].sprintPosition).toBeUndefined();
        const raceRaces = toCardRaces(sample, 'race', true);
        expect(raceRaces[0].sprintPosition).toBe(1);
    });

    it('provides valid calendar presets including 2026 with 24 rounds', () => {
        const preset2026 = CALENDAR_PRESETS.find(p => p.id === '2026');
        expect(preset2026?.races).toHaveLength(24);
        const preset2023 = CALENDAR_PRESETS.find(p => p.id === '2023');
        expect(preset2023?.races).toHaveLength(22);
    });

    it('parses bulk pasted results across commas, spaces, and newlines', () => {
        expect(parseBulkResultsInput('1, 2, DNF\n4\t1  3;DNS')).toEqual([
            '1', '2', 'DNF', '4', '1', '3', 'DNS',
        ]);
    });

    it('creates a populated example draft with portrait', () => {
        const example = createExampleCardStudioDraft();
        expect(example.draft.firstName).toBe('Charles');
        expect(example.draft.races).toHaveLength(24);
        expect(example.portraitUrl).toContain('charles-leclerc');
    });
});
