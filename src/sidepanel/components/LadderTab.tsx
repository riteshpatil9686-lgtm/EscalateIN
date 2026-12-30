import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  BadgeCheck,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Landmark,
  Mail,
  MessageSquare,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { BrandEscalation, DirectoryCategory, NchPartner } from '../../types';
import { getActiveTabInfo } from '../../lib/chromeBridge';
import {
  buildGoogleOfficerSearchUrl,
  DIRECTORY_CATEGORIES,
  ESCALATION_DIRECTORY,
  extractHostname,
  LEVEL4_GOVT_PORTALS,
  matchBrandByName,
  matchBrandByUrl,
  NCH_CONVERGENCE_PARTNERS,
  searchNchPartners,
} from '../../lib/directory';

export interface CustomCompanyPayload {
  legalName: string;
  registeredAddress: string;
  officerEmail: string;
}

interface LadderTabProps {
  activeCaseBrandName: string;
  activeCaseLegalName: string;
  activeCaseAddress: string;
  activeCaseCustomEmail: string;
  selectedBrandId: string | null;
  initialSearchQuery?: string | null;
  onConsumeInitialSearch?: () => void;
  onSelectBrandForDrafts: (brand: BrandEscalation) => void;
  onSelectNchPartner: (partner: NchPartner) => Promise<void>;
  onSaveCustomCompany: (payload: CustomCompanyPayload) => Promise<void>;
}

