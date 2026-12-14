'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  FileSpreadsheet,
  Search,
  Bus,
  MapPin,
  Tag,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import RegisterStudentModal from '@/components/admin/RegisterStudentModal';
import CsvImportModal from '@/components/admin/CsvImportModal';
import ReplacementTagModal from '@/components/admin/ReplacementTagModal';

interface StudentsClientProps {
  school: { id: string; name: string };
  buses: Array<{ id: string; plateNumber: string; routeName: string }>;
  students: any[];
}

export default function StudentsClient({
  school,
  buses,
  students,
}: StudentsClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBusId, setFilterBusId] = useState('ALL');
  const [filterFee, setFilterFee] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'ARREARS'>('ALL');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusId, setBulkBusId] = useState(buses[0]?.id || '');
  const [bulkStage, setBulkStage] = useState('');
  const [bulkFee, setBulkFee] = useState<'' | 'PAID' | 'PARTIAL' | 'ARREARS'>('');
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [tagStudent, setTagStudent] = useState<any | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const notify = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const filteredStudents = students.filter((s) => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      s.fullName.toLowerCase().includes(term) ||
      s.admNumber.toLowerCase().includes(term) ||
      s.parentPhone.toLowerCase().includes(term) ||
      s.pickupStage.toLowerCase().includes(term);

    const matchesBus =
      filterBusId === 'ALL'
        ? true
        : filterBusId === 'UNASSIGNED'
        ? !s.busId
        : s.busId === filterBusId;

    const matchesFee = filterFee === 'ALL' || s.transportFeeStatus === filterFee;
    return matchesSearch && matchesBus && matchesFee;
  });

  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.has(s.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStudents.map((s) => s.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleInlineUpdate = async (
    studentId: string,
    payload: { busId?: string; pickupStage?: string; transportFeeStatus?: string }
  ) => {
    try {
      const res = await fetch('/api/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || 'Update failed', 'err');
        return;
      }
      notify('Student updated');
      router.refresh();
    } catch {
      notify('Network error updating student', 'err');
    }
  };

  const handleBulkApply = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkSaving(true);
    try {
      const res = await fetch('/api/students/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIds: Array.from(selectedIds),
          ...(bulkBusId !== '__KEEP__' ? { busId: bulkBusId || null } : {}),
          ...(bulkStage.trim() ? { pickupStage: bulkStage.trim() } : {}),
          ...(bulkFee ? { transportFeeStatus: bulkFee } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || 'Bulk update failed', 'err');
      } else {
        notify(data.message);
        setSelectedIds(new Set());
        setBulkStage('');
        setBulkFee('');
        router.refresh();
      }
    } catch {
      notify('Network error during bulk update', 'err');
    } finally {
      setIsBulkSaving(false);
    }
  };

  const handleDelete = async (student: any) => {
    const ok = window.confirm(`Remove ${student.fullName} (${student.admNumber}) from roster?`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/students?studentId=${encodeURIComponent(student.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || 'Delete failed', 'err');
        return;
      }
      notify(`Removed ${student.fullName}`);
      router.refresh();
    } catch {
      notify('Network error deleting student', 'err');
    }
  };

  const unassignedCount = students.filter((s) => !s.busId).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/dashboard?schoolId=${encodeURIComponent(school.id)}`}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-black text-white">
                Student <span className="text-amber-400">Onboarding</span>
              </h1>
              <span className="bg-blue-500/20 text-blue-300 text-xs px-2.5 py-0.5 rounded-full font-bold border border-blue-500/30">
                {school.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Add students individually, bulk import via CSV, and assign buses &amp; pickup stages
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCsvModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/15 active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Bulk Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-xl text-xs transition shadow-lg shadow-blue-500/15 active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            toast.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <p className="text-[11px] uppercase font-bold text-slate-400">Total Students</p>
          <p className="text-2xl font-black text-white mt-1">{students.length}</p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <p className="text-[11px] uppercase font-bold text-slate-400">Assigned to Bus</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {students.length - unassignedCount}
          </p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <p className="text-[11px] uppercase font-bold text-slate-400">Unassigned</p>
          <p className="text-2xl font-black text-amber-400 mt-1">{unassignedCount}</p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <p className="text-[11px] uppercase font-bold text-slate-400">Active Buses</p>
          <p className="text-2xl font-black text-blue-400 mt-1">{buses.length}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 p-3.5 rounded-2xl">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, admission no, phone, or stage..."
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-xs text-white placeholder-slate-400 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterBusId}
            onChange={(e) => setFilterBusId(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none"
          >
            <option value="ALL">All Buses</option>
            <option value="UNASSIGNED">Unassigned Only</option>
            {buses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.plateNumber} — {b.routeName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(['ALL', 'PAID', 'PARTIAL', 'ARREARS'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterFee(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  filterFee === st
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bulk Assignment Bar (when rows are selected) */}
      {selectedIds.size > 0 && (
        <div className="bg-amber-400/10 border-2 border-amber-400/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-black text-amber-300">
            {selectedIds.size} student(s) selected for bulk assignment:
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkBusId}
              onChange={(e) => setBulkBusId(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none"
            >
              <option value="__KEEP__">Keep Current Bus</option>
              <option value="">Unassign Bus</option>
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  Assign: {b.plateNumber}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={bulkStage}
              onChange={(e) => setBulkStage(e.target.value)}
              placeholder="Set pickup stage (optional)..."
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 outline-none w-52"
            />

            <select
              value={bulkFee}
              onChange={(e) => setBulkFee(e.target.value as any)}
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none"
            >
              <option value="">Keep Fee Status</option>
              <option value="PAID">Set: PAID</option>
              <option value="PARTIAL">Set: PARTIAL</option>
              <option value="ARREARS">Set: ARREARS</option>
            </select>

            <button
              type="button"
              disabled={isBulkSaving}
              onClick={handleBulkApply}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition active:scale-95 disabled:opacity-50"
            >
              {isBulkSaving ? 'Applying...' : 'Apply to Selected'}
            </button>
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Assigned Bus</th>
                <th className="px-4 py-3">Pickup Stage</th>
                <th className="px-4 py-3">Parent &amp; Phone</th>
                <th className="px-4 py-3">Fee Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="font-bold text-white text-sm">No students in this view</p>
                    <p className="text-xs mt-1">
                      Click &quot;Add Student&quot; or &quot;Bulk Import CSV&quot; to onboard students.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(student.id)}
                        onChange={() => toggleOne(student.id)}
                        className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center font-bold text-amber-400">
                          {student.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={student.photoUrl}
                              alt={student.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            student.fullName.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-white">{student.fullName}</p>
                          <p className="text-[11px] font-mono text-amber-400">
                            {student.admNumber} • {student.grade}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={student.busId || ''}
                        onChange={(e) =>
                          handleInlineUpdate(student.id, { busId: e.target.value })
                        }
                        className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] font-bold text-white outline-none cursor-pointer"
                      >
                        <option value="">Unassigned</option>
                        {buses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.plateNumber}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                        <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{student.pickupStage}</span>
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <p className="text-slate-200 font-medium">{student.parentName}</p>
                      <p className="text-[11px] font-mono text-slate-400">{student.parentPhone}</p>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={student.transportFeeStatus}
                        onChange={(e) =>
                          handleInlineUpdate(student.id, {
                            transportFeeStatus: e.target.value,
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border bg-slate-950 outline-none cursor-pointer ${
                          student.transportFeeStatus === 'PAID'
                            ? 'text-emerald-300 border-emerald-500/40'
                            : student.transportFeeStatus === 'ARREARS'
                            ? 'text-rose-300 border-rose-500/40'
                            : 'text-amber-300 border-amber-500/40'
                        }`}
                      >
                        <option value="PAID">PAID</option>
                        <option value="PARTIAL">PARTIAL</option>
                        <option value="ARREARS">ARREARS</option>
                      </select>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTagStudent(student)}
                          title="Print Smart Bag Tag"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 transition"
                        >
                          <Tag className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          title="Remove Student"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <RegisterStudentModal
          schoolId={school.id}
          buses={buses}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {showCsvModal && (
        <CsvImportModal
          schoolId={school.id}
          buses={buses}
          onClose={() => setShowCsvModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {tagStudent && (
        <ReplacementTagModal
          student={tagStudent}
          onClose={() => setTagStudent(null)}
          onBilled={() =>
            handleInlineUpdate(tagStudent.id, { transportFeeStatus: 'ARREARS' })
          }
        />
      )}
    </div>
  );
}
