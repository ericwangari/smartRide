'use client';

import { useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
  CheckCircle2,
  AlertCircle,
  Bus,
} from 'lucide-react';

interface CsvImportModalProps {
  schoolId: string;
  buses: Array<{ id: string; plateNumber: string; routeName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedCsvRow {
  admNumber: string;
  fullName: string;
  grade: string;
  pickupStage: string;
  parentName: string;
  parentPhone: string;
  busPlate: string;
  transportFeeStatus: string;
}

const SAMPLE_CSV = `adm_number,full_name,grade,pickup_stage,parent_name,parent_phone,bus_plate,transport_fee_status
JPA-2026-101,Joy Wanjiru Njoroge,Grade 4 East,Stage 1: Ruiru Bypass Junction,Mary Njoroge,0712345678,KDD 450Y,PAID
JPA-2026-102,Liam Kipchoge Ruto,Grade 2 West,Stage 2: Kimbo Stage,Samuel Ruto,+254723456789,KDD 450Y,PARTIAL
JPA-2026-103,Zuri Achieng Ochieng,Grade 5 North,Stage 1: Ridgeways Mall,Beatrice Ochieng,0110223344,KCT 892M,PAID`;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(raw: string, fallbackStage: string, fallbackPlate: string): ParsedCsvRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase().replace(/\s+/g, '_'));
  const hasHeader =
    firstCols.includes('adm_number') ||
    firstCols.includes('full_name') ||
    firstCols.includes('parent_phone');

  const startIndex = hasHeader ? 1 : 0;

  const colIdx = (names: string[], defaultIdx: number) => {
    if (!hasHeader) return defaultIdx;
    for (const n of names) {
      const idx = firstCols.indexOf(n);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const admIdx = colIdx(['adm_number', 'adm', 'admission_number'], 0);
  const nameIdx = colIdx(['full_name', 'student_name', 'name'], 1);
  const gradeIdx = colIdx(['grade', 'class'], 2);
  const stageIdx = colIdx(['pickup_stage', 'stage'], 3);
  const parentNameIdx = colIdx(['parent_name', 'guardian_name'], 4);
  const parentPhoneIdx = colIdx(['parent_phone', 'phone'], 5);
  const busPlateIdx = colIdx(['bus_plate', 'plate_number', 'bus'], 6);
  const feeIdx = colIdx(['transport_fee_status', 'fee_status', 'fee'], 7);

  const parsed: ParsedCsvRow[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    const get = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

    parsed.push({
      admNumber: get(admIdx).toUpperCase(),
      fullName: get(nameIdx),
      grade: get(gradeIdx) || 'Grade 1',
      pickupStage: get(stageIdx) || fallbackStage || 'Stage 1: School Gate',
      parentName: get(parentNameIdx) || 'Parent',
      parentPhone: get(parentPhoneIdx),
      busPlate: get(busPlateIdx) || fallbackPlate,
      transportFeeStatus: (get(feeIdx) || 'PAID').toUpperCase(),
    });
  }

  return parsed;
}

export default function CsvImportModal({
  schoolId,
  buses,
  onClose,
  onSuccess,
}: CsvImportModalProps) {
  const [csvText, setCsvText] = useState('');
  const [defaultBusPlate, setDefaultBusPlate] = useState(buses[0]?.plateNumber || '');
  const [defaultStage, setDefaultStage] = useState('Stage 1: School Gate');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<{
    message: string;
    errors: Array<{ row: number; admNumber?: string; reason: string }>;
  } | null>(null);

  const parsedRows = parseCsvText(csvText, defaultStage, defaultBusPlate);

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shuleride-students-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setCsvText(content);
      setError(null);
      setResultSummary(null);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (parsedRows.length === 0) {
      setError('Upload a CSV file or paste student rows first.');
      return;
    }

    setError(null);
    setResultSummary(null);
    setIsImporting(true);

    try {
      const res = await fetch('/api/students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          rows: parsedRows,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'CSV import failed.');
        setIsImporting(false);
        return;
      }

      setResultSummary({
        message: data.message,
        errors: data.errors || [],
      });
      setIsImporting(false);
      onSuccess();
    } catch {
      setError('Network error during CSV import.');
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative my-8 max-h-[92vh] overflow-y-auto space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black shadow-lg">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Bulk Import Students (CSV)</h2>
              <p className="text-xs text-slate-400">
                Onboard your entire school roster with bus &amp; pickup stage assignments
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold transition"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV Template</span>
          </button>
        </div>

        {/* Default Bus & Stage Fallbacks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Default Bus (if omitted in CSV)
            </label>
            <div className="relative">
              <Bus className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" />
              <select
                value={defaultBusPlate}
                onChange={(e) => setDefaultBusPlate(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-white outline-none"
              >
                <option value="">Unassigned</option>
                {buses.map((b) => (
                  <option key={b.id} value={b.plateNumber}>
                    {b.plateNumber} — {b.routeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Default Pickup Stage (if omitted)
            </label>
            <input
              type="text"
              value={defaultStage}
              onChange={(e) => setDefaultStage(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white outline-none"
            />
          </div>
        </div>

        {/* File Upload + Paste */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-xs font-bold cursor-pointer transition">
              <Upload className="w-4 h-4" />
              <span>Choose .CSV File</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline decoration-dotted"
            >
              Load Sample Kenyan CSV
            </button>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Paste CSV rows here or upload a .csv file above..."
            className="w-full p-3 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-2xl text-xs font-mono text-slate-200 outline-none"
          />
        </div>

        {/* Live Preview Table */}
        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-300">
              Preview ({parsedRows.length} student row{parsedRows.length === 1 ? '' : 's'} detected):
            </p>
            <div className="max-h-48 overflow-auto rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-[11px] text-slate-300">
                <thead className="bg-slate-900 text-slate-400 uppercase border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Adm No</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Grade</th>
                    <th className="px-3 py-2">Stage</th>
                    <th className="px-3 py-2">Parent Phone</th>
                    <th className="px-3 py-2">Bus</th>
                    <th className="px-3 py-2">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {parsedRows.slice(0, 50).map((r, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 text-amber-400 font-bold">{r.admNumber || '—'}</td>
                      <td className="px-3 py-1.5 font-sans text-white">{r.fullName || '—'}</td>
                      <td className="px-3 py-1.5 font-sans">{r.grade}</td>
                      <td className="px-3 py-1.5 font-sans text-slate-400">{r.pickupStage}</td>
                      <td className="px-3 py-1.5">{r.parentPhone || '—'}</td>
                      <td className="px-3 py-1.5 text-emerald-300">{r.busPlate || 'Unassigned'}</td>
                      <td className="px-3 py-1.5">{r.transportFeeStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resultSummary && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{resultSummary.message}</span>
            </div>
            {resultSummary.errors.length > 0 && (
              <ul className="list-disc pl-5 text-[11px] text-amber-300 space-y-0.5">
                {resultSummary.errors.map((e, i) => (
                  <li key={i}>
                    Row {e.row} ({e.admNumber || 'N/A'}): {e.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isImporting || parsedRows.length === 0}
            onClick={handleImport}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition disabled:opacity-50"
          >
            {isImporting ? 'Importing...' : `Import ${parsedRows.length} Student(s)`}
          </button>
        </div>
      </div>
    </div>
  );
}