export const LadderTab: React.FC<LadderTabProps> = ({
  activeCaseBrandName,
  activeCaseLegalName,
  activeCaseAddress,
  activeCaseCustomEmail,
  selectedBrandId,
  initialSearchQuery,
  onConsumeInitialSearch,
  onSelectBrandForDrafts,
  onSelectNchPartner,
  onSaveCustomCompany,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | DirectoryCategory>('All');
  const [detectedBrandId, setDetectedBrandId] = useState<string | null>(null);
  const [detectedHost, setDetectedHost] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showNchPreviewWhenEmpty, setShowNchPreviewWhenEmpty] = useState(false);
  const [showManualFallback, setShowManualFallback] = useState(false);

  // Unlisted company quick-save form state
  const [customLegalName, setCustomLegalName] = useState(activeCaseLegalName);
  const [customAddress, setCustomAddress] = useState(activeCaseAddress);
  const [customEmail, setCustomEmail] = useState(activeCaseCustomEmail);
  const [savingCustom, setSavingCustom] = useState(false);

  const level4Ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCustomLegalName(activeCaseLegalName);
    setCustomAddress(activeCaseAddress);
    setCustomEmail(activeCaseCustomEmail);
  }, [activeCaseLegalName, activeCaseAddress, activeCaseCustomEmail]);

  // Apply pre-filled search query when user clicks "Open Ladder →" from an unlisted company notice
  useEffect(() => {
    if (initialSearchQuery && initialSearchQuery.trim()) {
      setSearchQuery(initialSearchQuery.trim());
      setActiveCategory('All');
      onConsumeInitialSearch?.();
    }
  }, [initialSearchQuery, onConsumeInitialSearch]);

  const caseMatchedBrand = useMemo(
    () => matchBrandByName(activeCaseBrandName),
    [activeCaseBrandName]
  );

  const runDetectSite = useCallback(async () => {
    setDetecting(true);
    try {
      const res = await getActiveTabInfo();
      if (res.ok && res.data.url) {
        const host = extractHostname(res.data.url);
        setDetectedHost(host);
        const match = matchBrandByUrl(res.data.url);
        if (match) {
          setDetectedBrandId(match.id);
          setExpandedIds((prev) => ({ ...prev, [match.id]: true }));
        } else {
          setDetectedBrandId(null);
        }
      } else {
        setDetectedHost(null);
        setDetectedBrandId(null);
      }
    } finally {
      setDetecting(false);
    }
  }, []);

  useEffect(() => {
    void runDetectSite();
  }, [runDetectSite]);

  useEffect(() => {
    const autoId = selectedBrandId || caseMatchedBrand?.id;
    if (autoId) {
      setExpandedIds((prev) => ({ ...prev, [autoId]: true }));
    }
  }, [selectedBrandId, caseMatchedBrand]);

  const scrollToLevel4 = () => {
    level4Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // Clipboard denied
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Tier 1: Curated 25 major brands
  const filteredCurated = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = ESCALATION_DIRECTORY.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.domains.some((d) => d.toLowerCase().includes(q)) ||
        (item.level1.email?.toLowerCase().includes(q) ?? false) ||
        (item.level2.email?.toLowerCase().includes(q) ?? false) ||
        (item.level3.email?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...filtered].sort((a, b) => {
      const score = (item: BrandEscalation): number => {
        if (item.id === detectedBrandId) return 0;
        if (item.id === selectedBrandId) return 1;
        if (caseMatchedBrand && item.id === caseMatchedBrand.id) return 2;
        return 3;
      };
      return score(a) - score(b);
    });
  }, [searchQuery, activeCategory, detectedBrandId, selectedBrandId, caseMatchedBrand]);

  // Tier 2: ~2,345 Official NCH Convergence Partners
  const nchSearchResult = useMemo(() => {
    if (!searchQuery.trim() && !showNchPreviewWhenEmpty) {
      return { matches: [] as NchPartner[], totalCount: NCH_CONVERGENCE_PARTNERS.length };
    }
    return searchNchPartners(searchQuery, 25);
  }, [searchQuery, showNchPreviewWhenEmpty]);

  const isSearching = searchQuery.trim().length > 0;
  const zeroMatchesAcrossBothTiers =
    isSearching && filteredCurated.length === 0 && nchSearchResult.matches.length === 0;

  // Pre-fill custom legal name from search query when fallback card opens with blank name
  useEffect(() => {
    if (zeroMatchesAcrossBothTiers && !customLegalName.trim()) {
      setCustomLegalName(searchQuery.trim());
    }
  }, [zeroMatchesAcrossBothTiers, searchQuery, customLegalName]);

  const detectedBrandObj = useMemo(
    () => ESCALATION_DIRECTORY.find((b) => b.id === detectedBrandId) ?? null,
    [detectedBrandId]
  );

  const handleUseNchPartnerClick = async (partner: NchPartner) => {
    await onSelectNchPartner(partner);
    window.setTimeout(() => scrollToLevel4(), 120);
  };

  const handleCustomSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const legal = customLegalName.trim() || searchQuery.trim();
    if (!legal) return;
    setSavingCustom(true);
    try {
      await onSaveCustomCompany({
        legalName: legal,
        registeredAddress: customAddress.trim(),
        officerEmail: customEmail.trim(),
      });
    } finally {
      setSavingCustom(false);
    }
  };

  const googleSearchTerm = searchQuery.trim() || customLegalName.trim() || activeCaseBrandName || 'company';

  return (
    <div className="space-y-3 pb-3">
      {/* Site Auto-Detection + Unified 2-Tier Search */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Globe className="h-4 w-4 shrink-0 text-sage dark:text-sage-mint" />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold tracking-tight text-ink dark:text-ink-light">
                {detectedBrandObj
                  ? `Detected: ${detectedBrandObj.brand}`
                  : 'Site Auto-Detection'}
              </div>
              <div className="truncate text-[10px] text-ink-muted dark:text-ink-lightMuted">
                {detectedBrandObj && detectedHost
                  ? `Matched ${detectedHost} — pinned below`
                  : detectedHost
                    ? `Active tab: ${detectedHost}`
                    : 'Open any brand site to auto-detect contacts'}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={detecting}
            onClick={() => void runDetectSite()}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-parchment-subtle px-2 py-1.5 text-[11px] font-semibold text-ink transition hover:bg-parchment-line disabled:opacity-60 dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line"
          >
            <RefreshCw className={`h-3 w-3 ${detecting ? 'animate-spin' : ''}`} />
            <span>Detect Site</span>
          </button>
        </div>

        {/* Unified 2-Tier Search Input */}
        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search 25 curated + ${NCH_CONVERGENCE_PARTNERS.length.toLocaleString('en-IN')} NCH partners...`}
            className="w-full rounded-lg border border-parchment-line bg-parchment/70 py-1.5 pl-8 pr-7 text-xs text-ink outline-none transition placeholder:text-ink-faint focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint dark:focus:bg-forest-card"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink dark:hover:text-ink-light"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills (Tier 1) */}
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
              activeCategory === 'All'
                ? 'bg-sage text-white dark:bg-sage-mid'
                : 'bg-parchment-subtle text-ink-muted hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-lightMuted dark:hover:bg-forest-line'
            }`}
          >
            All ({ESCALATION_DIRECTORY.length})
          </button>
          {DIRECTORY_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-sage text-white dark:bg-sage-mid'
                    : 'bg-parchment-subtle text-ink-muted hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-lightMuted dark:hover:bg-forest-line'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* TIER 1: Curated Major Brands with L1/L2/L3 Officer Emails */}
      {filteredCurated.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5 text-[11px]">
            <span className="font-bold text-ink dark:text-ink-light">
              Tier 1 — Curated Escalation Officers ({filteredCurated.length})
            </span>
            <span className="text-[10px] text-ink-faint dark:text-ink-lightMuted">
              Full L1–L3 emails
            </span>
          </div>

          {filteredCurated.map((brand) => {
            const isDetected = brand.id === detectedBrandId;
            const isSelected = brand.id === selectedBrandId;
            const isCaseMatch = caseMatchedBrand?.id === brand.id;
            const expanded = Boolean(expandedIds[brand.id]);

            return (
              <article
                key={brand.id}
                className={`overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgba(26,33,30,0.06)] transition dark:bg-forest-card dark:shadow-none ${
                  isDetected
                    ? 'ring-1 ring-sage dark:ring-sage-mint'
                    : isSelected
                      ? 'ring-1 ring-sage/60 dark:ring-sage-mint/60'
                      : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(brand.id)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-parchment/60 dark:hover:bg-forest-subtle/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-ink dark:text-ink-light">
                        {brand.brand}
                      </span>
                      <span className="rounded bg-parchment-subtle px-1.5 py-0.5 text-[9px] font-semibold text-ink-muted dark:bg-forest-subtle dark:text-ink-lightMuted">
                        {brand.category}
                      </span>
                      {isDetected && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-sage-tint px-1.5 py-0.5 text-[9px] font-bold text-sage dark:bg-sage-darkTint dark:text-sage-mint">
                          <Sparkles className="h-2.5 w-2.5" />
                          Detected on current tab
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded bg-sage px-1.5 py-0.5 text-[9px] font-bold text-white dark:bg-sage-mid">
                          Selected for Drafts
                        </span>
                      )}
                      {!isSelected && isCaseMatch && (
                        <span className="rounded bg-sage-tint px-1.5 py-0.5 text-[9px] font-semibold text-sage dark:bg-sage-darkTint dark:text-sage-mint">
                          Active Case
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-ink-muted dark:text-ink-lightMuted">
                      {brand.domains.join(' • ')}
                      {brand.level2.email ? ` • L2: ${brand.level2.email}` : ''}
                    </div>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-ink-faint" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-ink-faint" />
                  )}
                </button>

                {expanded && (
                  <div className="divide-y divide-parchment-line border-t border-parchment-line px-3 dark:divide-forest-line dark:border-forest-line">
                    {/* Level 1 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
                          Level 1 — Customer Support
                        </span>
                        {brand.level1.portalUrl && (
                          <a
                            href={brand.level1.portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
                          >
                            <span>Portal</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="mt-1 space-y-1 text-[11px]">
                        {brand.level1.email && (
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="flex min-w-0 items-center gap-1.5 truncate text-ink dark:text-ink-light">
                              <Mail className="h-3 w-3 shrink-0 text-ink-faint" />
                              <span className="truncate font-mono text-[11px]">
                                {brand.level1.email}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(brand.level1.email!, `${brand.id}-l1`)}
                              className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted hover:bg-parchment-subtle dark:text-ink-lightMuted dark:hover:bg-forest-subtle"
                            >
                              {copiedKey === `${brand.id}-l1` ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-sage dark:text-sage-mint" />
                                  <span className="text-sage dark:text-sage-mint">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                        {brand.level1.phone && (
                          <div className="flex items-center gap-1.5 text-[10px] text-ink-muted dark:text-ink-lightMuted">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{brand.level1.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Level 2 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amberAlert dark:text-amberAlert-darkText">
                          Level 2 — Grievance Officer
                        </span>
                        {brand.level2.sla && (
                          <span className="rounded bg-amberAlert-soft px-1.5 py-0.5 text-[9px] font-semibold text-amberAlert dark:bg-amberAlert-darkSoft dark:text-amberAlert-darkText">
                            SLA: {brand.level2.sla}
                          </span>
                        )}
                      </div>
                      {brand.level2.email && (
                        <div className="mt-1 flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-ink dark:text-ink-light">
                            <Mail className="h-3 w-3 shrink-0 text-amberAlert dark:text-amberAlert-darkText" />
                            <span className="truncate font-mono text-[11px] font-semibold">
                              {brand.level2.email}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(brand.level2.email!, `${brand.id}-l2`)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted hover:bg-parchment-subtle dark:text-ink-lightMuted dark:hover:bg-forest-subtle"
                          >
                            {copiedKey === `${brand.id}-l2` ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-sage dark:text-sage-mint" />
                                <span className="text-sage dark:text-sage-mint">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                      {brand.level2.notes && (
                        <p className="mt-1 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
                          {brand.level2.notes}
                        </p>
                      )}
                    </div>

                    {/* Level 3 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sage dark:text-sage-mint">
                          Level 3 — Nodal / Appellate Officer
                        </span>
                        {brand.level3.portalUrl && (
                          <a
                            href={brand.level3.portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
                          >
                            <span>Portal</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      {brand.level3.email && (
                        <div className="mt-1 flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-ink dark:text-ink-light">
                            <Mail className="h-3 w-3 shrink-0 text-sage dark:text-sage-mint" />
                            <span className="truncate font-mono text-[11px] font-semibold">
                              {brand.level3.email}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(brand.level3.email!, `${brand.id}-l3`)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted hover:bg-parchment-subtle dark:text-ink-lightMuted dark:hover:bg-forest-subtle"
                          >
                            {copiedKey === `${brand.id}-l3` ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-sage dark:text-sage-mint" />
                                <span className="text-sage dark:text-sage-mint">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                      {brand.level3.notes && (
                        <p className="mt-1 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
                          {brand.level3.notes}
                        </p>
                      )}
                    </div>

                    {/* Footer CTA Row */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectBrandForDrafts(brand)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-sage px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-sage-hover dark:bg-sage-mid dark:hover:bg-sage"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{isSelected ? 'Selected — Open Drafts' : 'Use in Drafts'}</span>
                      </button>

                      <div className="flex items-center gap-2 text-[10px]">
                        <a
                          href={brand.officialGrievanceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-sage hover:underline dark:text-sage-mint"
                        >
                          <span>Official Page</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        <span className="text-ink-faint">{brand.lastVerified}</span>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* TIER 2: Official NCH Convergence Partners (~2,345 Companies) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5 text-[11px]">
          <span className="font-bold text-ink dark:text-ink-light">
            Tier 2 — Official NCH Partners (
            {isSearching
              ? `${nchSearchResult.totalCount} matched`
              : `${NCH_CONVERGENCE_PARTNERS.length.toLocaleString('en-IN')} companies`}
            )
          </span>
          {!isSearching && (
            <button
              type="button"
              onClick={() => setShowNchPreviewWhenEmpty((prev) => !prev)}
              className="text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
            >
              {showNchPreviewWhenEmpty ? 'Hide preview' : 'Browse A–Z'}
            </button>
          )}
        </div>

        {!isSearching && !showNchPreviewWhenEmpty ? (
          <div className="rounded-xl bg-white px-3 py-2.5 text-[11px] text-ink-muted shadow-[0_1px_2px_rgba(26,33,30,0.05)] dark:bg-forest-card dark:text-ink-lightMuted">
            Type any Indian company name in the search bar above to look up its exact{' '}
            <strong className="text-ink dark:text-ink-light">Official NCH Legal Entity Name</strong>{' '}
            from {NCH_CONVERGENCE_PARTNERS.length.toLocaleString('en-IN')} registered convergence partners and auto-fill your Memo of Parties.
          </div>
        ) : nchSearchResult.matches.length > 0 ? (
          <div className="divide-y divide-parchment-line overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:divide-forest-line dark:bg-forest-card dark:shadow-none">
            {nchSearchResult.matches.map((partner, idx) => (
              <div
                key={`${partner.brand}-${partner.legalName}-${idx}`}
                className="flex items-start justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-ink dark:text-ink-light">
                      {partner.brand}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-sage-tint px-1.5 py-0.5 text-[9px] font-bold text-sage dark:bg-sage-darkTint dark:text-sage-mint">
                      <BadgeCheck className="h-2.5 w-2.5" />
                      Official NCH Partner
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
                    Legal Entity: <span className="font-medium text-ink dark:text-ink-light">{partner.legalName}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleUseNchPartnerClick(partner)}
                  className="shrink-0 rounded-md bg-sage-tint px-2 py-1.5 text-[10px] font-bold text-sage transition hover:bg-sage hover:text-white dark:bg-sage-darkTint dark:text-sage-mint dark:hover:bg-sage-mid dark:hover:text-white"
                >
                  Use &amp; NCH →
                </button>
              </div>
            ))}
            {nchSearchResult.totalCount > nchSearchResult.matches.length && (
              <div className="bg-parchment/60 px-3 py-1.5 text-center text-[10px] text-ink-muted dark:bg-forest-subtle/60 dark:text-ink-lightMuted">
                Showing top {nchSearchResult.matches.length} of {nchSearchResult.totalCount} matches — type more letters to narrow down.
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* UNLISTED COMPANY FALLBACK CARD */}
      {(zeroMatchesAcrossBothTiers || showManualFallback) ? (
        <section className="rounded-xl border border-amberAlert-border bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:border-amberAlert-darkBorder dark:bg-forest-card">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amberAlert dark:text-amberAlert-darkText" />
              <div>
                <h3 className="text-xs font-bold text-ink dark:text-ink-light">
                  Company not listed?
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
                  {zeroMatchesAcrossBothTiers
                    ? `No match for "${searchQuery.trim()}" in our curated or NCH partner lists. Find their officer below or enter details from your invoice.`
                    : 'Add any unlisted local business or niche D2C brand so your Drafts, mailto, and PDF Memo of Parties still populate cleanly.'}
                </p>
              </div>
            </div>
            {!zeroMatchesAcrossBothTiers && (
              <button
                type="button"
                onClick={() => setShowManualFallback(false)}
                className="text-ink-faint hover:text-ink dark:hover:text-ink-light"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* 1. Google Search for Grievance / Nodal Officer */}
          <a
            href={buildGoogleOfficerSearchUrl(googleSearchTerm)}
            target="_blank"
            rel="noreferrer"
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-parchment-subtle px-3 py-2 text-[11px] font-semibold text-ink transition hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line"
          >
            <Search className="h-3.5 w-3.5 text-sage dark:text-sage-mint" />
            <span>Find Grievance Officer on Google</span>
            <ExternalLink className="h-3 w-3 text-ink-faint" />
          </a>

          {/* 2. Inline Quick-Save to Active Case */}
          <form onSubmit={(e) => void handleCustomSaveSubmit(e)} className="mt-3 space-y-2 border-t border-parchment-line pt-2.5 dark:border-forest-line">
            <div>
              <label
                htmlFor="unlisted-legal-name"
                className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
              >
                Legal Entity Name *
              </label>
              <input
                id="unlisted-legal-name"
                type="text"
                required
                value={customLegalName}
                onChange={(e) => setCustomLegalName(e.target.value)}
                placeholder="e.g., Acme Retail Pvt. Ltd."
                className="w-full rounded-md border border-parchment-line bg-parchment/60 px-2.5 py-1.5 text-xs text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint"
              />
            </div>

            <div>
              <label
                htmlFor="unlisted-address"
                className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
              >
                Registered Address <span className="font-normal opacity-80">(Check your invoice / GST bill)</span>
              </label>
              <input
                id="unlisted-address"
                type="text"
                value={customAddress}
                onChange={(e) => setCustomAddress(e.target.value)}
                placeholder="Company address printed on your tax invoice"
                className="w-full rounded-md border border-parchment-line bg-parchment/60 px-2.5 py-1.5 text-xs text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint"
              />
            </div>

            <div>
              <label
                htmlFor="unlisted-email"
                className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
              >
                Grievance / Nodal Email
              </label>
              <input
                id="unlisted-email"
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="grievance@company.in"
                className="w-full rounded-md border border-parchment-line bg-parchment/60 px-2.5 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint"
              />
            </div>

            <button
              type="submit"
              disabled={savingCustom}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white transition hover:bg-sage-hover disabled:opacity-60 dark:bg-sage-mid dark:hover:bg-sage"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{savingCustom ? 'Saving...' : 'Save to Case & Open Drafts'}</span>
            </button>
          </form>

          {/* 3. Direct Level 4 Jump */}
          <button
            type="button"
            onClick={scrollToLevel4}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-sage-tint/70 px-2.5 py-1.5 text-[10px] font-semibold text-sage transition hover:bg-sage-tint dark:bg-sage-darkTint dark:text-sage-mint"
          >
            <ArrowDown className="h-3 w-3" />
            <span>Still file on NCH (1915) or e-Jagriti — works even for non-partners</span>
          </button>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setShowManualFallback(true)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-parchment-strong px-3 py-2 text-[11px] font-semibold text-ink-muted transition hover:border-sage hover:text-sage dark:border-forest-strong dark:text-ink-lightMuted dark:hover:border-sage-mint dark:hover:text-sage-mint"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Company not listed? Search Google or enter manually</span>
        </button>
      )}

      {/* ALWAYS-VISIBLE LEVEL 4: OFFICIAL GOVERNMENT PORTALS */}
      <section
        ref={level4Ref}
        className="rounded-xl bg-sage-tint/70 p-3.5 dark:bg-sage-darkTint/80"
      >
        <div className="flex items-center gap-1.5">
          <Landmark className="h-4 w-4 text-sage dark:text-sage-mint" />
          <h3 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
            Level 4 — Official Government Portals (India)
          </h3>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-ink-muted dark:text-ink-lightMuted">
          Works for every business in India — even if the company isn&apos;t a registered NCH partner:
        </p>

        <div className="mt-2.5 space-y-2">
          {/* NCH */}
          <div className="rounded-lg bg-white p-2.5 shadow-[0_1px_2px_rgba(26,33,30,0.05)] dark:bg-forest-card">
            <div className="text-xs font-bold text-ink dark:text-ink-light">
              {LEVEL4_GOVT_PORTALS.nch.name}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
              {LEVEL4_GOVT_PORTALS.nch.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy(LEVEL4_GOVT_PORTALS.nch.helpline, 'nch-1915')}
                className="inline-flex items-center gap-1 rounded-md bg-parchment-subtle px-2 py-1 text-[10px] font-semibold text-ink hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light"
              >
                <Phone className="h-3 w-3 text-sage dark:text-sage-mint" />
                <span>Call {LEVEL4_GOVT_PORTALS.nch.helpline}</span>
                {copiedKey === 'nch-1915' && (
                  <Check className="h-2.5 w-2.5 text-sage dark:text-sage-mint" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopy(LEVEL4_GOVT_PORTALS.nch.whatsapp, 'nch-wa')}
                className="inline-flex items-center gap-1 rounded-md bg-parchment-subtle px-2 py-1 text-[10px] font-semibold text-ink hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light"
              >
                <MessageSquare className="h-3 w-3 text-sage dark:text-sage-mint" />
                <span>WhatsApp {LEVEL4_GOVT_PORTALS.nch.whatsapp}</span>
                {copiedKey === 'nch-wa' && (
                  <Check className="h-2.5 w-2.5 text-sage dark:text-sage-mint" />
                )}
              </button>

              <a
                href={LEVEL4_GOVT_PORTALS.nch.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-sage px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-sage-hover dark:bg-sage-mid dark:hover:bg-sage"
              >
                <span>consumerhelpline.gov.in</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>

          {/* e-Jagriti */}
          <div className="rounded-lg bg-white p-2.5 shadow-[0_1px_2px_rgba(26,33,30,0.05)] dark:bg-forest-card">
            <div className="text-xs font-bold text-ink dark:text-ink-light">
              {LEVEL4_GOVT_PORTALS.ejagriti.name}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-ink-muted dark:text-ink-lightMuted">
              {LEVEL4_GOVT_PORTALS.ejagriti.description}
            </p>
            <div className="mt-2">
              <a
                href={LEVEL4_GOVT_PORTALS.ejagriti.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-sage px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-sage-hover dark:bg-sage-mid dark:hover:bg-sage"
              >
                <span>Open e-jagriti.gov.in</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Verification Disclaimer */}
      <div className="flex items-start gap-2 rounded-lg bg-parchment-subtle/80 p-2.5 text-[10px] leading-relaxed text-ink-muted dark:bg-forest-subtle/60 dark:text-ink-lightMuted">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
        <p>
          <strong>Verify before sending:</strong> Companies periodically update statutory Grievance &amp; Nodal Officer emails. Confirm the latest email on the brand&apos;s linked Official Page before sending legal notices.
        </p>
      </div>
    </div>
  );
};
