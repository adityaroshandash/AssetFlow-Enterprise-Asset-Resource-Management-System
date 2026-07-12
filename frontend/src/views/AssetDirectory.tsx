import React, { useCallback, useEffect, useState } from 'react';

import { UserRole } from '../types/organization';
import { AssetStatus, type Asset } from '../types/asset';

const API_BASE = 'http://localhost:5000/api/assets';

const currentUserRole: UserRole = UserRole.AssetManager;
const currentUserId = 'current-user-id';

type FilterOption = AssetStatus | 'All';

const statusBadgeClass = (status: AssetStatus): string => {
  switch (status) {
    case AssetStatus.Available:
      return 'asset-badge asset-badge--available';
    case AssetStatus.Allocated:
      return 'asset-badge asset-badge--allocated';
    case AssetStatus.UnderMaintenance:
      return 'asset-badge asset-badge--maintenance';
    default:
      return 'asset-badge';
  }
};

export default function AssetDirectory(): JSX.Element {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [filter, setFilter] = useState<FilterOption>('All');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [actionMessage, setActionMessage] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');

  const [allocationTarget, setAllocationTarget] = useState<string>('');
  const [newAssetName, setNewAssetName] = useState<string>('');
  const [newAssetCategoryId, setNewAssetCategoryId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);

  const canManageAssets = currentUserRole === UserRole.AssetManager;
  const canRequestTransfer = currentUserRole === UserRole.Employee || currentUserRole === UserRole.DepartmentHead;

  const loadAssets = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const url = filter === 'All' ? API_BASE : `${API_BASE}?status=${encodeURIComponent(filter)}`;
      const response = await fetch(url, {
        headers: {
          'x-user-id': currentUserId,
          'x-user-role': currentUserRole,
        },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Failed to load assets (${response.status}).`);
      }

      const data = await response.json();
      setAssets(data.assets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error loading assets.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  function resetActionState(): void {
    setActionMessage('');
    setActionError('');
  }

  async function handleCreateAsset(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    resetActionState();

    if (!newAssetName.trim() || !newAssetCategoryId) {
      setActionError('Name and category are required.');
      return;
    }

    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUserId,
          'x-user-role': currentUserRole,
        },
        body: JSON.stringify({ name: newAssetName.trim(), categoryId: newAssetCategoryId }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Create failed (${response.status}).`);
      }

      setActionMessage(`Registered asset ${data.asset.tag} successfully.`);
      setNewAssetName('');
      setNewAssetCategoryId('');
      setShowCreateForm(false);
      loadAssets();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unknown error creating asset.');
    }
  }

  async function handleAllocate(): Promise<void> {
    if (!selectedAsset || !allocationTarget.trim()) {
      setActionError('Select a user ID for allocation.');
      return;
    }

    resetActionState();
    try {
      const response = await fetch(`${API_BASE}/${selectedAsset.id}/allocate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUserId,
          'x-user-role': currentUserRole,
        },
        body: JSON.stringify({ userId: allocationTarget.trim() }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409 && data.currentHolder) {
          setSelectedAsset((current) => (current ? { ...current, blockedHolder: data.currentHolder } : current));
          setActionError(`Asset Blocked: Trigger Transfer Request from ${data.currentHolder.name}`);
          return;
        }
        throw new Error(data.error || `Allocation failed (${response.status}).`);
      }

      setActionMessage('Asset allocated successfully.');
      setAllocationTarget('');
      setSelectedAsset(null);
      loadAssets();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unknown error allocating asset.');
    }
  }

  async function handleRequestTransfer(): Promise<void> {
    if (!selectedAsset) {
      return;
    }

    resetActionState();
    try {
      const response = await fetch(`${API_BASE}/${selectedAsset.id}/transfer-request`, {
        method: 'POST',
        headers: {
          'x-user-id': currentUserId,
          'x-user-role': currentUserRole,
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Transfer request failed (${response.status}).`);
      }

      setActionMessage('Transfer request created.');
      setSelectedAsset(null);
      loadAssets();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unknown error requesting transfer.');
    }
  }

  const filteredAssets = assets;

  return (
    <main className="admin-page">
      <div className="admin-panel">
        <header className="admin-hero">
          <div className="admin-hero-row">
            <div>
              <p className="eyebrow">Asset operations</p>
              <h1>Asset Directory</h1>
              <p>Browse, allocate, and request transfers for organizational assets.</p>
            </div>
            {canManageAssets ? (
              <div className="actions-row">
                <button type="button" onClick={() => setShowCreateForm((current) => !current)} className="primary-button">
                  {showCreateForm ? 'Close form' : 'Register New Asset'}
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {error ? <div className="status-banner" style={{ color: 'var(--error-text)', background: 'var(--error-bg)', borderColor: 'rgba(180,35,24,0.12)' }}>{error}</div> : null}

        {actionMessage ? <div className="status-banner">{actionMessage}</div> : null}
        {actionError ? <div className="status-banner" style={{ color: 'var(--error-text)', background: 'var(--error-bg)', borderColor: 'rgba(180,35,24,0.12)' }}>{actionError}</div> : null}

        <div className="section-stack" style={{ marginTop: 18 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title">Inventory</h2>
              <p className="section-copy">Filter by status and select an asset to act on it.</p>
            </div>
            <div className="actions-row">
              {(Object.values(AssetStatus) as AssetStatus[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={(): void => setFilter(status)}
                  className={filter === status ? 'primary-button' : 'table-action'}
                >
                  {status}
                </button>
              ))}
              <button
                type="button"
                onClick={(): void => setFilter('All')}
                className={filter === 'All' ? 'primary-button' : 'table-action'}
              >
                All
              </button>
            </div>
          </div>

          {showCreateForm && canManageAssets ? (
            <section className="form-card">
              <div className="section-header">
                <div>
                  <h3 className="section-title" style={{ fontSize: '1.25rem' }}>
                    Register new asset
                  </h3>
                  <p className="section-copy">Add a new asset to inventory with an auto-generated tag.</p>
                </div>
              </div>
              <form className="form-grid" onSubmit={handleCreateAsset}>
                <label className="field">
                  <span className="field-label">Asset name</span>
                  <input
                    type="text"
                    value={newAssetName}
                    onChange={(event): void => setNewAssetName(event.target.value)}
                    className="field-input"
                    placeholder="MacBook Pro 16"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Category ID</span>
                  <input
                    type="text"
                    value={newAssetCategoryId}
                    onChange={(event): void => setNewAssetCategoryId(event.target.value)}
                    className="field-input"
                    placeholder="cat-laptop"
                  />
                </label>
                <div className="actions-row" style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="primary-button">
                    Register asset
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          <section className="table-card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tag</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Purchase Date</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="empty-card">Loading assets...</td>
                    </tr>
                  ) : filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="empty-card">No assets found.</td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => (
                      <tr
                        key={asset.id}
                        style={{ cursor: 'pointer' }}
                        onClick={(): void => setSelectedAsset(asset)}
                      >
                        <td className="cell-strong">{asset.tag}</td>
                        <td>{asset.name}</td>
                        <td>{asset.categoryName ?? asset.categoryId}</td>
                        <td>
                          <span className={statusBadgeClass(asset.status)}>
                            {asset.status}
                          </span>
                        </td>
                        <td>{asset.purchaseDate ?? '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {selectedAsset ? (
            <section className="form-card">
              <div className="section-header">
                <div>
                  <h3 className="section-title" style={{ fontSize: '1.25rem' }}>
                    {selectedAsset.tag} - {selectedAsset.name}
                  </h3>
                  <p className="section-copy">Actions for the selected asset.</p>
                </div>
                <button type="button" onClick={() => setSelectedAsset(null)} className="table-action">
                  Close
                </button>
              </div>

              <div className="section-stack">
                <div>
                  <span className="field-label">Status</span>
                  <div style={{ marginTop: 8 }}>
                    <span className={statusBadgeClass(selectedAsset.status)}>
                      {selectedAsset.status}
                    </span>
                  </div>
                </div>

                {selectedAsset.status === AssetStatus.Available && canManageAssets ? (
                  <form className="form-grid" onSubmit={(e) => { e.preventDefault(); handleAllocate(); }}>
                    <label className="field">
                      <span className="field-label">Allocate to user ID</span>
                      <input
                        type="text"
                        value={allocationTarget}
                        onChange={(event): void => setAllocationTarget(event.target.value)}
                        className="field-input"
                        placeholder="emp-001"
                      />
                      <span className="field-help">Enter the employee ID to receive this asset.</span>
                    </label>
                    <div className="actions-row" style={{ gridColumn: '1 / -1' }}>
                      <button type="submit" className="primary-button">
                        Allocate asset
                      </button>
                    </div>
                  </form>
                ) : null}

                {selectedAsset.status !== AssetStatus.Available && canRequestTransfer ? (
                  <div className="actions-row">
                    <button type="button" onClick={handleRequestTransfer} className="secondary-button">
                      Asset Blocked: Trigger Transfer Request from {selectedAsset.blockedHolder?.name ?? 'Current Holder'}
                    </button>
                  </div>
                ) : null}

                {selectedAsset.status !== AssetStatus.Available && !canRequestTransfer ? (
                  <p className="field-help">You do not have permission to request transfers for this asset.</p>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
