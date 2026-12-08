# 🎓 CampusVote – Blockchain-Based College Election System

**CampusVote** is a production-ready, decentralized application (dApp) designed for university and college student council elections. Powered by Ethereum smart contracts, CampusVote eliminates ballot tampering, duplicate voting, and opaque tallies by providing mathematical proof of every vote cast, along with verifiable cryptographic receipts for student voters.

---

## 🏛️ System Architecture & Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as 👨‍💼 Election Admin
    actor Student as 🎓 Student Voter
    participant Frontend as 💻 React + Vite Frontend
    participant Contract as ⛓️ CampusVote.sol (EVM)
    participant Ledger as 📜 Blockchain Ledger

    Admin->>Contract: setElectionState(Registration)
    Admin->>Contract: addCandidate(Name, Dept, Manifesto, Image)
    Admin->>Contract: batchRegisterVoters([studentWallets])
    Admin->>Contract: setElectionState(VotingActive)
    
    Student->>Frontend: Connect MetaMask Wallet
    Frontend->>Contract: Check getVoter(msg.sender) & currentState
    Contract-->>Frontend: Eligible = true, HasVoted = false
    
    Student->>Frontend: Select Candidate & Click "Vote"
    Frontend->>Contract: castVote(candidateId)
    Contract->>Contract: Verify Whitelist & One-Vote Rule
    Contract->>Ledger: Increment Vote Count & Generate keccak256 Receipt
    Contract-->>Frontend: Emit VoteCasted(voter, receiptHash)
    Frontend->>Student: Display Verified Receipt & Transaction Hash
    
    Admin->>Contract: setElectionState(Ended)
    Frontend->>Contract: getResults()
    Frontend->>Student: Reveal Winner & Certified Analytics
```

---

## 🚀 Key Features

1. **4-Stage Election Lifecycle State Machine**:
   - `0: NotStarted`: Initial deployment and parameter configuration.
   - `1: Registration`: Nominees added to ballot; student wallets whitelisted.
   - `2: VotingActive`: Ballots cast and tallied on-chain; double-voting strictly prohibited.
   - `3: Ended`: Ballot box permanently sealed; official winner and certified results revealed.
2. **Cryptographic Ballot Receipts**:
   - Every cast ballot calculates a deterministic, immutable hash:
     $$\text{receiptHash} = \text{keccak256}(\text{abi.encodePacked}(\text{msg.sender}, \text{candidateId}, \text{block.timestamp}))$$
   - Emits an indexed `VoteCasted` event and stores proof on-chain for voter auditability.
3. **Role-Based Access Control (RBAC)**:
   - Strict `onlyAdmin` modifier guards administrative functions (adding candidates, whitelist updates, phase transitions).
4. **Dual Whitelisting Options**:
   - Whitelist individual student addresses or execute bulk batch whitelisting via arrays.
5. **Modern Glassmorphic Dark UI**:
   - Tailored with Tailwind CSS (slate/zinc palette, glowing indigo/emerald accents).
   - Real-time MetaMask account and network switching detection.
   - Reactive event listeners update candidate tallies and voter statuses without manual page reloads.

---

## 📁 Repository Directory Structure

```
bct-mp/ (campus-vote)
├── contracts/
│   └── CampusVote.sol           # Solidity ^0.8.20 Smart Contract
├── scripts/
│   ├── deploy.js                # Hardhat Deployment & ABI export script
│   └── seedData.js              # Mock data generator (3 candidates + 9 voters)
├── test/
│   └── CampusVote.test.js       # 22-test unit verification suite
├── hardhat.config.js            # Hardhat network & compiler configuration
├── package.json                 # Root dependencies and project scripts
├── .env.example                 # Sepolia environment variables template
├── frontend/
│   ├── src/
│   │   ├── abi/
│   │   │   ├── CampusVote.json        # Smart contract ABI definition
│   │   │   └── contractAddress.json   # Deployed contract address & metadata
│   │   ├── components/
│   │   │   ├── Navbar.jsx             # Top bar with phase badge & wallet info
│   │   │   ├── AdminPanel.jsx         # Commissioner phase controller & forms
│   │   │   ├── CandidateCard.jsx      # Nominee card with vote trigger & manifesto
│   │   │   ├── VoterStatus.jsx        # Eligibility checker & tx state banner
│   │   │   ├── LiveResults.jsx        # Bar charts, turnout metrics & winner card
│   │   │   └── ReceiptModal.jsx       # Cryptographic hash verification modal
│   │   ├── context/
│   │   │   └── Web3Context.jsx        # Ethers.js v6 provider, signer & state
│   │   ├── App.jsx                    # Core application layout & modal logic
│   │   ├── index.css                  # Tailwind directives & glassmorphic styling
│   │   └── main.jsx                   # React root entry point
│   ├── index.html                     # HTML root template with Inter font
│   ├── package.json                   # Frontend dependencies
│   ├── tailwind.config.js             # Tailwind design system configuration
│   ├── postcss.config.js              # PostCSS plugins
│   └── vite.config.js                 # Vite development & build setup
└── README.md                          # Comprehensive documentation
```

---

## ⚡ Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) v18.0.0 or higher
- [MetaMask](https://metamask.io/) browser extension installed

---

### Step 1: Install Dependencies

From the root project directory:
```bash
# Install root Hardhat & smart contract dependencies
npm install

