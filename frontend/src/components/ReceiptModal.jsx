import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  CheckCircle,
  Copy,
  ExternalLink,
  ShieldCheck,
  X,
  Hash,
  Clock,
  UserCheck,
  Check,
} from "lucide-react";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700/80 p-6 md:p-8 shadow-2xl shadow-indigo-500/10 text-slate-100">
        {/* Close Button */}
        <button
          onClick={() => setReceiptModalOpen(false)}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Badge */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">Ballot Receipt Verified</h3>
            <p className="text-xs text-slate-400">Cryptographically sealed on Ethereum Virtual Machine</p>
          </div>
        </div>

        {/* Candidate Summary */}
        <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 mb-6">
          <div className="text-xs text-slate-400 mb-1">Choice Recorded:</div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-base font-bold text-white">{currentReceipt.candidateName}</div>
              <div className="text-xs text-indigo-400">{currentReceipt.department}</div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Ballot #{currentReceipt.candidateId + 1}
              </span>
            </div>
          </div>
        </div>

        {/* Cryptographic Hashes */}
        <div className="space-y-4 mb-6">
          {/* Smart Contract Keccak256 Receipt Hash */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-300 flex items-center space-x-1">
                <Hash className="w-3.5 h-3.5 text-amber-400" />
                <span>On-Chain Receipt Hash (`keccak256`)</span>
              </span>
              <button
                onClick={() => handleCopy(currentReceipt.receiptHash, "receipt")}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
              >
                {copiedReceipt ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Hash</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 font-mono text-[11px] text-amber-300 break-all select-all">
              {currentReceipt.receiptHash || "0x0000000000000000000000000000000000000000000000000000000000000000"}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Generated via `keccak256(abi.encodePacked(voter, candidateId, timestamp))` as immutable cryptographic proof.
            </p>
          </div>

          {/* Transaction Hash */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-300 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Transaction Hash (EVM Receipt)</span>
              </span>
              <button
                onClick={() => handleCopy(currentReceipt.txHash, "tx")}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
              >
                {copiedTx ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Tx</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 font-mono text-[11px] text-cyan-300 break-all select-all">
              {currentReceipt.txHash}
            </div>
          </div>
        </div>

        {/* Footer timestamp & action */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>{currentReceipt.timestamp}</span>
          <button
            onClick={() => setReceiptModalOpen(false)}
            className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-md"
          >
            Close Receipt
          </button>
        </div>
      </div>
    </div>
  );
};

