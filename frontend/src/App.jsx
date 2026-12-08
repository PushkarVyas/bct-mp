import React, { useState } from "react";
import { useWeb3 } from "./context/Web3Context";
import { Navbar } from "./components/Navbar";
import { AdminPanel } from "./components/AdminPanel";
import { VoterStatus } from "./components/VoterStatus";
import { CandidateCard } from "./components/CandidateCard";
import { LiveResults } from "./components/LiveResults";
import { ReceiptModal } from "./components/ReceiptModal";
import {
  Vote,
  ShieldCheck,
  Award,
  Layers,
  CheckCircle2,
  X,
  ExternalLink,
  Info,
} from "lucide-react";

export const App = () => {
  const { candidates, castVote, contractAddress, electionState, isAdmin } = useWeb3();
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  const handleOpenVoteConfirm = (candidate) => {
    setSelectedCandidate(candidate);
    setConfirmModalOpen(true);
  };

  const handleConfirmVote = async () => {
    if (!selectedCandidate) return;
    setConfirmModalOpen(false);
    await castVote(selectedCandidate.id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f19] text-slate-100">
      {/* Top Navigation */}
      <Navbar />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">
            <ShieldCheck className="w-4 h-4" />
            <span>Verifiable • Tamper-Proof • Democratic</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-4">
            University Campus Election Portal
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Cast your student ballot with mathematical integrity on the Ethereum blockchain.
            Every vote is cryptographically signed, recorded in real time, and backed by a verifiable receipt hash.
          </p>

          {/* Contract Address Pill */}
          {contractAddress && (
            <div className="mt-4 inline-flex items-center space-x-2 px-3.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Smart Contract:</span>
              <span className="text-indigo-300 font-semibold">{contractAddress}</span>
            </div>
          )}
        </div>

        {/* Voter Eligibility / Status Banner */}
        <VoterStatus />

        {/* Admin Dashboard (Only renders if connected wallet is Admin) */}
        <AdminPanel />

        {/* Candidates Section */}
        <section className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-white flex items-center space-x-2">
                <Vote className="w-6 h-6 text-indigo-400" />
                <span>Nominated Candidates</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Select your candidate of choice and sign your ballot with MetaMask.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 self-start sm:self-auto">
              Total Nominees: <span className="font-bold text-slate-200">{candidates.length}</span>
            </div>
          </div>

          {candidates.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center">
              <div className="w-16 h-16 rounded-3xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-center text-slate-400 mx-auto mb-4">
                <Layers className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">No Candidates Registered Yet</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mb-6">
                The Election Commission administrator will open candidate registration in Phase 1.
              </p>
              {isAdmin && (
                <p className="text-xs text-amber-400 font-semibold">
                  Tip: Use the Administrator Panel above to transition to Phase 1 and register candidates.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

        {/* Live Results & Tally Analytics */}
        <LiveResults />
      </main>

      {/* Vote Confirmation Modal */}
      {confirmModalOpen && selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 md:p-8 shadow-2xl shadow-indigo-500/20 text-slate-100">
            <button
              onClick={() => setConfirmModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
              <Vote className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white mb-2">Confirm Your Ballot</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              You are about to submit an official vote for:
            </p>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center space-x-4 mb-6">
              <img
                src={selectedCandidate.imageUrl}
                alt={selectedCandidate.name}
                className="w-12 h-12 rounded-xl object-cover border border-slate-700"
              />
              <div>
                <div className="font-bold text-white text-base">{selectedCandidate.name}</div>
                <div className="text-xs text-indigo-400 font-medium">
                  {selectedCandidate.department}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 mb-6 flex items-start space-x-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This transaction will invoke the smart contract. Once mined on the blockchain, your ballot is irreversible and cannot be changed.
              </span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 border border-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmVote}
                className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 active:scale-98 transition-all shadow-md shadow-indigo-600/30"
              >
                Sign & Cast Ballot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cryptographic Receipt Modal */}
      <ReceiptModal />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/60 py-8 mt-16 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-300">CampusVote</span>
            <span>•</span>
            <span>Decentralized Student Election System</span>
          </div>
          <div className="flex items-center space-x-4 text-[11px] font-mono">
            <span>Solidity ^0.8.20</span>
            <span>•</span>
            <span>Ethers.js v6</span>
            <span>•</span>
            <span>Hardhat Network</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;

