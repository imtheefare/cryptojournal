import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { CryptoJournal, CryptoJournal__factory } from "../types";
import { expect } from "chai";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
  charlie: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("CryptoJournal")) as CryptoJournal__factory;
  const cryptoJournalContract = (await factory.deploy()) as CryptoJournal;
  const cryptoJournalContractAddress = await cryptoJournalContract.getAddress();

  return { cryptoJournalContract, cryptoJournalContractAddress };
}

describe("CryptoJournal", function () {
  let signers: Signers;
  let contract: CryptoJournal;
  let contractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { 
      deployer: ethSigners[0], 
      alice: ethSigners[1], 
      bob: ethSigners[2], 
      charlie: ethSigners[3] 
    };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ cryptoJournalContract: contract, cryptoJournalContractAddress: contractAddress } = await deployFixture());
  });

  describe("Article Creation", function () {
    it("should create a private article", async function () {
      const title = "My Secret Thoughts";
      const content = "This is a private article that only I can read.";
      const category = "Personal";
      
      // Create encrypted input using fhevm hardhat plugin
      const titleValue = BigInt("0x" + Buffer.from(title).subarray(0, 8).toString('hex').padEnd(16, '0'));
      const contentValue = BigInt("0x" + Buffer.from(content).subarray(0, 32).toString('hex').padEnd(64, '0'));
      
      const encryptedTitle = await fhevm.encrypt64(titleValue);
      const encryptedContent = await fhevm.encrypt256(contentValue);

      // Create article
      const tx = await contract.connect(signers.alice).createArticle(
        encryptedTitle.data,
        encryptedContent.data,
        encryptedTitle.proof,
        category,
        0 // Private
      );

      // Check event
      await expect(tx)
        .to.emit(contract, "ArticleCreated")
        .withArgs(1, signers.alice.address, category, 0);

      // Verify article metadata
      const metadata = await contract.getArticleMetadata(1);
      expect(metadata.id).to.equal(1);
      expect(metadata.author).to.equal(signers.alice.address);
      expect(metadata.category).to.equal(category);
      expect(metadata.accessLevel).to.equal(0);
    });

    it("should create a friends-only article", async function () {
      const title = "Friends Only";
      const content = "This article is for my friends.";
      const category = "Social";
      
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt(Buffer.from(title).toString('hex').slice(0, 16), 16));
      input.add256(BigInt(Buffer.from(content).toString('hex').slice(0, 64), 16));
      const encryptedInput = input.encrypt();

      const tx = await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        category,
        1 // Friends
      );

      await expect(tx).to.emit(contract, "ArticleCreated");
      
      const metadata = await contract.getArticleMetadata(1);
      expect(metadata.accessLevel).to.equal(1);
    });

    it("should create a public article", async function () {
      const title = "Public Announcement";
      const content = "This is a public article that anyone can request access to.";
      const category = "Announcements";
      
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt(Buffer.from(title).toString('hex').slice(0, 16), 16));
      input.add256(BigInt(Buffer.from(content).toString('hex').slice(0, 64), 16));
      const encryptedInput = input.encrypt();

      const tx = await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        category,
        2 // Public
      );

      await expect(tx).to.emit(contract, "ArticleCreated");
      
      const metadata = await contract.getArticleMetadata(1);
      expect(metadata.accessLevel).to.equal(2);
    });
  });

  describe("Access Control - Friends", function () {
    beforeEach(async function () {
      // Create a friends-only article
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("123456789")); // Mock encrypted title
      input.add256(BigInt("987654321")); // Mock encrypted content
      const encryptedInput = input.encrypt();

      await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        "Test",
        1 // Friends
      );
    });

    it("should grant access to friends", async function () {
      const tx = await contract.connect(alice).grantAccess(1, [bobAddress]);
      
      await expect(tx)
        .to.emit(contract, "AccessGranted")
        .withArgs(1, bobAddress, aliceAddress);

      // Check access
      const hasAccess = await contract.hasReadAccess(1, bobAddress);
      expect(hasAccess).to.be.true;
    });

    it("should revoke access from friends", async function () {
      // First grant access
      await contract.connect(alice).grantAccess(1, [bobAddress]);
      
      // Then revoke
      const tx = await contract.connect(alice).revokeAccess(1, bobAddress);
      
      await expect(tx)
        .to.emit(contract, "AccessRevoked")
        .withArgs(1, bobAddress, aliceAddress);

      // Check access revoked
      const hasAccess = await contract.hasReadAccess(1, bobAddress);
      expect(hasAccess).to.be.false;
    });

    it("should allow author to always access", async function () {
      const hasAccess = await contract.hasReadAccess(1, aliceAddress);
      expect(hasAccess).to.be.true;
    });

    it("should deny access to unauthorized users", async function () {
      const hasAccess = await contract.hasReadAccess(1, bobAddress);
      expect(hasAccess).to.be.false;
    });
  });

  describe("Access Control - Public", function () {
    beforeEach(async function () {
      // Create a public article
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("123456789"));
      input.add256(BigInt("987654321"));
      const encryptedInput = input.encrypt();

      await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        "Public Test",
        2 // Public
      );
    });

    it("should allow users to request access", async function () {
      const tx = await contract.connect(bob).requestAccess(1);
      
      await expect(tx)
        .to.emit(contract, "AccessRequested")
        .withArgs(1, bobAddress, aliceAddress);
    });

    it("should prevent duplicate requests", async function () {
      await contract.connect(bob).requestAccess(1);
      
      await expect(contract.connect(bob).requestAccess(1))
        .to.be.revertedWithCustomError(contract, "AlreadyRequested");
    });

    it("should allow author to approve requests", async function () {
      await contract.connect(bob).requestAccess(1);
      
      const tx = await contract.connect(alice).approveRequest(1, bobAddress);
      
      await expect(tx)
        .to.emit(contract, "AccessApproved")
        .withArgs(1, bobAddress, aliceAddress);

      // Check access granted
      const hasAccess = await contract.hasReadAccess(1, bobAddress);
      expect(hasAccess).to.be.true;
    });

    it("should allow author to reject requests", async function () {
      await contract.connect(bob).requestAccess(1);
      
      const tx = await contract.connect(alice).rejectRequest(1, bobAddress);
      
      await expect(tx)
        .to.emit(contract, "AccessRejected")
        .withArgs(1, bobAddress, aliceAddress);

      // Check access still denied
      const hasAccess = await contract.hasReadAccess(1, bobAddress);
      expect(hasAccess).to.be.false;
    });
  });

  describe("Article Management", function () {
    beforeEach(async function () {
      // Create an article
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("123456789"));
      input.add256(BigInt("987654321"));
      const encryptedInput = input.encrypt();

      await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        "Test Article",
        0 // Private
      );
    });

    it("should update article content", async function () {
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("999999999")); // New title
      input.add256(BigInt("111111111")); // New content
      const encryptedInput = input.encrypt();

      const tx = await contract.connect(alice).updateArticle(
        1,
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof
      );

      await expect(tx)
        .to.emit(contract, "ArticleUpdated")
        .withArgs(1, aliceAddress);
    });

    it("should prevent non-authors from updating", async function () {
      const input = instances[bobAddress].createEncryptedInput(
        await contract.getAddress(),
        bobAddress
      );
      input.add64(BigInt("999999999"));
      input.add256(BigInt("111111111"));
      const encryptedInput = input.encrypt();

      await expect(
        contract.connect(bob).updateArticle(
          1,
          encryptedInput.handles[0],
          encryptedInput.handles[1],
          encryptedInput.inputProof
        )
      ).to.be.revertedWithCustomError(contract, "NotAuthor");
    });

    it("should delete articles", async function () {
      const tx = await contract.connect(alice).deleteArticle(1);
      
      await expect(tx)
        .to.emit(contract, "ArticleDeleted")
        .withArgs(1, aliceAddress);

      // Should not be able to access deleted article
      await expect(contract.getArticleMetadata(1))
        .to.be.revertedWithCustomError(contract, "ArticleNotFound");
    });

    it("should prevent non-authors from deleting", async function () {
      await expect(contract.connect(bob).deleteArticle(1))
        .to.be.revertedWithCustomError(contract, "NotAuthor");
    });
  });

  describe("Encrypted Data Access", function () {
    beforeEach(async function () {
      // Create article and grant access to Bob
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("123456789"));
      input.add256(BigInt("987654321"));
      const encryptedInput = input.encrypt();

      await contract.connect(alice).createArticle(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        "Test",
        1 // Friends
      );

      await contract.connect(alice).grantAccess(1, [bobAddress]);
    });

    it("should allow authorized users to get encrypted title", async function () {
      const encryptedTitle = await contract.connect(bob).getEncryptedTitle(1);
      expect(encryptedTitle).to.not.be.undefined;
    });

    it("should allow authorized users to get encrypted content", async function () {
      const encryptedContent = await contract.connect(bob).getEncryptedContent(1);
      expect(encryptedContent).to.not.be.undefined;
    });

    it("should deny unauthorized users access to encrypted data", async function () {
      await expect(contract.connect(charlie).getEncryptedTitle(1))
        .to.be.revertedWithCustomError(contract, "NotAuthorized");

      await expect(contract.connect(charlie).getEncryptedContent(1))
        .to.be.revertedWithCustomError(contract, "NotAuthorized");
    });
  });

  describe("User Management", function () {
    it("should allow users to set nicknames", async function () {
      const nickname = "Alice Writer";
      const tx = await contract.connect(alice).setNickname(nickname);
      
      await expect(tx)
        .to.emit(contract, "NicknameSet")
        .withArgs(aliceAddress, nickname);

      const storedNickname = await contract.userNicknames(aliceAddress);
      expect(storedNickname).to.equal(nickname);
    });

    it("should track articles by author", async function () {
      // Create multiple articles
      const input1 = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input1.add64(BigInt("111"));
      input1.add256(BigInt("222"));
      const encrypted1 = input1.encrypt();

      await contract.connect(alice).createArticle(
        encrypted1.handles[0],
        encrypted1.handles[1],
        encrypted1.inputProof,
        "Article 1",
        0
      );

      const input2 = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input2.add64(BigInt("333"));
      input2.add256(BigInt("444"));
      const encrypted2 = input2.encrypt();

      await contract.connect(alice).createArticle(
        encrypted2.handles[0],
        encrypted2.handles[1],
        encrypted2.inputProof,
        "Article 2",
        1
      );

      const articles = await contract.getArticlesByAuthor(aliceAddress);
      expect(articles).to.have.length(2);
      expect(articles[0]).to.equal(1);
      expect(articles[1]).to.equal(2);
    });
  });

  describe("Statistics", function () {
    it("should track total articles", async function () {
      expect(await contract.getTotalArticles()).to.equal(0);

      // Create an article
      const input = instances[aliceAddress].createEncryptedInput(
        await contract.getAddress(),
        aliceAddress
      );
      input.add64(BigInt("123"));
      input.add256(BigInt("456"));
      const encrypted = input.encrypt();

      await contract.connect(alice).createArticle(
        encrypted.handles[0],
        encrypted.handles[1],
        encrypted.inputProof,
        "Test",
        0
      );

      expect(await contract.getTotalArticles()).to.equal(1);
    });
  });
});
