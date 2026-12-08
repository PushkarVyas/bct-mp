import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import { Copy, ShieldCheck, X, Hash, Clock, Check } from "lucide-react";

export const ReceiptModal = () => {
  const { receiptModalOpen, setReceiptModalOpen, currentReceipt } = useWeb3();
  const [copiedTx, setCopiedTx] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  if (!receiptModalOpen || !currentReceipt) {
    return null;
  }

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === "tx") {
      setCopiedTx(true);
      setTimeout(() => setCopiedTx(false), 2000);
    } else {
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg rounded-lg bg-white border border-slate-200 shadow-xl text-slate-900 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Official Ballot Receipt</h3>
              <p className="text-xs text-slate-500">Cryptographic proof recorded on Ethereum</p>
            </div>
          </div>
          <button
            onClick={() => setReceiptModalOpen(false)}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
            aria-label="Close receipt modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Candidate Summary */}
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 mb-5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 mb-1">
              Recorded Selection
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-slate-900">{currentReceipt.candidateName}</div>
                <div className="text-xs text-slate-600">{currentReceipt.department}</div>
              </div>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200 shrink-0">
                Ballot #{String(currentReceipt.candidateId + 1).padStart(2, "0")}
              </span>
            </div>
          </div>

          {/* Hashes */}
          <div className="space-y-4 mb-6">
            {/* Receipt Hash */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-slate-500" />
                  <span>On-Chain Receipt Hash (keccak256)</span>
                </span>
                <button
                  onClick={() => handleCopy(currentReceipt.receiptHash, "receipt")}
                  className="text-xs font-medium text-[#0F2942] hover:underline inline-flex items-center gap-1"
                >
                  {copiedReceipt ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-800 break-all select-all">
                {currentReceipt.receiptHash || "0x0000000000000000000000000000000000000000000000000000000000000000"}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Computed via <code className="font-mono">keccak256(voter, candidateId, timestamp)</code>.
              </p>
            </div>

            {/* Transaction Hash */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Transaction Hash</span>
                </span>
                <button
                  onClick={() => handleCopy(currentReceipt.txHash, "tx")}
                  className="text-xs font-medium text-[#0F2942] hover:underline inline-flex items-center gap-1"
                >
                  {copiedTx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-800 break-all select-all">
                {currentReceipt.txHash}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{currentReceipt.timestamp}</span>
            <button
              onClick={() => setReceiptModalOpen(false)}
              className="px-4 py-2 rounded-md text-xs font-medium text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
