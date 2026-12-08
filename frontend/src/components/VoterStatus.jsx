import React, { useEffect, useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileText,
  XCircle,
  Loader2,
  X,
  KeyRound,
  Clock,
  IdCard,
} from "lucide-react";

export const VoterStatus = () => {
  const {
    account,
    isAdmin,
    isOfficer,
    electionState,
    maxVotesPerVoter,
    votingDeadline,
    voterInfo,
    isSessionVerified,
    verifyWalletSession,
    txState,
    setTxState,
    setReceiptModalOpen,
    setCurrentReceipt,
    candidates,
    connectWallet,
  } = useWeb3();

  const [nowSec, setNowSec] = useState(Math.floor(Date.now() / 1000));

  useEffect(() => {
    if (!votingDeadline || electionState !== 2) return;
    const timer = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [votingDeadline, electionState]);

  const deadlinePassed = votingDeadline > 0 && nowSec > votingDeadline;
  const remainingVotes = Math.max(0, maxVotesPerVoter - (voterInfo.votesCastCount || 0));

  const formatCountdown = () => {
    if (!votingDeadline) return "";
    const diff = votingDeadline - nowSec;
    if (diff <= 0) return "Voting window expired";
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;
    return `${mins}m ${String(secs).padStart(2, "0")}s remaining`;
  };

  // Handle viewing existing receipt
  const handleViewReceipt = () => {
    const candidateObj = candidates.find((c) => c.id === voterInfo.votedCandidateId);
    setCurrentReceipt({
      txHash: "Stored on-chain",
      receiptHash: voterInfo.receiptHash,
      candidateName: candidateObj?.name || `Candidate #${voterInfo.votedCandidateId}`,
      candidateId: voterInfo.votedCandidateId,
      department: candidateObj?.department || "",
      timestamp: "Verified On-Chain Record",
    });
    setReceiptModalOpen(true);
  };

  return (
    <div className="space-y-3 mb-8">
      {/* Transaction Status Notification */}
      {txState.status !== "idle" && (
        <div
          className={`p-4 rounded-lg border-l-4 border bg-white shadow-sm ${
            txState.status === "pending" || txState.status === "mining"
              ? "border-slate-200 border-l-[#0F2942]"
              : txState.status === "success"
              ? "border-emerald-200 border-l-emerald-600 bg-emerald-50/40"
              : "border-red-200 border-l-red-600 bg-red-50/40"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {txState.status === "pending" || txState.status === "mining" ? (
                <Loader2 className="w-5 h-5 animate-spin mt-0.5 text-[#0F2942] shrink-0" />
              ) : txState.status === "success" ? (
                <CheckCircle2 className="w-5 h-5 mt-0.5 text-emerald-700 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 mt-0.5 text-red-700 shrink-0" />
              )}
              <div>
                <h4 className="font-semibold text-sm text-slate-900">{txState.title}</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{txState.message}</p>
                {txState.txHash && (
                  <div className="mt-1.5 text-[11px] font-mono text-slate-500">
                    Transaction: {txState.txHash.slice(0, 18)}...{txState.txHash.slice(-8)}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() =>
                setTxState({ status: "idle", title: "", message: "", txHash: "", receiptHash: "" })
              }
              className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Voter Eligibility Banner */}
      {!account ? (
        <div className="surface-card rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-[#0F2942]">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Verify Your Student Voter Eligibility
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Connect your registered MetaMask wallet to authenticate your session, check voter roll status, and cast your ballot.
              </p>
            </div>
          </div>
          <button
            onClick={connectWallet}
            className="w-full sm:w-auto px-4 py-2 rounded-md text-xs font-semibold text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors shrink-0"
          >
            Connect MetaMask
          </button>
        </div>
      ) : voterInfo.hasVoted ? (
        <div className="surface-card rounded-lg p-5 border-l-4 border-l-emerald-600 bg-emerald-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Ballot Limit Reached — Vote Recorded</h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-medium tabular-nums">
                  {voterInfo.votesCastCount} / {maxVotesPerVoter} Used
                </span>
                {voterInfo.hasStudentId && (
                  <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    <IdCard className="w-3 h-3" />
                    Student ID Bound
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                You have used all {maxVotesPerVoter} permitted ballot(s). Your vote is permanently recorded on-chain.
              </p>
              {voterInfo.receiptHash && (
                <div className="mt-1.5 text-[11px] font-mono text-slate-500 break-all">
                  Latest Receipt: {voterInfo.receiptHash.slice(0, 18)}...{voterInfo.receiptHash.slice(-10)}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={handleViewReceipt}
            className="w-full sm:w-auto px-3.5 py-2 rounded-md text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 transition-colors flex items-center justify-center gap-2 shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            <span>View Official Receipt</span>
          </button>
        </div>
      ) : voterInfo.isRegistered ? (
        <div className="surface-card rounded-lg p-5 border-l-4 border-l-[#0F2942] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Eligible Student Voter
                </h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                  Whitelisted
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono tabular-nums">
                  Votes Left: {remainingVotes}/{maxVotesPerVoter}
                </span>
                {voterInfo.hasStudentId && (
                  <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    <IdCard className="w-3 h-3" />
                    Student ID Bound
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {electionState === 2
                  ? deadlinePassed
                    ? "The timed voting window has expired. Polls are awaiting formal closure."
                    : `Polls are open. You may cast up to ${remainingVotes} remaining vote(s).`
                  : electionState === 1
                  ? "Your wallet is on the voter roll. Voting will begin once polls open (Phase 2)."
                  : electionState === 3
                  ? "Polls have closed. Certified election results are published below."
                  : "Election setup is in progress. Please check back once registration opens."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
            {voterInfo.votesCastCount > 0 && voterInfo.receiptHash && (
              <button
                onClick={handleViewReceipt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                <span>View Receipt</span>
              </button>
            )}

            {electionState === 2 && votingDeadline > 0 && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-mono tabular-nums ${
                  deadlinePassed
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatCountdown()}
              </span>
            )}

            {!isSessionVerified ? (
              <button
                onClick={verifyWalletSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium transition-colors"
                title="Cryptographically sign a zero-gas login challenge to verify wallet ownership"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#0F2942]" />
                <span>Verify Login Signature</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Session Signed
              </span>
            )}
          </div>
        </div>
      ) : isAdmin || isOfficer ? (
        <div className="surface-card rounded-lg p-5 border-l-4 border-l-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {isAdmin ? "Chief Election Commissioner Session" : "Election Officer Session"}
                </h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                  Official Role
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Official governance wallets do not carry a student ballot unless explicitly added to the voter roll.
              </p>
            </div>
          </div>

          {!isSessionVerified ? (
            <button
              onClick={verifyWalletSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium transition-colors shrink-0 self-start sm:self-auto"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#0F2942]" />
              <span>Verify Login Signature</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium shrink-0 self-start sm:self-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Session Signed
            </span>
          )}
        </div>
      ) : (
        <div className="surface-card rounded-lg p-5 border-l-4 border-l-amber-600 bg-amber-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-800 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Address Not Whitelisted</h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-medium">
                  Unregistered
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Wallet <span className="font-mono text-slate-800">{account.slice(0, 6)}...{account.slice(-4)}</span> is not on the student voter roll. Contact the Electoral Commission or an Election Officer to register.
              </p>
            </div>
          </div>

          {!isSessionVerified && (
            <button
              onClick={verifyWalletSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium transition-colors shrink-0 self-start sm:self-auto"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#0F2942]" />
              <span>Verify Wallet Signature</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
