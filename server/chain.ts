import fs from 'node:fs';
import path from 'node:path';
import type {
  AddressType,
  BatchAggregateProof,
  ChainSnapshot,
  NetworkNode,
  ProtocolMetrics,
  PublicWalletSummary,
  QselfBlock,
  QselfTransaction,
  QselfWallet,
  StealthAddressRecord,
  WalletSecurityPolicy,
} from '../shared/qself.ts';
import {
  aggregateAndVerifyBatch,
  createQselfWallet,
  deriveStealthSubAddress,
  mineQuantumProofOfWork,
  sha3_256,
  sha3_512,
  signPureQuantumTransaction,
  validateQselfAddress,
} from './crypto.ts';

const CHAIN_FILE = path.resolve(process.cwd(), '.qself-chain.json');
const MAX_SUPPLY = 21_000_000;
const INITIAL_BLOCK_REWARD = 50;
const HALVING_INTERVAL = 210_000;
const DEFAULT_DIFFICULTY_BITS = 12; // 3 leading hex zeros in SHA3-256

interface PersistedState {
  wallets: QselfWallet[];
  mempool: QselfTransaction[];
  blocks: QselfBlock[];
  nodes: NetworkNode[];
  lastBatchProof: BatchAggregateProof | null;
}

class QselfChainEngine {
  private state: PersistedState;

  constructor() {
    this.state = this.loadOrInitialize();
  }

