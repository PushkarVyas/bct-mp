# 🎓 CampusVote – Complete Technical Project Specification & Report Guide
**Project Title:** CampusVote – Blockchain-Based College Election System  
**Academic Domain:** Blockchain Technology (BCT), Decentralized Applications (dApps), Full-Stack Web3 Engineering  
**Project Category:** Major / Mini Project (B.Tech / B.E. Computer Science & Engineering / Information Technology)  
**Date:** Academic Year 2024–2026  

---

## 📌 Executive Summary & Abstract

Traditional student elections in universities and colleges typically rely on paper ballot boxes or centralized web portals (e.g., Google Forms, centralized SQL databases). These legacy systems suffer from critical security flaws:
1. **Central Database Tampering:** Database administrators or malicious actors can modify vote counts in SQL tables directly without detection.
2. **Voter Impersonation & Duplicate Voting:** Difficulty in enforcing strict one-student-one-vote rules across distributed campus departments.
3. **Lack of Auditability & Voter Receipts:** Students have no verifiable, cryptographic proof that their vote was recorded and counted accurately.
4. **Single Point of Failure (SPOF):** Centralized voting servers can crash during peak election hours or face denial-of-service.

**CampusVote** solves these challenges by implementing an end-to-end decentralized application (dApp) deployed on the **Ethereum Virtual Machine (EVM)**. Using **Solidity ^0.8.20** smart contracts, **React 18**, **Tailwind CSS**, and **Ethers.js v6**, CampusVote enforces an immutable 4-stage election lifecycle, cryptographically whitelists student wallets, mathematically prevents duplicate voting, and generates a tamper-proof **`keccak256` cryptographic receipt hash** for every ballot cast.

---

## 🛠️ Complete Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Blockchain Platform** | Ethereum Virtual Machine (EVM) | Hardhat Node / Sepolia | Decentralized consensus, state execution & storage |
| **Smart Contract Language** | Solidity | `^0.8.20` | Core election logic, access control & tallying |
| **Development Framework** | Hardhat | `^2.22.18` | Contract compilation, local node, seeding & deployment |
| **Testing Suite** | Mocha & Chai | Hardhat Toolbox | 22 automated unit test specifications |
| **Frontend Framework** | React.js | `^18.3.1` | Component-driven user interface |
| **Build Tool & Bundler** | Vite | `^6.1.0` | Ultra-fast HMR and optimized production bundling |
| **Styling & Design System** | Tailwind CSS | `^3.4.17` | Dark glassmorphic design palette with responsive grid |
| **Web3 Provider & Signer** | Ethers.js | `^6.13.5` | Contract interaction, provider handling & event listening |
| **Wallet Integration** | MetaMask | EIP-1193 | Cryptographic signature & transaction dispatch |
| **Icons & Visual Feedback** | Lucide React & Canvas-Confetti | Latest | Professional iconography and celebratory confetti animation |

---

## 🏛️ System Architecture & Workflow

### 1. High-Level Architectural Layers

```mermaid
graph TD
    Client["Student / Admin Browser with MetaMask"] -->|EIP-1193 JSON-RPC| Frontend["React 18 + Vite UI (Tailwind CSS)"]
    Frontend -->|Ethers.js v6 BrowserProvider & Signer| JSONRPC["Ethereum JSON-RPC Node (Hardhat / Sepolia)"]
    JSONRPC -->|EVM Bytecode Execution| Contract["CampusVote.sol Smart Contract"]
    Contract -->|Permanent Storage| State["EVM State Storage: Voters, Candidates, Tallies"]
    Contract -->|Event Emission| Logs["EVM Event Logs: VoteCasted, StateChanged"]
    Logs -->|Reactive WebSocket / Polling| Frontend
```

