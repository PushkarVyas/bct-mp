import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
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
  0: "bg-slate-100 text-slate-700 border-slate-200",
  1: "bg-amber-50 text-amber-800 border-amber-200",
  2: "bg-emerald-50 text-emerald-800 border-emerald-200",
  3: "bg-slate-100 text-slate-800 border-slate-300",
};

export const OUTCOME_LABELS = {
  0: "Pending",
  1: "Quorum Not Met",
  2: "Winning Threshold Not Met",
  3: "Official Tie",
  4: "Winner Declared",
  5: "Tie Resolved by Commission",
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
  const [isOfficer, setIsOfficer] = useState(false);
  const [isSessionVerified, setIsSessionVerified] = useState(false);

  // Election rules & telemetry
  const [electionTitle, setElectionTitle] = useState("University Student Council Election 2026");
  const [electionState, setElectionState] = useState(0);
  const [maxVotesPerVoter, setMaxVotesPerVoter] = useState(1);
  const [minQuorumVotes, setMinQuorumVotes] = useState(1);
  const [minVotesToWin, setMinVotesToWin] = useState(1);
  const [votingDeadline, setVotingDeadline] = useState(0);
  const [candidates, setCandidates] = useState([]);
  const [totalVotesCast, setTotalVotesCast] = useState(0);
  const [totalRegisteredVoters, setTotalRegisteredVoters] = useState(0);

  // Outcome & tie state
  const [outcome, setOutcome] = useState({
    status: 0,
    winnerId: 0,
    highestVotes: 0,
    tiedCandidateIds: [],
    tieResolutionNote: "",
  });

  // Audit logs
  const [auditLogs, setAuditLogs] = useState([]);

  const [voterInfo, setVoterInfo] = useState({
    isRegistered: false,
    hasVoted: false,
    votedCandidateId: 0,
    receiptHash: "",
    votesCastCount: 0,
    hasStudentId: false,
    votedCandidateIds: [],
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

  // Translate opaque RPC / MetaMask errors into actionable messages
  const formatTxError = (err, fallback) => {
    const raw = err?.reason || err?.shortMessage || err?.data?.message || err?.message || "";
    if (
      raw.includes("Internal JSON-RPC error") ||
      raw.includes("-32603") ||
      raw.includes("Nonce too high")
    ) {
      return "MetaMask's local cache/nonce is out of sync with Hardhat. Fix: Open MetaMask -> Settings -> Developer tools (or Transactions) -> Clear activity tab data, then switch network to Mainnet & back to Hardhat Localhost.";
    }
    return raw || fallback;
  };

  // Read-only provider (bypasses MetaMask stale cache on Hardhat Localhost)
  const getReadOnlyProvider = useCallback(
    (targetChainId = chainId) => {
      if (!targetChainId || targetChainId === 31337) {
        return new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
      }
      if (window.ethereum) {
        return new ethers.BrowserProvider(window.ethereum);
      }
      return new ethers.JsonRpcProvider(DEFAULT_HARDHAT_RPC);
    },
    [chainId]
  );

  // Fetch election, rules, outcome, voter status, and audit logs
  const refreshElectionData = useCallback(
    async (targetContract = contract, currentAccount = account, activeChainId = chainId) => {
      try {
        if (!contractAddress) return;

        // Read contract using direct RPC on Hardhat (31337) to prevent stale MetaMask reads
        const readProvider = getReadOnlyProvider(activeChainId);
        const readContract = new ethers.Contract(contractAddress, CampusVoteAbi, readProvider);

        // If user is connected as Admin/Officer, read getAllCandidates via signer/from so Admin sees live counts
        const adminReadContract =
          targetContract && (activeChainId && activeChainId !== 31337)
            ? targetContract
            : readContract;

        setIsLoading(true);

        const [
          admin,
          titleVal,
          stateVal,
          totalVotes,
          totalVoters,
          maxVotesVal,
          quorumVal,
          minWinVal,
          deadlineVal,
          outcomeData,
          tieNoteVal,
        ] = await Promise.all([
          readContract.admin().catch(() => ""),
          readContract.electionTitle().catch(() => "University Student Council Election 2026"),
          readContract.currentState().catch(() => 0n),
          readContract.totalVotesCast().catch(() => 0n),
          readContract.totalRegisteredVoters().catch(() => 0n),
          readContract.maxVotesPerVoter().catch(() => 1n),
          readContract.minQuorumVotes().catch(() => 1n),
          readContract.minVotesToWin().catch(() => 1n),
          readContract.votingDeadline().catch(() => 0n),
          readContract.getElectionOutcome().catch(() => [0n, 0n, 0n, []]),
          readContract.tieResolutionNote().catch(() => ""),
        ]);

        const adminStr = admin ? admin.toString() : "";
        setAdminAddress(adminStr);
        setElectionTitle(titleVal);
        setElectionState(Number(stateVal));
        setTotalVotesCast(Number(totalVotes));
        setTotalRegisteredVoters(Number(totalVoters));
        setMaxVotesPerVoter(Number(maxVotesVal));
        setMinQuorumVotes(Number(quorumVal));
        setMinVotesToWin(Number(minWinVal));
        setVotingDeadline(Number(deadlineVal));

        setOutcome({
          status: Number(outcomeData[0]),
          winnerId: Number(outcomeData[1]),
          highestVotes: Number(outcomeData[2]),
          tiedCandidateIds: (outcomeData[3] || []).map((id) => Number(id)),
          tieResolutionNote: tieNoteVal || "",
        });

        // Determine caller role before fetching candidates (Admin/Officer can inspect live tallies)
        let userIsAdmin = false;
        let userIsOfficer = false;
        if (currentAccount) {
          userIsAdmin =
            adminStr.length > 0 && adminStr.toLowerCase() === currentAccount.toLowerCase();
          userIsOfficer = await readContract.officers(currentAccount).catch(() => false);
        }
        setIsAdmin(userIsAdmin);
        setIsOfficer(Boolean(userIsOfficer));

        // Fetch candidates (pass `from: currentAccount` on staticCall so Solidity `msg.sender` reflects Admin/Officer/Student)
        let allCandidates = [];
        try {
          if (currentAccount) {
            allCandidates = await adminReadContract.getAllCandidates({ from: currentAccount });
          } else {
            allCandidates = await readContract.getAllCandidates();
          }
        } catch {
          allCandidates = await readContract.getAllCandidates().catch(() => []);
        }

        const formattedCandidates = allCandidates.map((c) => ({
          id: Number(c.id),
          name: c.name,
          department: c.department,
          manifesto: c.manifesto,
          imageUrl: c.imageUrl,
          voteCount: Number(c.voteCount),
        }));
        setCandidates(formattedCandidates);

        // Fetch voter details if connected
        if (currentAccount) {
          try {
            const details = await readContract.getVoterDetails(currentAccount);
            const votedIds = [];
            for (let i = 0; i < formattedCandidates.length; i++) {
              const votedThis = await readContract
                .hasVotedForCandidate(currentAccount, i)
                .catch(() => false);
              if (votedThis) votedIds.push(i);
            }

            setVoterInfo({
              isRegistered: details[0],
              hasVoted: details[1],
              votedCandidateId: Number(details[2]),
              receiptHash: details[3],
              votesCastCount: Number(details[4]),
              hasStudentId: Boolean(details[5]),
              votedCandidateIds: votedIds,
            });
          } catch (err) {
            console.warn("Could not query voter details:", err);
          }

          // Update ETH balance
          try {
            const bal = await readProvider.getBalance(currentAccount);
            setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
          } catch {
            // ignore balance error
          }
        }

        // Fetch recent on-chain audit events
        try {
          const currentBlock = await readProvider.getBlockNumber();
          const fromBlock = Math.max(0, currentBlock - 500);
          const [stateEvs, candEvs, tieEvs, configEvs] = await Promise.all([
            readContract.queryFilter("ElectionStateChanged", fromBlock, currentBlock),
            readContract.queryFilter("CandidateAdded", fromBlock, currentBlock),
            readContract.queryFilter("TieResolved", fromBlock, currentBlock),
            readContract.queryFilter("ElectionConfigured", fromBlock, currentBlock),
          ]);

          const combined = [
            ...stateEvs.map((e) => ({
              type: "Phase Change",
              detail: `${STATE_LABELS[Number(e.args[0])]} → ${STATE_LABELS[Number(e.args[1])]}`,
              blockNumber: e.blockNumber,
              txHash: e.transactionHash,
            })),
            ...candEvs.map((e) => ({
              type: "Nominee Added",
              detail: `${e.args[1]} (${e.args[2]})`,
              blockNumber: e.blockNumber,
              txHash: e.transactionHash,
            })),
            ...configEvs.map((e) => ({
              type: "Rules Updated",
              detail: `Max ${Number(e.args[1])} vote(s)/student • Quorum ${Number(e.args[2])} • Threshold ${Number(e.args[3])}`,
              blockNumber: e.blockNumber,
              txHash: e.transactionHash,
            })),
            ...tieEvs.map((e) => ({
              type: "Tie Resolved",
              detail: `Candidate #${Number(e.args[0]) + 1} certified (${e.args[1]})`,
              blockNumber: e.blockNumber,
              txHash: e.transactionHash,
            })),
          ].sort((a, b) => b.blockNumber - a.blockNumber);

          setAuditLogs(combined.slice(0, 10));
        } catch {
          // ignore audit log errors on restricted RPCs
        }
      } catch (err) {
        console.error("Error refreshing election data:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [contract, account, chainId, contractAddress, getReadOnlyProvider]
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
      const activeChain = Number(network.chainId);

      setProvider(browserProvider);
      setSigner(connectedSigner);
      setAccount(connectedAddress);
      setChainId(activeChain);
      setIsSessionVerified(
        sessionStorage.getItem(`campusvote_verified_${connectedAddress.toLowerCase()}`) === "true"
      );

      const contractInst = new ethers.Contract(contractAddress, CampusVoteAbi, connectedSigner);
      setContract(contractInst);

      await refreshElectionData(contractInst, connectedAddress, activeChain);
    } catch (err) {
      console.error("Error connecting wallet:", err);
      alert(`Wallet connection failed: ${err.message || err}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Cryptographic Login Verification (Sign-In with MetaMask - zero gas)
  const verifyWalletSession = async () => {
    if (!signer || !account) return;
    try {
      const challenge = [
        "CampusVote — Official Student Election Authentication",
        `Election: ${electionTitle}`,
        `Wallet: ${account}`,
        `Timestamp: ${new Date().toISOString()}`,
        "Signing this message verifies wallet ownership without spending gas.",
      ].join("\n");

      const signature = await signer.signMessage(challenge);
      const recovered = ethers.verifyMessage(challenge, signature);
      if (recovered.toLowerCase() === account.toLowerCase()) {
        sessionStorage.setItem(`campusvote_verified_${account.toLowerCase()}`, "true");
        setIsSessionVerified(true);
        setTxState({
          status: "success",
          title: "Identity Signature Verified",
          message: "Cryptographic wallet ownership confirmed for this browser session (0 gas used).",
          txHash: "",
          receiptHash: "",
        });
      }
    } catch (err) {
      setTxState({
        status: "error",
        title: "Signature Verification Cancelled",
        message: formatTxError(err, "Wallet signature was declined."),
        txHash: "",
        receiptHash: "",
      });
    }
  };

  // Disconnect active wallet session
  const disconnectWallet = () => {
    setAccount("");
    setSigner(null);
    setContract(null);
    setIsAdmin(false);
    setIsOfficer(false);
    setIsSessionVerified(false);
    setVoterInfo({
      isRegistered: false,
      hasVoted: false,
      votedCandidateId: 0,
      receiptHash: "",
      votesCastCount: 0,
      hasStudentId: false,
      votedCandidateIds: [],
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
      if (switchError.code === 4902 && targetChainIdHex === "0x7a69") {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: "0x7a69",
              chainName: "Hardhat Localhost (31337)",
              rpcUrls: ["http://127.0.0.1:8545"],
              nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            },
          ],
        });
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
        message: "Confirm your ballot transaction in MetaMask...",
        txHash: "",
        receiptHash: "",
      });

      const tx = await contract.castVote(candidateId);

      setTxState({
        status: "mining",
        title: "Recording Ballot",
        message: "Submitting ballot to the Ethereum ledger...",
        txHash: tx.hash,
        receiptHash: "",
      });

      const receipt = await tx.wait();

      let extractedReceiptHash = "";
      for (const log of receipt.logs) {
        try {
          const parsed = contract.interface.parseLog(log);
          if (parsed && parsed.name === "VoteCasted") {
            extractedReceiptHash = parsed.args.receiptHash;
            break;
          }
        } catch {
          // ignore
        }
      }

      setTxState({
        status: "success",
        title: "Ballot Recorded",
        message: "Your vote has been verified and sealed on-chain.",
        txHash: tx.hash,
        receiptHash: extractedReceiptHash,
      });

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

  // Admin: Configure Election Rules
  const configureElection = async (title, maxVotes, quorum, minWin) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Update Election Rules",
        message: "Confirm governance configuration in MetaMask...",
      });
      const tx = await contract.configureElection(title, maxVotes, quorum, minWin);
      setTxState({
        status: "mining",
        title: "Saving Rules On-Chain",
        message: "Recording vote limit, quorum, and winning threshold...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Election Rules Updated",
        message: `Max ${maxVotes} vote(s)/student • Quorum: ${quorum} • Min to Win: ${minWin}`,
      });
      await refreshElectionData();
    } catch (err) {
      setTxState({
        status: "error",
        title: "Configuration Failed",
        message: formatTxError(err, "Could not update election rules."),
      });
    }
  };

  // Admin: Update Election State
  const updateElectionState = async (newState) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Phase Transition",
        message: `Confirm transition to '${STATE_LABELS[newState]}'...`,
      });
      const tx = await contract.setElectionState(newState);
      setTxState({
        status: "mining",
        title: "Updating Phase",
        message: "Transaction broadcasted to network...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Phase Updated",
        message: `Election phase shifted to '${STATE_LABELS[newState]}'.`,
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

  // Admin: Open Voting with Optional Timed Deadline
  const openVotingWithDuration = async (durationMinutes) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Open Voting Window",
        message:
          durationMinutes > 0
            ? `Confirm opening polls for ${durationMinutes} minute(s)...`
            : "Confirm opening polls (manual close)...",
      });
      const tx = await contract.openVotingWithDuration(durationMinutes);
      setTxState({
        status: "mining",
        title: "Opening Polls",
        message: "Recording voting window on-chain...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Polls Opened",
        message:
          durationMinutes > 0
            ? `Voting is live for ${durationMinutes} minutes.`
            : "Voting is live until manually closed by Admin.",
      });
      await refreshElectionData();
    } catch (err) {
      setTxState({
        status: "error",
        title: "Failed to Open Polls",
        message: formatTxError(err, "Could not open voting window."),
      });
    }
  };

  // Admin: Appoint or Revoke Election Officer
  const setOfficerRole = async (officerAddress, active) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: active ? "Appoint Election Officer" : "Revoke Election Officer",
        message: `Confirm role update for ${officerAddress.slice(0, 8)}...`,
      });
      const tx = await contract.setOfficer(officerAddress, active);
      setTxState({
        status: "mining",
        title: "Updating RBAC Permissions",
        message: "Recording officer role on-chain...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Role Updated",
        message: `${officerAddress.slice(0, 8)}... ${active ? "appointed as" : "removed from"} Election Officer.`,
      });
      await refreshElectionData();
    } catch (err) {
      setTxState({
        status: "error",
        title: "Role Update Failed",
        message: formatTxError(err, "Could not update officer role."),
      });
    }
  };

  // Admin/Officer: Add Candidate
  const addCandidate = async (name, department, manifesto, imageUrl) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Register Candidate",
        message: `Authorizing nominee '${name}' in MetaMask...`,
      });
      const tx = await contract.addCandidate(name, department, manifesto, imageUrl);
      setTxState({
        status: "mining",
        title: "Mining Candidate",
        message: "Adding candidate to election registry...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Candidate Registered",
        message: `${name} (${department}) is now on the official ballot.`,
      });
      await refreshElectionData();
    } catch (err) {
      console.error("Add candidate error:", err);
      setTxState({
        status: "error",
        title: "Candidate Registration Failed",
        message: formatTxError(err, "Could not add candidate."),
      });
    }
  };

  // Admin/Officer: Register Single Voter (with optional Student ID binding)
  const registerSingleVoter = async (voterAddress, studentId = "") => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Whitelist Student Voter",
        message: `Authorizing registration for ${voterAddress.slice(0, 8)}...`,
      });
      const tx = studentId.trim()
        ? await contract.registerVoterWithId(voterAddress, studentId.trim())
        : await contract.registerVoter(voterAddress);
      setTxState({
        status: "mining",
        title: "Whitelisting Voter",
        message: "Recording student address on voter roll...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Voter Whitelisted",
        message: studentId.trim()
          ? `Student ${studentId.trim()} (${voterAddress.slice(0, 8)}...) is now eligible to vote.`
          : `Wallet ${voterAddress.slice(0, 8)}... is now eligible to vote.`,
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

  // Admin/Officer: Batch Register Voters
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
        title: "Processing Batch",
        message: "Mining voter roll batch on blockchain...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Batch Whitelist Complete",
        message: `Processed ${addresses.length} student voter addresses.`,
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

  // Admin: Resolve Official Tie
  const resolveTie = async (winnerId, note) => {
    if (!contract) return;
    try {
      setTxState({
        status: "pending",
        title: "Certify Tie Resolution",
        message: `Confirm official tie-break selection in MetaMask...`,
      });
      const tx = await contract.resolveTie(winnerId, note);
      setTxState({
        status: "mining",
        title: "Recording Resolution",
        message: "Writing tie-break certification on-chain...",
        txHash: tx.hash,
      });
      await tx.wait();
      setTxState({
        status: "success",
        title: "Tie Officially Resolved",
        message: `Candidate #${winnerId + 1} certified as official winner.`,
      });
      await refreshElectionData();
    } catch (err) {
      setTxState({
        status: "error",
        title: "Tie Resolution Failed",
        message: formatTxError(err, "Could not resolve tie."),
      });
    }
  };

  // Public: Verify Receipt Hash On-Chain
  const verifyReceiptHash = async (receiptHash) => {
    const readProvider = getReadOnlyProvider(chainId);
    const readContract = new ethers.Contract(contractAddress, CampusVoteAbi, readProvider);
    const [isValid, voterAddress] = await readContract.verifyReceipt(receiptHash);
    return { isValid, voterAddress };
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

  // Smart contract event listeners
  useEffect(() => {
    if (!contract) return;

    const refresh = () => refreshElectionData();

    contract.on("VoteCasted", refresh);
    contract.on("ElectionStateChanged", refresh);
    contract.on("CandidateAdded", refresh);
    contract.on("VoterRegistered", refresh);
    contract.on("TieResolved", refresh);
    contract.on("ElectionConfigured", refresh);
    contract.on("OfficerUpdated", refresh);
    contract.on("VotingWindowSet", refresh);

    return () => {
      contract.off("VoteCasted", refresh);
      contract.off("ElectionStateChanged", refresh);
      contract.off("CandidateAdded", refresh);
      contract.off("VoterRegistered", refresh);
      contract.off("TieResolved", refresh);
      contract.off("ElectionConfigured", refresh);
      contract.off("OfficerUpdated", refresh);
      contract.off("VotingWindowSet", refresh);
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
        isOfficer,
        isSessionVerified,
        electionTitle,
        electionState,
        maxVotesPerVoter,
        minQuorumVotes,
        minVotesToWin,
        votingDeadline,
        outcome,
        auditLogs,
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
        verifyWalletSession,
        disconnectWallet,
        switchNetwork,
        refreshElectionData,
        castVote,
        configureElection,
        updateElectionState,
        openVotingWithDuration,
        setOfficerRole,
        addCandidate,
        registerSingleVoter,
        batchRegisterVoters,
        resolveTie,
        verifyReceiptHash,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => useContext(Web3Context);
