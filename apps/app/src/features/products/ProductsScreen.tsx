'use client'

import { AlertTriangle, ClipboardCheck, DatabaseZap, Package, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusChip,
  TabPanel,
  Table,
  Tabs,
  formatDateTime,
  formatKes,
  formatQuantity,
  useToast,
} from '@rasko/ui'

import { ScopeBadge } from '../../screens/common.js'
import { useAuth, useIdentity } from '../../auth/AuthProvider.js'
import type { ScreenProps } from '../../screens/common.js'
import { CategoriesPanel } from './CategoriesPanel.js'
import { ProductForm } from './ProductForm.js'
import type { ProductFormValues } from './ProductForm.js'
import { PriceSheet } from './PriceSheet.js'
import type { PriceChange } from './PriceSheet.js'
import { StockCountSheet } from './StockCountSheet.js'
import { StockMovementForm } from './StockMovementForm.js'
import {
  MOVEMENT_TYPE_LABEL,
  PRODUCT_UNIT_LABEL,
  STEM_FORMS,
  STEM_FORM_LABEL,
  lengthLabel,
} from './types.js'
import type { MovementType, ProductStock, StemForm, StockMovement, WastageRow } from './types.js'
import { useCategories, useProductList, useProductsRepository } from './useProducts.js'

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  )
}

type View = 'catalogue' | 'low_stock' | 'movements' | 'wastage' | 'valuation' | 'categories'

const TABS: ReadonlyArray<{ id: View; label: string }> = [
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'low_stock', label: 'Low stock' },
  { id: 'movements', label: 'Movements' },
  { id: 'wastage', label: 'Wastage' },
  { id: 'valuation', label: 'Valuation' },
  { id: 'categories', label: 'Varieties' },
]

/** A new grade has no price until the owner sets one; 0.00 would read as free. */
function priceLabel(product: ProductStock): string {
  return product.selling_price_cents === 0 ? 'Not set' : formatKes(product.selling_price_cents)
}

/** FR-6.7: negative first, then low, then fine. */
function stockChip(product: ProductStock) {
  if (product.isNegative) return <StatusChip tone="danger">Negative</StatusChip>
  if (product.isLowStock) return <StatusChip tone="warning">Low stock</StatusChip>
  if (product.currentStock === 0) return <StatusChip tone="neutral">None yet</StatusChip>
  return <StatusChip tone="success">In stock</StatusChip>
}

