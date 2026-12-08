import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import confetti from "canvas-confetti";
import CampusVoteAbi from "../abi/CampusVote.json";
import contractAddressData from "../abi/contractAddress.json";

const Web3Context = createContext();

export const STATE_LABELS = {
  0: "Not Started",
  1: "Registration Active",
  2: "Voting Active",
  3: "Election Ended",
};

export const STATE_COLORS = {
  0: "bg-slate-500/10 text-slate-400 border-slate-500/30",
  1: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  2: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 animate-pulse",
  3: "bg-purple-500/10 text-purple-400 border-purple-500/30",
};

const DEFAULT_HARDHAT_RPC = "http://127.0.0.1:8545";

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [balance, setBalance] = useState("0");
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [contractAddress, setContractAddress] = useState(contractAddressData.address || "");
  const [adminAddress, setAdminAddress] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [electionState, setElectionState] = useState(0);
  const [candidates, setCandidates] = useState([]);
  const [totalVotesCast, setTotalVotesCast] = useState(0);
  const [totalRegisteredVoters, setTotalRegisteredVoters] = useState(0);
  const [voterInfo, setVoterInfo] = useState({
    isRegistered: false,
    hasVoted: false,
    votedCandidateId: 0,
    receiptHash: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [txState, setTxState] = useState({
    status: "idle", // 'idle' | 'pending' | 'mining' | 'success' | 'error'
    title: "",
    message: "",
    txHash: "",
    receiptHash: "",
  });
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState(null);

  // Helper to translate opaque RPC / MetaMask errors into actionable messages
  const formatTxError = (err, fallback) => {
    const raw = err?.reason || err?.shortMessage || err?.data?.message || err?.message || "";
    if (
      raw.includes("Internal JSON-RPC error") ||
      raw.includes("-32603") ||
      raw.includes("Nonce too high") ||
      raw.includes("nonce")
    ) {
      return "MetaMask's local cache/nonce is out of sync with Hardhat. Fix: Open MetaMask -> Settings -> Transactions (or Developer tools) -> Clear activity tab data, then switch network to Mainnet & back to Hardhat Localhost.";
    }
    return raw || fallback;
  };

  // Initialize read-only contract (reads directly from Hardhat RPC on localhost to bypass stale MetaMask cache)
  const getReadOnlyProvider = useCallback(() => {
    if (!chainId || chainId === 31337) {
      return new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
    }
    if (window.ethereum) {
      return new ethers.BrowserProvider(window.ethereum);
    }
    return new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
  }, [chainId]);

  // Fetch election & candidate information from the blockchain
  const refreshElectionData = useCallback(
    async (targetContract = contract, currentAccount = account, activeChainId = chainId) => {
      try {
        let activeContract = targetContract;
        // On local Hardhat (31337), always read directly from local RPC to avoid MetaMask stale block cache
        if ((!activeChainId || activeChainId === 31337) && contractAddress) {
          const directRpc = new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
          activeContract = new ethers.Contract(contractAddress, CampusVoteAbi, directRpc);
        } else if (!activeContract && contractAddress) {
          const rpcProvider = getReadOnlyProvider();
          activeContract = new ethers.Contract(contractAddress, CampusVoteAbi, rpcProvider);
        }

        if (!activeContract) return;

        setIsLoading(true);

        // Fetch core election state
        const [admin, stateVal, totalVotes, totalVoters, allCandidates] = await Promise.all([
          activeContract.admin().catch(() => ""),
          activeContract.currentState().catch(() => 0n),
          activeContract.totalVotesCast().catch(() => 0n),
          activeContract.totalRegisteredVoters().catch(() => 0n),
          activeContract.getAllCandidates().catch(() => []),
        ]);

        const adminStr = admin ? admin.toString() : "";
        setAdminAddress(adminStr);
        setElectionState(Number(stateVal));
        setTotalVotesCast(Number(totalVotes));
        setTotalRegisteredVoters(Number(totalVoters));

        // Format candidate list
        const formattedCandidates = allCandidates.map((c) => ({
          id: Number(c.id),
          name: c.name,
          department: c.department,
          manifesto: c.manifesto,
          imageUrl: c.imageUrl,
          voteCount: Number(c.voteCount),
        }));
        setCandidates(formattedCandidates);

        // Check connected account details & role
        if (currentAccount) {
          const isUserAdmin =
            adminStr.length > 0 && adminStr.toLowerCase() === currentAccount.toLowerCase();
          setIsAdmin(isUserAdmin);

          // Get voter status
          try {
            const voterData = await activeContract.getVoter(currentAccount);
            setVoterInfo({
              isRegistered: voterData[0],
              hasVoted: voterData[1],
              votedCandidateId: Number(voterData[2]),
              receiptHash: voterData[3],
            });
          } catch (err) {
            console.warn("Could not query voter info:", err);
          }

          // Update ETH balance
          if (!activeChainId || activeChainId === 31337) {
            const directRpc = new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
            const bal = await directRpc.getBalance(currentAccount);
            setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
          } else if (provider) {
            const bal = await provider.getBalance(currentAccount);
            setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
          }
        }
      } catch (err) {
        console.error("Error refreshing election data:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [contract, account, chainId, contractAddress, getReadOnlyProvider, provider]
  );

  // Connect MetaMask Wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask was not detected. Please install the MetaMask browser extension to use CampusVote.");
      return;
    }

    try {
      setIsConnecting(true);
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await browserProvider.send("eth_requestAccounts", []);

      if (accounts.length === 0) {
        throw new Error("No accounts found");
      }

      const connectedSigner = await browserProvider.getSigner();
      const connectedAddress = accounts[0];
      const network = await browserProvider.getNetwork();

      setProvider(browserProvider);
      setSigner(connectedSigner);
      setAccount(connectedAddress);
      setChainId(Number(network.chainId));

      const contractInst = new ethers.Contract(contractAddress, CampusVoteAbi, connectedSigner);
      setContract(contractInst);

      const bal = await browserProvider.getBalance(connectedAddress);
      setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));

      await refreshElectionData(contractInst, connectedAddress, Number(network.chainId));
    } catch (err) {
      console.error("Error connecting wallet:", err);
      alert(`Wallet connection failed: ${err.message || err}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect active wallet session
  const disconnectWallet = () => {
    setAccount("");
    setSigner(null);
    setContract(null);
    setIsAdmin(false);
    setVoterInfo({
      isRegistered: false,
      hasVoted: false,
      votedCandidateId: 0,
      receiptHash: "",
    });
  };

  // Switch network helper
  const switchNetwork = async (targetChainIdHex = "0x7a69") => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: targetChainIdHex }],
      });
    } catch (switchError) {
      // Chain not added error (4902)
      if (switchError.code === 4902) {
        if (targetChainIdHex === "0x7a69") {
          // Add Hardhat Local Network
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: "0x7a69",
                chainName: "Hardhat Localhost (31337)",
                rpcUrls: ["http://127.0.0.1:8545"],
                nativeCurrency: { name: "GO", symbol: "GO", decimals: 18 },
              },
            ],
          });
        }
      } else {
        console.error("Failed to switch network:", switchError);
      }
    }
  };

  // Cast Vote Function
  const castVote = async (candidateId) => {
    if (!contract || !signer) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      setTxState({
        status: "pending",
        title: "Signature Required",
        message: "Please confirm the voting transaction in your MetaMask wallet...",
        txHash: "",
        receiptHash: "",
      });

      const tx = await contract.castVote(candidateId);

      setTxState({
        status: "mining",
        title: "Mining Ballot On-Chain",
        message: "Your ballot is being permanently inscribed on the blockchain...",
        txHash: tx.hash,
        receiptHash: "",
      });

      const receipt = await tx.wait();

      // Extract VoteCasted event receiptHash
      let extractedReceiptHash = "";
      for (const log of receipt.logs) {
        try {
          const parsed = contract.interface.parseLog(log);
          if (parsed && parsed.name === "VoteCasted") {
            extractedReceiptHash = parsed.args.receiptHash;
            break;
          }
        } catch {
          // ignore non-matching logs
        }
      }

      setTxState({
        status: "success",
        title: "Vote Successfully Cast!",
        message: "Your ballot has been verified and permanently tallied.",
        txHash: tx.hash,
        receiptHash: extractedReceiptHash,
      });

      // Confetti celebratory explosion
      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#6366f1", "#10b981", "#a855f7", "#38bdf8", "#fbbf24"],
        });
      } catch (confettiErr) {
        console.warn("Confetti error:", confettiErr);
      }

      // Prepare receipt modal
      const candidateObj = candidates.find((c) => c.id === candidateId);
      setCurrentReceipt({
        txHash: tx.hash,
        receiptHash: extractedReceiptHash,
        candidateName: candidateObj?.name || `Candidate #${candidateId}`,
        candidateId: candidateId,
        department: candidateObj?.department || "",
        timestamp: new Date().toLocaleString(),
        blockNumber: receipt.blockNumber,
      });
      setReceiptModalOpen(true);

      await refreshElectionData();
    } catch (err) {
      console.error("Voting failed:", err);
      setTxState({
        status: "error",
        title: "Vote Submission Failed",
        message: formatTxError(err, "Transaction was rejected or reverted."),
        txHash: "",
        receiptHash: "",
      });
    }
  };

  // Admin: Update Election State
  const updateElectionState = async (newState) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "State Transition",
        message: `Confirm transition to '${STATE_LABELS[newState]}'...`,
      });
      const tx = await contract.setElectionState(newState);
      setTxState({
        status: "mining",
        title: "Updating State",
        message: "Transaction broadcasted to network...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Phase Updated",
        message: `Election phase successfully shifted to '${STATE_LABELS[newState]}'.`,
      });
      await refreshElectionData();
    } catch (err) {
      console.error("State transition error:", err);
      setTxState({
        status: "error",
        title: "State Transition Failed",
        message: formatTxError(err, "Failed to update election state."),
      });
    }
  };

  // Admin: Add Candidate
  const addCandidate = async (name, department, manifesto, imageUrl) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Add Candidate",
        message: `Authorizing candidate '${name}' in MetaMask...`,
      });
      const tx = await contract.addCandidate(name, department, manifesto, imageUrl);
      setTxState({
        status: "mining",
        title: "Registering Candidate",
        message: "Mining candidate onto election registry...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Candidate Added",
        message: `${name} (${department}) has been registered for the election.`,
      });
      await refreshElectionData();
    } catch (err) {
      console.error("Add candidate error:", err);
      setTxState({
        status: "error",
        title: "Add Candidate Failed",
        message: formatTxError(err, "Could not add candidate."),
      });
    }
  };

  // Admin: Register Single Voter
  const registerSingleVoter = async (voterAddress) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Whitelist Student Voter",
        message: `Authorizing voter registration for ${voterAddress.slice(0, 8)}...`,
      });
      const tx = await contract.registerVoter(voterAddress);
      setTxState({
        status: "mining",
        title: "Whitelisting Voter",
        message: "Mining voter into student whitelist...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Voter Whitelisted",
        message: `Student wallet ${voterAddress} is now eligible to vote.`,
      });
      await refreshElectionData();
    } catch (err) {
      console.error("Register voter error:", err);
      setTxState({
        status: "error",
        title: "Registration Failed",
        message: formatTxError(err, "Could not register voter."),
      });
    }
  };

  // Admin: Batch Register Voters
  const batchRegisterVoters = async (addresses) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Batch Whitelist Voters",
        message: `Authorizing bulk registration of ${addresses.length} student addresses...`,
      });
      const tx = await contract.batchRegisterVoters(addresses);
      setTxState({
        status: "mining",
        title: "Mining Batch Registration",
        message: "Processing voter whitelist batch on blockchain...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Batch Whitelist Complete",
        message: `Successfully processed ${addresses.length} student voter addresses.`,
      });
      await refreshElectionData();
    } catch (err) {
      console.error("Batch register error:", err);
      setTxState({
        status: "error",
        title: "Batch Registration Failed",
        message: formatTxError(err, "Failed to batch register voters."),
      });
    }
  };

  // Listen to MetaMask account & chain changes
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          connectWallet();
        } else {
          disconnectWallet();
        }
      };

      const handleChainChanged = (chainIdHex) => {
        setChainId(parseInt(chainIdHex, 16));
        window.location.reload();
      };

      window.ethereum.on("accountsChanged", handleAccountsChanged);
      window.ethereum.on("chainChanged", handleChainChanged);

      return () => {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      };
    }
  }, []);

  // Initial load
  useEffect(() => {
    refreshElectionData();
  }, [refreshElectionData]);

  // Set up smart contract event listeners
  useEffect(() => {
    if (!contract) return;

    const onVoteCasted = (voter, receiptHash) => {
      console.log("⚡ [Event] VoteCasted:", voter, receiptHash);
      refreshElectionData();
    };

    const onStateChanged = (previousState, newState) => {
      console.log("⚡ [Event] StateChanged:", previousState, newState);
      refreshElectionData();
    };

    const onCandidateAdded = (candidateId, name, department) => {
      console.log("⚡ [Event] CandidateAdded:", candidateId, name, department);
      refreshElectionData();
    };

    const onVoterRegistered = (voter) => {
      console.log("⚡ [Event] VoterRegistered:", voter);
      refreshElectionData();
    };

    contract.on("VoteCasted", onVoteCasted);
    contract.on("ElectionStateChanged", onStateChanged);
    contract.on("CandidateAdded", onCandidateAdded);
    contract.on("VoterRegistered", onVoterRegistered);

    return () => {
      contract.off("VoteCasted", onVoteCasted);
      contract.off("ElectionStateChanged", onStateChanged);
      contract.off("CandidateAdded", onCandidateAdded);
      contract.off("VoterRegistered", onVoterRegistered);
    };
  }, [contract, refreshElectionData]);

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        balance,
        provider,
        signer,
        contract,
        contractAddress,
        setContractAddress,
        adminAddress,
        isAdmin,
        electionState,
        candidates,
        totalVotesCast,
        totalRegisteredVoters,
        voterInfo,
        isLoading,
        isConnecting,
        txState,
        setTxState,
        receiptModalOpen,
        setReceiptModalOpen,
        currentReceipt,
        setCurrentReceipt,
        connectWallet,
        disconnectWallet,
        switchNetwork,
        refreshElectionData,
        castVote,
        updateElectionState,
        addCandidate,
        registerSingleVoter,
        batchRegisterVoters,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => useContext(Web3Context);

