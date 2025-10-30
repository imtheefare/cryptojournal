import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  console.log("Deploying CryptoJournal with account:", deployer);

  const cryptoJournal = await deploy("CryptoJournal", {
    from: deployer,
    args: [], // No constructor arguments
    log: true,
    waitConfirmations: hre.network.name === "hardhat" ? 1 : 6,
    gasLimit: 5000000,
  });

  console.log(`CryptoJournal deployed to: ${cryptoJournal.address}`);
  console.log(`Transaction hash: ${cryptoJournal.transactionHash}`);
  
  // Verify contract on Etherscan for testnets
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("Waiting for block confirmations...");
    await new Promise(resolve => setTimeout(resolve, 60000)); // Wait 1 minute
    
    try {
      await hre.run("verify:verify", {
        address: cryptoJournal.address,
        constructorArguments: [],
      });
      console.log("Contract verified on Etherscan");
    } catch (error) {
      console.log("Verification failed:", error);
    }
  }
};

export default func;
func.tags = ["CryptoJournal"];
func.dependencies = [];
