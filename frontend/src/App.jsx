import React, { useState } from "react";
import { useWeb3, STATE_LABELS } from "./context/Web3Context";
import { Navbar } from "./components/Navbar";
import { AdminPanel } from "./components/AdminPanel";
import { VoterStatus } from "./components/VoterStatus";
import { CandidateCard } from "./components/CandidateCard";
import { LiveResults } from "./components/LiveResults";
import { ReceiptModal } from "./components/ReceiptModal";
import { Vote, Layers, X, Info, Copy, Check } from "lucide-react";

export const App = () => {
  const {
    candidates,
    castVote,
    contractAddress,
    electionTitle,
    electionState,
    maxVotesPerVoter,
    minQuorumVotes,
    minVotesToWin,
    isAdmin,
    isOfficer,
  } = useWeb3();
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [copiedContract, setCopiedContract] = useState(false);

  const handleOpenVoteConfirm = (candidate) => {
    setSelectedCandidate(candidate);
    setConfirmModalOpen(true);
  };

  const handleConfirmVote = async () => {
    if (!selectedCandidate) return;
    setConfirmModalOpen(false);
    await castVote(selectedCandidate.id);
  };

  const handleCopyContract = () => {
    if (!contractAddress) return;
    navigator.clipboard.writeText(contractAddress);
    setCopiedContract(true);
    setTimeout(() => setCopiedContract(false), 2000);
  };

  const phaseSteps = ["Not Started", "Registration", "Voting Active", "Ended"];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Top Navigation */}
      <Navbar />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Institutional Page Header */}
        <div className="surface-card rounded-lg p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                {electionTitle || "Student Council General Election"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                University Campus Election Portal
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                Review nominated candidates, verify your voter roll eligibility, and cast up to{" "}
                <span className="font-semibold text-slate-800">{maxVotesPerVoter}</span>{" "}
                cryptographically verifiable ballot(s). Minimum quorum:{" "}
                <span className="font-semibold text-slate-800">{minQuorumVotes}</span> votes • Min to win:{" "}
                <span className="font-semibold text-slate-800">{minVotesToWin}</span> votes.
              </p>
            </div>

            {/* Right Metadata: Contract Address & Election Stepper */}
            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              {contractAddress && (
                <button
                  onClick={handleCopyContract}
                  title="Copy Smart Contract Address"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700 transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  <span className="text-slate-500">Contract:</span>
                  <span className="font-medium text-slate-900">
                    {contractAddress.slice(0, 8)}...{contractAddress.slice(-6)}
                  </span>
                  {copiedContract ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              )}

              {/* Compact 4-Phase Stepper */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {phaseSteps.map((step, idx) => {
                  const isCurrent = electionState === idx;
                  const isPast = electionState > idx;
                  return (
                    <div key={step} className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded font-medium border ${
                          isCurrent
                            ? "bg-[#0F2942] text-white border-[#0F2942]"
                            : isPast
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-50 text-slate-400 border-slate-200"
                        }`}
                      >
                        {idx}. {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Voter Eligibility / Transaction Status */}
        <VoterStatus />

        {/* Admin / Officer Console */}
        <AdminPanel />

        {/* Candidates Section */}
        <section className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Vote className="w-5 h-5 text-[#0F2942]" />
                <span>Official Ballot — Nominated Candidates</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Current phase:{" "}
                <span className="font-medium text-slate-700">
                  {STATE_LABELS[electionState]}
                </span>
                . Limit: {maxVotesPerVoter} vote(s) per registered student.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600 bg-white px-3 py-1 rounded-md border border-slate-200 self-start sm:self-auto tabular-nums">
              Nominees: <span className="font-semibold text-slate-900">{candidates.length}</span>
            </div>
          </div>

          {candidates.length === 0 ? (
            <div className="surface-card rounded-lg p-12 text-center">
              <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                No Candidates Registered
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                The Electoral Commission will register approved candidates during Phase 1 (Registration).
              </p>
              {(isAdmin || isOfficer) && (
                <p className="text-xs text-[#0F2942] font-medium mt-3">
                  Ensure the election is in Phase 1 in the Administration Console above to add candidates.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {candidates.map((cand) => (
                <CandidateCard
                  key={cand.id}
                  candidate={cand}
                  onSelectVote={handleOpenVoteConfirm}
                />
              ))}
            </div>
          )}
        </section>

        {/* Live Results, Outcome Certification, Receipt Verifier & Audit Log */}
        <LiveResults />
      </main>

      {/* Vote Confirmation Modal */}
      {confirmModalOpen && selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="relative w-full max-w-md rounded-lg bg-white border border-slate-200 shadow-xl text-slate-900 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Confirm Ballot Submission</h3>
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-xs text-slate-600 mb-4">
                Review your selection carefully before signing the transaction in MetaMask:
              </p>

              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 flex items-center gap-3.5 mb-4">
                <img
                  src={
                    selectedCandidate.imageUrl ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      selectedCandidate.name
                    )}&backgroundColor=0f2942`
                  }
                  alt={selectedCandidate.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      selectedCandidate.name
                    )}&backgroundColor=0f2942`;
                  }}
                  className="w-12 h-12 rounded-md object-cover border border-slate-200 bg-white"
                />
                <div>
                  <div className="font-bold text-slate-900 text-sm">{selectedCandidate.name}</div>
                  <div className="text-xs text-slate-600">
                    {selectedCandidate.department}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-6 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Once confirmed on the blockchain, your vote is final and cannot be altered or revoked.
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setConfirmModalOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-md text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmVote}
                  className="flex-1 py-2.5 px-4 rounded-md text-xs font-semibold text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors"
                >
                  Sign &amp; Cast Ballot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cryptographic Receipt Modal */}
      <ReceiptModal />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">CampusVote</span>
            <span>•</span>
            <span>Decentralized University Election System</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
            <span>Solidity ^0.8.20</span>
            <span>•</span>
            <span>Ethers.js v6</span>
            <span>•</span>
            <span>Ethereum EVM</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