### 2. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Admin as 👨‍💼 Election Admin
    actor Student as 🎓 Student Voter
    participant WebApp as 💻 React + Vite Frontend
    participant EVM as ⛓️ CampusVote.sol (Smart Contract)
    participant Ledger as 📜 Ethereum Blockchain

    Note over Admin,Ledger: Phase 1: Election Setup & Whitelisting
    Admin->>WebApp: Connect Admin Wallet (0xf39F...2266)
    Admin->>EVM: setElectionState(Registration)
    Admin->>EVM: addCandidate(Name, Dept, Manifesto, Image)
    Admin->>EVM: batchRegisterVoters([0xStudent1, 0xStudent2, ...])
    Admin->>EVM: setElectionState(VotingActive)

    Note over Student,Ledger: Phase 2: Live Student Voting
    Student->>WebApp: Connect MetaMask (e.g. 0x90F7...b906)
    WebApp->>EVM: getVoter(msg.sender)
    EVM-->>WebApp: isRegistered = true, hasVoted = false
    Student->>WebApp: Select Candidate & Click "Cast Vote"
    WebApp->>WebApp: Show Confirmation Modal
    Student->>WebApp: Confirm & Sign Transaction in MetaMask
    WebApp->>EVM: castVote(candidateId)
    EVM->>EVM: Verify Whitelisted & Not Voted
    EVM->>Ledger: Increment Candidate Vote Count & Total Ballots
    EVM->>Ledger: Record Voter.hasVoted = true & Store Receipt
    EVM-->>WebApp: Emit VoteCasted(voterAddress, receiptHash)
    WebApp-->>Student: Display Confetti 🎉 & Verified Receipt Modal

    Note over Student,Ledger: Phase 3: Double Voting Prevention
    Student->>WebApp: Try to vote again
    WebApp-->>Student: Button Disabled ("Ballot Cast for this Candidate")

    Note over Admin,Ledger: Phase 4: Final Tally & Winner Declaration
    Admin->>EVM: setElectionState(Ended)
    WebApp->>EVM: getResults()
    WebApp-->>Student: Reveal Certified Winner Banner & Analytics
```

---

## ⚙️ Election Lifecycle State Machine

The smart contract implements a deterministic finite state machine (`enum ElectionState`):

```mermaid
stateDiagram-v2
    [*] --> NotStarted: Contract Deployed
    NotStarted --> Registration: Admin invokes setElectionState(1)
    Registration --> Registration: Admin adds Candidates & Whitelists Voters
    Registration --> VotingActive: Admin invokes setElectionState(2)
    VotingActive --> VotingActive: Whitelisted Students cast ballots
    VotingActive --> Ended: Admin invokes setElectionState(3)
    Ended --> [*]: Results Locked & Certified Winner Revealed
```

1. **`NotStarted (0)`**: Pre-election state. Contract is initialized, deployer is recorded as `admin`.
2. **`Registration (1)`**: Candidates are nominated and vetted across academic departments. Student wallet addresses are batch-whitelisted.
3. **`VotingActive (2)`**: Candidate additions are locked. Whitelisted students cast cryptographic ballots. Double-voting reverts with explicit error messages.
4. **`Ended (3)`**: Ballot box is permanently sealed. Certified results, turnout percentages, and official winners are publicly revealed.

---

## 📜 Smart Contract Deep Dive (`contracts/CampusVote.sol`)

### 1. Data Structures

#### `ElectionState` (Enum)
```solidity
enum ElectionState {
    NotStarted,   // 0
    Registration, // 1
    VotingActive, // 2
    Ended         // 3
}
```

#### `Candidate` (Struct)
```solidity
struct Candidate {
    uint256 id;          // Auto-incremented candidate ID (0, 1, 2...)
    string name;         // Nominee's full legal name
    string department;   // Academic Department (e.g. Computer Engineering)
    string manifesto;    // Key campaign promises & agenda
    string imageUrl;     // Public avatar / headshot URL
    uint256 voteCount;   // Cumulative verified ballots
}
```

#### `Voter` (Struct)
```solidity
struct Voter {
    bool isRegistered;        // Whitelist eligibility flag
    bool hasVoted;            // Double-voting prevention flag
    uint256 votedCandidateId; // Candidate ID voter selected
    bytes32 receiptHash;      // Unique cryptographic proof hash
}
```

### 2. State Variables & Mappings
* `address public admin;` — Address of the University Election Commission authority.
* `ElectionState public currentState;` — Current operational phase of the election.
* `mapping(address => Voter) public voters;` — Storage mapping of all student addresses to their voter profile.
* `Candidate[] public candidates;` — Dynamic array of registered candidates.
* `uint256 public totalVotesCast;` — Total on-chain votes successfully mined.
* `uint256 public totalRegisteredVoters;` — Total student wallets authorized.

### 3. Cryptographic Receipt Formula
The contract generates an immutable receipt using Ethereum's native cryptographic hashing:
$$\text{receiptHash} = \text{keccak256}(\text{abi.encodePacked}(\text{msg.sender}, \text{candidateId}, \text{block.timestamp}))$$

* **Why this is tamper-proof:** Because `msg.sender` is cryptographically validated by the voter's private key, `candidateId` matches the ballot choice, and `block.timestamp` records the exact EVM mining time. No student or admin can forge this hash.

### 4. Function Matrix & Access Control

| Function Signature | Visibility | Access Level | State Requirement | Description |
| :--- | :--- | :--- | :--- | :--- |
| `setElectionState(ElectionState _newState)` | `external` | `onlyAdmin` | Any | Shifts lifecycle phase; emits `ElectionStateChanged`. |
| `addCandidate(string, string, string, string)` | `external` | `onlyAdmin` | `Registration` | Adds validated nominee; emits `CandidateAdded`. |
| `registerVoter(address _voterAddress)` | `public` | `onlyAdmin` | Any | Whitelists single student wallet; emits `VoterRegistered`. |
| `batchRegisterVoters(address[] _voterAddresses)` | `external` | `onlyAdmin` | Any | Bulk whitelists array of students; gas optimized. |
| `castVote(uint256 _candidateId)` | `external` | Public (Whitelisted) | `VotingActive` | Validates voter, increments count, computes receipt, emits `VoteCasted`. |
| `getAllCandidates()` | `external view` | Public | Any | Returns entire array of candidates and manifestos. |
| `getResults()` | `external view` | Public / Admin | `Ended` or Admin | Returns tally; restricted until election concludes. |
| `getVoter(address _voterAddress)` | `external view` | Public | Any | Returns `(isRegistered, hasVoted, votedCandidateId, receiptHash)`. |

---

## 💻 Frontend Application Architecture (`frontend/src/`)

The frontend is built with **React 18** and **Tailwind CSS**, designed using a dark glassmorphic palette (`#0b0f19` background, indigo and violet accents, emerald green active states).

