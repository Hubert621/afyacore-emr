'use client';

import { useState } from 'react';
import { X, FlaskConical, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { db } from '../lib/db';
import type { LabDivision, OrderPriority } from '../lib/types';

interface CatalogItem {
  id: string;
  division: LabDivision;
  testName: string;
  specimenTube: string;
  requiresSite?: boolean;
}

const LAB_CATALOG: CatalogItem[] = [
  // 1. Biochemistry & Clinical Chemistry
  { id: 'bio-bmp', division: 'BIOCHEMISTRY', testName: 'BMP (Electrolytes, Urea, Cr)', specimenTube: 'Gold (SST)' },
  { id: 'bio-lac', division: 'BIOCHEMISTRY', testName: 'Serum Lactate', specimenTube: 'Grey (NaF/Oxalate)' },
  { id: 'bio-lft', division: 'BIOCHEMISTRY', testName: 'LFTs (Liver Panel)', specimenTube: 'Gold (SST)' },
  { id: 'bio-trop', division: 'BIOCHEMISTRY', testName: 'Troponin I / T', specimenTube: 'Green (Li-Hep)' },
  { id: 'bio-ua', division: 'BIOCHEMISTRY', testName: 'Urinalysis Dipstick', specimenTube: 'Sterile Urine Cup' },
  // 2. Hematology
  { id: 'hem-cbc', division: 'HEMATOLOGY', testName: 'CBC / FBC with Diff', specimenTube: 'Purple (EDTA)' },
  { id: 'hem-coag', division: 'HEMATOLOGY', testName: 'PT / INR / aPTT', specimenTube: 'Light Blue (Citrate)' },
  { id: 'hem-ddim', division: 'HEMATOLOGY', testName: 'D-Dimer', specimenTube: 'Light Blue (Citrate)' },
  { id: 'hem-xm', division: 'HEMATOLOGY', testName: 'Blood Group & Crossmatch', specimenTube: 'Pink (EDTA)' },
  // 3. Pathology
  { id: 'pat-bx', division: 'PATHOLOGY', testName: 'Tissue Biopsy (Histopathology)', specimenTube: '10% Formalin Jar', requiresSite: true },
  { id: 'pat-fna', division: 'PATHOLOGY', testName: 'Cytology / FNA', specimenTube: 'Fixative / Slides', requiresSite: true },
  // 4. Microbiology & Bacteriology
  { id: 'mic-bc', division: 'MICROBIOLOGY', testName: 'Blood Culture x2 (Aerobic/Anaerobic)', specimenTube: 'Culture Bottles' },
  { id: 'mic-uc', division: 'MICROBIOLOGY', testName: 'Urine Culture & Sensitivity', specimenTube: 'Sterile Urine Cup' },
  { id: 'mic-mal', division: 'MICROBIOLOGY', testName: 'Malaria RDT / Thick Film', specimenTube: 'Purple (EDTA)' },
  { id: 'mic-gx', division: 'MICROBIOLOGY', testName: 'GeneXpert MTB/RIF', specimenTube: 'Sputum Container' },
];

const DIVISIONS: { id: LabDivision; label: string }[] = [
  { id: 'BIOCHEMISTRY', label: 'Biochemistry' },
  { id: 'HEMATOLOGY', label: 'Hematology' },
  { id: 'PATHOLOGY', label: 'Pathology' },
  { id: 'MICROBIOLOGY', label: 'Microbiology' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  patientId: string;
  patientName: string;
  patientMrn: string;
}

export default function LabOrderEntryModal({
  open,
  onClose,
  patientId,
  patientName,
  patientMrn,
}: Props) {
  const [division, setDivision] = useState<LabDivision>('BIOCHEMISTRY');
  const [cart, setCart] = useState<CatalogItem[]>([]);
  const [priority, setPriority] = useState<OrderPriority>('STAT');
  const [clinicalIndication, setClinicalIndication] = useState('');
  const [anatomicalSite, setAnatomicalSite] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const visibleTests = LAB_CATALOG.filter((t) => t.division === division);
  const needsSite = cart.some((item) => item.requiresSite);

  function toggleItem(item: CatalogItem) {
    setCart((prev) =>
      prev.some((c) => c.id === item.id)
        ? prev.filter((c) => c.id !== item.id)
        : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    if (needsSite && !anatomicalSite.trim()) return;

    setSaving(true);
    const now = new Date().toISOString();
    const accessionBase = `ACC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    await db.labOrders.bulkAdd(
      cart.map((item, idx) => ({
        id: `lab-${Date.now()}-${idx}`,
        accessionId: accessionBase,
        patientId,
        division: item.division,
        testName: item.testName,
        specimenTube: item.specimenTube,
        anatomicalSite: item.requiresSite ? anatomicalSite.trim() : undefined,
        priority,
        clinicalIndication: clinicalIndication.trim() || 'Clinical evaluation',
        status: 'ORDERED',
        orderedBy: 'Dr. H. Nziza',
        orderedAt: now,
        syncStatus: 'PENDING',
      }))
    );

    setSaving(false);
    setCart([]);
    setClinicalIndication('');
    setAnatomicalSite('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-surface border border-outline rounded-xl overflow-hidden shadow-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-outline flex items-center justify-between bg-surface-canvas">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-tint text-primary flex items-center justify-center">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold">New Lab Order</h2>
              <p className="text-xs text-on-surface-subtle font-mono tabular-nums">
                {patientName} · {patientMrn}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-muted hover:bg-surface-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left: 4-Division Catalog */}
          <div className="md:col-span-7 p-5 border-b md:border-b-0 md:border-r border-outline space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {DIVISIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDivision(d.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    division === d.id
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-canvas text-on-surface-subtle border-outline hover:bg-surface-subtle'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {visibleTests.map((item) => {
                const selected = cart.some((c) => c.id === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`w-full p-3 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors ${
                      selected
                        ? 'bg-primary-tint border-primary'
                        : 'bg-surface border-outline hover:bg-surface-subtle'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{item.testName}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-surface-subtle border border-outline font-mono text-[11px] text-on-surface-subtle">
                        {item.specimenTube}
                      </span>
                    </div>
                    <Plus className={`w-4 h-4 shrink-0 ${selected ? 'text-primary rotate-45' : 'text-on-surface-muted'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Order Cart */}
          <div className="md:col-span-5 p-5 bg-surface-canvas flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-on-surface-subtle">
                  Order Cart ({cart.length})
                </h3>
                <div className="flex gap-1">
                  {(['ROUTINE', 'URGENT', 'STAT'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        priority === p
                          ? p === 'STAT'
                            ? 'bg-critical text-white border-critical'
                            : 'bg-primary text-white border-primary'
                          : 'bg-surface text-on-surface-subtle border-outline'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {cart.length === 0 ? (
                <p className="text-xs text-on-surface-muted py-6 text-center border border-dashed border-outline-strong rounded-lg">
                  Select one or more tests from the 4 divisions to add them here.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-surface border border-outline flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{item.testName}</p>
                        <p className="font-mono text-[11px] text-on-surface-muted">{item.specimenTube}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleItem(item)}
                        className="text-on-surface-muted hover:text-critical"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {needsSite && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-on-warning-tint flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Anatomical Site (Required for Pathology)
                  </span>
                  <input
                    type="text"
                    required
                    value={anatomicalSite}
                    onChange={(e) => setAnatomicalSite(e.target.value)}
                    placeholder="e.g., Left cervical lymph node"
                    className="w-full h-9 px-3 rounded-lg border border-warning bg-surface text-xs"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold">Clinical Indication</span>
                <input
                  type="text"
                  value={clinicalIndication}
                  onChange={(e) => setClinicalIndication(e.target.value)}
                  placeholder="e.g., Sepsis workup, rule out DKA"
                  className="w-full h-9 px-3 rounded-lg border border-outline-strong bg-surface text-xs"
                />
              </label>
            </div>

            <div className="flex gap-2 pt-3 border-t border-outline">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-9 rounded-lg border border-outline bg-surface text-xs font-semibold hover:bg-surface-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={cart.length === 0 || saving}
                className="flex-1 h-9 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-deep disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Sign & Submit Orders'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}