  private createGenesisState(): PersistedState {
    const treasury = createQselfWallet('Genesis Treasury', 'pure-quantum', 12500);
    const validatorPool = createQselfWallet('Validator Reserve', 'threshold-multisig', 8400);
    const stealthVault = createQselfWallet('Stealth Cold Vault', 'stealth-vault', 4200);
    const faucet = createQselfWallet('Protocol Faucet', 'pure-quantum', 25000);

    const initialStealth = deriveStealthSubAddress(stealthVault, 'Settlement Channel #1');
    stealthVault.stealthSubAddresses.push(initialStealth);

    const nodes: NetworkNode[] = [
      {
        id: 'node-zurich',
        name: 'Zurich-PQ-01',
        region: 'Europe Central',
        active: true,
        height: 1,
        lastVerifiedRoot: '',
        latencyMs: 14,
        stakeWeight: 24,
      },
      {
        id: 'node-tokyo',
        name: 'Tokyo-PQ-02',
        region: 'Asia Pacific',
        active: true,
        height: 1,
        lastVerifiedRoot: '',
        latencyMs: 28,
        stakeWeight: 22,
      },
      {
        id: 'node-singapore',
        name: 'Singapore-PQ-03',
        region: 'Southeast Asia',
        active: true,
        height: 1,
        lastVerifiedRoot: '',
        latencyMs: 19,
        stakeWeight: 19,
      },
      {
        id: 'node-toronto',
        name: 'Toronto-PQ-04',
        region: 'North America',
        active: true,
        height: 1,
        lastVerifiedRoot: '',
        latencyMs: 31,
        stakeWeight: 18,
      },
      {
        id: 'node-reykjavik',
        name: 'Reykjavik-PQ-05',
        region: 'Nordics Hydro',
        active: true,
        height: 1,
        lastVerifiedRoot: '',
        latencyMs: 22,
        stakeWeight: 17,
      },
    ];

    const genesisProof = aggregateAndVerifyBatch([], nodes, sha3_512('QSELF_GENESIS_STATE'));
    const genesisBlock: QselfBlock = {
      height: 0,
      hash: sha3_256('QSELF_GENESIS_2026_PURE_QUANTUM'),
      previousHash: '0'.repeat(64),
      timestamp: Date.now() - 120_000,
      minerAddress: treasury.address,
      blockReward: 0,
      totalFees: 0,
      transactions: [],
      batchProof: genesisProof,
      difficultyBits: DEFAULT_DIFFICULTY_BITS,
      nonce: 104729,
      hashAttempts: 1,
      miningDurationMs: 0.1,
    };

    const tx1 = signPureQuantumTransaction({
      senderWallet: treasury,
      toAddress: validatorPool.address,
      resolvedRecipientAddress: validatorPool.address,
      amount: 150,
      fee: 0.0025,
      memo: 'Validator epoch stake allocation',
    });
    treasury.nonce += 1;
    treasury.balance = Number((treasury.balance - 150 - 0.0025).toFixed(8));
    validatorPool.balance = Number((validatorPool.balance + 150).toFixed(8));
    tx1.status = 'confirmed';
    tx1.blockHeight = 1;

    const tx2 = signPureQuantumTransaction({
      senderWallet: faucet,
      toAddress: initialStealth.stealthAddress,
      resolvedRecipientAddress: stealthVault.address,
      stealthEphemeralTag: initialStealth.ephemeralPublicKey,
      amount: 85,
      fee: 0.0018,
      memo: 'Private stealth settlement test',
    });
    faucet.nonce += 1;
    faucet.balance = Number((faucet.balance - 85 - 0.0018).toFixed(8));
    stealthVault.balance = Number((stealthVault.balance + 85).toFixed(8));
    initialStealth.used = true;
    tx2.status = 'confirmed';
    tx2.blockHeight = 1;

    const tx3 = signPureQuantumTransaction({
      senderWallet: validatorPool,
      toAddress: treasury.address,
      resolvedRecipientAddress: treasury.address,
      amount: 42.5,
      fee: 0.0015,
      memo: 'Protocol fee rebate',
    });
    validatorPool.nonce += 1;
    validatorPool.balance = Number((validatorPool.balance - 42.5 - 0.0015).toFixed(8));
    treasury.balance = Number((treasury.balance + 42.5).toFixed(8));
    tx3.status = 'confirmed';
    tx3.blockHeight = 1;

    const block1Txs = [tx1, tx2, tx3];
    const stateRoot1 = sha3_512(
      [treasury, validatorPool, stealthVault, faucet].map((w) => `${w.address}:${w.balance}`).join('|')
    );
    const block1Proof = aggregateAndVerifyBatch(block1Txs, nodes, stateRoot1);
    const block1Fees = Number(block1Txs.reduce((acc, t) => acc + t.fee, 0).toFixed(8));
    const block1Reward = INITIAL_BLOCK_REWARD;
    validatorPool.balance = Number((validatorPool.balance + block1Reward + block1Fees).toFixed(8));

    const pow1 = mineQuantumProofOfWork({
      previousHash: genesisBlock.hash,
      foldedQuantumStarkRoot: block1Proof.foldedQuantumStarkRoot,
      height: 1,
      minerAddress: validatorPool.address,
      difficultyBits: DEFAULT_DIFFICULTY_BITS,
    });

    const block1: QselfBlock = {
      height: 1,
      hash: pow1.hash,
      previousHash: genesisBlock.hash,
      timestamp: Date.now() - 35_000,
      minerAddress: validatorPool.address,
      blockReward: block1Reward,
      totalFees: block1Fees,
      transactions: block1Txs,
      batchProof: block1Proof,
      difficultyBits: DEFAULT_DIFFICULTY_BITS,
      nonce: pow1.nonce,
      hashAttempts: pow1.hashAttempts,
      miningDurationMs: pow1.miningDurationMs,
    };

    for (const node of nodes) {
      node.height = 1;
      node.lastVerifiedRoot = block1Proof.foldedQuantumStarkRoot.slice(0, 16);
    }

    const pending1 = signPureQuantumTransaction({
      senderWallet: faucet,
      toAddress: treasury.address,
      resolvedRecipientAddress: treasury.address,
      amount: 12.5,
      fee: 0.0012,
      memo: 'Liquidity replenishment',
    });
    faucet.nonce += 1;

    const pending2 = signPureQuantumTransaction({
      senderWallet: treasury,
      toAddress: stealthVault.address,
      resolvedRecipientAddress: stealthVault.address,
      amount: 64,
      fee: 0.002,
      memo: 'Cold reserve sweep',
    });
    treasury.nonce += 1;

    return {
      wallets: [treasury, validatorPool, stealthVault, faucet],
      mempool: [pending1, pending2],
      blocks: [genesisBlock, block1],
      nodes,
      lastBatchProof: block1Proof,
    };
  }

