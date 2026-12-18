import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { chainEngine } from './server/chain.ts';
import { validateQselfAddress } from './server/crypto.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, protocol: 'Qself', timestamp: Date.now() });
  });

  app.get('/api/chain', (_req, res) => {
    res.json(chainEngine.getSnapshot());
  });

  app.post('/api/wallets', (req, res) => {
    try {
      const { label, addressType, fundFromFaucet } = req.body ?? {};
      const result = chainEngine.createWallet({
        label: String(label ?? ''),
        addressType:
          addressType === 'stealth-vault' || addressType === 'threshold-multisig'
            ? addressType
            : 'pure-quantum',
        fundFromFaucet: Boolean(fundFromFaucet),
      });
      res.status(201).json({ ...result, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create wallet' });
    }
  });

  app.post('/api/wallets/:id/stealth', (req, res) => {
    try {
      const record = chainEngine.createStealthAddress(req.params.id, req.body?.label);
      res.status(201).json({ stealthAddress: record, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to derive stealth address' });
    }
  });

  app.post('/api/wallets/:id/policy', (req, res) => {
    try {
      const updated = chainEngine.updateWalletPolicy(req.params.id, req.body ?? {});
      res.json({ wallet: updated, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update wallet policy' });
    }
  });

  app.post('/api/address/validate', (req, res) => {
    const result = validateQselfAddress(String(req.body?.address ?? ''));
    res.json(result);
  });

  app.post('/api/transactions', (req, res) => {
    try {
      const { fromWalletId, toAddress, amount, fee, memo } = req.body ?? {};
      const tx = chainEngine.sendTransaction({
        fromWalletId: String(fromWalletId ?? ''),
        toAddress: String(toAddress ?? ''),
        amount: Number(amount),
        fee: fee !== undefined ? Number(fee) : undefined,
        memo: memo !== undefined ? String(memo) : undefined,
      });
      res.status(201).json({ transaction: tx, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Transaction rejected' });
    }
  });

  app.post('/api/transactions/bulk', (req, res) => {
    try {
      const count = Number(req.body?.count ?? 25);
      const created = chainEngine.generateBulkTransactions(count);
      res.status(201).json({ createdCount: created.length, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to generate batch' });
    }
  });

  app.post('/api/batch/verify', (req, res) => {
    try {
      const tamperTxIndex =
        req.body?.tamperTxIndex !== undefined && req.body?.tamperTxIndex !== null
          ? Number(req.body.tamperTxIndex)
          : undefined;
      const proof = chainEngine.verifyMempoolBatch({ tamperTxIndex });
      res.json({ proof, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Batch verification failed' });
    }
  });

  app.post('/api/blocks/mine', (req, res) => {
    try {
      const block = chainEngine.mineBlock(req.body?.minerWalletId, req.body?.difficultyBits);
      res.status(201).json({ block, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Block mining failed' });
    }
  });

  app.post('/api/nodes/toggle', (req, res) => {
    try {
      const node = chainEngine.toggleNode(String(req.body?.nodeId ?? ''));
      res.json({ node, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to toggle node' });
    }
  });

  app.post('/api/nodes', (req, res) => {
    try {
      const node = chainEngine.addNode(String(req.body?.name ?? ''), String(req.body?.region ?? ''));
      res.status(201).json({ node, snapshot: chainEngine.getSnapshot() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to register node' });
    }
  });

  app.post('/api/chain/reset', (_req, res) => {
    const snapshot = chainEngine.resetChain();
    res.json({ snapshot });
  });

  const distPath = path.resolve(process.cwd(), 'dist');
  if (isProd && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Qself Pure-Quantum Node listening on http://0.0.0.0:${port}`);
  });
}

startServer();
