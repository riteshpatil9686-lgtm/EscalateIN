import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Info, Save, ShieldCheck, X } from 'lucide-react';
import type { CaseCategory, DisputeCase, EscalationLevel } from '../../types';
import { ESCALATION_LEVEL_LABELS } from '../../lib/cpaCalculator';
import { getBrandSuggestions, type BrandSuggestion } from '../../lib/directory';
import { generateId } from '../../lib/vault';

const CATEGORIES: CaseCategory[] = [
  'Electronics/Laptop',
  'E-Commerce',
  'Airline',
  'Telecom',
  'Fintech/Quick-Commerce',
  'Other',
];

interface CaseFormModalProps {
  initialCase: DisputeCase | null;
  onSave: (disputeCase: DisputeCase) => Promise<void>;
  onClose: () => void;
}

function buildInitialState(initialCase: DisputeCase | null): DisputeCase {
  if (initialCase) {
    return {
      ...initialCase,
      complainant: { ...initialCase.complainant },
      oppositeParty: { ...initialCase.oppositeParty },
      customOfficerEmail: initialCase.customOfficerEmail ?? '',
    };
  }
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  return {
    id: generateId('case'),
    title: '',
    brandName: '',
    category: 'Electronics/Laptop',
    productName: '',
    orderId: '',
    purchaseDate: today,
    causeOfActionDate: today,
    amountPaid: 0,
    compensationClaimed: 0,
    complainant: {
      name: '',
      email: '',
      phone: '',
      cityState: '',
    },
    oppositeParty: {
      name: '',
      registeredAddress: '',
    },
    customOfficerEmail: '',
    currentLevel: 1,
    lastEscalationDate: '',
    issueSummary: '',
    createdAt: now,
    updatedAt: now,
  };
}