  private loadOrInitialize(): PersistedState {
    try {
      if (fs.existsSync(CHAIN_FILE)) {
        const raw = fs.readFileSync(CHAIN_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && Array.isArray(parsed.wallets) && Array.isArray(parsed.blocks)) {
          return parsed;
        }
      }
    } catch {
      // Fallback cleanly to fresh genesis state
    }
    const fresh = this.createGenesisState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(stateToSave: PersistedState = this.state): void {
    try {
      fs.writeFileSync(CHAIN_FILE, JSON.stringify(stateToSave, null, 2), 'utf-8');
    } catch {
      // Ignore write errors in read-only environments
    }
  }

  private toPublicWallet(wallet: QselfWallet): PublicWalletSummary {
    return {
      id: wallet.id,
      label: wallet.label,
      address: wallet.address,
      addressType: wallet.addressType,
      quantumPublicSeed: wallet.quantumPublicSeed,
      latticeMatrixPublicKey: wallet.latticeMatrixPublicKey,
      latticeCommitment: wallet.latticeCommitment,
      viewPublicKey: wallet.viewPublicKey,
      spendPublicKey: wallet.spendPublicKey,
      stealthSubAddresses: wallet.stealthSubAddresses,
      securityPolicy: wallet.securityPolicy,
      balance: wallet.balance,
      nonce: wallet.nonce,
      createdAt: wallet.createdAt,
    };
  }

  private computeStateRoot(): string {
    return sha3_512(
      this.state.wallets.map((w) => `${w.address}:${w.balance.toFixed(8)}:${w.nonce}`).join('|')
    );
  }

  private resolveRecipient(addressInput: string): {
    wallet: QselfWallet | undefined;
    stealthRecord?: StealthAddressRecord;
  } {
    const clean = addressInput.trim().toLowerCase();
    for (const w of this.state.wallets) {
      if (w.address.toLowerCase() === clean) {
        return { wallet: w };
      }
      const stealth = w.stealthSubAddresses.find((s) => s.stealthAddress.toLowerCase() === clean);
      if (stealth) {
        return { wallet: w, stealthRecord: stealth };
      }
    }
    return { wallet: undefined };
  }

  public getSnapshot(): ChainSnapshot {
    const latestBlock = this.state.blocks[this.state.blocks.length - 1];
    const latestHeight = latestBlock?.height ?? 0;
    const halvings = Math.floor(latestHeight / HALVING_INTERVAL);
    const currentBlockReward = INITIAL_BLOCK_REWARD / Math.pow(2, halvings);
    const circulatingSupply = Number(
      this.state.wallets.reduce((sum, w) => sum + w.balance, 0).toFixed(4)
    );
    const confirmedTxs = this.state.blocks.reduce((sum, b) => sum + b.transactions.length, 0);
    const activeNodes = this.state.nodes.filter((n) => n.active).length;

    const ratios = this.state.blocks
      .filter((b) => b.batchProof.txCount > 0)
      .map((b) => b.batchProof.compressionRatio);
    const avgCompression =
      ratios.length > 0
        ? Number((ratios.reduce((a, b) => a + b, 0) / ratios.length).toFixed(2))
        : 1;

    const metrics: ProtocolMetrics = {
      chainHeight: latestHeight,
      circulatingSupply,
      maxSupply: MAX_SUPPLY,
      currentBlockReward,
      mempoolCount: this.state.mempool.length,
      totalTransactionsVerified: confirmedTxs,
      activeNodesCount: activeNodes,
      totalNodesCount: this.state.nodes.length,
      averageProofCompression: avgCompression,
      targetBlockTimeSec: 12,
      securityBitsPostQuantum: 256,
      currentDifficultyBits: latestBlock?.difficultyBits ?? DEFAULT_DIFFICULTY_BITS,
    };

    return {
      metrics,
      wallets: this.state.wallets.map((w) => this.toPublicWallet(w)),
      mempool: [...this.state.mempool].reverse(),
      blocks: [...this.state.blocks].reverse(),
      nodes: this.state.nodes,
      lastBatchProof: this.state.lastBatchProof,
    };
  }

  public createWallet(params: {
    label: string;
    addressType: AddressType;
    fundFromFaucet: boolean;
  }): { wallet: PublicWalletSummary; faucetTx?: QselfTransaction } {
    const label = params.label.trim() || `Qself Vault ${this.state.wallets.length + 1}`;
    const wallet = createQselfWallet(label, params.addressType, 0);
    this.state.wallets.push(wallet);

    let faucetTx: QselfTransaction | undefined;
    if (params.fundFromFaucet) {
      const faucet =
        this.state.wallets.find((w) => w.label === 'Protocol Faucet') ?? this.state.wallets[0];
      if (faucet && faucet.id !== wallet.id && faucet.balance >= 100.01) {
        const fee = 0.001;
        const amount = 100;
        faucet.nonce += 1;
        faucetTx = signPureQuantumTransaction({
          senderWallet: faucet,
          toAddress: wallet.address,
          resolvedRecipientAddress: wallet.address,
          amount,
          fee,
          memo: 'Faucet starter liquidity',
          nonceOverride: faucet.nonce,
        });
        this.state.mempool.push(faucetTx);
      }
    }

    this.saveState();
    return { wallet: this.toPublicWallet(wallet), faucetTx };
  }

  public createStealthAddress(walletId: string, label?: string): StealthAddressRecord {
    const wallet = this.state.wallets.find((w) => w.id === walletId);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    const record = deriveStealthSubAddress(wallet, label?.trim() || 'Stealth Receive Channel');
    wallet.stealthSubAddresses.unshift(record);
    this.saveState();
    return record;
  }

  public updateWalletPolicy(
    walletId: string,
    patch: Partial<WalletSecurityPolicy>
  ): PublicWalletSummary {
    const wallet = this.state.wallets.find((w) => w.id === walletId);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    wallet.securityPolicy = {
      ...wallet.securityPolicy,
      ...patch,
    };
    this.saveState();
    return this.toPublicWallet(wallet);
  }

  public sendTransaction(params: {
    fromWalletId: string;
    toAddress: string;
    amount: number;
    fee?: number;
    memo?: string;
  }): QselfTransaction {
    const sender = this.state.wallets.find((w) => w.id === params.fromWalletId);
    if (!sender) {
      throw new Error('Sender wallet not found');
    }
    const addressCheck = validateQselfAddress(params.toAddress);
    if (!addressCheck.valid) {
      throw new Error(addressCheck.reason || 'Invalid recipient Qself address');
    }

    const amount = Number(params.amount);
    const fee = Number(params.fee ?? 0.0015);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Amount must be greater than zero');
    }
    if (!Number.isFinite(fee) || fee < 0.0001) {
      throw new Error('Fee must be at least 0.0001 QSLF');
    }

    const pendingOutflow = this.state.mempool
      .filter((t) => t.fromAddress === sender.address)
      .reduce((acc, t) => acc + t.amount + t.fee, 0);

    if (sender.balance - pendingOutflow < amount + fee) {
      throw new Error(
        `Insufficient available balance (available: ${(sender.balance - pendingOutflow).toFixed(4)} QSLF)`
      );
    }

    const resolved = this.resolveRecipient(params.toAddress);
    const resolvedAddress = resolved.wallet ? resolved.wallet.address : params.toAddress.trim();
    if (resolvedAddress === sender.address) {
      throw new Error('Sender and recipient master address cannot be identical');
    }

    sender.nonce += 1;
    const tx = signPureQuantumTransaction({
      senderWallet: sender,
      toAddress: params.toAddress.trim(),
      resolvedRecipientAddress: resolvedAddress,
      stealthEphemeralTag: resolved.stealthRecord?.ephemeralPublicKey,
      amount,
      fee,
      memo: (params.memo ?? '').trim().slice(0, 120) || 'Pure-quantum P2PQ transfer',
      nonceOverride: sender.nonce,
    });

    if (resolved.stealthRecord) {
      resolved.stealthRecord.used = true;
    }

    this.state.mempool.push(tx);
    this.saveState();
    return tx;
  }

