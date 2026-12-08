// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CampusVote
 * @author Principal Blockchain Engineer
 * @notice Decentralized, transparent, and tamper-proof college election system.
 */
contract CampusVote {
    // --- Enums ---
    enum ElectionState {
        NotStarted,
        Registration,
        VotingActive,
        Ended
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
    }

    // --- State Variables ---
    address public admin;
    ElectionState public currentState;
    mapping(address => Voter) public voters;
    Candidate[] public candidates;
    uint256 public totalVotesCast;
    uint256 public totalRegisteredVoters;

    // --- Events ---
    event ElectionStateChanged(ElectionState indexed previousState, ElectionState indexed newState);
    event CandidateAdded(uint256 indexed candidateId, string name, string department);
    event VoterRegistered(address indexed voter);
    event BatchVotersRegistered(uint256 count);
    event VoteCasted(address indexed voter, bytes32 receiptHash);

    // --- Modifiers ---
    modifier onlyAdmin() {
        require(msg.sender == admin, "CampusVote: Caller is not the admin");
        _;
    }

    modifier inState(ElectionState _state) {
        require(currentState == _state, "CampusVote: Action not allowed in current election state");
        _;
    }

    // --- Constructor ---
    constructor() {
        admin = msg.sender;
        currentState = ElectionState.NotStarted;
    }

    // --- Admin Functions ---

    /**
     * @notice Updates the election phase.
     * @param _newState The target ElectionState.
     */
    function setElectionState(ElectionState _newState) external onlyAdmin {
        ElectionState previousState = currentState;
        currentState = _newState;
        emit ElectionStateChanged(previousState, _newState);
    }

    /**
     * @notice Registers a new candidate. Only Admin, only in Registration state.
     * @param _name Candidate's full name.
     * @param _department Academic department.
     * @param _manifesto Candidate manifesto or campaign statement.
     * @param _imageUrl Photo or avatar URL.
     */
    function addCandidate(
        string calldata _name,
        string calldata _department,
        string calldata _manifesto,
        string calldata _imageUrl
    ) external onlyAdmin inState(ElectionState.Registration) {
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
     * @notice Whitelists a single voter address. Only Admin.
     * @param _voterAddress Address of the student wallet.
     */
    function registerVoter(address _voterAddress) public onlyAdmin {
        require(_voterAddress != address(0), "CampusVote: Invalid voter address");
        require(!voters[_voterAddress].isRegistered, "CampusVote: Voter already registered");

        voters[_voterAddress].isRegistered = true;
        totalRegisteredVoters++;

        emit VoterRegistered(_voterAddress);
    }

    /**
     * @notice Whitelists multiple student voter addresses in bulk. Only Admin.
     * @param _voterAddresses Array of student wallet addresses.
     */
    function batchRegisterVoters(address[] calldata _voterAddresses) external onlyAdmin {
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
     * @notice Casts a vote for a candidate.
     * @param _candidateId Index/ID of the candidate.
     */
    function castVote(uint256 _candidateId) external {
        require(currentState == ElectionState.VotingActive, "CampusVote: Voting is not currently active");
        require(voters[msg.sender].isRegistered, "CampusVote: Caller is not a registered voter");
        require(!voters[msg.sender].hasVoted, "CampusVote: Voter has already cast their ballot");
        require(_candidateId < candidates.length, "CampusVote: Invalid candidate ID");

        // Record vote
        candidates[_candidateId].voteCount++;
        totalVotesCast++;

        // Mark voter state
        voters[msg.sender].hasVoted = true;
        voters[msg.sender].votedCandidateId = _candidateId;

        // Generate verifiable cryptographic receipt hash
        bytes32 receiptHash = keccak256(
            abi.encodePacked(msg.sender, _candidateId, block.timestamp)
        );
        voters[msg.sender].receiptHash = receiptHash;

        emit VoteCasted(msg.sender, receiptHash);
    }

    // --- View Functions ---

    /**
     * @notice Returns all candidate records.
     */
    function getAllCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    /**
     * @notice Returns the election tally. Accessible in Ended state or by the admin at any time.
     */
    function getResults() external view returns (Candidate[] memory) {
        require(
            currentState == ElectionState.Ended || msg.sender == admin,
            "CampusVote: Results are locked until the election has officially ended"
        );
        return candidates;
    }

    /**
     * @notice Returns voter information for a given address.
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
     * @notice Returns total number of registered candidates.
     */
    function getCandidateCount() external view returns (uint256) {
        return candidates.length;
    }
}

