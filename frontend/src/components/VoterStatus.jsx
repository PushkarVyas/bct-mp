import React from "react";
import { useWeb3, STATE_LABELS } from "../context/Web3Context";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  FileCheck,
  Sparkles,
  ExternalLink,
  XCircle,
  Loader2,
} from "lucide-react";

export const VoterStatus = () => {
  const {
    account,
    electionState,
    voterInfo,
    txState,
    setTxState,
    setReceiptModalOpen,
    setCurrentReceipt,
    candidates,
    connectWallet,
  } = useWeb3();

  // Handle viewing existing receipt
  const handleViewReceipt = () => {
    const candidateObj = candidates.find((c) => c.id === voterInfo.votedCandidateId);
    setCurrentReceipt({
      txHash: "Stored on-chain",
      receiptHash: voterInfo.receiptHash,
      candidateName: candidateObj?.name || `Candidate #${voterInfo.votedCandidateId}`,
      candidateId: voterInfo.votedCandidateId,
      department: candidateObj?.department || "",
      timestamp: "Election Record Verified",
    });
    setReceiptModalOpen(true);
  };

  return (
    <div className="space-y-4 mb-8">
      {/* Transaction Status Banner (Mining / Pending / Success / Error) */}
      {txState.status !== "idle" && (
        <div
          className={`p-4 rounded-2xl border transition-all ${
            txState.status === "pending"
              ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
              : txState.status === "mining"
              ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
              : txState.status === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              {txState.status === "pending" || txState.status === "mining" ? (
                <Loader2 className="w-5 h-5 animate-spin mt-0.5" />
              ) : txState.status === "success" ? (
                <CheckCircle2 className="w-5 h-5 mt-0.5 text-emerald-400" />
              ) : (
                <XCircle className="w-5 h-5 mt-0.5 text-rose-400" />
              )}
              <div>
                <h4 className="font-semibold text-sm">{txState.title}</h4>
                <p className="text-xs text-slate-300 mt-0.5">{txState.message}</p>
                {txState.txHash && (
                  <div className="mt-2 text-[11px] font-mono text-slate-400 flex items-center space-x-1">
                    <span>Tx: {txState.txHash.slice(0, 16)}...{txState.txHash.slice(-8)}</span>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => setTxState({ status: "idle", title: "", message: "", txHash: "", receiptHash: "" })}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Voter Eligibility Banner */}
      {!account ? (
        <div className="glass-card rounded-2xl p-6 border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 via-slate-900/60 to-slate-900/40 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Connect Your Student Web3 Wallet</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Connect MetaMask to verify your whitelist status and participate in the democratic election.
              </p>
            </div>
          </div>
          <button
            onClick={connectWallet}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 shrink-0"
          >
            Connect Wallet
          </button>
        </div>
      ) : voterInfo.hasVoted ? (
        <div className="glass-card rounded-2xl p-6 border-emerald-500/30 bg-emerald-950/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-emerald-300">Ballot Successfully Cast</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                  Verified
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Your vote has been mined into the blockchain ledger. You can inspect your verifiable cryptographic receipt hash at any time.
              </p>
              {voterInfo.receiptHash && (
                <div className="mt-2 text-[11px] font-mono text-emerald-400/80 break-all">
                  Receipt: {voterInfo.receiptHash.slice(0, 18)}...{voterInfo.receiptHash.slice(-10)}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={handleViewReceipt}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-emerald-200 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all flex items-center justify-center space-x-2 shrink-0"
          >
            <FileCheck className="w-4 h-4" />
            <span>View Ballot Receipt</span>
          </button>
        </div>
      ) : voterInfo.isRegistered ? (
        <div className="glass-card rounded-2xl p-6 border-indigo-500/30 bg-indigo-950/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white">Eligible & Registered Student Voter</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-medium">
                  Whitelisted
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {electionState === 2
                  ? "Voting is currently live! Review the candidates below and cast your official vote."
                  : electionState === 1
                  ? "Your wallet is registered. Voting will open once Phase 2 (Voting Active) begins."
                  : electionState === 3
                  ? "The election has concluded. Results are available below."
                  : "Registration is pending election start."}
              </p>
            </div>
          </div>
          {electionState === 2 && (
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium shrink-0 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ready to Vote</span>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-6 border-amber-500/30 bg-amber-950/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-amber-300">Wallet Not Whitelisted</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                  Unregistered
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Connected address (<span className="font-mono text-slate-200">{account.slice(0, 6)}...{account.slice(-4)}</span>) has not been whitelisted by the Election Commission.
              </p>
            </div>
          </div>
          <div className="text-xs text-amber-400/80 italic shrink-0">
            Contact election commission to register
          </div>
        </div>
      )}
    </div>
  );
};

