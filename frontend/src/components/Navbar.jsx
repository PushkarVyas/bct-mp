import React from "react";
import { useWeb3, STATE_LABELS, STATE_COLORS } from "../context/Web3Context";
import { ShieldCheck, UserCheck, Wallet, RefreshCw, LogOut, Landmark, UserCog } from "lucide-react";

export const Navbar = () => {
  const {
    account,
    chainId,
    balance,
    isAdmin,
    isOfficer,
    electionState,
    isConnecting,
    isLoading,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    refreshElectionData,
  } = useWeb3();

  const shortenAddress = (addr) => {
    if (!addr) return "";
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  const isHardhat = chainId === 31337;
  const isSepolia = chainId === 11155111;

  const roleLabel = isAdmin ? "Chief Admin" : isOfficer ? "Officer" : "Student";

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Emblem & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#0F2942] flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                CampusVote
              </span>
              <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Election Portal
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate hidden sm:block">
              Office of Student Affairs &amp; Electoral Commission
            </p>
          </div>
        </div>

        {/* Center / Right Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Election Phase Pill */}
          <div
            className={`hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium border ${
              STATE_COLORS[electionState] || STATE_COLORS[0]
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                electionState === 2
                  ? "bg-emerald-600"
                  : electionState === 1
                  ? "bg-amber-600"
                  : electionState === 3
                  ? "bg-slate-600"
                  : "bg-slate-400"
              }`}
            />
            <span>{STATE_LABELS[electionState] || "Not Started"}</span>
          </div>

          {/* Network Pill */}
          {account && (
            <div className="hidden lg:flex items-center gap-2 text-xs px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-700">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isHardhat ? "bg-emerald-600" : isSepolia ? "bg-amber-500" : "bg-slate-400"
                }`}
              />
              <span className="font-medium">
                {isHardhat ? "Localhost (31337)" : isSepolia ? "Sepolia (11155111)" : `Chain ${chainId || "Unknown"}`}
              </span>
              {!isHardhat && (
                <button
                  onClick={() => switchNetwork("0x7a69")}
                  className="ml-1 text-[11px] font-medium text-[#0F2942] hover:underline"
                  title="Switch to Localhost Hardhat Network"
                >
                  Switch
                </button>
              )}
            </div>
          )}

          {/* Refresh Button */}
          <button
            onClick={() => refreshElectionData()}
            disabled={isLoading}
            className="p-2 rounded-md bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors"
            title="Sync with blockchain"
            aria-label="Sync with blockchain"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#0F2942]" : ""}`} />
          </button>

          {/* Wallet Connect / Account Pill */}
          {!account ? (
            <button
              onClick={connectWallet}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm text-white bg-[#0F2942] hover:bg-[#173a5c] active:bg-[#0b1f33] disabled:opacity-60 transition-colors"
            >
              <Wallet className="w-4 h-4" />
              <span>{isConnecting ? "Connecting..." : "Connect Wallet"}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-md pl-2 pr-1 py-1">
              {/* Role Badge */}
              <div
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${
                  isAdmin
                    ? "bg-amber-100/80 text-amber-900 border border-amber-200"
                    : isOfficer
                    ? "bg-sky-100/80 text-sky-900 border border-sky-200"
                    : "bg-slate-200/70 text-slate-800 border border-slate-300/70"
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : isOfficer ? (
                  <UserCog className="w-3.5 h-3.5" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5" />
                )}
                <span>{roleLabel}</span>
              </div>

              {/* Address & Balance */}
              <div className="px-1.5 text-right hidden sm:block leading-tight">
                <div className="text-xs font-mono font-medium text-slate-900">
                  {shortenAddress(account)}
                </div>
                <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                  {balance} ETH
                </div>
              </div>

              {/* Disconnect */}
              <button
                onClick={disconnectWallet}
                className="p-1.5 rounded hover:bg-slate-200/70 text-slate-500 hover:text-red-700 transition-colors"
                title="Disconnect Wallet"
                aria-label="Disconnect Wallet"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
