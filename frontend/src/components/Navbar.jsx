import React from "react";
import { useWeb3, STATE_LABELS, STATE_COLORS } from "../context/Web3Context";
import { ShieldCheck, UserCheck, Wallet, RefreshCw, LogOut, CheckCircle2 } from "lucide-react";

export const Navbar = () => {
  const {
    account,
    chainId,
    balance,
    isAdmin,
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

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
            <svg
              className="w-6 h-6 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a3 3 0 0 0 3-3v-4a3 3 0 0 0-3-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                CampusVote
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Web3 dApp
              </span>
            </div>
            <p className="text-xs text-slate-400">Blockchain-Based College Election System</p>
          </div>
        </div>

        {/* Center: Phase Badge & Network Indicator */}
        <div className="hidden md:flex items-center space-x-3">
          {/* Election Phase Badge */}
          <div
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 border shadow-sm ${
              STATE_COLORS[electionState] || STATE_COLORS[0]
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                electionState === 2
                  ? "bg-emerald-400 animate-ping"
                  : electionState === 1
                  ? "bg-amber-400"
                  : electionState === 3
                  ? "bg-purple-400"
                  : "bg-slate-400"
              }`}
            />
            <span>{STATE_LABELS[electionState] || "Not Started"}</span>
          </div>

          {/* Network Selector / Pill */}
          {account && (
            <div className="flex items-center text-xs px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
              <span
                className={`w-2 h-2 rounded-full mr-2 ${
                  isHardhat ? "bg-cyan-400" : isSepolia ? "bg-amber-400" : "bg-emerald-400"
                }`}
              />
              <span>{isHardhat ? "Hardhat (31337)" : isSepolia ? "Sepolia (11155111)" : `Chain: ${chainId || "Unknown"}`}</span>
              {!isHardhat && (
                <button
                  onClick={() => switchNetwork("0x7a69")}
                  className="ml-2 text-[10px] text-indigo-400 hover:text-indigo-300 underline"
                  title="Switch to Localhost Hardhat Network"
                >
                  Switch Local
                </button>
              )}
            </div>
          )}

          {/* Data Refresh Button */}
          <button
            onClick={() => refreshElectionData()}
            disabled={isLoading}
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors"
            title="Refresh Blockchain Data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-indigo-400" : ""}`} />
          </button>
        </div>

        {/* Right: Wallet Connect / Account Info */}
        <div className="flex items-center space-x-3">
          {!account ? (
            <button
              onClick={connectWallet}
              disabled={isConnecting}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-98 shadow-md shadow-indigo-600/30 transition-all border border-indigo-400/20"
            >
              <Wallet className="w-4 h-4" />
              <span>{isConnecting ? "Connecting..." : "Connect MetaMask"}</span>
            </button>
          ) : (
            <div className="flex items-center space-x-2 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-1.5 shadow-inner">
              {/* Role Indicator Badge */}
              <div
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold ${
                  isAdmin
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm shadow-amber-500/10"
                    : "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                }`}
              >
                {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                <span>{isAdmin ? "Admin" : "Student"}</span>
              </div>

              {/* Address & Balance */}
              <div className="px-2 py-0.5 text-right hidden sm:block">
                <div className="text-xs font-mono font-medium text-slate-200">
                  {shortenAddress(account)}
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {balance} ETH
                </div>
              </div>

              {/* Disconnect Button */}
              <button
                onClick={disconnectWallet}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-colors"
                title="Disconnect Wallet"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

