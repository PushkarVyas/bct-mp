import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import { Vote, CheckCircle2, AlertCircle, Building2, BookOpen, ChevronDown, ChevronUp } from "lucide-react";

export const CandidateCard = ({ candidate, onSelectVote }) => {
  const { account, electionState, voterInfo, totalVotesCast } = useWeb3();
  const [showFullManifesto, setShowFullManifesto] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isVotingActive = electionState === 2;
  const canVote = account && voterInfo.isRegistered && !voterInfo.hasVoted && isVotingActive;
  const isVotedForThis = voterInfo.hasVoted && voterInfo.votedCandidateId === candidate.id;

  // Department color helper
  const getDeptColor = (dept) => {
    switch (dept) {
      case "Computer Engineering":
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
      case "Mechanical Engineering":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case "Information Technology":
        return "bg-violet-500/10 text-violet-400 border-violet-500/20";
      case "Electrical Engineering":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      default:
        return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
    }
  };

  const votePercentage =
    totalVotesCast > 0 ? Math.round((candidate.voteCount / totalVotesCast) * 100) : 0;

  return (
    <div
      className={`glass-card rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between relative group ${
        isVotedForThis
          ? "ring-2 ring-emerald-500/60 bg-emerald-950/15"
          : "hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/5"
      }`}
    >
      {/* Top Banner / ID Badge */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-400">
          Ballot #{candidate.id + 1}
        </span>
        <span
          className={`text-xs font-medium px-3 py-1 rounded-full border ${getDeptColor(
            candidate.department
          )}`}
        >
          {candidate.department}
        </span>
      </div>

      {/* Candidate Profile Avatar & Name */}
      <div className="flex items-center space-x-4 mb-4">
        <div className="relative">
          <img
            src={
              imgError || !candidate.imageUrl
                ? `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                    candidate.name
                  )}`
                : candidate.imageUrl
            }
            alt={candidate.name}
            onError={() => setImgError(true)}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-700/80 shadow-md group-hover:scale-105 transition-transform"
          />
          {isVotedForThis && (
            <div
              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg"
              title="You voted for this candidate"
            >
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
        </div>
        <div>
          <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
            {candidate.name}
          </h3>
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 mt-0.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>{candidate.department}</span>
          </div>
        </div>
      </div>

      {/* Manifesto */}
      <div className="mb-6 flex-1">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Manifesto & Agenda</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {showFullManifesto || candidate.manifesto.length < 130
            ? candidate.manifesto
            : `${candidate.manifesto.substring(0, 130)}...`}
        </p>
        {candidate.manifesto.length >= 130 && (
          <button
            onClick={() => setShowFullManifesto(!showFullManifesto)}
            className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 mt-1 flex items-center space-x-0.5"
          >
            <span>{showFullManifesto ? "Show Less" : "Read Full Manifesto"}</span>
            {showFullManifesto ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}
      </div>

      {/* Vote Progress / Tally preview (if Ended or sample) */}
      {(electionState === 3 || candidate.voteCount > 0) && (
        <div className="mb-5 pt-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium">Verified Ballots:</span>
            <span className="font-mono font-bold text-slate-200">
              {candidate.voteCount} ({votePercentage}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
              style={{ width: `${votePercentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Vote Button */}
      <div>
        {isVotedForThis ? (
          <button
            disabled
            className="w-full py-3 px-4 rounded-xl font-medium text-xs text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center space-x-2 cursor-default"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Ballot Cast for this Candidate</span>
          </button>
        ) : (
          <button
            onClick={() => onSelectVote(candidate)}
            disabled={!canVote}
            className={`w-full py-3 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center space-x-2 ${
              canVote
                ? "bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white shadow-lg shadow-indigo-600/30"
                : "bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed"
            }`}
          >
            <Vote className="w-4 h-4" />
            <span>
              {!account
                ? "Connect Wallet to Vote"
                : voterInfo.hasVoted
                ? "Vote Already Cast"
                : !voterInfo.isRegistered
                ? "Not Registered"
                : !isVotingActive
                ? "Voting Not Active"
                : "Cast Vote"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

