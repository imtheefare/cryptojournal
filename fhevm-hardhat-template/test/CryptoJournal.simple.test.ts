import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { CryptoJournal, CryptoJournal__factory } from "../types";
import { expect } from "chai";

describe("CryptoJournal - Simple Tests", function () {
  let contract: CryptoJournal;
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    const signers = await ethers.getSigners();
    alice = signers[0];
    bob = signers[1];

    // Deploy contract
    const factory = (await ethers.getContractFactory("CryptoJournal")) as CryptoJournal__factory;
    contract = (await factory.deploy()) as CryptoJournal;
    await contract.waitForDeployment();
  });

  it("should deploy successfully", async function () {
    expect(await contract.getAddress()).to.not.equal(ethers.ZeroAddress);
  });

  it("should have zero total articles initially", async function () {
    expect(await contract.getTotalArticles()).to.equal(0);
  });

  it("should allow setting user nickname", async function () {
    const nickname = "Alice Writer";
    const tx = await contract.connect(alice).setNickname(nickname);
    
    await expect(tx)
      .to.emit(contract, "NicknameSet")
      .withArgs(alice.address, nickname);

    const storedNickname = await contract.userNicknames(alice.address);
    expect(storedNickname).to.equal(nickname);
  });

  it("should create an article with encrypted content", async function () {
    const category = "Test";
    const accessLevel = 0; // Private
    
    // Create encrypted input with title and content
    const titleValue = 12345;
    const contentValue = 67890;
    
    const encryptedInput = await fhevm
      .createEncryptedInput(await contract.getAddress(), alice.address)
      .add64(titleValue)
      .add256(contentValue)
      .encrypt();

    const tx = await contract.connect(alice).createArticle(
      encryptedInput.handles[0], // title
      encryptedInput.handles[1], // content
      encryptedInput.inputProof,
      category,
      accessLevel
    );

    // Check event emission
    await expect(tx)
      .to.emit(contract, "ArticleCreated")
      .withArgs(1, alice.address, category, accessLevel);

    // Verify total articles increased
    expect(await contract.getTotalArticles()).to.equal(1);

    // Verify article metadata
    const metadata = await contract.getArticleMetadata(1);
    expect(metadata.id).to.equal(1);
    expect(metadata.author).to.equal(alice.address);
    expect(metadata.category).to.equal(category);
    expect(metadata.accessLevel).to.equal(accessLevel);
  });

  it("should allow article author to access encrypted content", async function () {
    // Create an article first
    const encryptedInput = await fhevm
      .createEncryptedInput(await contract.getAddress(), alice.address)
      .add64(11111)
      .add256(22222)
      .encrypt();

    await contract.connect(alice).createArticle(
      encryptedInput.handles[0],
      encryptedInput.handles[1],
      encryptedInput.inputProof,
      "Test",
      0 // Private
    );

    // Author should be able to access encrypted content
    const retrievedTitle = await contract.connect(alice).getEncryptedTitle(1);
    const retrievedContent = await contract.connect(alice).getEncryptedContent(1);

    expect(retrievedTitle).to.not.equal(ethers.ZeroHash);
    expect(retrievedContent).to.not.equal(ethers.ZeroHash);
  });

  it("should deny access to unauthorized users", async function () {
    // Create a private article by Alice
    const encryptedInput = await fhevm
      .createEncryptedInput(await contract.getAddress(), alice.address)
      .add64(33333)
      .add256(44444)
      .encrypt();

    await contract.connect(alice).createArticle(
      encryptedInput.handles[0],
      encryptedInput.handles[1],
      encryptedInput.inputProof,
      "Private",
      0 // Private
    );

    // Bob should not be able to access Alice's private article
    await expect(contract.connect(bob).getEncryptedTitle(1))
      .to.be.revertedWithCustomError(contract, "NotAuthorized");

    await expect(contract.connect(bob).getEncryptedContent(1))
      .to.be.revertedWithCustomError(contract, "NotAuthorized");
  });

  it("should allow granting and checking access for friends-level articles", async function () {
    // Create a friends-level article
    const encryptedInput = await fhevm
      .createEncryptedInput(await contract.getAddress(), alice.address)
      .add64(55555)
      .add256(66666)
      .encrypt();

    await contract.connect(alice).createArticle(
      encryptedInput.handles[0],
      encryptedInput.handles[1],
      encryptedInput.inputProof,
      "Friends",
      1 // Friends
    );

    // Initially Bob should not have access
    expect(await contract.hasReadAccess(1, bob.address)).to.be.false;

    // Grant access to Bob
    const tx = await contract.connect(alice).grantAccess(1, [bob.address]);
    
    await expect(tx)
      .to.emit(contract, "AccessGranted")
      .withArgs(1, bob.address, alice.address);

    // Now Bob should have access
    expect(await contract.hasReadAccess(1, bob.address)).to.be.true;

    // Bob should be able to access the article
    const retrievedTitle = await contract.connect(bob).getEncryptedTitle(1);
    expect(retrievedTitle).to.not.equal(ethers.ZeroHash);
  });

  it("should handle access requests for public articles", async function () {
    // Create a public article
    const encryptedInput = await fhevm
      .createEncryptedInput(await contract.getAddress(), alice.address)
      .add64(77777)
      .add256(88888)
      .encrypt();

    await contract.connect(alice).createArticle(
      encryptedInput.handles[0],
      encryptedInput.handles[1],
      encryptedInput.inputProof,
      "Public",
      2 // Public
    );

    // Bob requests access
    const requestTx = await contract.connect(bob).requestAccess(1);
    
    await expect(requestTx)
      .to.emit(contract, "AccessRequested")
      .withArgs(1, bob.address, alice.address);

    // Alice approves the request
    const approveTx = await contract.connect(alice).approveRequest(1, bob.address);
    
    await expect(approveTx)
      .to.emit(contract, "AccessApproved")
      .withArgs(1, bob.address, alice.address);

    // Now Bob should have access
    expect(await contract.hasReadAccess(1, bob.address)).to.be.true;
  });
});