### Component Breakdown

1. **`Web3Context.jsx` (Central Web3 State Machine)**:
   - Integrates `ethers.BrowserProvider` and `ethers.Signer`.
   - Automatically tracks `account`, `chainId`, `balance`, `isAdmin`, and `electionState`.
   - Listens to EVM events (`VoteCasted`, `ElectionStateChanged`, `CandidateAdded`, `VoterRegistered`) and re-renders UI without manual browser refreshes.
   - Listens to MetaMask `accountsChanged` and `chainChanged` events.
   - Triggers celebratory confetti upon successful transaction receipt.

2. **`Navbar.jsx` (Application Header)**:
   - Displays brand identity: "CampusVote".
   - Dynamic election phase badge (e.g. `Voting Active` in glowing emerald).
   - Network indicator (`Hardhat 31337` vs `Sepolia 11155111`).
   - Role badge: Automatically switches between `Admin` (Gold/Amber) and `Student Voter` (Sky/Indigo).
   - Displays shortened Ethereum address and live ETH balance.

3. **`AdminPanel.jsx` (Election Commission Dashboard)**:
   - Visible **only** when the connected wallet matches `contract.admin()`.
   - Phase Controller: 4-stage interactive cards to transition phases (`NotStarted` ➔ `Registration` ➔ `VotingActive` ➔ `Ended`).
   - Nominee Registration Form: Inputs for full name, academic department, manifesto agenda, and photo avatar.
   - Student Whitelist Controller: Single address input and bulk textarea supporting comma/newline-separated addresses with a 1-click demo address preloader.

4. **`VoterStatus.jsx` (Dynamic Eligibility Banner)**:
   - Displays real-time status:
     - *Unconnected:* Prompts user to connect MetaMask.
     - *Whitelisted (Not Voted):* Displays eligibility verification badge.
     - *Already Voted:* Confirms ballot has been mined with a button to view the receipt.
     - *Unregistered:* Displays warning that address is not authorized.
   - Transaction progress banner showing *Signature Required*, *Mining On-Chain*, and *Success/Error* toasts.

5. **`CandidateCard.jsx` (Nominee Grid)**:
   - Displays department badge, avatar photo, name, and expandable manifesto drawer ("Read Full Manifesto").
   - Live vote progress bar with percentage share.
   - "Cast Vote" button: Dynamically disabled if voting is not active, if caller is unregistered, or if caller has already voted.

6. **`ReceiptModal.jsx` (Cryptographic Verification Modal)**:
   - Pops up immediately after a vote is confirmed on the blockchain.
   - Displays candidate chosen, EVM block timestamp, transaction hash, and on-chain `keccak256` receipt hash.
   - Copy-to-clipboard buttons with confirmation animation.

