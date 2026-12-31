import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
    type KeyboardEvent,
    type PointerEvent,
} from 'react';
import {
    ArrowDown,
    ArrowUp,
    ChevronDown,
    ClipboardPaste,
    Copy,
    Download,
    Flag,
    ImagePlus,
    Plus,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Sparkles,
    Timer,
    Trash2,
    Upload,
    Users,
    X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CountryFlag } from '../utils/countryFlags';
import type { SupportedFlagCode } from '../utils/countryCodes';
import {
    ART_WIDTH,
    SeasonCardArtwork,
    getSeasonCardHeight,
    type SeasonCardMode,
} from './season-card/SeasonCardArtwork';
import {
    CALENDAR_PRESETS,
    STUDIO_COUNTRY_OPTIONS,
    STUDIO_PORTRAIT_PRESETS,
    STUDIO_TEAM_PRESETS,
    calculateAutoPoints,
    calculateAutoQualiStats,
    createDefaultCardStudioDraft,
    createExampleCardStudioDraft,
    createRacesFromPreset,
    loadCardStudioDraft,
    parseBulkResultsInput,
    saveCardStudioDraft,
    toCardRaces,
    type CardStudioDraft,
    type CardStudioRace,
} from '../utils/cardStudio';

const QUICK_CHIPS = ['1', '2', '3', 'DNF', 'DNS', 'DSQ', '-'] as const;
const CHECKERBOARD_CLASS =
    'bg-[conic-gradient(#1f2430_90deg,#11141c_90deg_180deg,#1f2430_180deg_270deg,#11141c_270deg)] bg-[length:10px_10px]';

function readImageAsDataUrl(file: File, onLoad: (dataUrl: string) => void) {
    if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file (PNG, JPG, WebP, or SVG).');
        return;
    }
    const reader = new FileReader();
    reader.onload = () => {
        if (typeof reader.result === 'string') {
            onLoad(reader.result);
        }
    };
    reader.onerror = () => {
        toast.error('Could not read the selected image.');
    };
    reader.readAsDataURL(file);
}

interface FlagPickerProps {
    selectedCode: SupportedFlagCode;
    onSelect: (code: SupportedFlagCode, suggestedLabel: string) => void;
    onClose: () => void;
}

function FlagPickerPopover({ selectedCode, onSelect, onClose }: FlagPickerProps) {
    const [query, setQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
        function handlePointerDown(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                onClose();
            }
        }
        function handleKeyDown(event: globalThis.KeyboardEvent) {
            if (event.key === 'Escape') onClose();
        }
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return STUDIO_COUNTRY_OPTIONS;
        return STUDIO_COUNTRY_OPTIONS.filter(option =>
            option.name.toLowerCase().includes(needle)
            || option.code.toLowerCase().includes(needle)
            || option.keywords.toLowerCase().includes(needle),
        );
    }, [query]);

    return (
        <div
            ref={containerRef}
            className="absolute left-0 top-full z-50 mt-1.5 w-64 border border-[var(--border-sharp)] bg-[#08090C] p-2 shadow-2xl"
        >
            <div className="relative mb-2">
                <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search country or GP..."
                    className="w-full border border-[var(--border-color)] bg-[var(--bg-panel)] py-1.5 pl-8 pr-2 font-ui text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                />
            </div>
            <div className="max-h-52 space-y-0.5 overflow-y-auto">
                {filtered.length === 0 ? (
                    <p className="px-2 py-3 text-center font-ui text-xs text-[var(--text-muted)]">No matching flag</p>
                ) : (
                    filtered.map(option => (
                        <button
                            key={option.code}
                            type="button"
                            onClick={() => {
                                const shortLabel = option.keywords.split(' ')[0]?.toUpperCase() || option.code;
                                onSelect(option.code, shortLabel.slice(0, 3));
                                onClose();
                            }}
                            className={`flex w-full items-center gap-2.5 px-2 py-1.5 text-left transition-colors ${
                                option.code === selectedCode
                                    ? 'bg-[var(--accent-red)]/20 text-white'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-panel)] hover:text-white'
                            }`}
                        >
                            <CountryFlag country={option.code} size="sm" className="!h-4 !w-6 shrink-0" />
                            <span className="truncate font-ui text-xs">{option.name}</span>
                            <span className="ml-auto font-oxanium text-[10px] text-[var(--text-muted)]">{option.code}</span>
                        </button>
                    ))
                )}
            </div>
        </div>
    );
}

