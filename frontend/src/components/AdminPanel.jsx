import React, { useState } from "react";
import { useWeb3, STATE_LABELS } from "../context/Web3Context";
import {
  ShieldAlert,
  UserPlus,
  Users,
  Settings,
  ChevronRight,
  Sparkles,
  Layers,
  CheckCircle,
  FileText,
  AlertCircle,
  Send,
} from "lucide-react";

export const AdminPanel = () => {
  const {
    isAdmin,
    electionState,
    updateElectionState,
    addCandidate,
    registerSingleVoter,
    batchRegisterVoters,
    totalRegisteredVoters,
    totalVotesCast,
    candidates,
    account,
  } = useWeb3();

  // State for Candidate Form
  const [candidateForm, setCandidateForm] = useState({
    name: "",
    department: "Computer Engineering",
    manifesto: "",
    imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  });

  // State for Voter Registration
  const [singleVoterAddress, setSingleVoterAddress] = useState("");
  const [batchVotersInput, setBatchVotersInput] = useState("");
  const [activeTab, setActiveTab] = useState("single"); // 'single' | 'batch'

  // If not admin, do not render panel
  if (!isAdmin) {
    return null;
  }

  const handleCandidateSubmit = async (e) => {
    e.preventDefault();
    if (!candidateForm.name.trim() || !candidateForm.department.trim()) {
      alert("Please provide at least a Candidate Name and Department.");
      return;
    }
    await addCandidate(
      candidateForm.name.trim(),
      candidateForm.department.trim(),
      candidateForm.manifesto.trim(),
      candidateForm.imageUrl.trim()
    );
    setCandidateForm({
      name: "",
      department: "Computer Engineering",
      manifesto: "",
      imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    });
  };

  const handleSingleVoterSubmit = async (e) => {
    e.preventDefault();
    const addr = singleVoterAddress.trim();
    if (!addr.startsWith("0x") || addr.length !== 42) {
      alert("Please enter a valid 42-character Ethereum address (0x...).");
      return;
    }
    await registerSingleVoter(addr);
    setSingleVoterAddress("");
  };

  const handleBatchVoterSubmit = async (e) => {
    e.preventDefault();
    const rawList = batchVotersInput
      .split(/[\n,]+/)
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    const validList = rawList.filter((a) => a.startsWith("0x") && a.length === 42);

    if (validList.length === 0) {
      alert("No valid Ethereum addresses found. Ensure addresses start with 0x and are 42 characters.");
      return;
    }

    await batchRegisterVoters(validList);
    setBatchVotersInput("");
  };

  // Helper to load sample addresses
  const loadSampleVoterAddresses = () => {
    const sampleAccounts = [
      "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
      "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
      "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
      "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
      "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
    ];
    setBatchVotersInput(sampleAccounts.join("\n"));
  };

  return (
    <section className="mb-12">
      {/* Admin Panel Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-violet-500/10 border border-amber-500/30 p-6 md:p-8 mb-8 backdrop-blur-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <ShieldAlert className="w-4 h-4" />
              <span>Election Commissioner Authority</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white">
              Administrator Control Panel
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              You are connected with the designated Election Commission admin wallet (
              <span className="font-mono text-amber-300">{account.slice(0, 6)}...{account.slice(-4)}</span>
              ). Control election lifecycle transitions, manage candidates, and whitelist student voters.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center space-x-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3 self-start md:self-auto">
            <div className="text-center px-3 border-r border-slate-800">
              <div className="text-lg font-bold text-white">{candidates.length}</div>
              <div className="text-[10px] text-slate-400">Candidates</div>
            </div>
            <div className="text-center px-3 border-r border-slate-800">
              <div className="text-lg font-bold text-amber-400">{totalRegisteredVoters}</div>
              <div className="text-[10px] text-slate-400">Whitelisted</div>
            </div>
            <div className="text-center px-3">
              <div className="text-lg font-bold text-emerald-400">{totalVotesCast}</div>
              <div className="text-[10px] text-slate-400">Votes Cast</div>
            </div>
          </div>
        </div>

        {/* Phase Control Stepper */}
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
            <Settings className="w-4 h-4 text-indigo-400" />
            <span>Election Lifecycle Phase Controller</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Step 0: Not Started */}
            <button
              onClick={() => updateElectionState(0)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                electionState === 0
                  ? "bg-slate-800/90 border-slate-400 ring-2 ring-slate-400/20 text-white"
                  : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold">Phase 0</span>
                {electionState === 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700 text-white">Active</span>}
              </div>
              <div className="font-semibold text-sm">Reset / Not Started</div>
              <div className="text-xs text-slate-400 mt-1">Pre-election setup & configuration</div>
            </button>

            {/* Step 1: Registration */}
            <button
              onClick={() => updateElectionState(1)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                electionState === 1
                  ? "bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20 text-amber-300"
                  : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-amber-500/40 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold">Phase 1</span>
                {electionState === 1 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">Active</span>}
              </div>
              <div className="font-semibold text-sm">Open Registration</div>
              <div className="text-xs text-slate-400 mt-1">Allow candidate additions & student whitelisting</div>
            </button>

            {/* Step 2: Voting Active */}
            <button
              onClick={() => updateElectionState(2)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                electionState === 2
                  ? "bg-emerald-500/10 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-300"
                  : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-emerald-500/40 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold">Phase 2</span>
                {electionState === 2 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Live Now</span>}
              </div>
              <div className="font-semibold text-sm">Open Live Voting</div>
              <div className="text-xs text-slate-400 mt-1">Students cast encrypted ballots on-chain</div>
            </button>

            {/* Step 3: Ended */}
            <button
              onClick={() => updateElectionState(3)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                electionState === 3
                  ? "bg-purple-500/10 border-purple-500 ring-2 ring-purple-500/20 text-purple-300"
                  : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-purple-500/40 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold">Phase 3</span>
                {electionState === 3 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">Finalized</span>}
              </div>
              <div className="font-semibold text-sm">End Election & Tally</div>
              <div className="text-xs text-slate-400 mt-1">Lock ballot box and reveal verified results</div>
            </button>
          </div>
        </div>
      </div>

      {/* Dual Admin Forms: Add Candidate + Whitelist Voters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form 1: Add Candidate */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 relative">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Add Election Candidate</h3>
                <p className="text-xs text-slate-400">Register verified nominees on the blockchain</p>
              </div>
            </div>
            {electionState !== 1 && (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center space-x-1">
                <AlertCircle className="w-3 h-3" />
                <span>Requires Phase 1</span>
              </span>
            )}
          </div>

          <form onSubmit={handleCandidateSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={candidateForm.name}
                onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                disabled={electionState !== 1}
                required
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Department / Faculty <span className="text-rose-400">*</span>
              </label>
              <select
                value={candidateForm.department}
                onChange={(e) => setCandidateForm({ ...candidateForm, department: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="Computer Engineering">Computer Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electrical Engineering">Electrical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
                <option value="Biotechnology">Biotechnology</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Campaign Manifesto / Key Promises
              </label>
              <textarea
                rows={3}
                placeholder="Describe key agenda points, campus improvements, and student welfare initiatives..."
                value={candidateForm.manifesto}
                onChange={(e) => setCandidateForm({ ...candidateForm, manifesto: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Candidate Avatar / Photo URL
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={candidateForm.imageUrl}
                onChange={(e) => setCandidateForm({ ...candidateForm, imageUrl: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={electionState !== 1}
              className="w-full mt-2 py-3 px-4 rounded-xl font-medium text-sm text-white bg-indigo-600 hover:bg-indigo-500 active:scale-98 disabled:opacity-40 disabled:hover:bg-indigo-600 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center space-x-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Candidate On-Chain</span>
            </button>
          </form>
        </div>

        {/* Form 2: Whitelist Voter Addresses */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 relative">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Whitelist Student Voters</h3>
                <p className="text-xs text-slate-400">Authorize eligible campus wallet addresses</p>
              </div>
            </div>

            {/* Single vs Batch Switcher */}
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("single")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  activeTab === "single"
                    ? "bg-indigo-600 text-white font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Single
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("batch")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  activeTab === "batch"
                    ? "bg-indigo-600 text-white font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Batch
              </button>
            </div>
          </div>

          {activeTab === "single" ? (
            <form onSubmit={handleSingleVoterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Student Ethereum Address <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
                  value={singleVoterAddress}
                  onChange={(e) => setSingleVoterAddress(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Enter the student's 42-character hex public address.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 text-xs text-slate-300 space-y-1">
                <div className="font-semibold text-slate-200">Whitelisting Rules:</div>
                <div>• Addresses are recorded permanently in smart contract storage.</div>
                <div>• Each registered address receives exactly 1 cryptographic ballot.</div>
              </div>

              <button
                type="submit"
                className="w-full mt-4 py-3 px-4 rounded-xl font-medium text-sm text-white bg-amber-600 hover:bg-amber-500 active:scale-98 transition-all shadow-md shadow-amber-600/20 flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Whitelist Student Address</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleBatchVoterSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    Bulk Student Addresses (Comma or Line Separated)
                  </label>
                  <button
                    type="button"
                    onClick={loadSampleVoterAddresses}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 underline"
                  >
                    Load 5 Demo Wallets
                  </button>
                </div>
                <textarea
                  rows={5}
                  placeholder={`0x70997970C51812dc3A010C7d01b50e0d17dc79C8\n0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC\n0x90F79bf6EB2c4f870365E785982E1f101E93b906`}
                  value={batchVotersInput}
                  onChange={(e) => setBatchVotersInput(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl font-medium text-sm text-white bg-amber-600 hover:bg-amber-500 active:scale-98 transition-all shadow-md shadow-amber-600/20 flex items-center justify-center space-x-2"
              >
                <Users className="w-4 h-4" />
                <span>Execute Batch Whitelist</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

