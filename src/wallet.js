/**
 * WDK Wallet Module — Tether WDK integration for self-custodial USDT management.
 * 
 * Non-custodial: The agent controls its own wallet via BIP-39 seed phrase.
 * Supports EVM chains (Ethereum, Sepolia testnet).
 */

import { ethers } from 'ethers';

// ERC20 USDT ABI (minimal for transfer)
const USDT_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

// USDT contract addresses per network
const USDT_CONTRACTS = {
  mainnet: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  sepolia: '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06', // Tether test USDT on Sepolia
  arbitrum: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
};

export class WDKWallet {
  constructor({ seed, network = 'sepolia', provider }) {
    this.network = network;
    this.providerUrl = provider;
    this.seed = seed;
    this.wallet = null;
    this.provider = null;
    this.usdtContract = null;
    this.tipHistory = [];
  }

  async initialize() {
    // Create provider
    this.provider = new ethers.JsonRpcProvider(this.providerUrl);

    // Derive wallet from seed (BIP-39 mnemonic)
    if (this.seed) {
      const hdWallet = ethers.HDNodeWallet.fromPhrase(this.seed);
      this.wallet = hdWallet.connect(this.provider);
    } else {
      // Generate new wallet for demo
      const randomWallet = ethers.Wallet.createRandom();
      this.wallet = randomWallet.connect(this.provider);
      console.log('⚠️  Generated new wallet (demo mode)');
      console.log(`   Seed: ${randomWallet.mnemonic.phrase}`);
    }

    // Initialize USDT contract
    const usdtAddr = USDT_CONTRACTS[this.network] || USDT_CONTRACTS.sepolia;
    this.usdtContract = new ethers.Contract(usdtAddr, USDT_ABI, this.wallet);
  }

  getAddress() {
    return this.wallet?.address || 'Not initialized';
  }

  async getBalance() {
    try {
      const decimals = await this.usdtContract.decimals();
      const balance = await this.usdtContract.balanceOf(this.wallet.address);
      return ethers.formatUnits(balance, decimals);
    } catch (e) {
      // Fallback: return ETH balance as demo
      const ethBal = await this.provider.getBalance(this.wallet.address);
      return `${ethers.formatEther(ethBal)} ETH (USDT contract not available on ${this.network})`;
    }
  }

  async getEthBalance() {
    const balance = await this.provider.getBalance(this.wallet.address);
    return ethers.formatEther(balance);
  }

  /**
   * Send USDT tip to a recipient address
   * 
   * @param {string} to - Recipient Ethereum address
   * @param {number} amount - Amount in USDT (e.g., 5.0)
   * @param {string} reason - Reason for the tip (for audit trail)
   * @returns {Object} Transaction result
   */
  async sendTip(to, amount, reason = '') {
    const tipRecord = {
      to,
      amount,
      reason,
      timestamp: new Date().toISOString(),
      status: 'pending',
      txHash: null,
    };

    try {
      // Validate address
      if (!ethers.isAddress(to)) {
        tipRecord.status = 'failed';
        tipRecord.error = 'Invalid Ethereum address';
        this.tipHistory.push(tipRecord);
        return tipRecord;
      }

      const decimals = await this.usdtContract.decimals();
      const amountWei = ethers.parseUnits(amount.toString(), decimals);

      // Check balance
      const balance = await this.usdtContract.balanceOf(this.wallet.address);
      if (balance < amountWei) {
        tipRecord.status = 'insufficient_funds';
        tipRecord.error = `Balance: ${ethers.formatUnits(balance, decimals)} USDT, needed: ${amount}`;
        this.tipHistory.push(tipRecord);
        return tipRecord;
      }

      // Execute transfer
      console.log(`💸 Sending ${amount} USDT to ${to.slice(0, 10)}...`);
      const tx = await this.usdtContract.transfer(to, amountWei);
      tipRecord.txHash = tx.hash;
      tipRecord.status = 'submitted';

      // Wait for confirmation
      const receipt = await tx.wait();
      tipRecord.status = receipt.status === 1 ? 'confirmed' : 'failed';
      tipRecord.blockNumber = receipt.blockNumber;
      tipRecord.gasUsed = receipt.gasUsed.toString();

      console.log(`✅ Tip confirmed! TX: ${tx.hash}`);
    } catch (err) {
      tipRecord.status = 'error';
      tipRecord.error = err.message;
      console.error(`❌ Tip failed: ${err.message}`);
    }

    this.tipHistory.push(tipRecord);
    return tipRecord;
  }

  getTipHistory() {
    return this.tipHistory;
  }

  getStats() {
    const confirmed = this.tipHistory.filter(t => t.status === 'confirmed');
    return {
      address: this.getAddress(),
      network: this.network,
      totalTips: confirmed.length,
      totalAmount: confirmed.reduce((sum, t) => sum + t.amount, 0),
      history: this.tipHistory.slice(-20),
    };
  }
}