export function ProductsScreen({ role, scope }: ScreenProps) {
  const repo = useProductsRepository()
  const { categories, grades, reload: reloadCategories } = useCategories()
  const { showToast } = useToast()
  const { gateway } = useAuth()
  const identity = useIdentity()

  const [view, setView] = useState<View>('catalogue')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('all')
  const [stemForm, setStemForm] = useState<StemForm | 'all'>('all')
  const [lengthCm, setLengthCm] = useState<number | 'all'>('all')

  const { products, isLoading, error, reload } = useProductList({
    search,
    categoryId,
    stemForm,
    lengthCm,
    view: view === 'low_stock' ? 'low_stock' : 'catalogue',
  })

  const [movements, setMovements] = useState<StockMovement[]>([])
  const [wastage, setWastage] = useState<WastageRow[]>([])
  const [valuationTotal, setValuationTotal] = useState(0)
  const [editing, setEditing] = useState<ProductStock | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [movingStock, setMovingStock] = useState<ProductStock | null>(null)
  const [pricing, setPricing] = useState<ProductStock[] | null>(null)
  const [countSheet, setCountSheet] = useState<ProductStock[] | null>(null)
  const [deleting, setDeleting] = useState<ProductStock | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deletingMovement, setDeletingMovement] = useState<StockMovement | null>(null)
  const [isDeletingMovement, setIsDeletingMovement] = useState(false)
  const [isClearMovementsOpen, setIsClearMovementsOpen] = useState(false)
  const [isClearingMovements, setIsClearingMovements] = useState(false)

  const canWrite = role === 'owner' || role === 'manager'
  const canDelete = identity.isSuperAdmin

  const loadReports = useCallback(async () => {
    if (!repo) return
    if (view === 'movements') setMovements(await repo.movementLedger({ limit: 200 }))
    if (view === 'wastage') {
      // Last 90 days: long enough to show a pattern in a perishable business.
      const to = new Date().toISOString()
      const from = new Date(Date.now() - 90 * 86_400_000).toISOString()
      setWastage(await repo.wastageReport(from, to))
    }
    if (view === 'valuation') setValuationTotal((await repo.valuation()).totalCents)
  }, [repo, view])

  useEffect(() => {
    void loadReports()
  }, [loadReports])

  if (!repo) {
    return (
      <div className="rsk-stack">
        <PageHeader title="Products" meta={<ScopeBadge scope={scope} />} />
        <Card>
          <EmptyState
            icon={<DatabaseZap size={20} aria-hidden="true" />}
            title="Local storage is not available here"
            description="Products and stock are held on the device. Run the installed application to see them."
          />
        </Card>
      </div>
    )
  }

  async function saveProduct(values: ProductFormValues) {
    try {
      if (editing) await repo!.updateProduct(editing.id, values)
      else await repo!.createProduct({ id: newId(), ...values })
      showToast({ tone: 'success', title: editing ? 'Product updated' : 'Product added' })
      await reload()
      await reloadCategories()
      return {}
    } catch (cause) {
      return { error: cause instanceof Error ? cause.message : 'Could not save the product.' }
    }
  }

  async function savePrices(changes: PriceChange[]) {
    try {
      await repo!.updatePrices(changes)
      showToast({
        tone: 'success',
        title: changes.length === 1 ? '1 price saved' : `${changes.length} prices saved`,
      })
      await reload()
      return {}
    } catch (cause) {
      return { error: cause instanceof Error ? cause.message : 'Could not save the prices.' }
    }
  }

  async function saveMovement(values: {
    type: MovementType
    quantity: number
    reason: string | null
  }) {
    if (!movingStock) return { error: 'No product selected.' }
    try {
      await repo!.recordMovement({ id: newId(), productId: movingStock.id, ...values })
      showToast({
        tone: 'success',
        title: 'Movement recorded',
        description: 'Stock is recalculated from the ledger.',
      })
      await reload()
      await loadReports()
      return {}
    } catch (cause) {
      return { error: cause instanceof Error ? cause.message : 'Could not record the movement.' }
    }
  }

  async function deleteProduct() {
    if (!deleting || !canDelete) return
    setIsDeleting(true)
    try {
      await repo!.softDeleteProduct(deleting.id)
      setDeleting(null)
      showToast({ tone: 'success', title: 'Product deleted' })
      await reload()
      await reloadCategories()
    } catch (cause) {
      showToast({
        tone: 'danger',
        title: 'Product was not deleted',
        description: cause instanceof Error ? cause.message : 'Could not delete the product.',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  async function deleteMovement() {
    if (!deletingMovement || !identity.isSuperAdmin) return
    setIsDeletingMovement(true)
    try {
      const result = await gateway.deleteStockMovement(deletingMovement.id)
      if (result.error) throw new Error(result.error)
      const reversalId = String(result.data?.['reversal_id'] ?? '')
      if (!reversalId) throw new Error('The server did not return a reversal movement.')
      await repo!.reverseMovement(deletingMovement.id, reversalId)
      setDeletingMovement(null)
      showToast({ tone: 'success', title: 'Movement reversed' })
      await reload()
      await loadReports()
    } catch (cause) {
      showToast({
        tone: 'danger',
        title: 'Movement was not deleted',
        description: cause instanceof Error ? cause.message : 'Could not delete the movement.',
      })
    } finally {
      setIsDeletingMovement(false)
    }
  }

  async function clearAllMovements() {
    if (!identity.isSuperAdmin) return
    setIsClearingMovements(true)
    try {
      const result = await gateway.deleteAllStockMovements()
      if (result.error) throw new Error(result.error)
      await repo!.clearAllMovements()
      setIsClearMovementsOpen(false)
      showToast({ tone: 'success', title: 'All movements deleted' })
      await reload()
      await loadReports()
    } catch (cause) {
      showToast({
        tone: 'danger',
        title: 'Movements were not deleted',
        description: cause instanceof Error ? cause.message : 'Could not clear movements.',
      })
    } finally {
      setIsClearingMovements(false)
    }
  }

  const soldLengths = [
    ...new Set(grades.flatMap((g) => (g.length_cm === null ? [] : [g.length_cm]))),
  ].sort((a, b) => b - a)
  const isFiltered =
    Boolean(search) || categoryId !== 'all' || stemForm !== 'all' || lengthCm !== 'all'

  const catalogueColumns = [
    {
      key: 'name',
      header: 'Product',
      render: (p: ProductStock) => (
        <span className="product-name">
          {p.name}
          <span className="product-name__sku">{p.sku}</span>
        </span>
      ),
    },
    { key: 'category', header: 'Variety', render: (p: ProductStock) => p.categoryName },
    {
      key: 'form',
      header: 'Form',
      render: (p: ProductStock) => (p.stem_form ? STEM_FORM_LABEL[p.stem_form] : 'Not set'),
    },
    {
      key: 'length',
      header: 'Length',
      isNumeric: true,
      render: (p: ProductStock) => lengthLabel(p.length_cm),
    },
    {
      key: 'price',
      header: 'Price',
      isNumeric: true,
      render: priceLabel,
    },
    {
      key: 'stock',
      header: 'In stock',
      isNumeric: true,
      render: (p: ProductStock) => formatQuantity(p.currentStock, p.unit),
    },
    { key: 'flag', header: 'Status', render: stockChip },
    ...(canWrite
      ? [
          {
            key: 'actions',
            header: '',
            render: (p: ProductStock) => (
              <div className="rsk-row">
                <Button size="sm" onClick={() => setMovingStock(p)}>
                  Move stock
                </Button>
                <Button size="sm" onClick={() => setEditing(p)}>
                  Edit
                </Button>
                {canDelete ? (
                  <Button size="sm" variant="danger" onClick={() => setDeleting(p)}>
                    Delete
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]
      : []),
  ]

  const empty = (
    <EmptyState
      icon={<Package size={20} aria-hidden="true" />}
      title={isFiltered ? 'No products match' : 'No products yet'}
      description={
        isFiltered
          ? 'Change the search or the filters to see more.'
          : categories.length === 0
            ? 'Every product belongs to a variety. Add one in Varieties, then the standard and spray stems you sell.'
            : 'Add each variety you sell as standard, spray or both, with its own price. Stock is built up from recorded movements.'
      }
      action={
        canWrite && !isFiltered ? (
          categories.length === 0 ? (
            <Button variant="primary" onClick={() => setView('categories')}>
              Add a variety
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setIsCreating(true)}>
              Add product
            </Button>
          )
        ) : null
      }
    />
  )

  return (
    <div className="rsk-stack">
      <PageHeader
        title="Products"
        description="The catalogue and current stock. Stock is the sum of recorded movements, so it always reconciles."
        meta={<ScopeBadge scope={scope} />}
        actions={
          canWrite || (identity.isSuperAdmin && view === 'movements') ? (
            <>
              {identity.isSuperAdmin && view === 'movements' ? (
                <Button variant="danger" onClick={() => setIsClearMovementsOpen(true)}>
                  Delete all movements
                </Button>
              ) : null}
              {canWrite ? (
                <>
                  <Button disabled={products.length === 0} onClick={() => setPricing(products)}>
                    Set prices
                  </Button>
                  <Button
                    leadingIcon={<ClipboardCheck size={15} aria-hidden="true" />}
                    onClick={() => setCountSheet(products)}
                  >
                    Count sheet
                  </Button>
                  <Button
                    variant="primary"
                    leadingIcon={<Plus size={15} aria-hidden="true" />}
                    disabled={categories.length === 0}
                    onClick={() => setIsCreating(true)}
                  >
                    Add product
                  </Button>
                </>
              ) : null}
            </>
          ) : null
        }
      />

      <Tabs
        items={TABS.map((t) => ({ id: t.id, label: t.label }))}
        activeId={view}
        onChange={(id) => setView(id as View)}
        aria-label="Inventory views"
      />

      <TabPanel id={view} activeId={view}>
        <div className="rsk-stack">
          {view === 'catalogue' || view === 'low_stock' || view === 'valuation' ? (
            <div className="client-filters product-filters">
              <Input
                placeholder="Search by name or SKU"
                aria-label="Search products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                aria-label="Filter by variety"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={[
                  { value: 'all', label: 'All varieties' },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
              <Select
                aria-label="Filter by form"
                value={stemForm}
                onChange={(e) => setStemForm(e.target.value as StemForm | 'all')}
                options={[
                  { value: 'all', label: 'Standard and spray' },
                  ...STEM_FORMS.map((form) => ({ value: form, label: STEM_FORM_LABEL[form] })),
                ]}
              />
              <Select
                aria-label="Filter by length"
                value={String(lengthCm)}
                onChange={(e) =>
                  setLengthCm(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                options={[
                  { value: 'all', label: 'All lengths' },
                  ...soldLengths.map((cm) => ({ value: String(cm), label: lengthLabel(cm) })),
                ]}
              />
            </div>
          ) : null}

          {error ? (
            <Card>
              <p style={{ color: 'var(--rasko-danger)' }}>{error}</p>
            </Card>
          ) : null}

          {view === 'low_stock' ? (
            <Card isFlush>
              <Table
                rows={products}
                getRowKey={(p) => p.id}
                empty={
                  <EmptyState
                    icon={<AlertTriangle size={20} aria-hidden="true" />}
                    title="Nothing is running low"
                    description="Every product is above its own low-stock threshold."
                  />
                }
                columns={catalogueColumns}
              />
            </Card>
          ) : null}

          {view === 'catalogue' ? (
            <>
              <div className="rsk-desktop-only">
                <Card isFlush>
                  <Table
                    rows={products}
                    getRowKey={(p) => p.id}
                    empty={empty}
                    columns={catalogueColumns}
                  />
                </Card>
              </div>
              <div className="rsk-mobile-only rsk-stack">
                {products.length === 0 ? <Card>{empty}</Card> : null}
                {products.map((product) => (
                  <Card key={product.id}>
                    <div className="rsk-row" style={{ justifyContent: 'space-between' }}>
                      <strong>{product.name}</strong>
                      {stockChip(product)}
                    </div>
                    <p className="client-card-line">
                      {product.sku} · {PRODUCT_UNIT_LABEL[product.unit]} · {priceLabel(product)}
                    </p>
                    <p className="client-card-line rsk-numeric">
                      {formatQuantity(product.currentStock, product.unit)} in stock
                    </p>
                    {canWrite ? (
                      <div className="rsk-row" style={{ marginTop: 'var(--rasko-space-2)' }}>
                        <Button size="sm" onClick={() => setMovingStock(product)}>
                          Move stock
                        </Button>
                        <Button size="sm" onClick={() => setEditing(product)}>
                          Edit
                        </Button>
                      </div>
                    ) : null}
                  </Card>
                ))}
              </div>
            </>
          ) : null}

          {view === 'movements' ? (
            <Card isFlush>
              <Table
                rows={movements}
                getRowKey={(m) => m.id}
                empty={<p className="client-empty">No movements recorded yet.</p>}
                columns={[
                  { key: 'when', header: 'When', render: (m) => formatDateTime(m.occurred_at) },
                  { key: 'product', header: 'Product', render: (m) => m.productName },
                  {
                    key: 'type',
                    header: 'Type',
                    render: (m) => (
                      <StatusChip tone={m.movement_type === 'wastage' ? 'warning' : 'neutral'}>
                        {MOVEMENT_TYPE_LABEL[m.movement_type]}
                      </StatusChip>
                    ),
                  },
                  {
                    key: 'qty',
                    header: 'Quantity',
                    isNumeric: true,
                    render: (m) => formatQuantity(m.quantity, m.unit),
                  },
                  { key: 'reason', header: 'Reason', render: (m) => m.reason ?? '—' },
                  {
                    key: 'source',
                    header: 'Source',
                    render: (m) => (m.source_table === 'manual' ? 'By hand' : m.source_table),
                  },
                  ...(identity.isSuperAdmin
                    ? [
                        {
                          key: 'actions',
                          header: '',
                          render: (m: StockMovement) =>
                            m.reason?.startsWith('Reversal of movement ') ? (
                              <span style={{ color: 'var(--rasko-text-secondary)' }}>Reversed</span>
                            ) : (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setDeletingMovement(m)}
                              >
                                Reverse
                              </Button>
                            ),
                        },
                      ]
                    : []),
                ]}
              />
            </Card>
          ) : null}
          {deletingMovement ? (
            <Modal
              isOpen
              onClose={() => setDeletingMovement(null)}
              title="Reverse stock movement"
              size="sm"
              footer={
                <>
                  <Button onClick={() => setDeletingMovement(null)}>Cancel</Button>
                  <Button
                    variant="danger"
                    isLoading={isDeletingMovement}
                    onClick={() => void deleteMovement()}
                  >
                    Reverse movement
                  </Button>
                </>
              }
            >
              <div className="rsk-stack">
                <p>Reverse this stock movement in the cloud and on this device?</p>
                <p>
                  The original remains in the audit history and product stock is recalculated
                  immediately.
                </p>
              </div>
            </Modal>
          ) : null}
          {isClearMovementsOpen ? (
            <Modal
              isOpen
              onClose={() => setIsClearMovementsOpen(false)}
              title="Delete all stock movements"
              size="sm"
              footer={
                <>
                  <Button onClick={() => setIsClearMovementsOpen(false)}>Cancel</Button>
                  <Button
                    variant="danger"
                    isLoading={isClearingMovements}
                    onClick={() => void clearAllMovements()}
                  >
                    Permanently delete all
                  </Button>
                </>
              }
            >
              <div className="rsk-stack">
                <p>This permanently deletes every stock movement from the cloud and this device.</p>
                <p>All stock totals, valuation and low-stock results will reset to zero.</p>
                <p>This cannot be undone.</p>
              </div>
            </Modal>
          ) : null}

          {view === 'wastage' ? (
            <Card title="Wastage, last 90 days" isFlush>
              <Table
                rows={wastage}
                getRowKey={(w) => w.productId}
                empty={<p className="client-empty">No wastage recorded in this period.</p>}
                columns={[
                  { key: 'sku', header: 'SKU', render: (w) => w.sku },
                  { key: 'name', header: 'Product', render: (w) => w.name },
                  {
                    key: 'qty',
                    header: 'Wasted',
                    isNumeric: true,
                    render: (w) => formatQuantity(w.quantity, w.unit),
                  },
                  {
                    key: 'times',
                    header: 'Occurrences',
                    isNumeric: true,
                    render: (w) => String(w.occurrences),
                  },
                  {
                    key: 'cost',
                    header: 'Cost',
                    isNumeric: true,
                    render: (w) => formatKes(w.costCents),
                  },
                ]}
              />
            </Card>
          ) : null}

          {view === 'valuation' ? (
            <>
              <Card>
                <p className="shell__stat-label">Stock at cost</p>
                <p className="shell__stat-value">{formatKes(valuationTotal)}</p>
                <p className="shell__stat-note">
                  Quantity times cost price, for every product holding stock.
                </p>
              </Card>
              <Card isFlush>
                <Table
                  rows={products.filter((p) => p.currentStock !== 0)}
                  getRowKey={(p) => p.id}
                  empty={<p className="client-empty">No stock on hand.</p>}
                  columns={[
                    { key: 'sku', header: 'SKU', render: (p) => p.sku },
                    { key: 'name', header: 'Product', render: (p) => p.name },
                    {
                      key: 'stock',
                      header: 'In stock',
                      isNumeric: true,
                      render: (p) => formatQuantity(p.currentStock, p.unit),
                    },
                    {
                      key: 'cost',
                      header: 'Cost each',
                      isNumeric: true,
                      render: (p) => formatKes(p.cost_price_cents),
                    },
                    {
                      key: 'value',
                      header: 'Value',
                      isNumeric: true,
                      render: (p) => formatKes(p.valuationCents),
                    },
                  ]}
                />
              </Card>
            </>
          ) : null}

          {view === 'categories' ? (
            <CategoriesPanel
              repo={repo}
              categories={categories}
              grades={grades}
              canWrite={canWrite}
              newId={newId}
              onChanged={async () => {
                await reloadCategories()
                await reload()
              }}
            />
          ) : null}

          {isLoading && view !== 'categories' ? (
            <Card>
              <p style={{ color: 'var(--rasko-text-secondary)' }}>Loading.</p>
            </Card>
          ) : null}

          {deleting ? (
            <Modal
              isOpen
              onClose={() => setDeleting(null)}
              title="Delete product"
              size="sm"
              footer={
                <>
                  <Button onClick={() => setDeleting(null)}>Cancel</Button>
                  <Button
                    variant="danger"
                    isLoading={isDeleting}
                    onClick={() => void deleteProduct()}
                  >
                    Delete product
                  </Button>
                </>
              }
            >
              <div className="rsk-stack">
                <p>
                  Delete <strong>{deleting.name}</strong> from the catalogue?
                </p>
                <p>
                  Its stock movement history is retained, but it will no longer appear in products
                  or low-stock reports.
                </p>
              </div>
            </Modal>
          ) : null}
        </div>
      </TabPanel>

      {/* Mounted only while open, so it starts from this product and these varieties. */}
      {isCreating || editing ? (
        <ProductForm
          isOpen
          product={editing}
          categories={categories}
          onClose={() => {
            setIsCreating(false)
            setEditing(null)
          }}
          onSubmit={saveProduct}
        />
      ) : null}

      {movingStock ? (
        <StockMovementForm
          isOpen
          product={movingStock}
          onClose={() => setMovingStock(null)}
          onSubmit={saveMovement}
        />
      ) : null}

      {pricing ? (
        <PriceSheet products={pricing} onClose={() => setPricing(null)} onSubmit={savePrices} />
      ) : null}

      {countSheet ? (
        <StockCountSheet
          products={countSheet}
          companyName="Rasko Sweet Scent"
          onClose={() => setCountSheet(null)}
        />
      ) : null}
    </div>
  )
}
