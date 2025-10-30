# CryptoJournal

A decentralized writing platform powered by Zama's FHEVM (Fully Homomorphic Encryption Virtual Machine) for truly private article publishing and encrypted on-chain storage.

## 🌟 Features

- **End-to-End Encryption**: Articles are encrypted on the client using FHEVM before being stored on-chain
- **Three Access Levels**: 
  - **Private**: Only the author can read
  - **Friends**: Authorized addresses list
  - **Public**: Public with approval required
- **Decentralized**: Built on Ethereum (Sepolia testnet and localhost)
- **Privacy-First**: Even smart contract inspectors cannot read sensitive information
- **Glassmorphism UI**: Modern, beautiful interface with dark/light mode support

## 🏗️ Architecture

### Smart Contracts
- **CryptoJournal.sol**: Main contract for encrypted article storage and access control
- **FHECounter.sol**: Example FHEVM counter contract
- Built with Solidity 0.8.24+ and FHEVM SDK

### Frontend
- **Framework**: Next.js 14+ with App Router
- **Styling**: Tailwind CSS with custom design system
- **Wallet**: EIP-6963 wallet connection with auto-reconnect
- **FHEVM Integration**: Dual-mode (Mock for local, Relayer for testnet/mainnet)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm/yarn
- Hardhat node (for local development)
- MetaMask or compatible wallet
- Infura/Alchemy account (for Sepolia deployment)

### Installation

```bash
# Clone the repository
git clone https://github.com/imtheefare/cryptojournal.git
cd cryptojournal

# Install dependencies
cd fhevm-hardhat-template
npm install

cd ../cryptojournal-frontend
npm install
```

### Local Development

```bash
# Terminal 1: Start Hardhat node
cd fhevm-hardhat-template
npx hardhat node

# Terminal 2: Deploy contracts
npx hardhat deploy --network localhost

# Terminal 3: Start frontend
cd cryptojournal-frontend
npm run dev:mock
```

Visit http://localhost:3000 and connect your wallet to the Hardhat network (Chain ID 31337).

### Sepolia Testnet Deployment

```bash
# 1. Set up environment variables
cd fhevm-hardhat-template
npx hardhat vars set MNEMONIC "your twelve word mnemonic phrase..."
npx hardhat vars set INFURA_API_KEY "your_infura_key"

# 2. Deploy contracts
npx hardhat deploy --network sepolia

# 3. Update frontend ABI files
cd ../cryptojournal-frontend
node scripts/genabi.mjs

# 4. Start frontend for testnet
npm run dev
```

## 📁 Project Structure

```
cryptojournal/
├── fhevm-hardhat-template/    # Smart contracts
│   ├── contracts/             # Solidity contracts
│   ├── deploy/                # Deployment scripts
│   ├── test/                  # Contract tests
│   └── hardhat.config.ts      # Hardhat configuration
├── cryptojournal-frontend/    # Next.js frontend
│   ├── app/                   # Next.js app directory
│   ├── components/            # React components
│   ├── hooks/                 # Custom React hooks
│   ├── fhevm/                 # FHEVM integration logic
│   ├── abi/                   # Generated ABIs and addresses
│   └── scripts/               # Build scripts
└── frontend/                  # Reference implementation (read-only)
```

## 🔐 How It Works

1. **Article Creation**: User writes an article in plain text
2. **Client-Side Encryption**: Frontend uses FHEVM SDK to encrypt title and content
3. **On-Chain Storage**: Encrypted data stored as `euint64` (title) and `euint256` (content) handles
4. **Access Control**: Smart contract enforces access levels using FHE permissions
5. **Decryption**: Authorized users decrypt articles using their keys

## 🛠️ Key Technologies

- **Blockchain**: Ethereum (Sepolia testnet)
- **FHE**: Zama FHEVM
- **Frontend**: Next.js, React, TypeScript
- **Styling**: Tailwind CSS
- **Wallet**: EIP-6963, ethers.js v6
- **Testing**: Hardhat, Chai

## 📝 Available Networks

- **Localhost** (Chain ID: 31337): For local development with mock FHEVM
- **Sepolia** (Chain ID: 11155111): Testnet deployment with real FHEVM Relayer

## 🔗 Contract Addresses

### Sepolia Testnet
- CryptoJournal: `0x642DD4e40f2346Db0189a1d8414e4cFfeFB99Ef8`
- FHECounter: `0x992B7f33FEC5b451516a03A2FaEcE90654CE07c8`

View on [Etherscan Sepolia](https://sepolia.etherscan.io/)

## 🧪 Testing

```bash
# Run contract tests
cd fhevm-hardhat-template
npx hardhat test

# Run with gas reporting
REPORT_GAS=true npx hardhat test
```

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 📧 Contact

- GitHub: [@imtheefare](https://github.com/imtheefare)
- Email: adnanisl736@gmail.com

## 🙏 Acknowledgments

- [Zama](https://zama.ai/) for FHEVM and homomorphic encryption technology
- [FHEVM Documentation](https://docs.zama.ai/fhevm/) for excellent documentation

---

Built with ❤️ using FHEVM

