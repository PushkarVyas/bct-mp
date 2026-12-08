const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CampusVote Smart Contract", function () {
  let campusVote;
  let admin, voter1, voter2, voter3, voter4, nonAdmin;

  beforeEach(async function () {
    [admin, voter1, voter2, voter3, voter4, nonAdmin] = await ethers.getSigners();

    const CampusVote = await ethers.getContractFactory("CampusVote");
    campusVote = await CampusVote.deploy();
    await campusVote.waitForDeployment();
  });

  describe("1. Deployment & Initial State", function () {
    it("Should deploy with correct admin", async function () {
      expect(await campusVote.admin()).to.equal(admin.address);
    });

    it("Should initialize in NotStarted state (0)", async function () {
      expect(await campusVote.currentState()).to.equal(0); // NotStarted = 0
    });

    it("Should initialize with zero candidates and zero total votes", async function () {
      expect(await campusVote.getCandidateCount()).to.equal(0);
      expect(await campusVote.totalVotesCast()).to.equal(0);
      expect(await campusVote.totalRegisteredVoters()).to.equal(0);
    });
  });

  describe("2. Access Control & State Transitions", function () {
    it("Should allow admin to update election state and emit event", async function () {
      await expect(campusVote.connect(admin).setElectionState(1)) // Registration = 1
        .to.emit(campusVote, "ElectionStateChanged")
        .withArgs(0, 1);

      expect(await campusVote.currentState()).to.equal(1);
    });

    it("Should revert if non-admin attempts to change election state", async function () {
      await expect(
        campusVote.connect(nonAdmin).setElectionState(1)
      ).to.be.revertedWith("CampusVote: Caller is not the admin");
    });

    it("Should allow transitions through all states", async function () {
      // 0: NotStarted -> 1: Registration
      await campusVote.setElectionState(1);
      expect(await campusVote.currentState()).to.equal(1);

      // 1: Registration -> 2: VotingActive
      await campusVote.setElectionState(2);
      expect(await campusVote.currentState()).to.equal(2);

      // 2: VotingActive -> 3: Ended
      await campusVote.setElectionState(3);
      expect(await campusVote.currentState()).to.equal(3);
    });
  });

  describe("3. Candidate Registration", function () {
    it("Should revert if adding candidate when not in Registration state", async function () {
      // State is NotStarted (0)
      await expect(
        campusVote.connect(admin).addCandidate(
          "Alice Smith",
          "Computer Engineering",
          "Tech for all",
          "https://example.com/alice.png"
        )
      ).to.be.revertedWith("CampusVote: Action not allowed in current election state");
    });

    it("Should revert if non-admin attempts to add candidate", async function () {
      await campusVote.setElectionState(1); // Registration
      await expect(
        campusVote.connect(nonAdmin).addCandidate(
          "Alice Smith",
          "Computer Engineering",
          "Tech for all",
          "https://example.com/alice.png"
        )
      ).to.be.revertedWith("CampusVote: Caller is not the admin");
    });

    it("Should successfully add candidates in Registration state and emit event", async function () {
      await campusVote.setElectionState(1); // Registration

      await expect(
        campusVote.connect(admin).addCandidate(
          "Aarav Sharma",
          "Computer Engineering",
          "Campus-wide 10 Gbps fiber Wi-Fi",
          "https://example.com/aarav.png"
        )
      )
        .to.emit(campusVote, "CandidateAdded")
        .withArgs(0, "Aarav Sharma", "Computer Engineering");

      expect(await campusVote.getCandidateCount()).to.equal(1);

      const candidate = (await campusVote.getAllCandidates())[0];
      expect(candidate.id).to.equal(0);
      expect(candidate.name).to.equal("Aarav Sharma");
      expect(candidate.department).to.equal("Computer Engineering");
      expect(candidate.manifesto).to.equal("Campus-wide 10 Gbps fiber Wi-Fi");
      expect(candidate.imageUrl).to.equal("https://example.com/aarav.png");
      expect(candidate.voteCount).to.equal(0);
    });

    it("Should revert if candidate name or department is empty", async function () {
      await campusVote.setElectionState(1);
      await expect(
        campusVote.connect(admin).addCandidate("", "Computer Engineering", "Manifesto", "url")
      ).to.be.revertedWith("CampusVote: Candidate name cannot be empty");

      await expect(
        campusVote.connect(admin).addCandidate("Aarav", "", "Manifesto", "url")
      ).to.be.revertedWith("CampusVote: Department cannot be empty");
    });
  });

  describe("4. Voter Whitelist Registration", function () {
    it("Should allow admin to register a single voter", async function () {
      await expect(campusVote.connect(admin).registerVoter(voter1.address))
        .to.emit(campusVote, "VoterRegistered")
        .withArgs(voter1.address);

      const voterData = await campusVote.getVoter(voter1.address);
      expect(voterData.isRegistered).to.be.true;
      expect(voterData.hasVoted).to.be.false;
      expect(await campusVote.totalRegisteredVoters()).to.equal(1);
    });

    it("Should revert if non-admin attempts to register a voter", async function () {
      await expect(
        campusVote.connect(nonAdmin).registerVoter(voter1.address)
      ).to.be.revertedWith("CampusVote: Caller is not the admin");
    });

    it("Should revert when registering an already registered voter", async function () {
      await campusVote.connect(admin).registerVoter(voter1.address);
      await expect(
        campusVote.connect(admin).registerVoter(voter1.address)
      ).to.be.revertedWith("CampusVote: Voter already registered");
    });

    it("Should revert when registering zero address", async function () {
      await expect(
        campusVote.connect(admin).registerVoter(ethers.ZeroAddress)
      ).to.be.revertedWith("CampusVote: Invalid voter address");
    });

    it("Should batch register multiple voters accurately", async function () {
      const addresses = [voter1.address, voter2.address, voter3.address];
      await expect(campusVote.connect(admin).batchRegisterVoters(addresses))
        .to.emit(campusVote, "BatchVotersRegistered")
        .withArgs(3);

      expect(await campusVote.totalRegisteredVoters()).to.equal(3);
      for (const addr of addresses) {
        const v = await campusVote.getVoter(addr);
        expect(v.isRegistered).to.be.true;
      }
    });
  });

  describe("5. Voting Mechanics & Revert Validations", function () {
    beforeEach(async function () {
      // Setup: Registration phase, add 2 candidates, register voter1 and voter2
      await campusVote.setElectionState(1);
      await campusVote.addCandidate("Aarav Sharma", "Computer Engineering", "Manifesto 1", "url1");
      await campusVote.addCandidate("Priya Patel", "Mechanical Engineering", "Manifesto 2", "url2");

      await campusVote.batchRegisterVoters([voter1.address, voter2.address, voter3.address]);
    });

    it("Should revert if voting is not active (state is Registration)", async function () {
      await expect(
        campusVote.connect(voter1).castVote(0)
      ).to.be.revertedWith("CampusVote: Voting is not currently active");
    });

    it("Should revert if unregistered user attempts to vote", async function () {
      await campusVote.setElectionState(2); // VotingActive
      await expect(
        campusVote.connect(nonAdmin).castVote(0)
      ).to.be.revertedWith("CampusVote: Caller is not a registered voter");
    });

    it("Should revert if voting for invalid candidate ID", async function () {
      await campusVote.setElectionState(2); // VotingActive
      await expect(
        campusVote.connect(voter1).castVote(99)
      ).to.be.revertedWith("CampusVote: Invalid candidate ID");
    });

    it("Should successfully cast a vote, update tally, and emit VoteCasted with receiptHash", async function () {
      await campusVote.setElectionState(2); // VotingActive

      const tx = await campusVote.connect(voter1).castVote(0);
      const receipt = await tx.wait();

      // Check event
      const voteEvent = receipt.logs.find((log) => {
        try {
          return campusVote.interface.parseLog(log)?.name === "VoteCasted";
        } catch {
          return false;
        }
      });
      expect(voteEvent).to.not.be.undefined;

      const parsedLog = campusVote.interface.parseLog(voteEvent);
      expect(parsedLog.args.voter).to.equal(voter1.address);
      expect(parsedLog.args.receiptHash).to.not.equal(ethers.ZeroHash);

      // Verify voter status
      const v = await campusVote.getVoter(voter1.address);
      expect(v.hasVoted).to.be.true;
      expect(v.votedCandidateId).to.equal(0);
      expect(v.receiptHash).to.equal(parsedLog.args.receiptHash);

      // Verify vote count
      const candidates = await campusVote.getAllCandidates();
      expect(candidates[0].voteCount).to.equal(1);
      expect(await campusVote.totalVotesCast()).to.equal(1);
    });

    it("Should revert with explicit message on double voting", async function () {
      await campusVote.setElectionState(2); // VotingActive

      // First vote succeeds
      await campusVote.connect(voter1).castVote(0);

      // Second vote from same voter must revert
      await expect(
        campusVote.connect(voter1).castVote(0)
      ).to.be.revertedWith("CampusVote: Voter has already cast their ballot");

      await expect(
        campusVote.connect(voter1).castVote(1)
      ).to.be.revertedWith("CampusVote: Voter has already cast their ballot");
    });
  });

  describe("6. Election Tallies & Results Access Control", function () {
    beforeEach(async function () {
      await campusVote.setElectionState(1);
      await campusVote.addCandidate("Aarav Sharma", "Computer Engineering", "Manifesto 1", "url1");
      await campusVote.addCandidate("Priya Patel", "Mechanical Engineering", "Manifesto 2", "url2");
      await campusVote.addCandidate("Rohan Verma", "Information Technology", "Manifesto 3", "url3");

      await campusVote.batchRegisterVoters([voter1.address, voter2.address, voter3.address]);
      await campusVote.setElectionState(2); // VotingActive
    });

    it("Should accurately tally votes across multiple candidates", async function () {
      await campusVote.connect(voter1).castVote(0); // Candidate 0
      await campusVote.connect(voter2).castVote(1); // Candidate 1
      await campusVote.connect(voter3).castVote(0); // Candidate 0

      expect(await campusVote.totalVotesCast()).to.equal(3);

      const candidates = await campusVote.getAllCandidates();
      expect(candidates[0].voteCount).to.equal(2);
      expect(candidates[1].voteCount).to.equal(1);
      expect(candidates[2].voteCount).to.equal(0);
    });

    it("Should restrict getResults() to Ended state for non-admin", async function () {
      // VotingActive state
      await expect(
        campusVote.connect(nonAdmin).getResults()
      ).to.be.revertedWith("CampusVote: Results are locked until the election has officially ended");

      // Admin can check results anytime
      const adminResults = await campusVote.connect(admin).getResults();
      expect(adminResults.length).to.equal(3);

      // Transition to Ended (3)
      await campusVote.setElectionState(3);

      // Now nonAdmin can view results
      const publicResults = await campusVote.connect(nonAdmin).getResults();
      expect(publicResults.length).to.equal(3);
    });
  });
});

