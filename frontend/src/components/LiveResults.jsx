import React from "react";
import { useWeb3, STATE_LABELS } from "../context/Web3Context";
import {
  BarChart3,
  Trophy,
  Users,
  Vote,
  Percent,
  CheckCircle,
  Sparkles,
  Lock,
} from "lucide-react";

export const LiveResults = () => {
  const { candidates, totalVotesCast, totalRegisteredVoters, electionState, isAdmin } = useWeb3();

  const isEnded = electionState === 3;
  const isVotingActive = electionState === 2;

  // Turnout calculation
  const turnoutPercentage =
    totalRegisteredVoters > 0
      ? Math.round((totalVotesCast / totalRegisteredVoters) * 100)
      : 0;

  // Find leader / winner
  let leader = null;
  if (candidates.length > 0) {
    leader = [...candidates].sort((a, b) => b.voteCount - a.voteCount)[0];
  }

  // If results are hidden during active phase for non-admins, show lock notice
  const showResults = isEnded || isVotingActive || isAdmin;

  return (
    <section className="mt-12 glass-panel rounded-3xl p-6 sm:p-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center space-x-2">
              <span>{isEnded ? "Final Certified Results" : "Live Election Telemetry"}</span>
              {isEnded && (
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Certified
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400">
              Real-time ballot telemetry verified across Ethereum distributed nodes
            </p>
          </div>
        </div>

        {/* Turnout Pill */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2 self-start sm:self-auto">
          <span className="text-xs text-slate-400">Voter Turnout:</span>
          <span className="text-sm font-bold text-indigo-400">{turnoutPercentage}%</span>
        </div>
      </div>

      {/* KPI Cards: Registered Voters, Total Ballots Cast, Turnout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {/* Card 1 */}
        <div className="glass-card rounded-2xl p-5 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Eligible Whitelist</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalRegisteredVoters}</div>
          <p className="text-[11px] text-slate-500 mt-1">Verified student wallets</p>
        </div>

        {/* Card 2 */}
        <div className="glass-card rounded-2xl p-5 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Ballots Inscribed</span>
            <Vote className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{totalVotesCast}</div>
          <p className="text-[11px] text-slate-500 mt-1">Immutable on-chain votes</p>
        </div>

        {/* Card 3 */}
        <div className="glass-card rounded-2xl p-5 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Participation Rate</span>
            <Percent className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400">{turnoutPercentage}%</div>
          <p className="text-[11px] text-slate-500 mt-1">
            {totalVotesCast} of {totalRegisteredVoters} students voted
          </p>
        </div>
      </div>

      {/* Winner Spotlight (When Election Ended) */}
      {isEnded && leader && leader.voteCount > 0 && (
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-amber-500/15 via-indigo-500/10 to-violet-500/15 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shadow-lg shadow-amber-500/20 shrink-0">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Elected Representative</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white">{leader.name}</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {leader.department} • Received {leader.voteCount} of {totalVotesCast} votes (
                {Math.round((leader.voteCount / totalVotesCast) * 100)}%)
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20">
              Official Winner
            </span>
          </div>
        </div>
      )}

      {/* Candidate Vote Tally Bars */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">
          Candidate Tally Breakdown
        </h3>

        {candidates.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">
            No candidates registered for this election yet.
          </div>
        ) : (
          candidates.map((cand) => {
            const pct =
              totalVotesCast > 0 ? Math.round((cand.voteCount / totalVotesCast) * 100) : 0;
            const isWinner = isEnded && leader && leader.id === cand.id && cand.voteCount > 0;

            return (
              <div
                key={cand.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isWinner
                    ? "bg-amber-500/5 border-amber-500/30 ring-1 ring-amber-500/20"
                    : "bg-slate-900/60 border-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-mono font-semibold text-slate-400">
                      #{cand.id + 1}
                    </span>
                    <span className="text-sm font-bold text-white">{cand.name}</span>
                    <span className="text-xs text-slate-400">({cand.department})</span>
                    {isWinner && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Winner
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 font-mono text-xs">
                    <span className="font-bold text-slate-200">{cand.voteCount} votes</span>
                    <span className="text-slate-400">({pct}%)</span>
                  </div>
                </div>

                {/* Animated Progress Bar */}
                <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      isWinner
                        ? "bg-gradient-to-r from-amber-400 to-amber-500"
                        : "bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

