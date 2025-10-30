import { task } from "hardhat/config";
import { HardhatRuntimeEnvironment } from "hardhat/types";
import { CryptoJournal } from "../types";

task("journal:create", "Create a new encrypted article")
  .addParam("title", "Article title (max 64 chars)")
  .addParam("content", "Article content (max 512 chars)")
  .addParam("category", "Article category")
  .addParam("level", "Access level: 0=Private, 1=Friends, 2=Public")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    console.log("Creating article with account:", await signer.getAddress());
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    
    // Check if we're on a mock network
    const network = await ethers.provider.getNetwork();
    const isLocalNetwork = network.chainId === 31337n;
    
    if (isLocalNetwork) {
      // Use mock utils for local development
      const { createInstance } = await import("@fhevm/mock-utils");
      const instance = await createInstance(signer, ethers, contract);
      
      const input = instance.createEncryptedInput(
        await contract.getAddress(),
        await signer.getAddress()
      );
      
      // Convert title and content to numbers for encryption
      const titleBytes = Buffer.from(taskArgs.title.slice(0, 64));
      const contentBytes = Buffer.from(taskArgs.content.slice(0, 512));
      
      // Use first 8 bytes for title (euint64) and first 32 bytes for content (euint256)
      const titleNum = BigInt('0x' + titleBytes.subarray(0, 8).toString('hex').padEnd(16, '0'));
      const contentNum = BigInt('0x' + contentBytes.subarray(0, 32).toString('hex').padEnd(64, '0'));
      
      input.add64(titleNum);
      input.add256(contentNum);
      const encryptedInput = input.encrypt();
      
      const tx = await contract.createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        taskArgs.category,
        parseInt(taskArgs.level)
      );
      
      const receipt = await tx.wait();
      console.log(`Article created! Transaction hash: ${receipt?.hash}`);
      
      // Get the article ID from events
      const createEvent = receipt?.logs.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed?.name === 'ArticleCreated';
        } catch {
          return false;
        }
      });
      
      if (createEvent) {
        const parsed = contract.interface.parseLog(createEvent);
        console.log(`Article ID: ${parsed?.args[0]}`);
        console.log(`Category: ${parsed?.args[2]}`);
        console.log(`Access Level: ${parsed?.args[3]}`);
      }
    } else {
      console.log("For testnet/mainnet, please use the frontend application to create articles.");
      console.log("This task is only available for local development with mock encryption.");
    }
  });

task("journal:grant", "Grant access to users for a friends-only article")
  .addParam("articleid", "Article ID")
  .addParam("readers", "Comma-separated list of reader addresses")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    const readers = taskArgs.readers.split(',').map((addr: string) => addr.trim());
    
    console.log(`Granting access to article ${taskArgs.articleid} for:`, readers);
    
    const tx = await contract.grantAccess(
      parseInt(taskArgs.articleid),
      readers
    );
    
    const receipt = await tx.wait();
    console.log(`Access granted! Transaction hash: ${receipt?.hash}`);
  });

task("journal:request", "Request access to a public article")
  .addParam("articleid", "Article ID")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    
    console.log(`Requesting access to article ${taskArgs.articleid}`);
    
    const tx = await contract.requestAccess(parseInt(taskArgs.articleid));
    const receipt = await tx.wait();
    
    console.log(`Access requested! Transaction hash: ${receipt?.hash}`);
  });

task("journal:approve", "Approve access request")
  .addParam("articleid", "Article ID")
  .addParam("requester", "Requester address")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    
    console.log(`Approving access for ${taskArgs.requester} to article ${taskArgs.articleid}`);
    
    const tx = await contract.approveRequest(
      parseInt(taskArgs.articleid),
      taskArgs.requester
    );
    
    const receipt = await tx.wait();
    console.log(`Access approved! Transaction hash: ${receipt?.hash}`);
  });

task("journal:list", "List articles by author")
  .addOptionalParam("author", "Author address (defaults to current signer)")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    const authorAddress = taskArgs.author || await signer.getAddress();
    
    console.log(`Listing articles by ${authorAddress}:`);
    
    const articleIds = await contract.getArticlesByAuthor(authorAddress);
    
    if (articleIds.length === 0) {
      console.log("No articles found.");
      return;
    }
    
    for (let i = 0; i < articleIds.length; i++) {
      const articleId = articleIds[i];
      try {
        const metadata = await contract.getArticleMetadata(articleId);
        console.log(`\nArticle #${articleId}:`);
        console.log(`  Author: ${metadata.author}`);
        console.log(`  Category: ${metadata.category}`);
        console.log(`  Created: ${new Date(Number(metadata.createdAt) * 1000).toISOString()}`);
        console.log(`  Access Level: ${metadata.accessLevel === 0n ? 'Private' : metadata.accessLevel === 1n ? 'Friends' : 'Public'}`);
      } catch (error) {
        console.log(`  Article #${articleId}: Deleted or inaccessible`);
      }
    }
    
    const totalArticles = await contract.getTotalArticles();
    console.log(`\nTotal articles in system: ${totalArticles}`);
  });

task("journal:metadata", "Get article metadata")
  .addParam("articleid", "Article ID")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    
    try {
      const metadata = await contract.getArticleMetadata(parseInt(taskArgs.articleid));
      console.log(`Article #${taskArgs.articleid} metadata:`);
      console.log(`  ID: ${metadata.id}`);
      console.log(`  Author: ${metadata.author}`);
      console.log(`  Category: ${metadata.category}`);
      console.log(`  Created: ${new Date(Number(metadata.createdAt) * 1000).toISOString()}`);
      console.log(`  Access Level: ${metadata.accessLevel === 0n ? 'Private' : metadata.accessLevel === 1n ? 'Friends' : 'Public'}`);
      
      // Check if current user has access
      const [signer] = await ethers.getSigners();
      const hasAccess = await contract.hasReadAccess(parseInt(taskArgs.articleid), await signer.getAddress());
      console.log(`  Your Access: ${hasAccess ? 'Granted' : 'Denied'}`);
    } catch (error) {
      console.log(`Error: ${error}`);
    }
  });

task("journal:nickname", "Set user nickname")
  .addParam("nickname", "Display nickname")
  .setAction(async (taskArgs, hre: HardhatRuntimeEnvironment) => {
    const { ethers } = hre;
    const [signer] = await ethers.getSigners();
    
    const contract: CryptoJournal = await ethers.getContract("CryptoJournal");
    
    const tx = await contract.setNickname(taskArgs.nickname);
    const receipt = await tx.wait();
    
    console.log(`Nickname set to "${taskArgs.nickname}"!`);
    console.log(`Transaction hash: ${receipt?.hash}`);
  });
