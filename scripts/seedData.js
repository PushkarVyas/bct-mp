const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const signers = await hre.ethers.getSigners();
  const admin = signers[0];
  const voters = signers.slice(1, 10); // Accounts 1 to 9 as registered student voters

  console.log("====================================================");
  console.log("🚀 Starting CampusVote Mock Data Seeding Script");
  console.log("====================================================");
  console.log("Admin Account (Election Commission):", admin.address);
  console.log("Number of Student Voter Accounts to register:", voters.length);

  // 1. Deploy Contract
  const CampusVote = await hre.ethers.getContractFactory("CampusVote");
  const campusVote = await CampusVote.deploy();
  await campusVote.waitForDeployment();
  const contractAddress = await campusVote.getAddress();
  console.log("✅ Contract deployed at:", contractAddress);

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

  // 2. Transition state to Registration (State 1)
  console.log("\n🔄 Transitioning Election State to: Registration (1)...");
  let tx = await campusVote.setElectionState(1); // 1 = Registration
  await tx.wait();
  console.log("✅ State is now Registration");

  // 3. Add 3 Mock Candidates
  console.log("\n👥 Adding Mock Candidates across Engineering Departments...");
  const mockCandidates = [
    {
      name: "Aarav Sharma",
      department: "Computer Engineering",
      manifesto: "Expanding 24/7 AI computing clusters, introducing automated project grants, and campus-wide 10 Gbps fiber Wi-Fi infrastructure.",
      imageUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Priya Patel",
      department: "Mechanical Engineering",
      manifesto: "Modernizing EV robotics labs, launching green campus solar initiative, and ensuring 100% transparent audit of all student union expenditures.",
      imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Rohan Verma",
      department: "Information Technology",
      manifesto: "Direct industry mentorship tracks with Silicon Valley founders, subsidized cloud certification vouchers, and 24/7 mental wellness support.",
      imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    },
  ];

  for (let i = 0; i < mockCandidates.length; i++) {
    const c = mockCandidates[i];
    tx = await campusVote.addCandidate(c.name, c.department, c.manifesto, c.imageUrl);
    await tx.wait();
    console.log(`   [+] Candidate #${i}: ${c.name} (${c.department})`);
  }

  // 4. Batch Register Student Voters
  console.log("\n📝 Whitelisting Student Voter Addresses...");
  const voterAddresses = voters.map((v) => v.address);
  tx = await campusVote.batchRegisterVoters(voterAddresses);
  await tx.wait();
  console.log(`✅ Successfully batch registered ${voterAddresses.length} student addresses.`);

  // 5. Transition state to VotingActive (State 2)
  console.log("\n🗳️ Transitioning Election State to: VotingActive (2)...");
  tx = await campusVote.setElectionState(2); // 2 = VotingActive
  await tx.wait();
  console.log("✅ Election is now live and accepting votes!");

  // 6. Cast 2 Sample Votes for initial telemetry
  console.log("\n🗳️ Casting sample votes from Voter #1 and Voter #2...");
  const voter1 = voters[0];
  const voter2 = voters[1];

  const voteTx1 = await campusVote.connect(voter1).castVote(0); // Vote for Aarav Sharma
  const receipt1 = await voteTx1.wait();
  console.log(`   - Voter 1 (${voter1.address.slice(0, 8)}...) voted for Candidate 0 (Tx: ${receipt1.hash.slice(0, 10)}...)`);

  const voteTx2 = await campusVote.connect(voter2).castVote(1); // Vote for Priya Patel
  const receipt2 = await voteTx2.wait();
  console.log(`   - Voter 2 (${voter2.address.slice(0, 8)}...) voted for Candidate 1 (Tx: ${receipt2.hash.slice(0, 10)}...)`);

  const totalCast = await campusVote.totalVotesCast();
  const registeredCount = await campusVote.totalRegisteredVoters();
  console.log(`\n📊 Live Stats: ${totalCast.toString()} votes cast out of ${registeredCount.toString()} registered voters.`);

  console.log("\n====================================================");
  console.log("🎉 Seeding Completed Successfully!");
  console.log("====================================================");
  console.log("Admin Address (Role: Admin):", admin.address);
  console.log("Registered Voters (Role: Voter):");
  voters.forEach((v, idx) => {
    console.log(`   Voter ${idx + 1}: ${v.address} ${idx < 2 ? '(Has Voted)' : '(Ready to Vote)'}`);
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