  public generateBulkTransactions(count: number): QselfTransaction[] {
    const clamped = Math.min(250, Math.max(1, Math.floor(count)));
    const fundedWallets = this.state.wallets.filter((w) => w.balance > 20);
    if (fundedWallets.length < 2) {
      throw new Error('Need at least 2 funded wallets to synthesize multi-party batch transactions');
    }

    const created: QselfTransaction[] = [];
    for (let i = 0; i < clamped; i++) {
      const sender = fundedWallets[i % fundedWallets.length];
      const recipient =
        fundedWallets[(i + 1 + (i % (fundedWallets.length - 1))) % fundedWallets.length];

      let targetAddress = recipient.address;
      let stealthTag: string | undefined;
      if (i % 3 === 0 && recipient.stealthSubAddresses.length > 0) {
        const sub = recipient.stealthSubAddresses[0];
        targetAddress = sub.stealthAddress;
        stealthTag = sub.ephemeralPublicKey;
      }

      const amount = Number((0.05 + ((i % 9) + 1) * 0.03).toFixed(4));
      const fee = 0.0005;
      sender.nonce += 1;

      const tx = signPureQuantumTransaction({
        senderWallet: sender,
        toAddress: targetAddress,
        resolvedRecipientAddress: recipient.address,
        stealthEphemeralTag: stealthTag,
        amount,
        fee,
        memo: `Batch settlement #${i + 1}`,
        nonceOverride: sender.nonce,
      });

      this.state.mempool.push(tx);
      created.push(tx);
    }

    this.saveState();
    return created;
  }

