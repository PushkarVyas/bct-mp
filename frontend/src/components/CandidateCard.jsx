import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import { CheckCircle2, Building2, ChevronDown, ChevronUp, Vote, Lock } from "lucide-react";

export const CandidateCard = ({ candidate, onSelectVote }) => {
  const {
    account,
    isAdmin,
    isOfficer,
    electionState,
    maxVotesPerVoter,
    votingDeadline,
    voterInfo,
    totalVotesCast,
  } = useWeb3();
  const [showFullManifesto, setShowFullManifesto] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isVotingActive = electionState === 2;
  const deadlinePassed =
    votingDeadline > 0 && Math.floor(Date.now() / 1000) > votingDeadline;

  const isVotedForThis =
    (voterInfo.votedCandidateIds && voterInfo.votedCandidateIds.includes(candidate.id)) ||
    (voterInfo.hasVoted && voterInfo.votedCandidateId === candidate.id);

  const reachedLimit = voterInfo.votesCastCount >= maxVotesPerVoter || voterInfo.hasVoted;

  const canVote =
    Boolean(account) &&
    voterInfo.isRegistered &&
    !reachedLimit &&
    !isVotedForThis &&
    isVotingActive &&
    !deadlinePassed;

  // Secret ballot rule: regular voters cannot see per-candidate counts while voting is open
  const canSeeTally = electionState === 3 || isAdmin || isOfficer;

  const votePercentage =
    totalVotesCast > 0 ? Math.round((candidate.voteCount / totalVotesCast) * 100) : 0;

  return (
    <article
      className={`surface-card rounded-lg flex flex-col justify-between transition-colors ${
        isVotedForThis
          ? "border-emerald-500 ring-1 ring-emerald-500/30 bg-emerald-50/15"
          : "hover:border-slate-300"
      }`}
    >
      {/* Card Header */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 rounded-t-lg">
        <span className="text-xs font-mono font-medium text-slate-500">
          BALLOT #{String(candidate.id + 1).padStart(2, "0")}
        </span>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
          {candidate.department}
        </span>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Profile */}
        <div className="flex items-center gap-3.5 mb-4">
          <div className="relative shrink-0">
            <img
              src={
                imgError || !candidate.imageUrl
                  ? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      candidate.name
                    )}&backgroundColor=0f2942`
                  : candidate.imageUrl
              }
              alt={candidate.name}
              onError={() => setImgError(true)}
              className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-slate-100"
            />
            {isVotedForThis && (
              <div
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center ring-2 ring-white"
                title="Your selected candidate"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">
              {candidate.name}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{candidate.department}</span>
            </div>
          </div>
        </div>

        {/* Manifesto */}
        <div className="mb-5 flex-1">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Campaign Platform
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {showFullManifesto || candidate.manifesto.length < 130
              ? candidate.manifesto || "No campaign statement provided."
              : `${candidate.manifesto.substring(0, 130)}...`}
          </p>
          {candidate.manifesto.length >= 130 && (
            <button
              onClick={() => setShowFullManifesto(!showFullManifesto)}
              className="text-[11px] font-medium text-[#0F2942] hover:underline mt-1.5 inline-flex items-center gap-0.5"
            >
              <span>{showFullManifesto ? "Show less" : "Read full statement"}</span>
              {showFullManifesto ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>

        {/* Tally Bar (Sealed for students during VotingActive) */}
        {canSeeTally && (electionState === 3 || candidate.voteCount > 0) ? (
          <div className="mb-4 pt-3.5 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 font-medium">
                {electionState === 3 ? "Final Tally" : "Official Monitor Tally"}
              </span>
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {candidate.voteCount} ({votePercentage}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isVotedForThis ? "bg-emerald-600" : "bg-[#0F2942]"
                }`}
                style={{ width: `${votePercentage}%` }}
              />
            </div>
          </div>
        ) : electionState === 2 ? (
          <div className="mb-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Vote tally sealed
            </span>
            <span>Revealed at Phase 3</span>
          </div>
        ) : null}

        {/* Action Button */}
        <div>
          {isVotedForThis ? (
            <button
              disabled
              className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-2 cursor-default"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Ballot Cast for this Candidate</span>
            </button>
          ) : (
            <button
              onClick={() => onSelectVote(candidate)}
              disabled={!canVote}
              className={`w-full py-2.5 px-4 rounded-md font-medium text-xs transition-colors flex items-center justify-center gap-2 ${
                canVote
                  ? "bg-[#0F2942] hover:bg-[#173a5c] text-white"
                  : "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <Vote className="w-3.5 h-3.5" />
              <span>
                {!account
                  ? "Connect Wallet to Vote"
                  : reachedLimit
                  ? "Vote Limit Reached"
                  : !voterInfo.isRegistered
                  ? "Not Eligible to Vote"
                  : !isVotingActive
                  ? "Polls Currently Closed"
                  : deadlinePassed
                  ? "Voting Window Closed"
                  : maxVotesPerVoter > 1
                  ? `Cast Vote (${maxVotesPerVoter - voterInfo.votesCastCount} left)`
                  : "Cast Vote"}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