7. **`LiveResults.jsx` (Analytics & Winner Showcase)**:
   - Key Performance Indicator (KPI) cards: *Eligible Whitelist*, *Ballots Inscribed*, and *Turnout Percentage*.
   - Candidate vote tally bars with animated width transitions.
   - Winner Spotlight Card: Automatically reveals the winning candidate with a golden trophy when the election phase shifts to `Ended`.

---

## 🧪 Automated Testing Suite (`test/CampusVote.test.js`)

The project contains a comprehensive unit test suite executed via `npx hardhat test` (22/22 Passing):

### Test Cases Summary
1. **Deployment & Initial State**:
   - `✓ Should deploy with correct admin`
   - `✓ Should initialize in NotStarted state (0)`
   - `✓ Should initialize with zero candidates and zero total votes`
2. **Access Control & State Transitions**:
   - `✓ Should allow admin to update election state and emit ElectionStateChanged`
   - `✓ Should revert if non-admin attempts to change election state`
   - `✓ Should allow transitions through all states`
3. **Candidate Registration**:
   - `✓ Should revert if adding candidate when not in Registration state`
   - `✓ Should revert if non-admin attempts to add candidate`
   - `✓ Should successfully add candidates in Registration state and emit CandidateAdded`
   - `✓ Should revert if candidate name or department is empty`
4. **Voter Whitelist Registration**:
   - `✓ Should allow admin to register a single voter`
   - `✓ Should revert if non-admin attempts to register a voter`
   - `✓ Should revert when registering an already registered voter`
   - `✓ Should revert when registering zero address`
   - `✓ Should batch register multiple voters accurately`
5. **Voting Mechanics & Revert Validations**:
   - `✓ Should revert if voting is not active (state is Registration)`
   - `✓ Should revert if unregistered user attempts to vote`
   - `✓ Should revert if voting for invalid candidate ID`
   - `✓ Should successfully cast a vote, update tally, and emit VoteCasted with receiptHash`
   - `✓ Should revert with explicit message on double voting`
6. **Election Tallies & Results Access Control**:
   - `✓ Should accurately tally votes across multiple candidates`
   - `✓ Should restrict getResults() to Ended state for non-admin`

---

## 🚀 Execution & Seeding Automation

### `scripts/deploy.js`
Deploys `CampusVote.sol` to the targeted network, extracts the compiled contract ABI, and writes `CampusVote.json` and `contractAddress.json` directly into `frontend/src/abi/` for zero-configuration frontend synchronization.

### `scripts/seedData.js`
A complete end-to-end mock deployment script:
1. Deploys the contract using Hardhat deployer Account #0.
2. Transitions state to `Registration (1)`.
3. Seeds 3 realistic candidates:
   - **Aarav Sharma** (Computer Engineering)
   - **Priya Patel** (Mechanical Engineering)
   - **Rohan Verma** (Information Technology)
4. Batch registers Hardhat Accounts #1 through #9 as whitelisted student voters.
5. Transitions state to `VotingActive (2)`.
6. Casts 2 sample votes from Voter #1 and Voter #2 to generate live analytics.

---

## 🔑 Default Test Accounts & Keys

| Account Role | Public Address | Private Key |
| :--- | :--- | :--- |
| **Admin (Election Commission)** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Student Voter #1 (Has Voted)** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| **Student Voter #2 (Has Voted)** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| **Student Voter #3 (Ready to Vote)** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| **Student Voter #4 (Ready to Vote)** | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec340f647115a42f1027743ca3374cd08544a4777324a6cddfa836a061` |
| **Student Voter #5 (Ready to Vote)** | `0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc` | `0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba` |

---

## 🔮 Future Enhancements & Final Year Extension Scope

If asked by examiners how this project can be expanded into a commercial or campus-wide rollout:
1. **Zero-Knowledge Proofs (ZK-SNARKs)**: Integrate Circom / snarkjs to enable private voting where a student proves they are on the whitelist and casts a ballot without revealing their public wallet address or which candidate they voted for.
2. **Decentralized Storage (IPFS / Arweave)**: Store high-resolution candidate video speeches and campaign PDFs on IPFS instead of external HTTPS image URLs.
3. **University Identity Federation (OAuth / DigiLocker)**: Authenticate students via institutional Google Workspace/OAuth and link their verified student ID to a freshly generated session key pair.
4. **Layer-2 Rollup Deployment**: Deploy on Arbitrum One or Polygon Amoy to achieve sub-second transaction finality and negligible gas costs.
