import type {
  AddressType,
  BatchAggregateProof,
  ChainSnapshot,
  NetworkNode,
  PublicWalletSummary,
  QselfBlock,
  QselfTransaction,
  StealthAddressRecord,
  WalletSecurityPolicy,
} from '../../shared/qself';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const qselfApi = {
  getChain: () => request<ChainSnapshot>('/api/chain'),

  createWallet: (payload: {
    label: string;
    addressType: AddressType;
    fundFromFaucet: boolean;
  }) =>
    request<{ wallet: PublicWalletSummary; faucetTx?: QselfTransaction; snapshot: ChainSnapshot }>(
      '/api/wallets',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  createStealthAddress: (walletId: string, label: string) =>
    request<{ stealthAddress: StealthAddressRecord; snapshot: ChainSnapshot }>(
      `/api/wallets/${walletId}/stealth`,
      { method: 'POST', body: JSON.stringify({ label }) }
    ),

  updateWalletPolicy: (walletId: string, patch: Partial<WalletSecurityPolicy>) =>
    request<{ wallet: PublicWalletSummary; snapshot: ChainSnapshot }>(
      `/api/wallets/${walletId}/policy`,
      { method: 'POST', body: JSON.stringify(patch) }
    ),

  validateAddress: (address: string) =>
    request<{ valid: boolean; hrp?: string; reason?: string }>('/api/address/validate', {
      method: 'POST',
      body: JSON.stringify({ address }),
    }),

  sendTransaction: (payload: {
    fromWalletId: string;
    toAddress: string;
    amount: number;
    fee: number;
    memo: string;
  }) =>
    request<{ transaction: QselfTransaction; snapshot: ChainSnapshot }>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateBulkTransactions: (count: number) =>
    request<{ createdCount: number; snapshot: ChainSnapshot }>('/api/transactions/bulk', {
      method: 'POST',
      body: JSON.stringify({ count }),
    }),

  verifyMempoolBatch: (tamperTxIndex?: number) =>
    request<{ proof: BatchAggregateProof; snapshot: ChainSnapshot }>('/api/batch/verify', {
      method: 'POST',
      body: JSON.stringify({ tamperTxIndex }),
    }),

  mineBlock: (minerWalletId?: string, difficultyBits?: number) =>
    request<{ block: QselfBlock; snapshot: ChainSnapshot }>('/api/blocks/mine', {
      method: 'POST',
      body: JSON.stringify({ minerWalletId, difficultyBits }),
    }),

  toggleNode: (nodeId: string) =>
    request<{ node: NetworkNode; snapshot: ChainSnapshot }>('/api/nodes/toggle', {
      method: 'POST',
      body: JSON.stringify({ nodeId }),
    }),

  addNode: (name: string, region: string) =>
    request<{ node: NetworkNode; snapshot: ChainSnapshot }>('/api/nodes', {
      method: 'POST',
      body: JSON.stringify({ name, region }),
    }),

  resetChain: () =>
    request<{ snapshot: ChainSnapshot }>('/api/chain/reset', {
      method: 'POST',
    }),
};
