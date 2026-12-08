// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CampusVote
 * @author Principal Blockchain Engineer
 * @notice Decentralized, role-based, quorum-enforced college election system.
 */
contract CampusVote {
    // --- Enums ---
    enum ElectionState {
        NotStarted,
        Registration,
        VotingActive,
        Ended
    }

    enum OutcomeStatus {
        Pending,
        QuorumNotMet,
        ThresholdNotMet,
        Tie,
        WinnerDeclared,
        TieBrokenByAdmin
    }

    // --- Structs ---
    struct Candidate {
        uint256 id;
        string name;
        string department;
        string manifesto;
        string imageUrl;
        uint256 voteCount;
    }

    struct Voter {
        bool isRegistered;
        bool hasVoted;
        uint256 votedCandidateId;
        bytes32 receiptHash;
        uint256 votesCastCount;
        bytes32 studentIdHash;
    }

    // --- State Variables ---
    address public admin;
    string public electionTitle;
    ElectionState public currentState;

    // RBAC: Election Officers (Registrars) appointed by Admin
    mapping(address => bool) public officers;

    mapping(address => Voter) public voters;
    mapping(address => mapping(uint256 => bool)) public hasVotedForCandidate;
    mapping(bytes32 => bool) public usedStudentIdHashes;
    mapping(bytes32 => address) public receiptToVoter;

    Candidate[] public candidates;
    uint256 public totalVotesCast;
    uint256 public totalRegisteredVoters;

    // Election Governance Rules
    uint256 public maxVotesPerVoter = 1;
    uint256 public minQuorumVotes = 1;
    uint256 public minVotesToWin = 1;
    uint256 public votingDeadline = 0; // 0 means manual close by Admin

    // Tie Resolution State
    bool public tieResolved;
    uint256 public resolvedWinnerId;
    string public tieResolutionNote;

    // --- Events ---
    event ElectionStateChanged(ElectionState indexed previousState, ElectionState indexed newState);
    event ElectionConfigured(
        string title,
        uint256 maxVotesPerVoter,
        uint256 minQuorumVotes,
        uint256 minVotesToWin
    );
    event VotingWindowSet(uint256 deadline);
    event OfficerUpdated(address indexed officer, bool isActive);
    event CandidateAdded(uint256 indexed candidateId, string name, string department);
    event VoterRegistered(address indexed voter);
    event BatchVotersRegistered(uint256 count);
    event VoteCasted(address indexed voter, bytes32 receiptHash);
    event TieResolved(uint256 indexed winnerId, string note);

    // --- Modifiers ---
    modifier onlyAdmin() {
        require(msg.sender == admin, "CampusVote: Caller is not the admin");
        _;
    }

    modifier onlyAuthorized() {
        require(
            msg.sender == admin || officers[msg.sender],
            "CampusVote: Caller is not authorized"
        );
        _;
    }

    modifier inState(ElectionState _state) {
        require(currentState == _state, "CampusVote: Action not allowed in current election state");
        _;
    }

    // --- Constructor ---
    constructor() {
        admin = msg.sender;
        electionTitle = "University Student Council Election 2026";
        currentState = ElectionState.NotStarted;
    }

    // --- Admin Governance & RBAC ---

    /**
     * @notice Grants or revokes Election Officer (Registrar) role.
     * @param _officer Address of the faculty/commission officer.
     * @param _active True to appoint, false to revoke.
     */
    function setOfficer(address _officer, bool _active) external onlyAdmin {
        require(_officer != address(0), "CampusVote: Invalid officer address");
        require(_officer != admin, "CampusVote: Admin already holds full authority");
        officers[_officer] = _active;
        emit OfficerUpdated(_officer, _active);
    }

    /**
     * @notice Configures election limits, quorum, and winning vote threshold before voting begins.
     * @param _title Official title of the election.
     * @param _maxVotesPerVoter Maximum ballots a single whitelisted student can cast (1 to 5).
     * @param _minQuorumVotes Minimum total ballots required for a valid election.
     * @param _minVotesToWin Minimum votes a candidate must receive to be declared winner.
     */
    function configureElection(
        string calldata _title,
        uint256 _maxVotesPerVoter,
        uint256 _minQuorumVotes,
        uint256 _minVotesToWin
    ) external onlyAdmin {
        require(
            currentState == ElectionState.NotStarted || currentState == ElectionState.Registration,
            "CampusVote: Configuration locked once voting begins"
        );
        require(totalVotesCast == 0, "CampusVote: Cannot reconfigure after votes are cast");
        require(bytes(_title).length > 0, "CampusVote: Election title cannot be empty");
        require(
            _maxVotesPerVoter >= 1 && _maxVotesPerVoter <= 5,
            "CampusVote: Max votes per voter must be between 1 and 5"
        );
        require(_minQuorumVotes >= 1, "CampusVote: Minimum quorum must be at least 1");
        require(_minVotesToWin >= 1, "CampusVote: Minimum votes to win must be at least 1");

        electionTitle = _title;
        maxVotesPerVoter = _maxVotesPerVoter;
        minQuorumVotes = _minQuorumVotes;
        minVotesToWin = _minVotesToWin;

        emit ElectionConfigured(_title, _maxVotesPerVoter, _minQuorumVotes, _minVotesToWin);
    }

    /**
     * @notice Updates the election phase. Enforces forward-only transitions once votes exist.
     * @param _newState The target ElectionState.
     */
    function setElectionState(ElectionState _newState) external onlyAdmin {
        if (totalVotesCast > 0) {
            require(
                uint8(_newState) >= uint8(currentState),
                "CampusVote: Cannot revert phase after votes are cast"
            );
        }
        ElectionState previousState = currentState;
        currentState = _newState;
        if (_newState == ElectionState.VotingActive && votingDeadline == 0) {
            emit VotingWindowSet(0);
        }
        emit ElectionStateChanged(previousState, _newState);
    }

    /**
     * @notice Opens live voting with an optional timed voting window in minutes (0 = manual close).
     * @param _durationMinutes Duration in minutes before polls automatically reject ballots.
     */
    function openVotingWithDuration(uint256 _durationMinutes) external onlyAdmin {
        require(
            currentState == ElectionState.Registration || currentState == ElectionState.NotStarted,
            "CampusVote: Voting can only be opened before polls close"
        );
        ElectionState previousState = currentState;
        currentState = ElectionState.VotingActive;
        votingDeadline = _durationMinutes > 0 ? block.timestamp + (_durationMinutes * 1 minutes) : 0;

        emit VotingWindowSet(votingDeadline);
        emit ElectionStateChanged(previousState, ElectionState.VotingActive);
    }

    // --- Candidate & Voter Registration (Admin or Officer) ---

    /**
     * @notice Registers a new candidate. Only Admin/Officer, only in Registration state.
     */
    function addCandidate(
        string calldata _name,
        string calldata _department,
        string calldata _manifesto,
        string calldata _imageUrl
    ) external onlyAuthorized inState(ElectionState.Registration) {
        require(bytes(_name).length > 0, "CampusVote: Candidate name cannot be empty");
        require(bytes(_department).length > 0, "CampusVote: Department cannot be empty");

        uint256 candidateId = candidates.length;
        candidates.push(
            Candidate({
                id: candidateId,
                name: _name,
                department: _department,
                manifesto: _manifesto,
                imageUrl: _imageUrl,
                voteCount: 0
            })
        );

        emit CandidateAdded(candidateId, _name, _department);
    }

    /**
     * @notice Whitelists a single voter address without Student ID binding.
     */
    function registerVoter(address _voterAddress) public onlyAuthorized {
        require(_voterAddress != address(0), "CampusVote: Invalid voter address");
        require(!voters[_voterAddress].isRegistered, "CampusVote: Voter already registered");

        voters[_voterAddress].isRegistered = true;
        totalRegisteredVoters++;

        emit VoterRegistered(_voterAddress);
    }

    /**
     * @notice Whitelists a student wallet bound to a unique hashed Student ID / Roll Number.
     *         Prevents one student from registering multiple MetaMask wallets.
     */
    function registerVoterWithId(address _voterAddress, string calldata _studentId)
        public
        onlyAuthorized
    {
        require(_voterAddress != address(0), "CampusVote: Invalid voter address");
        require(!voters[_voterAddress].isRegistered, "CampusVote: Voter already registered");
        require(bytes(_studentId).length > 0, "CampusVote: Student ID cannot be empty");

        bytes32 idHash = keccak256(abi.encodePacked(_studentId));
        require(!usedStudentIdHashes[idHash], "CampusVote: Student ID already registered");

        usedStudentIdHashes[idHash] = true;
        voters[_voterAddress].isRegistered = true;
        voters[_voterAddress].studentIdHash = idHash;
        totalRegisteredVoters++;

        emit VoterRegistered(_voterAddress);
    }

    /**
     * @notice Whitelists multiple student voter addresses in bulk.
     */
    function batchRegisterVoters(address[] calldata _voterAddresses) external onlyAuthorized {
        require(_voterAddresses.length > 0, "CampusVote: Empty address array");
        uint256 registeredCount = 0;

        for (uint256 i = 0; i < _voterAddresses.length; i++) {
            address voterAddr = _voterAddresses[i];
            if (voterAddr != address(0) && !voters[voterAddr].isRegistered) {
                voters[voterAddr].isRegistered = true;
                totalRegisteredVoters++;
                registeredCount++;
                emit VoterRegistered(voterAddr);
            }
        }

        emit BatchVotersRegistered(registeredCount);
    }

    // --- Voting Functions ---

    /**
     * @notice Casts a vote for a candidate, enforcing registration, vote limits, and deadline.
     * @param _candidateId Index/ID of the candidate.
     */
    function castVote(uint256 _candidateId) external {
        require(currentState == ElectionState.VotingActive, "CampusVote: Voting is not currently active");
        require(
            votingDeadline == 0 || block.timestamp <= votingDeadline,
            "CampusVote: Voting deadline has passed"
        );
        require(voters[msg.sender].isRegistered, "CampusVote: Caller is not a registered voter");

        if (maxVotesPerVoter == 1) {
            require(
                voters[msg.sender].votesCastCount == 0,
                "CampusVote: Voter has already cast their ballot"
            );
        } else {
            require(
                voters[msg.sender].votesCastCount < maxVotesPerVoter,
                "CampusVote: Voter has reached maximum vote limit"
            );
        }

        require(
            !hasVotedForCandidate[msg.sender][_candidateId],
            "CampusVote: Already voted for this candidate"
        );
        require(_candidateId < candidates.length, "CampusVote: Invalid candidate ID");

        // Record vote
        candidates[_candidateId].voteCount++;
        totalVotesCast++;

        // Update voter state
        voters[msg.sender].votesCastCount++;
        voters[msg.sender].votedCandidateId = _candidateId;
        voters[msg.sender].hasVoted = (voters[msg.sender].votesCastCount >= maxVotesPerVoter);
        hasVotedForCandidate[msg.sender][_candidateId] = true;

        // Generate verifiable cryptographic receipt hash
        bytes32 receiptHash = keccak256(
            abi.encodePacked(msg.sender, _candidateId, block.timestamp, voters[msg.sender].votesCastCount)
        );
        voters[msg.sender].receiptHash = receiptHash;
        receiptToVoter[receiptHash] = msg.sender;

        emit VoteCasted(msg.sender, receiptHash);
    }

    // --- Outcome & Tie Resolution ---

    /**
     * @notice Computes the official election outcome, verifying quorum, winning threshold, and ties.
     */
    function getElectionOutcome()
        public
        view
        returns (
            OutcomeStatus status,
            uint256 winnerId,
            uint256 highestVotes,
            uint256[] memory tiedCandidateIds
        )
    {
        if (currentState != ElectionState.Ended) {
            return (OutcomeStatus.Pending, 0, 0, new uint256[](0));
        }

        if (tieResolved) {
            uint256[] memory single = new uint256[](1);
            single[0] = resolvedWinnerId;
            return (
                OutcomeStatus.TieBrokenByAdmin,
                resolvedWinnerId,
                candidates[resolvedWinnerId].voteCount,
                single
            );
        }

        uint256 maxVotes = 0;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount > maxVotes) {
                maxVotes = candidates[i].voteCount;
            }
        }

        if (totalVotesCast < minQuorumVotes) {
            return (OutcomeStatus.QuorumNotMet, 0, maxVotes, new uint256[](0));
        }

        if (candidates.length == 0 || maxVotes < minVotesToWin) {
            return (OutcomeStatus.ThresholdNotMet, 0, maxVotes, new uint256[](0));
        }

        uint256 tieCount = 0;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount == maxVotes) {
                tieCount++;
            }
        }

        uint256[] memory topIds = new uint256[](tieCount);
        uint256 idx = 0;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount == maxVotes) {
                topIds[idx] = i;
                idx++;
            }
        }

        if (tieCount > 1) {
            return (OutcomeStatus.Tie, 0, maxVotes, topIds);
        }

        return (OutcomeStatus.WinnerDeclared, topIds[0], maxVotes, topIds);
    }

    /**
     * @notice Resolves an official tie after election ends (e.g., following faculty tie-break draw).
     * @param _winnerId One of the tied candidate IDs selected by the tie-breaker protocol.
     * @param _note Recorded justification/protocol reference (e.g. "Faculty Senate Tie-Break #2026-01").
     */
    function resolveTie(uint256 _winnerId, string calldata _note)
        external
        onlyAdmin
        inState(ElectionState.Ended)
    {
        (OutcomeStatus status, , uint256 highestVotes, ) = getElectionOutcome();
        require(status == OutcomeStatus.Tie, "CampusVote: Election is not currently tied");
        require(_winnerId < candidates.length, "CampusVote: Invalid candidate ID");
        require(
            candidates[_winnerId].voteCount == highestVotes,
            "CampusVote: Selected candidate is not part of the tie"
        );
        require(bytes(_note).length > 0, "CampusVote: Resolution justification required");

        tieResolved = true;
        resolvedWinnerId = _winnerId;
        tieResolutionNote = _note;

        emit TieResolved(_winnerId, _note);
    }

    // --- View Functions ---

    /**
     * @notice Returns all candidate records. Vote counts remain sealed for non-officials until Ended.
     */
    function getAllCandidates() external view returns (Candidate[] memory) {
        if (currentState == ElectionState.Ended || msg.sender == admin || officers[msg.sender]) {
            return candidates;
        }

        Candidate[] memory masked = new Candidate[](candidates.length);
        for (uint256 i = 0; i < candidates.length; i++) {
            masked[i] = Candidate({
                id: candidates[i].id,
                name: candidates[i].name,
                department: candidates[i].department,
                manifesto: candidates[i].manifesto,
                imageUrl: candidates[i].imageUrl,
                voteCount: 0
            });
        }
        return masked;
    }

    /**
     * @notice Returns the election tally. Accessible in Ended state or by Admin/Officers.
     */
    function getResults() external view returns (Candidate[] memory) {
        require(
            currentState == ElectionState.Ended || msg.sender == admin || officers[msg.sender],
            "CampusVote: Results are locked until the election has officially ended"
        );
        return candidates;
    }

    /**
     * @notice Returns core voter information for a given address.
     */
    function getVoter(address _voterAddress)
        external
        view
        returns (
            bool isRegistered,
            bool hasVoted,
            uint256 votedCandidateId,
            bytes32 receiptHash
        )
    {
        Voter storage v = voters[_voterAddress];
        return (v.isRegistered, v.hasVoted, v.votedCandidateId, v.receiptHash);
    }

    /**
     * @notice Returns extended voter details including votes cast count and Student ID binding status.
     */
    function getVoterDetails(address _voterAddress)
        external
        view
        returns (
            bool isRegistered,
            bool hasVoted,
            uint256 votedCandidateId,
            bytes32 receiptHash,
            uint256 votesCastCount,
            bool hasStudentId
        )
    {
        Voter storage v = voters[_voterAddress];
        return (
            v.isRegistered,
            v.hasVoted,
            v.votedCandidateId,
            v.receiptHash,
            v.votesCastCount,
            v.studentIdHash != bytes32(0)
        );
    }

    /**
     * @notice Independently verifies whether a cryptographic receipt hash exists on-chain.
     */
    function verifyReceipt(bytes32 _receiptHash)
        external
        view
        returns (bool isValid, address voterAddress)
    {
        address recorded = receiptToVoter[_receiptHash];
        return (recorded != address(0), recorded);
    }

    /**
     * @notice Returns total number of registered candidates.
     */
    function getCandidateCount() external view returns (uint256) {
        return candidates.length;
    }
}