export const CaseFormModal: React.FC<CaseFormModalProps> = ({
  initialCase,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<DisputeCase>(() => buildInitialState(initialCase));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [comboOpen, setComboOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const comboboxRef = useRef<HTMLDivElement | null>(null);

  const isEditing = Boolean(initialCase);

  const brandSuggestions = useMemo(
    () => getBrandSuggestions(form.brandName, 6),
    [form.brandName]
  );

  const hasTypedBrand = form.brandName.trim().length > 0;
  const showUnlistedHint = hasTypedBrand && brandSuggestions.length === 0;

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setComboOpen(false);
        setHighlightedIdx(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const handleSelectSuggestion = (suggestion: BrandSuggestion) => {
    setForm((prev) => ({
      ...prev,
      brandName: suggestion.brand,
      category: suggestion.caseCategory ?? prev.category,
      oppositeParty: {
        ...prev.oppositeParty,
        name: suggestion.legalName || suggestion.brand,
      },
    }));
    setComboOpen(false);
    setHighlightedIdx(-1);
  };

  const handleBrandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setComboOpen(false);
      setHighlightedIdx(-1);
      return;
    }
    if (!comboOpen || brandSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % brandSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev <= 0 ? brandSuggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && highlightedIdx >= 0) {
      e.preventDefault();
      handleSelectSuggestion(brandSuggestions[highlightedIdx]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    const trimmedBrand = form.brandName.trim();
    if (!trimmedTitle && !trimmedBrand) {
      setError('Please enter at least a Case Title or Brand Name.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...form,
        title: trimmedTitle || `${trimmedBrand} Dispute`,
        brandName: trimmedBrand,
        productName: form.productName.trim(),
        orderId: form.orderId.trim(),
        issueSummary: form.issueSummary.trim(),
        customOfficerEmail: form.customOfficerEmail?.trim() || '',
        complainant: {
          name: form.complainant.name.trim(),
          email: form.complainant.email.trim(),
          phone: form.complainant.phone.trim(),
          cityState: form.complainant.cityState.trim(),
        },
        oppositeParty: {
          name: form.oppositeParty.name.trim() || trimmedBrand,
          registeredAddress: form.oppositeParty.registeredAddress.trim(),
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save case.');
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] dark:focus:border-[#3B82F6]';
  const labelClass = 'mb-1 block text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]';
  const sectionClass =
    'space-y-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none';
  const sectionTitleClass =
    'text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-3.5 py-2.5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div>
          <h2 className="text-sm font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
            {isEditing ? 'Edit Case Details' : 'Create New Case'}
          </h2>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Stored privately on your device only
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close form"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
          {error && (
            <div className="rounded-lg border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Section 1: Basic Info */}
          <div className={sectionClass}>
            <div className={sectionTitleClass}>1. Dispute Basics</div>

            <div>
              <label htmlFor="case-title" className={labelClass}>
                Case Title *
              </label>
              <input
                id="case-title"
                type="text"
                placeholder="e.g., Defective Laptop Display — No Replacement"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>

            {/* Brand / Company Autocomplete Combobox */}
            <div ref={comboboxRef} className="relative">
              <label htmlFor="case-brand" className={labelClass}>
                Brand / Company *
              </label>
              <input
                id="case-brand"
                type="text"
                role="combobox"
                aria-expanded={comboOpen && brandSuggestions.length > 0}
                aria-controls="brand-suggestions-listbox"
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="Type any brand (e.g., ASUS, Flipkart, Urban Company)..."
                value={form.brandName}
                onFocus={() => setComboOpen(true)}
                onChange={(e) => {
                  setForm({ ...form, brandName: e.target.value });
                  setComboOpen(true);
                  setHighlightedIdx(-1);
                }}
                onKeyDown={handleBrandKeyDown}
                className={inputClass}
              />

              {comboOpen && brandSuggestions.length > 0 && (
                <ul
                  id="brand-suggestions-listbox"
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-[#E2E8F0] bg-white py-1 shadow-lg dark:border-[#1E293B] dark:bg-[#111827]"
                >
                  {brandSuggestions.map((s, idx) => {
                    const active = idx === highlightedIdx;
                    return (
                      <li
                        key={s.key}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectSuggestion(s);
                        }}
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        className={`cursor-pointer px-2.5 py-1.5 transition ${
                          active
                            ? 'bg-[#EFF6FF] dark:bg-[#172554]/60'
                            : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {s.brand}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                              s.tier === 1
                                ? 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172554] dark:text-[#60A5FA]'
                                : 'bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400'
                            }`}
                          >
                            {s.tier === 1 ? (
                              <ShieldCheck className="h-2.5 w-2.5" />
                            ) : (
                              <BadgeCheck className="h-2.5 w-2.5" />
                            )}
                            {s.badge}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                          {s.legalName}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {showUnlistedHint && (
                <p className="mt-1 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
                  Not in our directory yet — you can still save all proof and add their email/address in the Ladder tab.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="case-category" className={labelClass}>
                Category
              </label>
              <select
                id="case-category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as CaseCategory })
                }
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="case-product" className={labelClass}>
                Product or Service Name
              </label>
              <input
                id="case-product"
                type="text"
                placeholder="e.g., Zenbook 14 OLED / Delhi–Goa Flight 6E-214"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="case-order-id" className={labelClass}>
                Order / Invoice / RMA / Ticket ID
              </label>
              <input
                id="case-order-id"
                type="text"
                placeholder="e.g., OD123456789 / RMA-7741"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                className={`${inputClass} font-mono tabular-lining`}
              />
            </div>

            <div>
              <label htmlFor="case-summary" className={labelClass}>
                Short Summary of What Happened
              </label>
              <textarea
                id="case-summary"
                rows={3}
                placeholder="Brief facts: what went wrong, repair attempts, and what resolution you want."
                value={form.issueSummary}
                onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          {/* Section 2: Amounts & Dates */}
          <div className={sectionClass}>
            <div className={sectionTitleClass}>2. Money &amp; Key Dates</div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="case-amount-paid" className={labelClass}>
                  Amount You Paid (₹)
                </label>
                <input
                  id="case-amount-paid"
                  type="number"
                  min={0}
                  step={1}
                  value={form.amountPaid || ''}
                  placeholder="0"
                  onChange={(e) =>
                    setForm({ ...form, amountPaid: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} tabular-lining`}
                />
              </div>

              <div>
                <label htmlFor="case-compensation" className={labelClass}>
                  Extra Compensation (₹)
                </label>
                <input
                  id="case-compensation"
                  type="number"
                  min={0}
                  step={1}
                  value={form.compensationClaimed || ''}
                  placeholder="0"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      compensationClaimed: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} tabular-lining`}
                />
              </div>
            </div>

            <div className="flex items-start gap-1.5 rounded-lg border border-blue-100 bg-[#EFF6FF] px-2.5 py-2 text-[11px] leading-snug text-[#475569] dark:border-blue-900/50 dark:bg-[#172554]/50 dark:text-[#CBD5E1]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />
              <span>
                <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Why Amount Paid matters:</strong> Under CPA 2019, your court level and filing fee depend strictly on what you paid—not extra compensation claimed.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="case-purchase-date" className={labelClass}>
                  Purchase Date
                </label>
                <input
                  id="case-purchase-date"
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                  className={`${inputClass} tabular-lining`}
                />
              </div>

              <div>
                <label htmlFor="case-problem-date" className={labelClass}>
                  Problem Started On
                </label>
                <input
                  id="case-problem-date"
                  type="date"
                  value={form.causeOfActionDate}
                  onChange={(e) => setForm({ ...form, causeOfActionDate: e.target.value })}
                  className={`${inputClass} tabular-lining`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="case-level" className={labelClass}>
                  Current Stage
                </label>
                <select
                  id="case-level"
                  value={form.currentLevel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      currentLevel: Number(e.target.value) as EscalationLevel,
                    })
                  }
                  className={inputClass}
                >
                  {([1, 2, 3, 4] as EscalationLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {ESCALATION_LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="case-last-esc" className={labelClass}>
                  Last Contacted On
                </label>
                <input
                  id="case-last-esc"
                  type="date"
                  value={form.lastEscalationDate}
                  onChange={(e) => setForm({ ...form, lastEscalationDate: e.target.value })}
                  className={`${inputClass} tabular-lining`}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Your Details */}
          <div className={sectionClass}>
            <div className={sectionTitleClass}>3. Your Details (For Drafts &amp; PDF)</div>

            <div>
              <label htmlFor="comp-name" className={labelClass}>
                Your Full Name
              </label>
              <input
                id="comp-name"
                type="text"
                placeholder="e.g., Aarav Sharma"
                value={form.complainant.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    complainant: { ...form.complainant, name: e.target.value },
                  })
                }
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="comp-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="comp-email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.complainant.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      complainant: { ...form.complainant, email: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="comp-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="comp-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.complainant.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      complainant: { ...form.complainant, phone: e.target.value },
                    })
                  }
                  className={`${inputClass} tabular-lining`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="comp-city" className={labelClass}>
                City &amp; State (Used for File From Home jurisdiction)
              </label>
              <input
                id="comp-city"
                type="text"
                placeholder="e.g., Bengaluru, Karnataka"
                value={form.complainant.cityState}
                onChange={(e) =>
                  setForm({
                    ...form,
                    complainant: { ...form.complainant, cityState: e.target.value },
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Section 4: Company Legal Details */}
          <div className={sectionClass}>
            <div className={sectionTitleClass}>4. Company Legal Details (Memo of Parties)</div>

            <div>
              <label htmlFor="opp-name" className={labelClass}>
                Legal Entity Name (check GST invoice)
              </label>
              <input
                id="opp-name"
                type="text"
                placeholder="e.g., ASUS India Pvt. Ltd."
                value={form.oppositeParty.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    oppositeParty: { ...form.oppositeParty, name: e.target.value },
                  })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="opp-address" className={labelClass}>
                Registered Office Address
              </label>
              <textarea
                id="opp-address"
                rows={2}
                placeholder="Registered address from invoice / website"
                value={form.oppositeParty.registeredAddress}
                onChange={(e) =>
                  setForm({
                    ...form,
                    oppositeParty: {
                      ...form.oppositeParty,
                      registeredAddress: e.target.value,
                    },
                  })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="opp-email" className={labelClass}>
                Grievance / Nodal Email (Optional override for unlisted brands)
              </label>
              <input
                id="opp-email"
                type="email"
                placeholder="grievance@company.in"
                value={form.customOfficerEmail ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    customOfficerEmail: e.target.value,
                  })
                }
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] bg-white px-3.5 py-2.5 dark:border-[#1E293B] dark:bg-[#111827]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Case'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
