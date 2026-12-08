const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const signers = await hre.ethers.getSigners();
  const admin = signers[0];
  const voters = signers.slice(1, 10); // Accounts 1 to 9 as registered student voters
  const officer = signers[10]; // Account 10 as Election Officer (Registrar)

  console.log("====================================================");
  console.log("Starting CampusVote Seeding Script");
  console.log("====================================================");
  console.log("Chief Election Admin:", admin.address);
  console.log("Election Officer (Registrar):", officer.address);
  console.log("Student Voter Accounts to register:", voters.length);

  // 1. Deploy Contract
  const CampusVote = await hre.ethers.getContractFactory("CampusVote");
  const campusVote = await CampusVote.deploy();
  await campusVote.waitForDeployment();
  const contractAddress = await campusVote.getAddress();
  console.log("Contract deployed at:", contractAddress);

  // Export deployment info for frontend
  const frontendAbiDir = path.join(__dirname, "..", "frontend", "src", "abi");
  if (!fs.existsSync(frontendAbiDir)) {
    fs.mkdirSync(frontendAbiDir, { recursive: true });
  }

  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "CampusVote.sol",
    "CampusVote.json"
  );
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(frontendAbiDir, "CampusVote.json"),
      JSON.stringify(artifact.abi, null, 2)
    );
  }

  const addressData = {
    address: contractAddress,
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployedAt: new Date().toISOString(),
    admin: admin.address,
  };
  fs.writeFileSync(
    path.join(frontendAbiDir, "contractAddress.json"),
    JSON.stringify(addressData, null, 2)
  );

  // 2. Configure Realistic Election Rules (1 vote/student, min quorum 3, min 2 votes to win)
  console.log("\nConfiguring election rules (Max 1 vote/voter, Quorum 3, Win Threshold 2)...");
  let tx = await campusVote.configureElection(
    "2026 Student Council General Election",
    1, // maxVotesPerVoter
    3, // minQuorumVotes
    2  // minVotesToWin
  );
  await tx.wait();

  // Appoint Election Officer for RBAC demonstration
  tx = await campusVote.setOfficer(officer.address, true);
  await tx.wait();
  console.log("Appointed Election Officer:", officer.address);

  // 3. Transition state to Registration (State 1)
  console.log("\nTransitioning Election State to: Registration (1)...");
  tx = await campusVote.setElectionState(1);
  await tx.wait();

  // 4. Add 3 Mock Candidates
  console.log("\nAdding Candidates across Engineering Departments...");
  const mockCandidates = [
    {
      name: "Aarav Sharma",
      department: "Computer Engineering",
      manifesto:
        "Expanding 24/7 AI computing clusters, introducing automated project grants, and campus-wide 10 Gbps fiber Wi-Fi infrastructure.",
      imageUrl:
        "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Priya Patel",
      department: "Mechanical Engineering",
      manifesto:
        "Modernizing EV robotics labs, launching green campus solar initiative, and ensuring 100% transparent audit of all student union expenditures.",
      imageUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Rohan Verma",
      department: "Information Technology",
      manifesto:
        "Direct industry mentorship tracks with engineering alumni, subsidized cloud certification vouchers, and 24/7 student wellness support.",
      imageUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    },
  ];

  for (let i = 0; i < mockCandidates.length; i++) {
    const c = mockCandidates[i];
    tx = await campusVote.addCandidate(c.name, c.department, c.manifesto, c.imageUrl);
    await tx.wait();
    console.log(`   [+] Candidate #${i}: ${c.name} (${c.department})`);
  }

  // 5. Register first 3 voters with Student IDs (anti-Sybil) and batch register remaining 6
  console.log("\nWhitelisting Student Voter Addresses...");
  await (await campusVote.registerVoterWithId(voters[0].address, "2026-CS-001")).wait();
  await (await campusVote.registerVoterWithId(voters[1].address, "2026-ME-002")).wait();
  await (await campusVote.registerVoterWithId(voters[2].address, "2026-IT-003")).wait();

  const remainingVoters = voters.slice(3).map((v) => v.address);
  tx = await campusVote.batchRegisterVoters(remainingVoters);
  await tx.wait();
  console.log(`Registered ${voters.length} student addresses (3 with Roll IDs + 6 batch).`);

  // 6. Transition state to VotingActive (State 2)
  console.log("\nTransitioning Election State to: VotingActive (2)...");
  tx = await campusVote.setElectionState(2);
  await tx.wait();

  // 7. Cast 2 Sample Votes (1 for Aarav, 1 for Priya -> currently tied below quorum & threshold)
  console.log("\nCasting sample votes from Voter #1 and Voter #2...");
  const voteTx1 = await campusVote.connect(voters[0]).castVote(0);
  const receipt1 = await voteTx1.wait();
  console.log(`   - Voter 1 (${voters[0].address.slice(0, 8)}...) voted for Candidate 0 (Tx: ${receipt1.hash.slice(0, 10)}...)`);

  const voteTx2 = await campusVote.connect(voters[1]).castVote(1);
  const receipt2 = await voteTx2.wait();
  console.log(`   - Voter 2 (${voters[1].address.slice(0, 8)}...) voted for Candidate 1 (Tx: ${receipt2.hash.slice(0, 10)}...)`);

  const totalCast = await campusVote.totalVotesCast();
  const registeredCount = await campusVote.totalRegisteredVoters();
  console.log(`\nLive Stats: ${totalCast.toString()} votes cast out of ${registeredCount.toString()} registered voters.`);

  console.log("\n====================================================");
  console.log("Seeding Completed Successfully!");
  console.log("====================================================");
  console.log("Admin Address:", admin.address);
  console.log("Officer Address:", officer.address);
  console.log("Registered Voters:");
  voters.forEach((v, idx) => {
    console.log(`   Voter ${idx + 1}: ${v.address} ${idx < 2 ? "(Has Voted)" : "(Ready to Vote)"}`);
  });
  console.log("====================================================\n");
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = main;
