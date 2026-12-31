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

  const nchSearchResult = useMemo(() => {
    if (!searchQuery.trim() && !showNchPreviewWhenEmpty) {
      return { matches: [] as NchPartner[], totalCount: NCH_CONVERGENCE_PARTNERS.length };
    }
    return searchNchPartners(searchQuery, 25);
  }, [searchQuery, showNchPreviewWhenEmpty]);

  const isSearching = searchQuery.trim().length > 0;
  const zeroMatchesAcrossBothTiers =
    isSearching && filteredCurated.length === 0 && nchSearchResult.matches.length === 0;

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
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Globe className="h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
                {detectedBrandObj
                  ? `Detected: ${detectedBrandObj.brand}`
                  : 'Site Auto-Detection'}
              </div>
              <div className="truncate text-[10px] text-[#64748B] dark:text-[#94A3B8]">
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
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#334155] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] disabled:opacity-60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
          >
            <RefreshCw className={`h-3 w-3 ${detecting ? 'animate-spin' : ''}`} />
            <span>Detect Site</span>
          </button>
        </div>

        {/* Unified 2-Tier Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search 25 curated + ${NCH_CONVERGENCE_PARTNERS.length.toLocaleString('en-IN')} NCH partners...`}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-7 text-xs text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills (Tier 1) */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
              activeCategory === 'All'
                ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6]'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] dark:bg-[#1E293B] dark:text-[#94A3B8] dark:hover:bg-[#334155]'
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
                    ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6]'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] dark:bg-[#1E293B] dark:text-[#94A3B8] dark:hover:bg-[#334155]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* TIER 1: Curated Major Brands */}
      {filteredCurated.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5 text-[11px]">
            <span className="font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F8FAFC]">
              Tier 1 — Curated Escalation Officers ({filteredCurated.length})
            </span>
            <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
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
                className={`overflow-hidden rounded-xl border bg-white shadow-card transition dark:bg-[#111827] dark:shadow-none ${
                  isDetected
                    ? 'border-[#2563EB] ring-1 ring-[#2563EB]/25 dark:border-[#3B82F6]'
                    : isSelected
                      ? 'border-[#2563EB]/60 dark:border-[#3B82F6]/60'
                      : 'border-[#E2E8F0] dark:border-[#1E293B]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(brand.id)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {brand.brand}
                      </span>
                      <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[9px] font-semibold text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]">
                        {brand.category}
                      </span>
                      {isDetected && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-semibold text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400">
                          <Sparkles className="h-2.5 w-2.5" />
                          Detected on current tab
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded-md bg-[#2563EB] px-1.5 py-0.5 text-[9px] font-semibold text-white dark:bg-[#3B82F6]">
                          Selected for Drafts
                        </span>
                      )}
                      {!isSelected && isCaseMatch && (
                        <span className="rounded-md bg-[#EFF6FF] px-1.5 py-0.5 text-[9px] font-semibold text-[#2563EB] dark:bg-[#172554] dark:text-[#60A5FA]">
                          Active Case
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      {brand.domains.join(' • ')}
                      {brand.level2.email ? ` • L2: ${brand.level2.email}` : ''}
                    </div>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  )}
                </button>

                {expanded && (
                  <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] px-3.5 dark:divide-[#1E293B] dark:border-[#1E293B]">
                    {/* Level 1 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                          Level 1 — Customer Support
                        </span>
                        {brand.level1.portalUrl && (
                          <a
                            href={brand.level1.portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                          >
                            <span>Portal</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="mt-1 space-y-1 text-[11px]">
                        {brand.level1.email && (
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="flex min-w-0 items-center gap-1.5 truncate text-[#0F172A] dark:text-[#F8FAFC]">
                              <Mail className="h-3 w-3 shrink-0 text-[#94A3B8]" />
                              <span className="truncate font-mono text-[11px]">
                                {brand.level1.email}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(brand.level1.email!, `${brand.id}-l1`)}
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                            >
                              {copiedKey === `${brand.id}-l1` ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-[#059669]" />
                                  <span className="text-[#059669]">Copied</span>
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
                          <div className="flex items-center gap-1.5 font-mono text-[10px] tabular-lining text-[#64748B] dark:text-[#94A3B8]">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{brand.level1.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Level 2 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D97706] dark:text-amber-400">
                          Level 2 — Grievance Officer
                        </span>
                        {brand.level2.sla && (
                          <span className="rounded-md bg-[#FFFBEB] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#D97706] dark:bg-amber-950/50 dark:text-amber-400">
                            SLA: {brand.level2.sla}
                          </span>
                        )}
                      </div>
                      {brand.level2.email && (
                        <div className="mt-1 flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-[#0F172A] dark:text-[#F8FAFC]">
                            <Mail className="h-3 w-3 shrink-0 text-[#D97706] dark:text-amber-400" />
                            <span className="truncate font-mono text-[11px] font-medium">
                              {brand.level2.email}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(brand.level2.email!, `${brand.id}-l2`)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                          >
                            {copiedKey === `${brand.id}-l2` ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-[#059669]" />
                                <span className="text-[#059669]">Copied</span>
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
                        <p className="mt-1 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
                          {brand.level2.notes}
                        </p>
                      )}
                    </div>

                    {/* Level 3 */}
                    <div className="py-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#3B82F6]">
                          Level 3 — Nodal / Appellate Officer
                        </span>
                        {brand.level3.portalUrl && (
                          <a
                            href={brand.level3.portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                          >
                            <span>Portal</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      {brand.level3.email && (
                        <div className="mt-1 flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-[#0F172A] dark:text-[#F8FAFC]">
                            <Mail className="h-3 w-3 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />
                            <span className="truncate font-mono text-[11px] font-medium">
                              {brand.level3.email}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(brand.level3.email!, `${brand.id}-l3`)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                          >
                            {copiedKey === `${brand.id}-l3` ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-[#059669]" />
                                <span className="text-[#059669]">Copied</span>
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
                        <p className="mt-1 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
                          {brand.level3.notes}
                        </p>
                      )}
                    </div>

                    {/* Footer CTA Row */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectBrandForDrafts(brand)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-[11px] font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{isSelected ? 'Selected — Open Drafts' : 'Use in Drafts'}</span>
                      </button>

                      <div className="flex items-center gap-2 text-[10px]">
                        <a
                          href={brand.officialGrievanceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          <span>Official Page</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        <span className="font-mono text-[#94A3B8]">{brand.lastVerified}</span>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* TIER 2: Official NCH Convergence Partners */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5 text-[11px]">
          <span className="font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F8FAFC]">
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
              className="text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
            >
              {showNchPreviewWhenEmpty ? 'Hide preview' : 'Browse A–Z'}
            </button>
          )}
        </div>

        {!isSearching && !showNchPreviewWhenEmpty ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[11px] text-[#475569] shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
            Type any Indian company name in the search bar above to look up its exact{' '}
            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Official NCH Legal Entity Name</strong>{' '}
            from {NCH_CONVERGENCE_PARTNERS.length.toLocaleString('en-IN')} registered convergence partners and auto-fill your Memo of Parties.
          </div>
        ) : nchSearchResult.matches.length > 0 ? (
          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-card dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
            {nchSearchResult.matches.map((partner, idx) => (
              <div
                key={`${partner.brand}-${partner.legalName}-${idx}`}
                className="flex items-start justify-between gap-2 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {partner.brand}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-semibold text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400">
                      <BadgeCheck className="h-2.5 w-2.5" />
                      Official NCH Partner
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
                    Legal Entity:{' '}
                    <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                      {partner.legalName}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleUseNchPartnerClick(partner)}
                  className="shrink-0 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[10px] font-semibold text-[#2563EB] transition hover:bg-[#2563EB] hover:text-white dark:bg-[#172554] dark:text-[#60A5FA] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                >
                  Use &amp; NCH →
                </button>
              </div>
            ))}
            {nchSearchResult.totalCount > nchSearchResult.matches.length && (
              <div className="bg-[#F8FAFC] px-3 py-1.5 text-center text-[10px] text-[#64748B] dark:bg-[#0B1120]/60 dark:text-[#94A3B8]">
                Showing top {nchSearchResult.matches.length} of {nchSearchResult.totalCount} matches — type more letters to narrow down.
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* UNLISTED COMPANY FALLBACK CARD */}
      {zeroMatchesAcrossBothTiers || showManualFallback ? (
        <section className="rounded-xl border border-amber-200 bg-white p-4 shadow-card dark:border-amber-900/60 dark:bg-[#111827]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
              <div>
                <h3 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
                  Company not listed?
                </h3>
                <p className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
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
                className="text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <a
            href={buildGoogleOfficerSearchUrl(googleSearchTerm)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px] font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
          >
            <Search className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#3B82F6]" />
            <span>Find Grievance Officer on Google</span>
            <ExternalLink className="h-3 w-3 text-[#94A3B8]" />
          </a>

          <form
            onSubmit={(e) => void handleCustomSaveSubmit(e)}
            className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]"
          >
            <div>
              <label
                htmlFor="unlisted-legal-name"
                className="mb-0.5 block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label
                htmlFor="unlisted-address"
                className="mb-0.5 block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]"
              >
                Registered Address{' '}
                <span className="font-normal text-[#64748B]">(Check your invoice / GST bill)</span>
              </label>
              <input
                id="unlisted-address"
                type="text"
                value={customAddress}
                onChange={(e) => setCustomAddress(e.target.value)}
                placeholder="Company address printed on your tax invoice"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label
                htmlFor="unlisted-email"
                className="mb-0.5 block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]"
              >
                Grievance / Nodal Email
              </label>
              <input
                id="unlisted-email"
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="grievance@company.in"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              />
            </div>

            <button
              type="submit"
              disabled={savingCustom}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{savingCustom ? 'Saving...' : 'Save to Case & Open Drafts'}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={scrollToLevel4}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[10px] font-semibold text-[#2563EB] transition hover:bg-blue-100 dark:bg-[#172554]/60 dark:text-[#60A5FA]"
          >
            <ArrowDown className="h-3 w-3" />
            <span>Still file on NCH (1915) or e-Jagriti — works even for non-partners</span>
          </button>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setShowManualFallback(true)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-3 py-2.5 text-[11px] font-semibold text-[#475569] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:border-[#334155] dark:bg-[#111827] dark:text-[#94A3B8] dark:hover:border-[#3B82F6] dark:hover:text-[#3B82F6]"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Company not listed? Search Google or enter manually</span>
        </button>
      )}

      {/* ALWAYS-VISIBLE LEVEL 4: OFFICIAL GOVERNMENT PORTALS */}
      <section
        ref={level4Ref}
        className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] p-4 dark:border-blue-900/50 dark:bg-[#172554]/40"
      >
        <div className="flex items-center gap-1.5">
          <Landmark className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
          <h3 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
            Level 4 — Official Government Portals (India)
          </h3>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-[#475569] dark:text-[#CBD5E1]">
          Works for every business in India — even if the company isn&apos;t a registered NCH partner:
        </p>

        <div className="mt-2.5 space-y-2">
          {/* NCH */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-card dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {LEVEL4_GOVT_PORTALS.nch.name}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
              {LEVEL4_GOVT_PORTALS.nch.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy(LEVEL4_GOVT_PORTALS.nch.helpline, 'nch-1915')}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[10px] font-medium tabular-lining text-[#334155] hover:bg-[#F1F5F9] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]"
              >
                <Phone className="h-3 w-3 text-[#2563EB] dark:text-[#3B82F6]" />
                <span>Call {LEVEL4_GOVT_PORTALS.nch.helpline}</span>
                {copiedKey === 'nch-1915' && <Check className="h-2.5 w-2.5 text-[#059669]" />}
              </button>

              <button
                type="button"
                onClick={() => void handleCopy(LEVEL4_GOVT_PORTALS.nch.whatsapp, 'nch-wa')}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[10px] font-medium tabular-lining text-[#334155] hover:bg-[#F1F5F9] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]"
              >
                <MessageSquare className="h-3 w-3 text-[#059669] dark:text-emerald-400" />
                <span>WhatsApp {LEVEL4_GOVT_PORTALS.nch.whatsapp}</span>
                {copiedKey === 'nch-wa' && <Check className="h-2.5 w-2.5 text-[#059669]" />}
              </button>

              <a
                href={LEVEL4_GOVT_PORTALS.nch.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1D4ED8] dark:bg-[#3B82F6]"
              >
                <span>consumerhelpline.gov.in</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>

          {/* e-Jagriti */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-card dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {LEVEL4_GOVT_PORTALS.ejagriti.name}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
              {LEVEL4_GOVT_PORTALS.ejagriti.description}
            </p>
            <div className="mt-2">
              <a
                href={LEVEL4_GOVT_PORTALS.ejagriti.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1D4ED8] dark:bg-[#3B82F6]"
              >
                <span>Open e-jagriti.gov.in</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Verification Disclaimer */}
      <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-[10px] leading-relaxed text-[#64748B] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
        <p>
          <strong className="text-[#334155] dark:text-[#CBD5E1]">Verify before sending:</strong> Companies periodically update statutory Grievance &amp; Nodal Officer emails. Confirm the latest email on the brand&apos;s linked Official Page before sending legal notices.
        </p>
      </div>
    </div>
  );
};