  public verifyMempoolBatch(options?: { tamperTxIndex?: number }): BatchAggregateProof {
    const txs = this.state.mempool.map((tx) => ({ ...tx }));
    if (
      options?.tamperTxIndex !== undefined &&
      options.tamperTxIndex >= 0 &&
      options.tamperTxIndex < txs.length
    ) {
      const target = txs[options.tamperTxIndex];
      txs[options.tamperTxIndex] = {
        ...target,
        amount: Number((target.amount + 5000).toFixed(8)),
      };
    }

    const proof = aggregateAndVerifyBatch(txs, this.state.nodes, this.computeStateRoot());
    if (options?.tamperTxIndex === undefined) {
      this.state.lastBatchProof = proof;
      this.saveState();
    }
    return proof;
  }

  public mineBlock(minerWalletId?: string, difficultyBits?: number): QselfBlock {
    const miner =
      this.state.wallets.find((w) => w.id === minerWalletId) ??
      this.state.wallets.find((w) => w.label === 'Validator Reserve') ??
      this.state.wallets[0];

    const previousBlock = this.state.blocks[this.state.blocks.length - 1];
    const nextHeight = previousBlock.height + 1;
    const txsToConfirm = [...this.state.mempool];
    const safeDifficulty = Math.min(20, Math.max(8, Number(difficultyBits || DEFAULT_DIFFICULTY_BITS)));

    // Step 1: Verify entire mempool in ONE single STARK aggregate proof
    const preCheck = aggregateAndVerifyBatch(txsToConfirm, this.state.nodes, this.computeStateRoot());
    if (!preCheck.verified) {
      throw new Error(preCheck.failedReason || 'Batch verification failed; block rejected');
    }

    // Step 2: Apply state transitions & collect fees
    let totalFees = 0;
    for (const tx of txsToConfirm) {
      const sender = this.state.wallets.find((w) => w.address === tx.fromAddress);
      const recipient = this.state.wallets.find((w) => w.address === tx.resolvedRecipientAddress);
      if (sender && sender.balance >= tx.amount + tx.fee) {
        sender.balance = Number((sender.balance - tx.amount - tx.fee).toFixed(8));
        if (recipient) {
          recipient.balance = Number((recipient.balance + tx.amount).toFixed(8));
        }
        totalFees = Number((totalFees + tx.fee).toFixed(8));
      }
      tx.status = 'confirmed';
      tx.blockHeight = nextHeight;
    }

    // Step 3: Compute halving block reward and credit miner
    const halvings = Math.floor(nextHeight / HALVING_INTERVAL);
    const blockReward = INITIAL_BLOCK_REWARD / Math.pow(2, halvings);
    miner.balance = Number((miner.balance + blockReward + totalFees).toFixed(8));

    const postStateRoot = this.computeStateRoot();
    const finalBatchProof = aggregateAndVerifyBatch(txsToConfirm, this.state.nodes, postStateRoot);

    // Step 4: Execute real Quantum Proof-of-Work (SHA3-256 nonce search)
    const pow = mineQuantumProofOfWork({
      previousHash: previousBlock.hash,
      foldedQuantumStarkRoot: finalBatchProof.foldedQuantumStarkRoot,
      height: nextHeight,
      minerAddress: miner.address,
      difficultyBits: safeDifficulty,
    });

    const newBlock: QselfBlock = {
      height: nextHeight,
      hash: pow.hash,
      previousHash: previousBlock.hash,
      timestamp: Date.now(),
      minerAddress: miner.address,
      blockReward,
      totalFees,
      transactions: txsToConfirm,
      batchProof: finalBatchProof,
      difficultyBits: safeDifficulty,
      nonce: pow.nonce,
      hashAttempts: pow.hashAttempts,
      miningDurationMs: pow.miningDurationMs,
    };

    this.state.blocks.push(newBlock);
    this.state.mempool = [];
    this.state.lastBatchProof = finalBatchProof;

    for (const node of this.state.nodes) {
      if (node.active) {
        node.height = nextHeight;
        node.lastVerifiedRoot = finalBatchProof.foldedQuantumStarkRoot.slice(0, 16);
      }
    }

    this.saveState();
    return newBlock;
  }