# Install frontend React dependencies
cd frontend
npm install
cd ..
```

---

### Step 2: Run Smart Contract Unit Tests

Verify the complete test suite (22 unit tests):
```bash
npm test
```
*Expected output: `22 passing (1s)` covering access control, double voting prevention, receipt generation, and vote tallying.*

---

### Step 3: Start Local Hardhat Blockchain Node

Open a dedicated terminal and start the local EVM node:
```bash
npm run node
```
*This starts a local node at `http://127.0.0.1:8545` with Chain ID `31337` and 20 pre-funded test accounts (10,000 ETH each).*

---

### Step 4: Deploy & Seed Mock Election Data

Open a **second terminal** and run the automated seeding script:
```bash
npm run seed
```
This script automatically:
1. Deploys `CampusVote.sol` to the local network.
2. Exports the contract address and ABI to `frontend/src/abi/`.
3. Shifts election state to `1: Registration`.
4. Adds 3 departmental candidates (Computer Eng, Mechanical Eng, IT).
5. Whitelists Hardhat accounts #1 through #9 as student voters.
6. Shifts election state to `2: VotingActive`.
7. Casts sample votes from Voter 1 and Voter 2 for immediate live telemetry.

---

### Step 5: Launch the Frontend Web3 Application

In your second terminal:
```bash
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## 🦊 MetaMask Setup for Local Testing

To interact with the local blockchain in MetaMask:

### 1. Add the Hardhat Localhost Network
- Open MetaMask -> Click the **Network Selector** in the top left -> **Add a Network** -> **Add a network manually**.
- **Network Name**: `Hardhat Localhost`
- **New RPC URL**: `http://127.0.0.1:8545`
- **Chain ID**: `31337`
- **Currency Symbol**: `ETH`

### 2. Import Default Test Accounts
Import the private keys from your local Hardhat node into MetaMask:

| Role | Address | Private Key |
| :--- | :--- | :--- |
| **Admin (Election Commission)** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Student Voter #1 (Voted)** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| **Student Voter #2 (Voted)** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| **Student Voter #3 (Ready)** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| **Student Voter #4 (Ready)** | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec340f647115a42f1027743ca3374cd08544a4777324a6cddfa836a061` |
| **Student Voter #5 (Ready)** | `0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc` | `0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba` |

> 💡 **Tip:** Switch between **Admin** (to manage phases & whitelists) and **Student Voters #3–#5** (to cast live ballots and test receipt generation) to observe dynamic UI role adaptation!

---

## 🧪 Unit Testing Suite Breakdown

Run `npm test` to execute the automated Chai / Hardhat unit tests in `test/CampusVote.test.js`:
- **Deployment & Initial State**: Confirms admin assignment, initial `NotStarted` state, and zero counts.
- **Access Control & State Machine**: Ensures non-admins cannot change election state; validates phase transitions.
- **Candidate Registration**: Confirms candidates can only be registered during `Registration` phase by the admin; rejects empty fields.
- **Voter Whitelist Registration**: Validates single registration, batch registration, prevents double-registration and zero-address inputs.
- **Voting Mechanics**: Enforces that only registered voters can vote, restricts voting to `VotingActive` phase, checks candidate ID bounds, and blocks double voting with explicit revert messages.
- **Cryptographic Receipts**: Asserts that `receiptHash` matches the EVM keccak256 algorithm and emits the `VoteCasted` event.
- **Tally Accuracy & Results Access**: Validates mathematical vote accumulation and enforces privacy lock on results prior to election completion.

---

## 🌐 Ethereum Sepolia Testnet Deployment

To deploy CampusVote to the Ethereum Sepolia public testnet:
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Populate `SEPOLIA_RPC_URL` and `PRIVATE_KEY`.
3. Run the deployment script:
   ```bash
   npx hardhat run scripts/deploy.js --network sepolia
   ```
4. Start your frontend:
   ```bash
   npm run dev
   ```

---

## 📜 License
This project is open-source and released under the **MIT License**.

