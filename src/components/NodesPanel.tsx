import React, { useState } from 'react';
import { Plus, Power, RotateCcw } from 'lucide-react';
import type { ChainSnapshot } from '../../shared/selfa';
import { selfaApi } from '../api/client';

interface NodesPanelProps {
  snapshot: ChainSnapshot;
  onSnapshotUpdate: (snapshot: ChainSnapshot) => void;
}

export const NodesPanel: React.FC<NodesPanelProps> = ({ snapshot, onSnapshotUpdate }) => {
  const [nodeName, setNodeName] = useState('');
  const [nodeRegion, setNodeRegion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleNode = async (nodeId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await selfaApi.toggleNode(nodeId);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle node');
    } finally {
      setBusy(false);
    }
  };

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await selfaApi.addNode(nodeName, nodeRegion);
      onSnapshotUpdate(res.snapshot);
      setNodeName('');
      setNodeRegion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register node');
    } finally {
      setBusy(false);
    }
  };

  const handleResetChain = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await selfaApi.resetChain();
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset chain');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Decentralized Validator Network Table */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Decentralized Validator Mesh
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Independent nodes syncing ledger height and verifying folded STARK roots
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetChain}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Genesis Ledger</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Validator Node</th>
                  <th className="py-2.5 px-4">Region</th>
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4 text-right">Height</th>
                  <th className="py-2.5 px-4 text-right">Latency</th>
                  <th className="py-2.5 px-5 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {snapshot.nodes.map((node) => (
                  <tr key={node.id} className="hover:bg-slate-50 h-12">
                    <td className="py-2 px-5">
                      <p className="font-semibold text-slate-900">{node.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        Root {node.lastVerifiedRoot || 'genesis'}
                      </p>
                    </td>
                    <td className="py-2 px-4 text-slate-600">{node.region}</td>
                    <td className="py-2 px-4">
                      <span
                        className={`font-semibold ${
                          node.active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {node.active ? 'Active' : 'Offline'}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-900">
                      #{node.height}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600">
                      {node.latencyMs} ms
                    </td>
                    <td className="py-2 px-5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleNode(node.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <Power className="w-3 h-3" />
                        <span>{node.active ? 'Pause' : 'Resume'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Decentralized Validator Node */}
        <form
          onSubmit={handleAddNode}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900">Join Validator Network</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Spin up an additional independent node in the consensus quorum
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="node-name">
              Node Identifier
            </label>
            <input
              id="node-name"
              type="text"
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              placeholder="e.g. Frankfurt-PQ-06"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="node-region">
              Jurisdiction / Region
            </label>
            <input
              id="node-region"
              type="text"
              value={nodeRegion}
              onChange={(e) => setNodeRegion(e.target.value)}
              placeholder="e.g. Europe West"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Validator Node</span>
          </button>
        </form>
      </div>

      {/* Protocol Comparison Matrix: SelfA vs Bitcoin */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            SelfA Protocol Upgrade Matrix vs Legacy Bitcoin
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Protocol Dimension</th>
                <th className="py-3 px-6">Legacy Bitcoin</th>
                <th className="py-3 px-6">SelfA Protocol (SLFA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Signature Cryptography</td>
                <td className="py-3.5 px-6 text-slate-600">
                  ECDSA secp256k1 / Schnorr (vulnerable to Shor&apos;s quantum algorithm)
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  Dual-Layer Hybrid: Ed25519 Classical + WOTS+ SHA3-512 &amp; Lattice Commitment
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Batch Verification</td>
                <td className="py-3.5 px-6 text-slate-600">
                  Linear O(N) verification of every individual transaction signature
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  Single-Pass Recursive Merkle-STARK Aggregate Root O(log N) for unlimited N txs
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Address Architecture</td>
                <td className="py-3.5 px-6 text-slate-600">
                  Static transparent addresses (bc1q...) linkable across history
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  Bech32m Dual-Key (slfa1q / slfa1m) + One-Time Unlinkable Stealth Channels (slfa1s)
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Monetary Policy</td>
                <td className="py-3.5 px-6 text-slate-600">21,000,000 hard cap, 10m blocks</td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  21,000,000 SLFA hard cap, 210k halving schedule, 12s finality
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
