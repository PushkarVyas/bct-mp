import React, { useState, useEffect } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  Shield,
  UserPlus,
  Users,
  SlidersHorizontal,
  AlertCircle,
  Send,
  Check,
  Settings2,
  UserCog,
  Scale,
  Clock,
} from "lucide-react";

export const AdminPanel = () => {
  const {
    isAdmin,
    isOfficer,
    electionTitle,
    electionState,
    maxVotesPerVoter,
    minQuorumVotes,
    minVotesToWin,
    outcome,
    configureElection,
    updateElectionState,
    openVotingWithDuration,
    setOfficerRole,
    addCandidate,
    registerSingleVoter,
    batchRegisterVoters,
    resolveTie,
    totalRegisteredVoters,
    totalVotesCast,
    candidates,
    account,
  } = useWeb3();

  // Election Rules Form
  const [rulesForm, setRulesForm] = useState({
    title: electionTitle,
    maxVotes: maxVotesPerVoter,
    quorum: minQuorumVotes,
    minWin: minVotesToWin,
  });

  useEffect(() => {
    setRulesForm({
      title: electionTitle,
      maxVotes: maxVotesPerVoter,
      quorum: minQuorumVotes,
      minWin: minVotesToWin,
    });
  }, [electionTitle, maxVotesPerVoter, minQuorumVotes, minVotesToWin]);

  // Timed Voting Duration
  const [durationMinutes, setDurationMinutes] = useState("");

  // RBAC Officer Form
  const [officerAddress, setOfficerAddress] = useState("");

  // Tie Resolution Form
  const [tieWinnerId, setTieWinnerId] = useState("");
  const [tieNote, setTieNote] = useState("");

  useEffect(() => {
    if (outcome?.tiedCandidateIds?.length > 0) {
      setTieWinnerId(String(outcome.tiedCandidateIds[0]));
    }
  }, [outcome]);

  // Candidate Form
  const [candidateForm, setCandidateForm] = useState({
    name: "",
    department: "Computer Engineering",
    manifesto: "",
    imageUrl: "",
  });

  // Voter Registration
  const [singleVoterAddress, setSingleVoterAddress] = useState("");
  const [singleStudentId, setSingleStudentId] = useState("");
  const [batchVotersInput, setBatchVotersInput] = useState("");
  const [activeTab, setActiveTab] = useState("single"); // 'single' | 'batch'

  // Visible only to Chief Admin or appointed Election Officer
  if (!isAdmin && !isOfficer) {
    return null;
  }

  const canConfigureRules =
    isAdmin && (electionState === 0 || electionState === 1) && totalVotesCast === 0;

  const handleRulesSubmit = async (e) => {
    e.preventDefault();
    await configureElection(
      rulesForm.title.trim(),
      Number(rulesForm.maxVotes),
      Number(rulesForm.quorum),
      Number(rulesForm.minWin)
    );
  };

  const handleTimedVoting = async (e) => {
    e.preventDefault();
    const mins = durationMinutes.trim() ? Number(durationMinutes) : 0;
    if (mins < 0 || Number.isNaN(mins)) {
      alert("Duration must be 0 or a positive number of minutes.");
      return;
    }
    await openVotingWithDuration(mins);
    setDurationMinutes("");
  };

  const handleOfficerSubmit = async (active) => {
    const addr = officerAddress.trim();
    if (!addr.startsWith("0x") || addr.length !== 42) {
      alert("Please enter a valid 42-character Ethereum address (0x...).");
      return;
    }
    await setOfficerRole(addr, active);
    setOfficerAddress("");
  };

  const handleTieResolve = async (e) => {
    e.preventDefault();
    if (!tieNote.trim()) {
      alert("Please provide an official resolution note.");
      return;
    }
    await resolveTie(Number(tieWinnerId), tieNote.trim());
    setTieNote("");
  };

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
      imageUrl: "",
    });
  };

  const handleSingleVoterSubmit = async (e) => {
    e.preventDefault();
    const addr = singleVoterAddress.trim();
    if (!addr.startsWith("0x") || addr.length !== 42) {
      alert("Please enter a valid 42-character Ethereum address (0x...).");
      return;
    }
    await registerSingleVoter(addr, singleStudentId.trim());
    setSingleVoterAddress("");
    setSingleStudentId("");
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

  const phases = [
    {
      id: 0,
      label: "Phase 0",
      title: "Not Started",
      desc: "Pre-election setup & rules",
    },
    {
      id: 1,
      label: "Phase 1",
      title: "Open Registration",
      desc: "Add nominees & whitelist voters",
    },
    {
      id: 2,
      label: "Phase 2",
      title: "Open Live Voting",
      desc: "Accept student ballots on-chain",
    },
    {
      id: 3,
      label: "Phase 3",
      title: "End Election & Tally",
      desc: "Seal ballot box & certify outcome",
    },
  ];

  const isTied = electionState === 3 && outcome?.status === 3;

  return (
    <section className="mb-10">
      {/* Commissioner / Officer Console Container */}
      <div className="surface-card rounded-lg overflow-hidden mb-6">
        {/* Top Bar */}
        <div className="px-6 py-5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-amber-800 text-[11px] font-semibold uppercase tracking-wider mb-1">
              <Shield className="w-3.5 h-3.5" />
              <span>
                {isAdmin
                  ? "Chief Election Commissioner Console"
                  : "Election Officer (Registrar) Console"}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Election Administration
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Signed in as{" "}
              <span className="font-mono text-slate-800 bg-slate-200/70 px-1.5 py-0.5 rounded">
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
              {isAdmin
                ? " — Full governance authority (phases, limits, RBAC, tie-break, registration)."
                : " — Delegated registrar authority (candidate & voter registration only)."}
            </p>
          </div>

          {/* Summary Counters */}
          <div className="flex items-center bg-white border border-slate-200 rounded-md divide-x divide-slate-200 self-start md:self-auto">
            <div className="px-4 py-2 text-center">
              <div className="text-base font-bold text-slate-900 tabular-nums">
                {candidates.length}
              </div>
              <div className="text-[11px] text-slate-500">Candidates</div>
            </div>
            <div className="px-4 py-2 text-center">
              <div className="text-base font-bold text-slate-900 tabular-nums">
                {totalRegisteredVoters}
              </div>
              <div className="text-[11px] text-slate-500">Registered</div>
            </div>
            <div className="px-4 py-2 text-center">
              <div className="text-base font-bold text-emerald-700 tabular-nums">
                {totalVotesCast}
              </div>
              <div className="text-[11px] text-slate-500">Votes Cast</div>
            </div>
          </div>
        </div>

        {/* Chief Admin Only: Phase Control & Timed Window */}
        {isAdmin && (
          <div className="p-6 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                <span>Election Phase Control</span>
              </div>

              {(electionState === 0 || electionState === 1) && (
                <form onSubmit={handleTimedVoting} className="flex items-center gap-2">
                  <div className="relative flex items-center">
                    <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                    <input
                      type="number"
                      min="1"
                      placeholder="Duration (mins)"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-36 pl-8 pr-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                  >
                    Open Timed Polls
                  </button>
                </form>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {phases.map((p) => {
                const isActive = electionState === p.id;
                const isLockedBackward = totalVotesCast > 0 && p.id < electionState;
                return (
                  <button
                    key={p.id}
                    onClick={() => updateElectionState(p.id)}
                    disabled={isLockedBackward}
                    className={`p-3.5 rounded-md border text-left transition-all ${
                      isActive
                        ? "bg-[#0F2942] border-[#0F2942] text-white shadow-sm"
                        : isLockedBackward
                        ? "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-70"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-[11px] font-mono font-semibold ${
                          isActive ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {p.label}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white">
                          <Check className="w-2.5 h-2.5" />
                          Current
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-sm">{p.title}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        isActive ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {p.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tie Resolution Console (Appears only when Ended and Tied) */}
        {isAdmin && isTied && (
          <div className="p-6 bg-amber-50/60 border-b border-amber-200">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-md bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-900 shrink-0">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Official Tie Resolution Required
                </h3>
                <p className="text-xs text-slate-700 mt-0.5">
                  Multiple candidates tied at <strong>{outcome.highestVotes} votes</strong>. Following your university&apos;s tie-break protocol (e.g., faculty senate draw or runoff decision), select the certified winner below.
                </p>
              </div>
            </div>

            <form onSubmit={handleTieResolve} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={tieWinnerId}
                onChange={(e) => setTieWinnerId(e.target.value)}
                className="px-3 py-2 rounded-md bg-white border border-amber-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#0F2942]"
              >
                {outcome.tiedCandidateIds.map((id) => {
                  const cand = candidates.find((c) => c.id === id);
                  return (
                    <option key={id} value={id}>
                      Ballot #{id + 1}: {cand?.name || `Candidate ${id}`} ({cand?.voteCount} votes)
                    </option>
                  );
                })}
              </select>

              <input
                type="text"
                placeholder="Protocol note (e.g. Faculty Draw #2026-01)"
                value={tieNote}
                onChange={(e) => setTieNote(e.target.value)}
                required
                className="px-3 py-2 rounded-md bg-white border border-amber-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942]"
              />

              <button
                type="submit"
                className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors"
              >
                Certify Tie-Break Winner
              </button>
            </form>
          </div>
        )}

        {/* Chief Admin Only: Governance Limits & RBAC Officer Assignment */}
        {isAdmin && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 bg-white">
            {/* Governance Rules Form */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <Settings2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Vote Limits, Quorum &amp; Winning Threshold</span>
                </div>
                {!canConfigureRules && (
                  <span className="text-[11px] text-slate-500">
                    Locked after voting starts
                  </span>
                )}
              </div>

              <form onSubmit={handleRulesSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Election Title
                  </label>
                  <input
                    type="text"
                    value={rulesForm.title}
                    onChange={(e) => setRulesForm({ ...rulesForm, title: e.target.value })}
                    disabled={!canConfigureRules}
                    className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#0F2942] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Max Votes / Student
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={rulesForm.maxVotes}
                    onChange={(e) => setRulesForm({ ...rulesForm, maxVotes: e.target.value })}
                    disabled={!canConfigureRules}
                    className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 tabular-nums focus:outline-none focus:border-[#0F2942] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Min Quorum (Total Votes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={rulesForm.quorum}
                    onChange={(e) => setRulesForm({ ...rulesForm, quorum: e.target.value })}
                    disabled={!canConfigureRules}
                    className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 tabular-nums focus:outline-none focus:border-[#0F2942] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Min Votes to Win
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={rulesForm.minWin}
                    onChange={(e) => setRulesForm({ ...rulesForm, minWin: e.target.value })}
                    disabled={!canConfigureRules}
                    className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-900 tabular-nums focus:outline-none focus:border-[#0F2942] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={!canConfigureRules}
                    className="w-full py-1.5 px-3 rounded-md text-xs font-medium bg-[#0F2942] hover:bg-[#173a5c] text-white disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                  >
                    Save Rules
                  </button>
                </div>
              </form>
            </div>

            {/* RBAC Election Officer Delegation */}
            <div className="lg:border-l lg:border-slate-200 lg:pl-6">
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-2 mb-3">
                <UserCog className="w-3.5 h-3.5 text-slate-500" />
                <span>RBAC: Election Officers</span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Appoint faculty/committee officers to help register students and candidates without giving them phase-control access.
              </p>
              <div className="space-y-2.5">
                <input
                  type="text"
                  placeholder="Officer wallet (0x...)"
                  value={officerAddress}
                  onChange={(e) => setOfficerAddress(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleOfficerSubmit(true)}
                    className="flex-1 py-1.5 px-3 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-900 text-white transition-colors"
                  >
                    Appoint Officer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOfficerSubmit(false)}
                    className="py-1.5 px-3 rounded-md text-xs font-medium bg-white hover:bg-red-50 text-red-700 border border-slate-300 transition-colors"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dual Registration Forms (Accessible to both Chief Admin and Officers) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form 1: Add Candidate */}
        <div className="surface-card rounded-lg p-6">
          <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Register Candidate</h3>
                <p className="text-xs text-slate-500">Add a nominee to the official ballot</p>
              </div>
            </div>
            {electionState !== 1 && (
              <span className="text-[11px] px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1 shrink-0 font-medium">
                <AlertCircle className="w-3 h-3" />
                <span>Requires Phase 1</span>
              </span>
            )}
          </div>

          <form onSubmit={handleCandidateSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={candidateForm.name}
                onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                disabled={electionState !== 1}
                required
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Academic Department <span className="text-red-600">*</span>
              </label>
              <select
                value={candidateForm.department}
                onChange={(e) => setCandidateForm({ ...candidateForm, department: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Campaign Statement / Manifesto
              </label>
              <textarea
                rows={3}
                placeholder="Outline key initiatives and platform commitments..."
                value={candidateForm.manifesto}
                onChange={(e) => setCandidateForm({ ...candidateForm, manifesto: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Portrait Image URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://... (leave blank for auto-generated initials avatar)"
                value={candidateForm.imageUrl}
                onChange={(e) => setCandidateForm({ ...candidateForm, imageUrl: e.target.value })}
                disabled={electionState !== 1}
                className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={electionState !== 1}
              className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-white bg-[#0F2942] hover:bg-[#173a5c] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Candidate On-Chain</span>
            </button>
          </form>
        </div>

        {/* Form 2: Whitelist Voter Addresses */}
        <div className="surface-card rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Manage Voter Roll</h3>
                  <p className="text-xs text-slate-500">Authorize eligible student wallet addresses</p>
                </div>
              </div>

              <div className="flex bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab("single")}
                  className={`px-3 py-1 rounded transition-colors ${
                    activeTab === "single"
                      ? "bg-white text-slate-900 font-semibold shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Single
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("batch")}
                  className={`px-3 py-1 rounded transition-colors ${
                    activeTab === "batch"
                      ? "bg-white text-slate-900 font-semibold shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Batch
                </button>
              </div>
            </div>

            {activeTab === "single" ? (
              <form onSubmit={handleSingleVoterSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Student Wallet Address <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
                    value={singleVoterAddress}
                    onChange={(e) => setSingleVoterAddress(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Student Roll No / ID (Anti-Sybil Binding, Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2026-CS-042"
                    value={singleStudentId}
                    onChange={(e) => setSingleStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Hashed with <code className="font-mono">keccak256</code> on-chain to prevent one student registering multiple wallets.
                  </p>
                </div>

                <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <div className="font-semibold text-slate-800">Whitelisting Policy</div>
                  <div>• Current limit: {maxVotesPerVoter} vote(s) per registered student.</div>
                  <div>• Each Student ID can only be bound to one wallet address.</div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Whitelist Student Address</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleBatchVoterSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bulk Wallet Addresses (Comma or Line Separated)
                  </label>
                  <textarea
                    rows={6}
                    placeholder={`0x70997970C51812dc3A010C7d01b50e0d17dc79C8\n0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC\n0x90F79bf6EB2c4f870365E785982E1f101E93b906`}
                    value={batchVotersInput}
                    onChange={(e) => setBatchVotersInput(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-md bg-white border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-white bg-[#0F2942] hover:bg-[#173a5c] transition-colors flex items-center justify-center gap-2"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Execute Batch Whitelist</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
