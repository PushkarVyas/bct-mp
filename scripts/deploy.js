const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("----------------------------------------------------");
  console.log("Deploying CampusVote Smart Contract...");
  console.log("Deployer / Admin Address:", deployer.address);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Deployer Balance:", hre.ethers.formatEther(balance), "ETH");

  const CampusVote = await hre.ethers.getContractFactory("CampusVote");
  const campusVote = await CampusVote.deploy();
  await campusVote.waitForDeployment();

  const contractAddress = await campusVote.getAddress();
  console.log("✅ CampusVote successfully deployed to:", contractAddress);
  console.log("----------------------------------------------------");

  // Export ABI and contract address for Frontend
  const frontendAbiDir = path.join(__dirname, "..", "frontend", "src", "abi");
  if (!fs.existsSync(frontendAbiDir)) {
    fs.mkdirSync(frontendAbiDir, { recursive: true });
  }

  // Get compiled artifact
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
    console.log("📄 Exported ABI to frontend/src/abi/CampusVote.json");
  }

  const addressData = {
    address: contractAddress,
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployedAt: new Date().toISOString(),
    admin: deployer.address,
  };

  fs.writeFileSync(
    path.join(frontendAbiDir, "contractAddress.json"),
    JSON.stringify(addressData, null, 2)
  );
  console.log("📍 Exported deployment info to frontend/src/abi/contractAddress.json");
  console.log("----------------------------------------------------");

  return campusVote;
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

