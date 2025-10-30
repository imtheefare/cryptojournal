#!/usr/bin/env node

import http from 'http';

/**
 * Check if Hardhat node is running on localhost:8545
 */
function checkHardhatNode() {
  return new Promise((resolve) => {
    const data = JSON.stringify({
      jsonrpc: '2.0',
      method: 'net_version',
      params: [],
      id: 1
    });

    const options = {
      hostname: '127.0.0.1',
      port: 8545,
      path: '/',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      },
      timeout: 3000
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(responseData);
          if (response.jsonrpc === '2.0' && response.result) {
            resolve(true);
          } else {
            resolve(false);
          }
        } catch (error) {
          resolve(false);
        }
      });
    });

    req.on('error', () => {
      resolve(false);
    });

    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });

    req.write(data);
    req.end();
  });
}

/**
 * Main function to check node and exit with appropriate code
 */
async function main() {
  console.log('🔍 Checking if Hardhat node is running...');
  
  try {
    const isRunning = await checkHardhatNode();
    
    if (isRunning) {
      console.log('✅ Hardhat node is running on http://127.0.0.1:8545');
      console.log('🚀 Ready for mock mode development!');
      process.exit(0);
    } else {
      console.error('❌ Hardhat node is not running on http://127.0.0.1:8545');
      console.log('');
      console.log('To start the Hardhat node:');
      console.log('  cd fhevm-hardhat-template');
      console.log('  npx hardhat node');
      console.log('');
      console.log('Then deploy the contracts:');
      console.log('  npx hardhat deploy --network localhost');
      console.log('');
      process.exit(1);
    }
  } catch (error) {
    console.error('💥 Error checking Hardhat node:', error.message);
    process.exit(1);
  }
}

// Run the check
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
