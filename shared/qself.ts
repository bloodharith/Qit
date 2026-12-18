export type AddressType = 'pure-quantum' | 'stealth-vault' | 'threshold-multisig';

export interface StealthAddressRecord {
  stealthAddress: string;
  ephemeralPublicKey: string;
  derivationIndex: number;
  createdAt: number;
  used: boolean;
  label: string;
}

export interface WalletSecurityPolicy {
  quantumGuardLock: boolean;
  autoRotateStealth: boolean;
  minConfirmations: number;
  keyRotationEpoch: number;
}

export interface QselfWallet {
  id: string;
  label: string;
  address: string;
  addressType: AddressType;
  quantumPublicSeed: string;
  quantumSecretSeed: string;
  latticeMatrixPublicKey: string;
  latticeCommitment: string;
  viewPublicKey: string;
  spendPublicKey: string;
  stealthSubAddresses: StealthAddressRecord[];
  securityPolicy: WalletSecurityPolicy;
  balance: number;
  nonce: number;
  createdAt: number;
}

export interface PublicWalletSummary {
  id: string;
  label: string;
  address: string;
  addressType: AddressType;
  quantumPublicSeed: string;
  latticeMatrixPublicKey: string;
  latticeCommitment: string;
  viewPublicKey: string;
  spendPublicKey: string;
  stealthSubAddresses: StealthAddressRecord[];
  securityPolicy: WalletSecurityPolicy;
  balance: number;
  nonce: number;
  createdAt: number;
}

export interface PureQuantumProof {
  algorithm: 'WOTS+-SHA3-512 / Module-LWE-Commit';
  wotsPublicChunks: string[];
  wotsSignatureSegments: string[];
  latticeChallengeResponse: string;
  latticePublicKey: string;
  commitmentRoot: string;
}

export interface QselfTransaction {
  txId: string;
  nonce: number;
  timestamp: number;
  fromAddress: string;
  toAddress: string;
  resolvedRecipientAddress: string;
  stealthEphemeralTag?: string;
  amount: number;
  fee: number;
  memo: string;
  payloadDigest: string;
  quantumProof: PureQuantumProof;
  status: 'mempool' | 'confirmed' | 'rejected';
  blockHeight?: number;
}

export interface NodeConsensusVote {
  nodeId: string;
  nodeName: string;
  region: string;
  approved: boolean;
  latencyMs: number;
  rootMatch: string;
}

export interface BatchAggregateProof {
  batchId: string;
  txCount: number;
  txIds: string[];
  merkleRoot: string;
  foldedQuantumStarkRoot: string;
  foldingDepth: number;
  stateTransitionRoot: string;
  individualBytesTotal: number;
  singleProofBytes: number;
  compressionRatio: number;
  verificationTimeMs: number;
  verified: boolean;
  failedReason?: string;
  nodeConsensusVotes: NodeConsensusVote[];
  verifiedAt: number;
}

export interface QselfBlock {
  height: number;
  hash: string;
  previousHash: string;
  timestamp: number;
  minerAddress: string;
  blockReward: number;
  totalFees: number;
  transactions: QselfTransaction[];
  batchProof: BatchAggregateProof;
  difficultyBits: number;
  nonce: number;
  hashAttempts: number;
  miningDurationMs: number;
}

export interface NetworkNode {
  id: string;
  name: string;
  region: string;
  active: boolean;
  height: number;
  lastVerifiedRoot: string;
  latencyMs: number;
  stakeWeight: number;
}

export interface ProtocolMetrics {
  chainHeight: number;
  circulatingSupply: number;
  maxSupply: number;
  currentBlockReward: number;
  mempoolCount: number;
  totalTransactionsVerified: number;
  activeNodesCount: number;
  totalNodesCount: number;
  averageProofCompression: number;
  targetBlockTimeSec: number;
  securityBitsPostQuantum: number;
  currentDifficultyBits: number;
}

export interface ChainSnapshot {
  metrics: ProtocolMetrics;
  wallets: PublicWalletSummary[];
  mempool: QselfTransaction[];
  blocks: QselfBlock[];
  nodes: NetworkNode[];
  lastBatchProof: BatchAggregateProof | null;
}
