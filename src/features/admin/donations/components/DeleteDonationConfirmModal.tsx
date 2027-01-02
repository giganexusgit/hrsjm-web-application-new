import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { DonationRowModel } from '../types/donations.types';

interface DeleteDonationConfirmModalProps {
  row: DonationRowModel | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void> | void;
  isProcessing?: boolean;
}

const formatINR = (val: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
};

export const DeleteDonationConfirmModal: React.FC<DeleteDonationConfirmModalProps> = ({
  row,
  isOpen,
  onClose,
  onConfirm,
  isProcessing = false,
}) => {
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !row) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await onConfirm(row.id);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to delete donation record from database.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-rose-100 bg-rose-600 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-white" />
            <h3 className="font-semibold text-base font-serif tracking-wide text-white">
              Delete Donation Record
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Are you sure you want to permanently delete the donation of{' '}
            <strong className="text-slate-900">{formatINR(row.amount)}</strong> from{' '}
            <strong className="text-slate-900">{row.donorName}</strong>
            {row.phone ? ` (${row.phone})` : ''}?
          </p>

          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-[11px] text-rose-800 space-y-1">
            <div className="font-bold">Permanent Database Removal:</div>
            <div>
              This deletes the donation record along with any linked payment rows, 80G receipts, and accounting ledger entries. This action cannot be undone.
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isProcessing ? 'Deleting...' : 'Delete Permanently'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