  public toggleNode(nodeId: string): NetworkNode {
    const node = this.state.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error('Validator node not found');
    const activeCount = this.state.nodes.filter((n) => n.active).length;
    if (node.active && activeCount <= 1) {
      throw new Error('At least 1 active validator node is required for consensus');
    }
    node.active = !node.active;
    if (node.active) {
      const latest = this.state.blocks[this.state.blocks.length - 1];
      node.height = latest.height;
      node.lastVerifiedRoot = latest.batchProof.foldedQuantumStarkRoot.slice(0, 16);
    }
    this.saveState();
    return node;
  }

  public addNode(name: string, region: string): NetworkNode {
    const latest = this.state.blocks[this.state.blocks.length - 1];
    const node: NetworkNode = {
      id: `node-${Date.now()}`,
      name: name.trim() || `Custom-PQ-0${this.state.nodes.length + 1}`,
      region: region.trim() || 'Distributed Mesh',
      active: true,
      height: latest.height,
      lastVerifiedRoot: latest.batchProof.foldedQuantumStarkRoot.slice(0, 16),
      latencyMs: Math.floor(12 + Math.random() * 28),
      stakeWeight: 10,
    };
    this.state.nodes.push(node);
    this.saveState();
    return node;
  }

  public resetChain(): ChainSnapshot {
    this.state = this.createGenesisState();
    this.saveState();
    return this.getSnapshot();
  }
}

export const chainEngine = new QselfChainEngine();