export function CardStudioPage() {
    const [draft, setDraft] = useState<CardStudioDraft>(() => loadCardStudioDraft());
    const [portraitUrl, setPortraitUrl] = useState<string | null>(null);
    const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
    const [activeFlagRaceId, setActiveFlagRaceId] = useState<string | null>(null);
    const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');
    const [isDraggingPortrait, setIsDraggingPortrait] = useState(false);
    const [isDraggingPreview, setIsDraggingPreview] = useState(false);
    const [showTeamCustomize, setShowTeamCustomize] = useState(() => draft.teamId === 'custom');
    const [showPortraitPresets, setShowPortraitPresets] = useState(false);
    const [portraitQuery, setPortraitQuery] = useState('');
    const [showQuickPaste, setShowQuickPaste] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [focusedRaceIndex, setFocusedRaceIndex] = useState(0);
    const [isExporting, setIsExporting] = useState(false);

    const exportRef = useRef<HTMLDivElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);
    const portraitInputRef = useRef<HTMLInputElement>(null);
    const logoInputRef = useRef<HTMLInputElement>(null);
    const resultInputRefs = useRef<Array<HTMLInputElement | null>>([]);
    const panRef = useRef<{ x: number; y: number; startPosX: number; startPosY: number } | null>(null);
    const [previewWidth, setPreviewWidth] = useState(380);
    const [viewportHeight, setViewportHeight] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 900));

    useEffect(() => {
        saveCardStudioDraft(draft);
    }, [draft]);

    useEffect(() => {
        const handleResize = () => setViewportHeight(window.innerHeight);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const el = previewContainerRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(entries => {
            const width = entries[0]?.contentRect.width;
            if (width && width > 0) setPreviewWidth(width);
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [mobileTab]);

    const cardRaces = useMemo(
        () => toCardRaces(draft.races, draft.mode, draft.showSprints),
        [draft.races, draft.mode, draft.showSprints],
    );
    const cardHeight = getSeasonCardHeight(cardRaces.length);
    const maxPreviewHeight = Math.max(360, viewportHeight - 230);
    const previewScale = Math.min(previewWidth / ART_WIDTH, maxPreviewHeight / cardHeight);
    const scaledWidth = Math.round(ART_WIDTH * previewScale);
    const scaledHeight = Math.round(cardHeight * previewScale);

    const autoPoints = useMemo(
        () => calculateAutoPoints(draft.races, draft.showSprints),
        [draft.races, draft.showSprints],
    );
    const autoQuali = useMemo(
        () => calculateAutoQualiStats(draft.races),
        [draft.races],
    );

    const filteredPortraits = useMemo(() => {
        const needle = portraitQuery.trim().toLowerCase();
        if (!needle) return STUDIO_PORTRAIT_PRESETS;
        return STUDIO_PORTRAIT_PRESETS.filter(p =>
            p.name.toLowerCase().includes(needle) || p.teamId.toLowerCase().includes(needle),
        );
    }, [portraitQuery]);

    const splitIndex = Math.ceil(draft.races.length / 2);
    const leftRaces = draft.races.slice(0, splitIndex);
    const rightRaces = draft.races.slice(splitIndex);

    const fullDriverName = `${draft.firstName} ${draft.lastName}`.trim() || 'Driver Name';
    const previewStats = useMemo(() => ({
        driverId: 'custom',
        driverName: fullDriverName,
        constructorId: draft.teamId,
        constructorName: draft.teamName,
        position: draft.wdcOverride.trim(),
        points: String(autoPoints),
        wins: 0,
        poles: autoQuali.poles,
        podiums: 0,
    }), [fullDriverName, draft.teamId, draft.teamName, draft.wdcOverride, autoPoints, autoQuali.poles]);

    const updateDraft = <K extends keyof CardStudioDraft>(key: K, value: CardStudioDraft[K]) => {
        setDraft(prev => ({ ...prev, [key]: value }));
    };

    const handleSelectTeam = (teamId: string) => {
        const preset = STUDIO_TEAM_PRESETS.find(t => t.id === teamId);
        if (!preset) return;
        setDraft(prev => ({
            ...prev,
            teamId: preset.id,
            teamName: preset.id === 'custom' ? prev.teamName || 'My Team' : preset.name,
            teamColor: preset.accent,
            logoInvertWhite: Boolean(preset.whiteLogo),
        }));
        if (preset.id === 'custom') setShowTeamCustomize(true);
    };

    const handlePortraitFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) readImageAsDataUrl(file, setPortraitUrl);
        event.target.value = '';
    };

    const handlePortraitDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDraggingPortrait(false);
        setIsDraggingPreview(false);
        const file = event.dataTransfer.files?.[0];
        if (file) readImageAsDataUrl(file, setPortraitUrl);
    };

    const handleLogoFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            readImageAsDataUrl(file, dataUrl => {
                setCustomLogoUrl(dataUrl);
                setShowTeamCustomize(true);
            });
        }
        event.target.value = '';
    };

    const handlePreviewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!portraitUrl) return;
        panRef.current = {
            x: event.clientX,
            y: event.clientY,
            startPosX: draft.portraitPositionX,
            startPosY: draft.portraitPositionY,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePreviewPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!panRef.current) return;
        const dx = event.clientX - panRef.current.x;
        const dy = event.clientY - panRef.current.y;
        const nextX = Math.max(0, Math.min(100, Math.round(panRef.current.startPosX - dx * 0.35)));
        const nextY = Math.max(0, Math.min(100, Math.round(panRef.current.startPosY - dy * 0.35)));
        setDraft(prev => ({ ...prev, portraitPositionX: nextX, portraitPositionY: nextY }));
    };

    const handlePreviewPointerUp = () => {
        panRef.current = null;
    };

    const handleApplyPreset = (presetId: string) => {
        const preset = CALENDAR_PRESETS.find(p => p.id === presetId);
        if (!preset) return;
        setDraft(prev => ({
            ...prev,
            season: preset.season,
            races: createRacesFromPreset(preset),
        }));
        setFocusedRaceIndex(0);
        setActiveFlagRaceId(null);
    };

    const handleUpdateRace = (id: string, patch: Partial<CardStudioRace>) => {
        setDraft(prev => ({
            ...prev,
            races: prev.races.map(race => (race.id === id ? { ...race, ...patch } : race)),
        }));
    };

    const handleMoveRace = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        setDraft(prev => {
            if (target < 0 || target >= prev.races.length) return prev;
            const next = [...prev.races];
            const [moved] = next.splice(index, 1);
            next.splice(target, 0, moved);
            return { ...prev, races: next };
        });
    };

    const handleRemoveRace = (id: string) => {
        setDraft(prev => {
            if (prev.races.length <= 1) return prev;
            return { ...prev, races: prev.races.filter(race => race.id !== id) };
        });
    };

    const handleAddRace = () => {
        setDraft(prev => ({
            ...prev,
            races: [
                ...prev.races,
                {
                    id: `custom-${Date.now()}-${prev.races.length}`,
                    countryCode: 'US',
                    label: `R${prev.races.length + 1}`,
                    result: '',
                    sprint: '',
                },
            ],
        }));
    };

    const handleClearResults = () => {
        const previousDraft = draft;
        setDraft(prev => ({
            ...prev,
            races: prev.races.map(race => ({ ...race, result: '', sprint: '' })),
            wdcOverride: '',
            ptsOverride: '',
            polesOverride: '',
            avgOverride: '',
        }));
        setFocusedRaceIndex(0);
        toast.success('Results cleared.', {
            action: {
                label: 'Undo',
                onClick: () => setDraft(previousDraft),
            },
        });
    };

    const handleLoadExample = () => {
        const example = createExampleCardStudioDraft();
        setDraft(example.draft);
        setPortraitUrl(example.portraitUrl);
        setCustomLogoUrl(null);
        setShowTeamCustomize(false);
        setActiveFlagRaceId(null);
        toast.success('Example 2026 season loaded.');
    };

    const handleResetAll = () => {
        const previousDraft = draft;
        const previousPortrait = portraitUrl;
        const previousLogo = customLogoUrl;
        setDraft(createDefaultCardStudioDraft());
        setPortraitUrl(null);
        setCustomLogoUrl(null);
        setShowTeamCustomize(false);
        setActiveFlagRaceId(null);
        setFocusedRaceIndex(0);
        toast.success('Card Studio reset.', {
            action: {
                label: 'Undo',
                onClick: () => {
                    setDraft(previousDraft);
                    setPortraitUrl(previousPortrait);
                    setCustomLogoUrl(previousLogo);
                },
            },
        });
    };

    const handleApplyBulkPaste = () => {
        const tokens = parseBulkResultsInput(bulkText);
        if (tokens.length === 0) return;
        setDraft(prev => ({
            ...prev,
            races: prev.races.map((race, idx) => (idx < tokens.length ? { ...race, result: tokens[idx] } : race)),
        }));
        setBulkText('');
        setShowQuickPaste(false);
        toast.success(`Filled ${Math.min(tokens.length, draft.races.length)} races.`);
    };

    const handleQuickChip = (value: string) => {
        const targetIndex = Math.min(Math.max(0, focusedRaceIndex), draft.races.length - 1);
        const targetRace = draft.races[targetIndex];
        if (!targetRace) return;
        handleUpdateRace(targetRace.id, { result: value === '-' ? '' : value });
        const nextIndex = Math.min(targetIndex + 1, draft.races.length - 1);
        setFocusedRaceIndex(nextIndex);
        resultInputRefs.current[nextIndex]?.focus();
    };

    const handleResultKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            const next = Math.min(index + 1, draft.races.length - 1);
            setFocusedRaceIndex(next);
            resultInputRefs.current[next]?.focus();
        }
    };

    const generatePngBlob = async (): Promise<Blob> => {
        await new Promise<void>(resolve => {
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
        });
        if (!exportRef.current) throw new Error('Export surface missing.');
        await document.fonts?.ready;
        await Promise.all(
            Array.from(exportRef.current.querySelectorAll('img')).map(img => img.decode().catch(() => undefined)),
        );
        const { toBlob } = await import('html-to-image');
        const blob = await toBlob(exportRef.current, {
            pixelRatio: 2,
            width: ART_WIDTH,
            height: cardHeight,
            backgroundColor: '#070b10',
        });
        if (!blob) throw new Error('Generated image was empty.');
        return blob;
    };

    const handleExportPng = async () => {
        if (isExporting) return;
        setIsExporting(true);
        try {
            const blob = await generatePngBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const safeName = fullDriverName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'driver';
            const safeSeason = draft.season.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'season';
            const suffix = draft.mode === 'qualifying' ? 'quali-card' : 'season-card';
            link.download = `f1-${safeName}-${safeSeason}-${suffix}.png`;
            link.href = url;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast.success('Card PNG downloaded (2x HD).');
        } catch (err) {
            console.error('Failed to export Card Studio PNG:', err);
            toast.error('Could not generate the card image. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };

    const handleCopyPng = async () => {
        if (isExporting) return;
        if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
            toast.error('Clipboard image copy is not supported in this browser. Use Download instead.');
            return;
        }
        setIsExporting(true);
        try {
            const blob = await generatePngBlob();
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            toast.success('Card copied to clipboard!');
        } catch (err) {
            console.error('Failed to copy Card Studio PNG:', err);
            toast.error('Could not copy image. Try Download PNG instead.');
        } finally {
            setIsExporting(false);
        }
    };

    const renderRaceRow = (race: CardStudioRace, index: number) => (
        <div
            key={race.id}
            className={`group relative flex min-w-0 items-center gap-1.5 border p-2 sm:p-1.5 transition-colors ${
                focusedRaceIndex === index
                    ? 'border-[var(--accent-red)]/60 bg-[var(--bg-darker)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-darker)]'
            }`}
        >
            <span className="w-5 shrink-0 text-center font-oxanium text-[10px] text-[var(--text-muted)]">
                {String(index + 1).padStart(2, '0')}
            </span>

            <button
                type="button"
                onClick={() => setActiveFlagRaceId(prev => (prev === race.id ? null : race.id))}
                title="Click to change flag"
                className="relative shrink-0 border border-white/20 transition-transform hover:scale-105 hover:border-[var(--accent-yellow)]"
            >
                <CountryFlag country={race.countryCode} size="sm" className="!h-6 !w-9 !rounded-none !border-0" />
                <span className="absolute bottom-0 right-0 flex h-3 w-3 items-center justify-center bg-black/80 text-white">
                    <ChevronDown size={8} className="shrink-0" />
                </span>
            </button>

            {activeFlagRaceId === race.id && (
                <FlagPickerPopover
                    selectedCode={race.countryCode}
                    onSelect={(code, suggestedLabel) => handleUpdateRace(race.id, { countryCode: code, label: suggestedLabel })}
                    onClose={() => setActiveFlagRaceId(null)}
                />
            )}

            <input
                type="text"
                value={race.label}
                onChange={e => handleUpdateRace(race.id, { label: e.target.value.toUpperCase() })}
                maxLength={4}
                aria-label={`Round ${index + 1} label`}
                className="w-10 shrink-0 border-b border-transparent bg-transparent font-oxanium text-[11px] uppercase text-[var(--text-secondary)] focus:border-[var(--accent-red)] focus:text-white focus:outline-none"
            />

            <input
                ref={el => { resultInputRefs.current[index] = el; }}
                type="text"
                value={race.result}
                onFocus={() => setFocusedRaceIndex(index)}
                onChange={e => handleUpdateRace(race.id, { result: e.target.value })}
                onKeyDown={e => handleResultKeyDown(index, e)}
                placeholder="-"
                aria-label={`Round ${index + 1} result`}
                className="min-w-0 flex-1 border border-[var(--border-color)] bg-[var(--bg-panel)] px-1.5 py-1.5 sm:py-1 text-center font-display text-xs uppercase text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
            />

            {draft.mode === 'race' && draft.showSprints && (
                <input
                    type="text"
                    value={race.sprint}
                    onChange={e => handleUpdateRace(race.id, { sprint: e.target.value })}
                    placeholder="SP"
                    title="Sprint finish position"
                    aria-label={`Round ${index + 1} sprint result`}
                    className="w-10 shrink-0 border border-[var(--border-color)] bg-[var(--bg-panel)] px-1 py-1.5 sm:py-1 text-center font-oxanium text-[11px] uppercase text-[var(--accent-yellow)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-yellow)] focus:outline-none"
                />
            )}

            <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity sm:opacity-35 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                <button
                    type="button"
                    onClick={() => handleMoveRace(index, -1)}
                    disabled={index === 0}
                    title="Move up"
                    aria-label={`Move round ${index + 1} up`}
                    className="flex h-7 w-7 sm:h-5 sm:w-5 items-center justify-center text-[var(--text-muted)] hover:text-white disabled:opacity-25"
                >
                    <ArrowUp size={12} className="shrink-0" />
                </button>
                <button
                    type="button"
                    onClick={() => handleMoveRace(index, 1)}
                    disabled={index === draft.races.length - 1}
                    title="Move down"
                    aria-label={`Move round ${index + 1} down`}
                    className="flex h-7 w-7 sm:h-5 sm:w-5 items-center justify-center text-[var(--text-muted)] hover:text-white disabled:opacity-25"
                >
                    <ArrowDown size={12} className="shrink-0" />
                </button>
                <button
                    type="button"
                    onClick={() => handleRemoveRace(race.id)}
                    disabled={draft.races.length <= 1}
                    title="Remove race"
                    aria-label={`Remove round ${index + 1}`}
                    className="flex h-7 w-7 sm:h-5 sm:w-5 items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-red)] disabled:opacity-25"
                >
                    <Trash2 size={12} className="shrink-0" />
                </button>
            </div>
        </div>
    );

    const artworkProps = {
        mode: draft.mode as SeasonCardMode,
        season: draft.season || '2026',
        driverName: fullDriverName,
        teamId: draft.teamId,
        teamName: draft.teamName || 'My Team',
        teamColor: draft.teamColor,
        stats: previewStats,
        races: cardRaces,
        portraitUrl,
        customLogoUrl,
        logoInvertWhite: draft.logoInvertWhite,
        portraitPositionX: draft.portraitPositionX,
        portraitPositionY: draft.portraitPositionY,
        portraitZoom: draft.portraitZoom,
        portraitBrightness: draft.portraitBrightness,
        badgePrimaryOverride: draft.mode === 'qualifying'
            ? (draft.polesOverride.trim() || String(autoQuali.poles))
            : draft.wdcOverride.trim(),
        badgeSecondaryOverride: draft.mode === 'qualifying'
            ? (draft.avgOverride.trim() || autoQuali.avg)
            : (draft.ptsOverride.trim() || autoPoints.toLocaleString()),
    };

    return (
        <div className="min-w-0 space-y-4">
            {/* Compact Header */}
            <div className="flex flex-col gap-3 border-b border-[var(--border-color)] pb-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 border-l-4 border-[var(--accent-red)] pl-3 md:pl-4">
                    <div className="font-oxanium text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--accent-red)]">
                        CUSTOM CARD BUILDER // 100% LOCAL
                    </div>
                    <h1 className="font-display text-2xl md:text-4xl uppercase tracking-tight leading-none text-white mt-0.5">
                        CARD <span className="text-[var(--accent-red)]">STUDIO</span>
                    </h1>
                </div>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center shrink-0">
                    <div
                        role="group"
                        aria-label="Card mode"
                        className="grid w-full grid-cols-2 gap-1 border border-[var(--border-color)] bg-[var(--bg-darker)] p-1 sm:w-auto"
                    >
                        <button
                            type="button"
                            aria-pressed={draft.mode === 'race'}
                            onClick={() => updateDraft('mode', 'race')}
                            className={`flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 font-display text-xs leading-none uppercase tracking-wider transition-colors ${
                                draft.mode === 'race'
                                    ? 'bg-[var(--accent-red)] text-white'
                                    : 'text-[var(--text-secondary)] hover:text-white'
                            }`}
                        >
                            <Flag size={13} className="shrink-0" />
                            <span>RACE</span>
                        </button>
                        <button
                            type="button"
                            aria-pressed={draft.mode === 'qualifying'}
                            onClick={() => updateDraft('mode', 'qualifying')}
                            className={`flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 font-display text-xs leading-none uppercase tracking-wider transition-colors ${
                                draft.mode === 'qualifying'
                                    ? 'bg-[var(--accent-red)] text-white'
                                    : 'text-[var(--text-secondary)] hover:text-white'
                            }`}
                        >
                            <Timer size={13} className="shrink-0" />
                            <span>QUALI</span>
                        </button>
                    </div>

                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                        <button
                            type="button"
                            onClick={handleLoadExample}
                            className="inline-flex items-center justify-center gap-1.5 border border-[var(--accent-yellow)]/50 bg-[var(--accent-yellow)]/10 px-3 py-2 font-oxanium text-[10px] font-bold leading-none uppercase tracking-wider text-[var(--accent-yellow)] transition-colors hover:bg-[var(--accent-yellow)] hover:text-black"
                        >
                            <Sparkles size={13} className="shrink-0" />
                            <span>Example</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleResetAll}
                            className="inline-flex items-center justify-center gap-1.5 border border-[var(--border-color)] bg-[var(--bg-panel)] px-3 py-2 font-oxanium text-[10px] leading-none uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:border-white/40 hover:text-white"
                        >
                            <RotateCcw size={13} className="shrink-0" />
                            <span>Reset</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile View Switcher */}
            <div className="grid grid-cols-2 gap-1 border border-[var(--border-color)] bg-[var(--bg-darker)] p-1 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileTab('editor')}
                    className={`flex items-center justify-center py-2.5 font-display text-xs leading-none uppercase tracking-wider transition-colors ${
                        mobileTab === 'editor' ? 'bg-[var(--accent-red)] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                >
                    EDITOR
                </button>
                <button
                    type="button"
                    onClick={() => setMobileTab('preview')}
                    className={`flex items-center justify-center py-2.5 font-display text-xs leading-none uppercase tracking-wider transition-colors ${
                        mobileTab === 'preview' ? 'bg-[var(--accent-red)] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                >
                    PREVIEW
                </button>
            </div>

            {/* Main 2-Column Studio */}
            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_440px]">
                {/* Left Column: Editor */}
                <div className={`min-w-0 space-y-4 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}>
                    {/* Panel 1: Driver & Team */}
                    <section className="min-w-0 border border-[var(--border-color)] bg-[var(--bg-panel)] p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2">
                            <h2 className="font-oxanium text-xs font-bold uppercase tracking-[0.18em] text-white">
                                <span className="text-[var(--accent-red)]">01 //</span> Driver & Team
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowTeamCustomize(prev => !prev)}
                                className="inline-flex items-center justify-center gap-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wider text-[var(--text-secondary)] hover:text-white"
                            >
                                <SlidersHorizontal size={11} className="shrink-0" />
                                <span className="sm:hidden">{showTeamCustomize ? 'Hide' : 'Customize'}</span>
                                <span className="hidden sm:inline">{showTeamCustomize ? 'Hide logo/color' : 'Customize / Upload PNG'}</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[95px_1fr_1fr]">
                            <label className="space-y-1">
                                <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Season</span>
                                <input
                                    type="text"
                                    value={draft.season}
                                    onChange={e => updateDraft('season', e.target.value)}
                                    maxLength={8}
                                    placeholder="2026"
                                    className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white focus:border-[var(--accent-red)] focus:outline-none"
                                />
                            </label>
                            <label className="space-y-1">
                                <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">First Name</span>
                                <input
                                    type="text"
                                    value={draft.firstName}
                                    onChange={e => updateDraft('firstName', e.target.value)}
                                    placeholder="Charles"
                                    className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white focus:border-[var(--accent-red)] focus:outline-none"
                                />
                            </label>
                            <label className="space-y-1">
                                <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Last Name</span>
                                <input
                                    type="text"
                                    value={draft.lastName}
                                    onChange={e => updateDraft('lastName', e.target.value)}
                                    placeholder="Leclerc"
                                    className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm uppercase text-white focus:border-[var(--accent-red)] focus:outline-none"
                                />
                            </label>
                        </div>

                        {/* Badge Overrides */}
                        <div className="grid grid-cols-2 gap-2.5">
                            {draft.mode === 'race' ? (
                                <>
                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">WDC Rank (e.g. 1, 2, 3)</span>
                                        <input
                                            type="text"
                                            value={draft.wdcOverride}
                                            onChange={e => updateDraft('wdcOverride', e.target.value)}
                                            placeholder="—"
                                            className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                            Points <span className="text-[var(--accent-yellow)]">(Auto: {autoPoints})</span>
                                        </span>
                                        <input
                                            type="text"
                                            value={draft.ptsOverride}
                                            onChange={e => updateDraft('ptsOverride', e.target.value)}
                                            placeholder={String(autoPoints)}
                                            className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                                        />
                                    </label>
                                </>
                            ) : (
                                <>
                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                            Poles <span className="text-[var(--accent-yellow)]">(Auto: {autoQuali.poles})</span>
                                        </span>
                                        <input
                                            type="text"
                                            value={draft.polesOverride}
                                            onChange={e => updateDraft('polesOverride', e.target.value)}
                                            placeholder={String(autoQuali.poles)}
                                            className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                            Avg Quali <span className="text-[var(--accent-yellow)]">(Auto: {autoQuali.avg})</span>
                                        </span>
                                        <input
                                            type="text"
                                            value={draft.avgOverride}
                                            onChange={e => updateDraft('avgOverride', e.target.value)}
                                            placeholder={autoQuali.avg}
                                            className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                                        />
                                    </label>
                                </>
                            )}
                        </div>

                        {/* Team Presets */}
                        <div className="flex flex-wrap gap-1.5">
                            {STUDIO_TEAM_PRESETS.map(team => {
                                const active = draft.teamId === team.id;
                                return (
                                    <button
                                        key={team.id}
                                        type="button"
                                        onClick={() => handleSelectTeam(team.id)}
                                        className={`inline-flex items-center gap-1.5 border px-2 py-1 font-oxanium text-[10px] uppercase tracking-wide transition-colors ${
                                            active
                                                ? 'border-white bg-[var(--bg-darker)] text-white'
                                                : 'border-[var(--border-color)] bg-[var(--bg-darker)]/60 text-[var(--text-secondary)] hover:border-white/40 hover:text-white'
                                        }`}
                                    >
                                        <span className="h-2 w-2 shrink-0" style={{ backgroundColor: team.accent }} />
                                        <span>{team.name}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Collapsible Team Customization & Custom Transparent PNG Logo */}
                        {showTeamCustomize && (
                            <div className="space-y-3 border-t border-[var(--border-color)] pt-3">
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_auto]">
                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Team Label</span>
                                        <input
                                            type="text"
                                            value={draft.teamName}
                                            onChange={e => updateDraft('teamName', e.target.value)}
                                            placeholder="My Team"
                                            className="w-full border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-ui text-xs text-white focus:border-[var(--accent-red)] focus:outline-none"
                                        />
                                    </label>

                                    <label className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Accent</span>
                                        <div className="flex h-[30px] items-center gap-2 border border-[var(--border-color)] bg-[var(--bg-darker)] px-2">
                                            <input
                                                type="color"
                                                value={draft.teamColor}
                                                onChange={e => updateDraft('teamColor', e.target.value)}
                                                className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                                                aria-label="Team accent color"
                                            />
                                            <span className="font-oxanium text-[10px] uppercase text-[var(--text-secondary)]">{draft.teamColor}</span>
                                        </div>
                                    </label>

                                    <div className="space-y-1">
                                        <span className="block font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Custom Logo</span>
                                        <div className="flex h-[30px] items-center gap-1.5">
                                            <input
                                                ref={logoInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleLogoFile}
                                                className="hidden"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => logoInputRef.current?.click()}
                                                className="inline-flex h-full items-center gap-1.5 border border-[var(--border-sharp)] bg-[var(--bg-darker)] px-2.5 font-oxanium text-[10px] uppercase tracking-wider text-white hover:border-[var(--accent-red)]"
                                            >
                                                <Upload size={11} />
                                                <span>{customLogoUrl ? 'Change' : 'Upload PNG'}</span>
                                            </button>
                                            {customLogoUrl && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCustomLogoUrl(null)}
                                                    title="Remove custom logo"
                                                    className="flex h-full w-7 items-center justify-center border border-[var(--border-color)] bg-[var(--bg-darker)] text-[var(--text-secondary)] hover:border-[var(--accent-red)] hover:text-[var(--accent-red)]"
                                                >
                                                    <X size={12} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="inline-flex cursor-pointer items-center gap-2 font-oxanium text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
                                        <input
                                            type="checkbox"
                                            checked={draft.logoInvertWhite}
                                            onChange={e => updateDraft('logoInvertWhite', e.target.checked)}
                                            className="accent-[var(--accent-red)]"
                                        />
                                        <span>Invert logo to white</span>
                                    </label>

                                    {customLogoUrl && (
                                        <div className="flex items-center gap-2">
                                            <div className={`flex h-9 w-16 items-center justify-center border border-[var(--border-sharp)] p-1 ${CHECKERBOARD_CLASS}`}>
                                                <img
                                                    src={customLogoUrl}
                                                    alt="Uploaded logo alpha preview"
                                                    className="max-h-full max-w-full object-contain"
                                                    style={draft.logoInvertWhite ? { filter: 'brightness(0) invert(1)' } : undefined}
                                                />
                                            </div>
                                            <span className="font-oxanium text-[9px] uppercase text-[var(--text-muted)]">Alpha preserved</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Panel 2: Driver Photo */}
                    <section className="min-w-0 border border-[var(--border-color)] bg-[var(--bg-panel)] p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2">
                            <h2 className="font-oxanium text-xs font-bold uppercase tracking-[0.2em] text-white">
                                <span className="text-[var(--accent-red)]">02 //</span> Driver Photo
                            </h2>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPortraitPresets(prev => !prev)}
                                    className="inline-flex items-center gap-1 border border-[var(--border-color)] bg-[var(--bg-darker)] px-2 py-1 font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--accent-yellow)] hover:text-white"
                                >
                                    <Users size={11} />
                                    <span>{showPortraitPresets ? 'Hide F1 Grid' : 'F1 Driver Photos'}</span>
                                </button>
                                {portraitUrl && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPortraitUrl(null);
                                            setDraft(prev => ({
                                                ...prev,
                                                portraitPositionX: 50,
                                                portraitPositionY: 0,
                                                portraitZoom: 1,
                                                portraitBrightness: 100,
                                            }));
                                        }}
                                        className="font-oxanium text-[10px] uppercase tracking-wider text-[var(--accent-red)] hover:underline"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        </div>

                        <input
                            ref={portraitInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handlePortraitFile}
                            className="hidden"
                        />

                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => portraitInputRef.current?.click()}
                            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); portraitInputRef.current?.click(); } }}
                            onDragOver={e => { e.preventDefault(); setIsDraggingPortrait(true); }}
                            onDragLeave={() => setIsDraggingPortrait(false)}
                            onDrop={handlePortraitDrop}
                            className={`flex cursor-pointer items-center gap-3 border border-dashed p-3 transition-colors ${
                                isDraggingPortrait
                                    ? 'border-[var(--accent-red)] bg-[var(--accent-red)]/10'
                                    : 'border-[var(--border-sharp)] bg-[var(--bg-darker)] hover:border-white/50'
                            }`}
                        >
                            {portraitUrl ? (
                                <img src={portraitUrl} alt="Uploaded driver" className="h-14 w-12 shrink-0 border border-[var(--border-color)] object-cover object-top" />
                            ) : (
                                <div className="flex h-14 w-12 shrink-0 items-center justify-center border border-[var(--border-color)] bg-[var(--bg-panel)] text-[var(--text-muted)]">
                                    <ImagePlus size={20} />
                                </div>
                            )}
                            <div className="min-w-0">
                                <div className="font-display text-xs uppercase text-white">
                                    {portraitUrl ? 'Replace driver photo (or drag onto preview)' : 'Drop a photo here or click to upload'}
                                </div>
                                <div className="mt-0.5 font-ui text-[11px] text-[var(--text-secondary)]">
                                    PNG, JPG, WebP · Processed locally, lossless quality.
                                </div>
                            </div>
                        </div>

                        {/* Built-in F1 Portrait Picker */}
                        {showPortraitPresets && (
                            <div className="space-y-2 border border-[var(--border-color)] bg-[var(--bg-darker)] p-2.5">
                                <div className="relative">
                                    <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                                    <input
                                        type="text"
                                        value={portraitQuery}
                                        onChange={e => setPortraitQuery(e.target.value)}
                                        placeholder="Search F1 driver..."
                                        className="w-full border border-[var(--border-color)] bg-[var(--bg-panel)] py-1 pl-7 pr-2 font-ui text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-red)] focus:outline-none"
                                    />
                                </div>
                                <div className="grid max-h-44 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-5">
                                    {filteredPortraits.map(p => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => {
                                                setPortraitUrl(p.url);
                                                setDraft(prev => ({
                                                    ...prev,
                                                    portraitPositionX: 50,
                                                    portraitPositionY: 0,
                                                    portraitZoom: 1,
                                                    portraitBrightness: 100,
                                                }));
                                                setShowPortraitPresets(false);
                                            }}
                                            className={`group overflow-hidden border bg-[var(--bg-panel)] p-1 text-center transition-colors ${
                                                portraitUrl === p.url ? 'border-[var(--accent-red)]' : 'border-[var(--border-color)] hover:border-white/50'
                                            }`}
                                        >
                                            <img src={p.url} alt={p.name} className="mx-auto h-12 w-full object-cover object-top" />
                                            <div className="mt-1 truncate font-oxanium text-[9px] uppercase text-[var(--text-secondary)] group-hover:text-white">
                                                {p.name.split(' ').slice(-1)[0]}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {portraitUrl && (
                            <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <label className="space-y-1">
                                        <div className="flex justify-between font-oxanium text-[9px] uppercase text-[var(--text-muted)]">
                                            <span>X</span>
                                            <span className="text-white">{draft.portraitPositionX}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={0}
                                            max={100}
                                            value={draft.portraitPositionX}
                                            onChange={e => updateDraft('portraitPositionX', Number(e.target.value))}
                                            className="w-full accent-[var(--accent-red)]"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <div className="flex justify-between font-oxanium text-[9px] uppercase text-[var(--text-muted)]">
                                            <span>Y</span>
                                            <span className="text-white">{draft.portraitPositionY}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={0}
                                            max={100}
                                            value={draft.portraitPositionY}
                                            onChange={e => updateDraft('portraitPositionY', Number(e.target.value))}
                                            className="w-full accent-[var(--accent-red)]"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <div className="flex justify-between font-oxanium text-[9px] uppercase text-[var(--text-muted)]">
                                            <span>Zoom</span>
                                            <span className="text-white">{draft.portraitZoom.toFixed(2)}x</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={1}
                                            max={2}
                                            step={0.05}
                                            value={draft.portraitZoom}
                                            onChange={e => updateDraft('portraitZoom', Number(e.target.value))}
                                            className="w-full accent-[var(--accent-red)]"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <div className="flex justify-between font-oxanium text-[9px] uppercase text-[var(--text-muted)]">
                                            <span>Light</span>
                                            <span className="text-white">{draft.portraitBrightness}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={50}
                                            max={120}
                                            step={5}
                                            value={draft.portraitBrightness}
                                            onChange={e => updateDraft('portraitBrightness', Number(e.target.value))}
                                            className="w-full accent-[var(--accent-red)]"
                                        />
                                    </label>
                                </div>
                                <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-ui">
                                    <span>Tip: drag directly on the preview image to pan.</span>
                                    <button
                                        type="button"
                                        onClick={() => setDraft(prev => ({
                                            ...prev,
                                            portraitPositionX: 50,
                                            portraitPositionY: 0,
                                            portraitZoom: 1,
                                            portraitBrightness: 100,
                                        }))}
                                        className="font-oxanium uppercase hover:text-white"
                                    >
                                        Reset Framing
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Panel 3: Calendar & Results */}
                    <section className="min-w-0 border border-[var(--border-color)] bg-[var(--bg-panel)] p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2">
                            <h2 className="font-oxanium text-xs font-bold uppercase tracking-[0.18em] text-white">
                                <span className="text-[var(--accent-red)]">03 //</span> Calendar ({draft.races.length})
                            </h2>
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setShowQuickPaste(prev => !prev)}
                                    className="inline-flex items-center justify-center gap-1 border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--accent-yellow)] hover:text-white"
                                >
                                    <ClipboardPaste size={11} className="shrink-0" />
                                    <span>Quick Paste</span>
                                </button>
                                {draft.mode === 'race' && (
                                    <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wider text-[var(--text-secondary)]">
                                        <input
                                            type="checkbox"
                                            checked={draft.showSprints}
                                            onChange={e => updateDraft('showSprints', e.target.checked)}
                                            className="accent-[var(--accent-red)]"
                                        />
                                        <span>Sprints</span>
                                    </label>
                                )}
                                <button
                                    type="button"
                                    onClick={handleClearResults}
                                    className="inline-flex items-center justify-center border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wider text-[var(--text-secondary)] hover:border-white/40 hover:text-white"
                                >
                                    Clear
                                </button>
                                <button
                                    type="button"
                                    onClick={handleAddRace}
                                    className="inline-flex items-center justify-center gap-1 border border-[var(--accent-red)]/60 bg-[var(--accent-red)]/10 px-2.5 py-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wider text-white hover:bg-[var(--accent-red)]"
                                >
                                    <Plus size={12} className="shrink-0" />
                                    <span>Add GP</span>
                                </button>
                            </div>
                        </div>

                        {/* Calendar Presets */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide sm:flex-wrap sm:overflow-visible sm:pb-0">
                            <span className="mr-0.5 shrink-0 font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Presets:</span>
                            {CALENDAR_PRESETS.map(preset => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleApplyPreset(preset.id)}
                                    className="shrink-0 border border-[var(--border-color)] bg-[var(--bg-darker)] px-2.5 py-1.5 font-oxanium text-[10px] leading-none uppercase tracking-wide text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-yellow)] hover:text-white"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>

                        {/* Quick Paste Box */}
                        {showQuickPaste && (
                            <div className="flex flex-col gap-2 border border-[var(--accent-yellow)]/40 bg-[var(--bg-darker)] p-2.5 sm:flex-row">
                                <input
                                    type="text"
                                    value={bulkText}
                                    onChange={e => setBulkText(e.target.value)}
                                    placeholder="Paste results: 1, 2, DNF, 4, 1, 3..."
                                    className="flex-1 border border-[var(--border-color)] bg-[var(--bg-panel)] px-2.5 py-1.5 font-ui text-xs text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-yellow)] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleApplyBulkPaste}
                                    className="border border-[var(--accent-yellow)] bg-[var(--accent-yellow)] px-3 py-1.5 font-oxanium text-[10px] font-bold uppercase tracking-wider text-black hover:opacity-90"
                                >
                                    Apply
                                </button>
                            </div>
                        )}

                        {/* Quick Fill Chips */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-oxanium text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                Quick fill R{String(focusedRaceIndex + 1).padStart(2, '0')}:
                            </span>
                            {QUICK_CHIPS.map(chip => (
                                <button
                                    key={chip}
                                    type="button"
                                    onClick={() => handleQuickChip(chip)}
                                    className={`min-w-[30px] border px-2 py-1 font-display text-[10px] uppercase transition-colors ${
                                        chip === '1'
                                            ? 'border-[#ffd451]/40 bg-[#ffd451]/10 text-[#ffd451] hover:bg-[#ffd451] hover:text-black'
                                            : chip === 'DNF' || chip === 'DNS' || chip === 'DSQ'
                                                ? 'border-[#ff3545]/40 bg-[#ff3545]/10 text-[#ff3545] hover:bg-[#ff3545] hover:text-white'
                                                : 'border-[var(--border-color)] bg-[var(--bg-darker)] text-white hover:border-white/50'
                                    }`}
                                >
                                    {chip}
                                </button>
                            ))}
                        </div>

                        {/* 2-Column Race Grid matching the Card's vertical flow */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                {leftRaces.map((race, idx) => renderRaceRow(race, idx))}
                            </div>
                            <div className="space-y-1.5">
                                {rightRaces.map((race, idx) => renderRaceRow(race, splitIndex + idx))}
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right Column: Viewport-Fit Sticky Live Preview */}
                <div className={`min-w-0 ${mobileTab === 'editor' ? 'hidden lg:block' : ''}`}>
                    <div className="space-y-2.5 lg:sticky lg:top-20">
                        <div className="flex items-center justify-between border border-[var(--border-color)] bg-[var(--bg-panel)] px-3 py-1.5">
                            <span className="font-oxanium text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                                LIVE PREVIEW · {draft.mode === 'qualifying' ? 'QUALI' : 'RACE'}
                            </span>
                            <span className="font-oxanium text-[10px] text-[var(--text-muted)]">
                                {ART_WIDTH * 2} × {cardHeight * 2} PX
                            </span>
                        </div>

                        <div
                            ref={previewContainerRef}
                            onDragOver={e => { e.preventDefault(); setIsDraggingPreview(true); }}
                            onDragLeave={() => setIsDraggingPreview(false)}
                            onDrop={handlePortraitDrop}
                            className="flex w-full items-center justify-center"
                        >
                            <div
                                onPointerDown={handlePreviewPointerDown}
                                onPointerMove={handlePreviewPointerMove}
                                onPointerUp={handlePreviewPointerUp}
                                onPointerCancel={handlePreviewPointerUp}
                                className={`relative overflow-hidden border bg-[#070b10] transition-colors ${
                                    isDraggingPreview ? 'border-[var(--accent-red)]' : 'border-[var(--border-sharp)]'
                                } ${portraitUrl ? 'cursor-grab active:cursor-grabbing' : ''}`}
                                style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
                            >
                                <div
                                    style={{
                                        width: `${ART_WIDTH}px`,
                                        height: `${cardHeight}px`,
                                        transform: `scale(${previewScale})`,
                                        transformOrigin: 'top left',
                                    }}
                                >
                                    <SeasonCardArtwork {...artworkProps} />
                                </div>

                                {!portraitUrl && (
                                    <button
                                        type="button"
                                        onClick={() => portraitInputRef.current?.click()}
                                        className="pointer-events-auto absolute bottom-[22%] right-[6%] top-[16%] flex w-[40%] flex-col items-center justify-center gap-2 border border-dashed border-white/25 bg-black/25 px-3 text-center text-white/70 transition-colors hover:border-[var(--accent-red)] hover:text-white"
                                    >
                                        <ImagePlus size={22} />
                                        <span className="font-oxanium text-[10px] uppercase tracking-wider">Drop driver photo here</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-[1fr_auto] gap-2">
                            <button
                                type="button"
                                onClick={() => void handleExportPng()}
                                disabled={isExporting}
                                className="flex items-center justify-center gap-2 border border-[var(--accent-red)] bg-[var(--accent-red)] px-4 py-3 sm:py-2.5 font-display text-xs sm:text-sm font-bold leading-none uppercase tracking-wider text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Download size={15} className="shrink-0" />
                                <span>{isExporting ? 'GENERATING...' : 'DOWNLOAD PNG (2X)'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleCopyPng()}
                                disabled={isExporting}
                                title="Copy card image to clipboard"
                                className="inline-flex items-center justify-center gap-1.5 border border-[var(--border-sharp)] bg-[var(--bg-panel)] px-3.5 py-3 sm:py-2.5 font-display text-xs leading-none uppercase tracking-wider text-white transition-colors hover:border-[var(--accent-yellow)] hover:text-[var(--accent-yellow)] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Copy size={14} className="shrink-0" />
                                <span>COPY</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Off-screen unscaled export surface */}
            <div aria-hidden="true" className="pointer-events-none fixed left-[-15000px] top-0 z-[-1]">
                <SeasonCardArtwork {...artworkProps} cardRef={exportRef} />
            </div>
        </div>
    );
}
