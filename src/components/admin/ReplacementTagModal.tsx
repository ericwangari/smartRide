'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X, Check, Bus, AlertCircle } from 'lucide-react';

interface ReplacementTagModalProps {
  student: {
    id: string;
    admNumber: string;
    fullName: string;
    grade: string;
    pickupStage: string;
    qrToken: string;
    photoUrl?: string | null;
    bus?: {
      plateNumber: string;
      routeName: string;
    } | null;
  };
  onClose: () => void;
  onBilled: () => void;
}

export default function ReplacementTagModal({
  student,
  onClose,
  onBilled,
}: ReplacementTagModalProps) {
  const [billed, setBilled] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleBillReplacement = () => {
    setBilled(true);
    onBilled();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative">
        <button
          onClick={onClose}
          className="no-print absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="no-print mb-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>3-Strike Tag Replacement</span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Print replacement bag tag & bill KES 200 replacement fee.
          </p>
        </div>

        {/* Printable Student Smart Bag Tag */}
        <div
          id="printable-tag"
          className="bg-white text-slate-900 p-6 rounded-2xl border-4 border-amber-400 shadow-xl space-y-4 font-sans"
        >
          {/* Tag School Header */}
          <div className="flex items-center justify-between border-b-2 border-amber-400 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-black">
                <Bus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-sm uppercase tracking-tight text-slate-950">
                  Juja Preparatory Academy
                </h3>
                <p className="text-[10px] font-bold text-amber-600 uppercase">
                  Official Transport Smart Tag
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded border border-amber-300">
              REPLACEMENT
            </span>
          </div>

          {/* Student Info and QR Code */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] uppercase font-bold text-slate-400">Student Name</p>
              <h4 className="font-black text-base leading-tight text-slate-950">
                {student.fullName}
              </h4>
              <p className="text-xs font-mono font-bold text-amber-700">
                Adm: {student.admNumber}
              </p>
              <p className="text-xs font-semibold text-slate-600">
                {student.grade}
              </p>
              <div className="pt-1 text-[11px] text-slate-500 font-medium">
                <p>📍 {student.pickupStage}</p>
                {student.bus && <p>🚌 Bus {student.bus.plateNumber}</p>}
              </div>
            </div>

            {/* QR Code */}
            <div className="p-2 bg-slate-50 border-2 border-slate-200 rounded-xl shrink-0 flex flex-col items-center">
              <QRCodeSVG
                value={student.qrToken}
                size={96}
                level="H"
                includeMargin={false}
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">Scan to Board</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-mono">
            <span>Token: {student.qrToken}</span>
            <span>Paybill: 247247</span>
          </div>
        </div>

        {/* Action Buttons (Excluded from Print) */}
        <div className="no-print mt-6 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handlePrint}
              className="py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-95 shadow-md"
            >
              <Printer className="w-4 h-4" />
              <span>Print Bag Tag</span>
            </button>

            <button
              onClick={handleBillReplacement}
              disabled={billed}
              className={`py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-95 ${
                billed
                  ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 cursor-default'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{billed ? 'Billed KES 200 ✓' : 'Bill KES 200'}</span>
            </button>
          </div>

          <p className="text-center text-[11px] text-slate-400 pt-1">
            Printing opens system print dialog formatted for 85mm standard ID tag cards.
          </p>
        </div>
      </div>
    </div>
  );
}
