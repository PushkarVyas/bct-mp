import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import {
  BarChart3,
  Award,
  Users,
  Vote,
  Percent,
  Lock,
  AlertTriangle,
  Scale,
  SearchCheck,
  History,
  CheckCircle2,
  XCircle,
} from "lucide-react";

export const LiveResults = () => {
  const {
    isAdmin,
    isOfficer,
    candidates,
    totalVotesCast,
    totalRegisteredVoters,
    electionState,
    maxVotesPerVoter,
    minQuorumVotes,
    minVotesToWin,
    outcome,
    auditLogs,
    verifyReceiptHash,
  } = useWeb3();

  const [receiptQuery, setReceiptQuery] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const isEnded = electionState === 3;
  const canSeeTally = isEnded || isAdmin || isOfficer;

  const turnoutPercentage =
    totalRegisteredVoters > 0
      ? Math.round((totalVotesCast / totalRegisteredVoters) * 100)
      : 0;

  const quorumMet = totalVotesCast >= minQuorumVotes;

  const handleVerifyReceipt = async (e) => {
    e.preventDefault();
    const hash = receiptQuery.trim();
    if (!hash.startsWith("0x") || hash.length !== 66) {
      setVerifyResult({
        valid: false,
        message: "Enter a valid 66-character keccak256 receipt hash (0x...).",
      });
      return;
    }
    try {
      setVerifying(true);
      const res = await verifyReceiptHash(hash);
      if (res.isValid) {
        setVerifyResult({
          valid: true,
          message: `Verified on-chain ballot receipt cast by ${res.voterAddress.slice(
            0,
            8
          )}...${res.voterAddress.slice(-6)}.`,
        });
      } else {
        setVerifyResult({
          valid: false,
          message: "No matching ballot receipt found in the smart contract.",
        });
      }
    } catch {
      setVerifyResult({
        valid: false,
        message: "Failed to query receipt on-chain.",
      });
    } finally {
      setVerifying(false);
    }
  };

  // Determine official winner if outcome is WinnerDeclared (4) or TieBrokenByAdmin (5)
  const officialWinner =
    isEnded && (outcome.status === 4 || outcome.status === 5)
      ? candidates.find((c) => c.id === outcome.winnerId)
      : null;

  return (
    <div className="space-y-6 mt-10">
      {/* Main Tally & Outcome Panel */}
      <section className="surface-card rounded-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-white border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {isEnded ? "Certified Election Results" : "Election Turnout & Tally"}
                </h2>
                {isEnded && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Finalized
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Governance rules: Max {maxVotesPerVoter} vote/student • Quorum {minQuorumVotes} votes • Win Threshold {minVotesToWin} votes
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-md px-3 py-1.5 self-start sm:self-auto">
            <span className="text-xs text-slate-500">Quorum Status:</span>
            <span
              className={`text-xs font-semibold tabular-nums ${
                quorumMet ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {totalVotesCast}/{minQuorumVotes} {quorumMet ? "(Met)" : "(Pending)"}
            </span>
          </div>
        </div>

        <div className="p-6">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-md bg-slate-50/70 border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-medium">Registered Voters</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {totalRegisteredVoters}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Whitelisted student wallets</p>
            </div>

            <div className="p-4 rounded-md bg-slate-50/70 border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-medium">Ballots Cast</span>
                <Vote className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {totalVotesCast}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Minimum quorum required: {minQuorumVotes}
              </p>
            </div>

            <div className="p-4 rounded-md bg-slate-50/70 border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-medium">Participation Rate</span>
                <Percent className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {turnoutPercentage}%
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {totalVotesCast} of {totalRegisteredVoters} eligible voters
              </p>
            </div>
          </div>

          {/* Official Outcome Banner when Ended */}
          {isEnded && (
            <div className="mb-6">
              {(outcome.status === 4 || outcome.status === 5) && officialWinner && (
                <div className="p-5 rounded-md bg-[#0F2942] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-md bg-white/10 border border-white/15 flex items-center justify-center text-amber-300 shrink-0">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        {outcome.status === 5
                          ? "Tie-Break Certified Winner"
                          : "Elected Student Representative"}
                      </div>
                      <h3 className="text-lg font-bold text-white mt-0.5">
                        {officialWinner.name}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                        {officialWinner.department} • {officialWinner.voteCount} of{" "}
                        {totalVotesCast} votes (
                        {totalVotesCast > 0
                          ? Math.round((officialWinner.voteCount / totalVotesCast) * 100)
                          : 0}
                        %)
                      </p>
                      {outcome.status === 5 && outcome.tieResolutionNote && (
                        <p className="text-[11px] text-amber-200 mt-1">
                          Resolution Note: {outcome.tieResolutionNote}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded bg-amber-400 text-slate-950 font-semibold text-xs uppercase tracking-wide self-start sm:self-auto shrink-0">
                    Certified Winner
                  </span>
                </div>
              )}

              {outcome.status === 1 && (
                <div className="p-5 rounded-md bg-red-50 border border-red-200 flex items-start gap-3.5">
                  <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-red-900">
                      Election Inconclusive — Quorum Not Met
                    </h3>
                    <p className="text-xs text-red-800 mt-0.5">
                      Only {totalVotesCast} ballot(s) were cast, below the minimum required quorum of{" "}
                      {minQuorumVotes} votes. No winner can be certified under election rules.
                    </p>
                  </div>
                </div>
              )}

              {outcome.status === 2 && (
                <div className="p-5 rounded-md bg-amber-50 border border-amber-200 flex items-start gap-3.5">
                  <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-amber-950">
                      No Winner Declared — Minimum Winning Threshold Not Met
                    </h3>
                    <p className="text-xs text-amber-900 mt-0.5">
                      The highest candidate received {outcome.highestVotes} vote(s), which is below the required threshold of{" "}
                      {minVotesToWin} votes to win office.
                    </p>
                  </div>
                </div>
              )}

              {outcome.status === 3 && (
                <div className="p-5 rounded-md bg-amber-50 border border-amber-300 flex items-start gap-3.5">
                  <Scale className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-amber-950">
                      Official Tie Detected ({outcome.highestVotes} Votes Each)
                    </h3>
                    <p className="text-xs text-amber-900 mt-0.5">
                      Tied candidates:{" "}
                      <span className="font-semibold">
                        {outcome.tiedCandidateIds
                          .map((id) => candidates.find((c) => c.id === id)?.name || `#${id + 1}`)
                          .join(" & ")}
                      </span>
                      . Awaiting Chief Election Commissioner tie-break certification.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Candidate Tally Breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Vote Distribution by Candidate
            </h3>

            {!canSeeTally && electionState === 2 ? (
              <div className="p-6 rounded-md bg-slate-50 border border-slate-200 flex items-center gap-3 text-slate-600">
                <Lock className="w-5 h-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Secret Ballot Protection Active
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Individual candidate vote counts remain sealed while polls are open to prevent voter bias. Certified tallies unlock immediately when Phase 3 (Ended) begins.
                  </p>
                </div>
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-200 rounded-md">
                No candidates registered yet.
              </div>
            ) : (
              candidates.map((cand) => {
                const pct =
                  totalVotesCast > 0 ? Math.round((cand.voteCount / totalVotesCast) * 100) : 0;
                const isWinner = officialWinner && officialWinner.id === cand.id;
                const isTiedCandidate =
                  isEnded &&
                  outcome.status === 3 &&
                  outcome.tiedCandidateIds.includes(cand.id);

                return (
                  <div
                    key={cand.id}
                    className={`p-4 rounded-md border ${
                      isWinner
                        ? "bg-amber-50/40 border-amber-300"
                        : isTiedCandidate
                        ? "bg-amber-50/20 border-amber-200"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-400">
                          #{String(cand.id + 1).padStart(2, "0")}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">{cand.name}</span>
                        <span className="text-xs text-slate-500">{cand.department}</span>
                        {isWinner && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                            Winner
                          </span>
                        )}
                        {isTiedCandidate && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                            Tied
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {cand.voteCount} {cand.voteCount === 1 ? "vote" : "votes"}
                        </span>
                        <span className="text-slate-500">({pct}%)</span>
                      </div>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner || isTiedCandidate ? "bg-amber-600" : "bg-[#0F2942]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Bottom Transparency Grid: Independent Receipt Verifier + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Independent Receipt Verifier */}
        <section className="surface-card rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <SearchCheck className="w-4 h-4 text-[#0F2942]" />
            <h3 className="text-sm font-bold text-slate-900">Verify Ballot Receipt On-Chain</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Paste any <code className="font-mono">keccak256</code> receipt hash to verify its inclusion on the Ethereum smart contract.
          </p>

          <form onSubmit={handleVerifyReceipt} className="flex gap-2">
            <input
              type="text"
              placeholder="0x..."
              value={receiptQuery}
              onChange={(e) => setReceiptQuery(e.target.value)}
              className="flex-1 px-3 py-2 rounded-md bg-white border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F2942]"
            />
            <button
              type="submit"
              disabled={verifying}
              className="px-4 py-2 rounded-md text-xs font-medium bg-[#0F2942] hover:bg-[#173a5c] text-white transition-colors shrink-0"
            >
              {verifying ? "Checking..." : "Verify"}
            </button>
          </form>

          {verifyResult && (
            <div
              className={`mt-3 p-3 rounded-md border text-xs flex items-start gap-2 ${
                verifyResult.valid
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              {verifyResult.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{verifyResult.message}</span>
            </div>
          )}
        </section>

        {/* On-Chain Audit Log */}
        <section className="surface-card rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <History className="w-4 h-4 text-[#0F2942]" />
            <h3 className="text-sm font-bold text-slate-900">On-Chain Governance Audit Trail</h3>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No governance events recorded in recent blocks.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
              {auditLogs.map((log, idx) => (
                <div key={`${log.txHash}-${idx}`} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{log.type}: </span>
                    <span className="text-slate-600">{log.detail}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                    Block #{log.blockNumber}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
