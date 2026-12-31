import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  FileOutput,
  FolderLock,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type {
  BrandEscalation,
  DisputeCase,
  EvidenceCategory,
  EvidenceItem,
  NchPartner,
  TabId,
  ThemeMode,
} from '../types';
import { captureCurrentTab } from '../lib/chromeBridge';
import {
  ESCALATION_DIRECTORY,
  isBrandListedInDirectory,
  matchBrandByName,
} from '../lib/directory';
import { compressImageDataUrl, formatBytes, getAnnexureLabel } from '../lib/imageUtils';
import { getPrefs, updatePrefs } from '../lib/prefs';
import {
  createSampleCaseAndEvidence,
  deleteCase,
  deleteEvidence,
  exportCaseBundle,
  generateId,
  getAllCases,
  getEvidenceByCase,
  importCaseBundle,
  saveCase,
  saveEvidence,
} from '../lib/vault';
import { CaseFormModal } from './components/CaseFormModal';
import { CasesTab } from './components/CasesTab';
import { ExportTab } from './components/ExportTab';
import { Header } from './components/Header';
import { LadderTab, type CustomCompanyPayload } from './components/LadderTab';
import { ProgressStrip } from './components/ProgressStrip';
import { VaultTab } from './components/VaultTab';

const NAV_TABS: Array<{
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'cases', label: 'Cases', icon: Briefcase },
  { id: 'vault', label: 'Vault', icon: FolderLock },
  { id: 'ladder', label: 'Ladder', icon: TrendingUp },
  { id: 'export', label: 'Export', icon: FileOutput },
];

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [activeTab, setActiveTab] = useState<TabId>('cases');
  const [cases, setCases] = useState<DisputeCase[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [ladderPrefillQuery, setLadderPrefillQuery] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [modalMode, setModalMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [statusMsg, setStatusMsg] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const emptyImportRef = useRef<HTMLInputElement | null>(null);

  const activeCase = cases.find((c) => c.id === activeCaseId) ?? null;

  const selectedBrand: BrandEscalation | null =
    ESCALATION_DIRECTORY.find((b) => b.id === selectedBrandId) ??
    (activeCase ? matchBrandByName(activeCase.brandName) : null);

  const showUnlistedNotice = Boolean(
    activeCase &&
      activeCase.brandName.trim() &&
      !selectedBrand &&
      !isBrandListedInDirectory(
        activeCase.brandName,
        activeCase.oppositeParty.name
      ) &&
      !activeCase.customOfficerEmail?.trim()
  );

  const handleOpenLadderForUnlisted = useCallback(() => {
    if (activeCase?.brandName.trim()) {
      setLadderPrefillQuery(activeCase.brandName.trim());
    }
    setActiveTab('ladder');
  }, [activeCase?.brandName]);

  const handleConsumeLadderQuery = useCallback(() => {
    setLadderPrefillQuery(null);
  }, []);

  const notify = useCallback((type: 'info' | 'error', text: string) => {
    setStatusMsg({ type, text });
  }, []);

  const applyThemeClass = useCallback((mode: ThemeMode) => {
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }, []);

  const refreshData = useCallback(
    async (preferredCaseId?: string | null) => {
      const [allCases, prefs] = await Promise.all([getAllCases(), getPrefs()]);
      setTheme(prefs.theme);
      applyThemeClass(prefs.theme);
      setCases(allCases);

      const targetId =
        preferredCaseId !== undefined
          ? preferredCaseId
          : prefs.activeCaseId && allCases.some((c) => c.id === prefs.activeCaseId)
            ? prefs.activeCaseId
            : allCases[0]?.id ?? null;

      setActiveCaseId(targetId);
      if (targetId !== prefs.activeCaseId) {
        await updatePrefs({ activeCaseId: targetId });
      }

      if (targetId) {
        const items = await getEvidenceByCase(targetId);
        setEvidence(items);
      } else {
        setEvidence([]);
      }
      setLoading(false);
    },
    [applyThemeClass]
  );

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (activeCase) {
      const matched = matchBrandByName(activeCase.brandName);
      setSelectedBrandId(matched?.id ?? null);
    } else {
      setSelectedBrandId(null);
    }
  }, [activeCaseId, activeCase?.brandName]);

  const handleToggleTheme = async () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeClass(next);
    await updatePrefs({ theme: next });
  };

  const handleSelectCase = async (caseId: string) => {
    setActiveCaseId(caseId);
    await updatePrefs({ activeCaseId: caseId });
    const items = await getEvidenceByCase(caseId);
    setEvidence(items);
  };

  const handleLoadSampleCase = async () => {
    setStatusMsg(null);
    const { disputeCase } = await createSampleCaseAndEvidence();
    await refreshData(disputeCase.id);
    notify('info', 'Sample ASUS laptop case loaded with 3 proof items.');
  };

  const handleSaveCaseFromModal = async (disputeCase: DisputeCase) => {
    const saved = await saveCase(disputeCase);
    setModalMode('closed');
    await refreshData(saved.id);
    notify('info', modalMode === 'edit' ? 'Case details updated.' : 'New case created.');
  };

  const handleQuickUpdateCase = async (updated: DisputeCase) => {
    const saved = await saveCase(updated);
    setCases((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
  };

  const handleDeleteCase = async (caseId: string) => {
    await deleteCase(caseId);
    await refreshData(undefined);
    notify('info', 'Case deleted from local vault.');
  };

  const handleExportJson = async (caseId: string) => {
    try {
      const bundle = await exportCaseBundle(caseId);
      const slug = (bundle.disputeCase.brandName || bundle.disputeCase.title || 'case')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `escalatein-${slug || 'backup'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(
        'info',
        `Exported backup with ${bundle.evidence.length} proof items as .json.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to export backup.');
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const imported = await importCaseBundle(text);
      await refreshData(imported.id);
      setActiveTab('cases');
      notify('info', `Imported "${imported.title}" into your local vault.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not import .json file.');
    }
  };

  const handleCaptureTab = async (category: EvidenceCategory) => {
    if (!activeCase) {
      notify('error', 'Create a case or load the sample case first to save screenshots.');
      return;
    }

    setCapturing(true);
    setStatusMsg(null);

    try {
      const response = await captureCurrentTab();
      if (!response.ok) {
        notify('error', response.error);
        return;
      }

      const compressed = await compressImageDataUrl(response.data.dataUrl, 1400, 0.78);
      const item: EvidenceItem = {
        id: generateId('ev'),
        caseId: activeCase.id,
        timestamp: response.data.capturedAt,
        category,
        mediaType: 'image',
        storedLocally: true,
        sourceUrl: response.data.url,
        sourceTitle: response.data.title,
        note: response.data.title
          ? `Captured: ${response.data.title}`
          : 'Captured webpage screenshot',
        imageDataUrl: compressed.dataUrl,
        sizeBytes: compressed.sizeBytes,
      };

      await saveEvidence(item);
      const updatedEvidence = await getEvidenceByCase(activeCase.id);
      setEvidence(updatedEvidence);
      const imageCount = updatedEvidence.filter(
        (e) => (e.mediaType ?? 'image') === 'image'
      ).length;
      notify(
        'info',
        `Saved ${getAnnexureLabel(Math.max(0, imageCount - 1))} (${formatBytes(compressed.sizeBytes)}) to Proof Vault.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to capture tab.');
    } finally {
      setCapturing(false);
    }
  };

  const handleAddUploadedItems = async (items: EvidenceItem[]) => {
    if (!activeCase) return;
    for (const item of items) {
      await saveEvidence(item);
    }
    const updated = await getEvidenceByCase(activeCase.id);
    setEvidence(updated);
  };

  const handleUpdateEvidence = async (item: EvidenceItem) => {
    if (!activeCase) return;
    await saveEvidence(item);
    const updated = await getEvidenceByCase(activeCase.id);
    setEvidence(updated);
  };

  const handleDeleteEvidence = async (id: string) => {
    if (!activeCase) return;
    await deleteEvidence(id);
    const updated = await getEvidenceByCase(activeCase.id);
    setEvidence(updated);
  };

  const handleSelectBrandForDrafts = (brand: BrandEscalation) => {
    setSelectedBrandId(brand.id);
    notify(
      'info',
      `Selected ${brand.brand} (${brand.level2.email || brand.level3.email || 'official portal'}) for your drafts.`
    );
    setActiveTab('export');
  };

  const handleSelectNchPartner = async (partner: NchPartner) => {
    if (activeCase) {
      await handleQuickUpdateCase({
        ...activeCase,
        brandName: activeCase.brandName || partner.brand,
        oppositeParty: {
          ...activeCase.oppositeParty,
          name: partner.legalName,
        },
      });
      notify(
        'info',
        `Updated Opposite Party to "${partner.legalName}". Use Level 4 NCH portals below!`
      );
      return;
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const created: DisputeCase = {
      id: generateId('case'),
      title: `${partner.brand} Consumer Dispute`,
      brandName: partner.brand,
      category: 'Other',
      productName: '',
      orderId: '',
      purchaseDate: today,
      causeOfActionDate: today,
      amountPaid: 0,
      compensationClaimed: 0,
      complainant: { name: '', email: '', phone: '', cityState: '' },
      oppositeParty: { name: partner.legalName, registeredAddress: '' },
      currentLevel: 1,
      lastEscalationDate: '',
      issueSummary: '',
      createdAt: now,
      updatedAt: now,
    };
    const saved = await saveCase(created);
    await refreshData(saved.id);
    notify(
      'info',
      `Created case with official NCH legal name "${partner.legalName}". Use Level 4 NCH below!`
    );
  };

  const handleSaveCustomCompany = async (payload: CustomCompanyPayload) => {
    setSelectedBrandId(null);
    if (activeCase) {
      await handleQuickUpdateCase({
        ...activeCase,
        brandName: activeCase.brandName || payload.legalName,
        customOfficerEmail: payload.officerEmail,
        oppositeParty: {
          name: payload.legalName,
          registeredAddress: payload.registeredAddress || activeCase.oppositeParty.registeredAddress,
        },
      });
      notify(
        'info',
        `Saved "${payload.legalName}"${payload.officerEmail ? ` (${payload.officerEmail})` : ''} to your case.`
      );
      setActiveTab('export');
      return;
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const created: DisputeCase = {
      id: generateId('case'),
      title: `${payload.legalName} Consumer Dispute`,
      brandName: payload.legalName,
      category: 'Other',
      productName: '',
      orderId: '',
      purchaseDate: today,
      causeOfActionDate: today,
      amountPaid: 0,
      compensationClaimed: 0,
      complainant: { name: '', email: '', phone: '', cityState: '' },
      oppositeParty: {
        name: payload.legalName,
        registeredAddress: payload.registeredAddress,
      },
      customOfficerEmail: payload.officerEmail,
      currentLevel: 1,
      lastEscalationDate: '',
      issueSummary: '',
      createdAt: now,
      updatedAt: now,
    };
    const saved = await saveCase(created);
    await refreshData(saved.id);
    notify('info', `Created case for "${payload.legalName}" and opened Drafts.`);
    setActiveTab('export');
  };

  return (
    <div className="flex h-screen flex-col bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
      <Header
        cases={cases}
        activeCaseId={activeCaseId}
        theme={theme}
        onSelectCase={(id) => void handleSelectCase(id)}
        onCreateCase={() => setModalMode('create')}
        onToggleTheme={() => void handleToggleTheme()}
      />

      <ProgressStrip
        activeTab={activeTab}
        hasCase={Boolean(activeCase)}
        evidenceCount={evidence.length}
        escalationLevel={activeCase?.currentLevel ?? 0}
        onSelectTab={setActiveTab}
      />

      {statusMsg && (
        <div
          className={`mx-3 mt-2.5 flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
            statusMsg.type === 'error'
              ? 'border-red-200 bg-[#FEF2F2] text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
              : 'border-blue-200 bg-[#EFF6FF] text-[#1D4ED8] dark:border-blue-900/50 dark:bg-[#172554]/60 dark:text-blue-200'
          }`}
        >
          <span className="leading-snug">{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="shrink-0 font-semibold opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-3 py-3">
        {loading ? (
          <div className="flex h-48 items-center justify-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB] dark:text-[#3B82F6]" />
            <span>Opening local vault...</span>
          </div>
        ) : activeTab === 'ladder' ? (
          <LadderTab
            activeCaseBrandName={activeCase?.brandName ?? ''}
            activeCaseLegalName={activeCase?.oppositeParty.name ?? ''}
            activeCaseAddress={activeCase?.oppositeParty.registeredAddress ?? ''}
            activeCaseCustomEmail={activeCase?.customOfficerEmail ?? ''}
            selectedBrandId={selectedBrand?.id ?? null}
            initialSearchQuery={ladderPrefillQuery}
            onConsumeInitialSearch={handleConsumeLadderQuery}
            onSelectBrandForDrafts={handleSelectBrandForDrafts}
            onSelectNchPartner={handleSelectNchPartner}
            onSaveCustomCompany={handleSaveCustomCompany}
          />
        ) : !activeCase ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-center shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172554] dark:text-[#60A5FA]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-sm font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              Build your consumer dispute proof locally
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              Capture webpage screenshots, attach invoices &amp; call recordings, look up Grievance &amp; Nodal officers across 2,370+ Indian companies, and export an e-Jagriti PDF — 100% on your device.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleLoadSampleCase()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2.5 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Load Sample Case (Try Instantly)</span>
              </button>
              <button
                type="button"
                onClick={() => setModalMode('create')}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Create New Case</span>
              </button>
              <button
                type="button"
                onClick={() => emptyImportRef.current?.click()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-[#64748B] transition hover:text-[#2563EB] dark:text-[#94A3B8] dark:hover:text-[#3B82F6]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Restore Backup (.json)</span>
              </button>
              <input
                ref={emptyImportRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportJson(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'cases' && (
              <CasesTab
                activeCase={activeCase}
                casesCount={cases.length}
                evidenceCount={evidence.length}
                showUnlistedNotice={showUnlistedNotice}
                onEditCase={() => setModalMode('edit')}
                onDeleteCase={handleDeleteCase}
                onQuickUpdateCase={handleQuickUpdateCase}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onLoadSampleCase={handleLoadSampleCase}
                onNavigateTab={setActiveTab}
                onOpenLadderForUnlisted={handleOpenLadderForUnlisted}
              />
            )}

            {activeTab === 'vault' && (
              <VaultTab
                caseId={activeCase.id}
                evidence={evidence}
                capturing={capturing}
                showUnlistedNotice={showUnlistedNotice}
                onCaptureTab={handleCaptureTab}
                onAddUploadedItems={handleAddUploadedItems}
                onUpdateEvidence={handleUpdateEvidence}
                onDeleteEvidence={handleDeleteEvidence}
                onOpenLadderForUnlisted={handleOpenLadderForUnlisted}
                onNotify={notify}
              />
            )}

            {activeTab === 'export' && (
              <ExportTab
                activeCase={activeCase}
                evidence={evidence}
                selectedBrand={selectedBrand}
                onNavigateTab={setActiveTab}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="sticky bottom-0 z-20 grid grid-cols-4 border-t border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
      >
        {NAV_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-[#2563EB] dark:text-[#3B82F6]'
                  : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-10 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]" />
              )}
              <div className="relative">
                <Icon className="h-4 w-4" />
                {id === 'vault' && evidence.length > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[9px] font-bold tabular-lining text-white dark:bg-[#3B82F6]">
                    {evidence.length}
                  </span>
                )}
              </div>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {modalMode !== 'closed' && (
        <CaseFormModal
          initialCase={modalMode === 'edit' ? activeCase : null}
          onSave={handleSaveCaseFromModal}
          onClose={() => setModalMode('closed')}
        />
      )}
    </div>
  );
}
