import { useMemo, useState } from 'react'
import { Download, PlusCircle, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import RequestTable from '../../components/requests/RequestTable'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { requestGestures } from '../../data/gestures'
import { exportCsvFile, formatDateKey, isRequestOpen } from '../../utils/format'

const PAGE_SIZE = 8

interface Props {
  history?: boolean
  adminView?: boolean
}

export default function Requests({ history = false, adminView = false }: Props) {
  const { requests, beds } = useData()
  const { wards } = useAdmin()

  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [ward, setWard] = useState('')
  const [source, setSource] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sortOrder, setSortOrder] = useState<'oldest' | 'newest'>(history ? 'newest' : 'oldest')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return requests
      .filter((r) => {
        if (!adminView && isRequestOpen(r) === history) return false
        if (ward && r.wardId !== ward) return false
        if (category && r.requestType !== category) return false
        if (status && r.status !== status) return false
        if (source && r.source !== source) return false
        if (from && formatDateKey(r.createdAt) < from) return false
        if (to && formatDateKey(r.createdAt) > to) return false
        if (query) {
          const patientName = beds.find((b) => b.id === r.bedId)?.patientName ?? ''
          const hay = `${r.id} ${r.patientRef} ${patientName} ward ${r.wardId} room ${r.roomNumber} ${r.requestType} ${r.acknowledgedBy ?? ''}`.toLowerCase()
          if (!hay.includes(query)) return false
        }
        return true
      })
      .sort((a, b) =>
        sortOrder === 'oldest'
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt)
      )
  }, [requests, beds, adminView, history, ward, category, status, source, from, to, q, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const resetFilters = () => {
    setQ('')
    setCategory('')
    setStatus('')
    setWard('')
    setSource('')
    setFrom('')
    setTo('')
    setPage(1)
  }

  const handleExport = () => {
    exportCsvFile(
      history ? 'caregesture-request-history.csv' : 'caregesture-requests.csv',
      [
        ['Request ID', 'Patient', 'Ward', 'Room', 'Bed', 'Category', 'Source', 'Status', 'Created', 'Acknowledged', 'Completed', 'Caregiver'],
        ...filtered.map((r) => [
          r.id,
          r.patientRef,
          r.wardId,
          r.roomNumber,
          r.bedNumber,
          r.requestType,
          r.source,
          r.status,
          r.createdAt,
          r.acknowledgedAt ?? '',
          r.completedAt ?? '',
          r.acknowledgedBy ?? '',
        ]),
      ]
    )
  }

  const statusOptions = adminView
    ? ['Pending', 'Acknowledged', 'In Progress', 'Completed', 'Cancelled', 'Invalid']
    : history
    ? ['Completed', 'Cancelled', 'Invalid']
    : ['Pending', 'Acknowledged', 'In Progress']

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={adminView ? 'Communication Oversight' : 'Request Management'}
        title={adminView ? 'All Requests' : history ? 'Request History' : 'Live Requests'}
        description={
          adminView
            ? 'Read-only overview of all patient communication requests across wards. Caregivers manage request transitions.'
            : history
            ? 'Completed, cancelled, and invalid requests with filtering and CSV export.'
            : 'Active requests waiting to be acknowledged, attended to, or completed. Categories do not imply clinical emergency priority.'
        }
        badge={<PillBadge tone="lavender">{filtered.length} records</PillBadge>}
        actions={
          <>
            {(history || adminView) && (
              <button type="button" className="btn" disabled={!filtered.length} onClick={handleExport}>
                <Download size={15} /> Export CSV
              </button>
            )}
            {!adminView && !history && (
              <Link to="/caregiver/manual-request" className="btn-p">
                <PlusCircle size={15} /> Manual Request
              </Link>
            )}
          </>
        }
      />

      {/* Filter toolbar */}
      <div className="card space-y-3 !p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <label className="relative md:col-span-4">
            <span className="sr-only">Search requests</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
            <input
              className="input pl-9"
              placeholder="Search ID, patient, room, caregiver..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
            />
          </label>
          <select
            aria-label="Filter by ward"
            className="input md:col-span-2"
            value={ward}
            onChange={(e) => {
              setWard(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All Wards</option>
            {wards.map((w) => (
              <option key={w.code} value={w.code}>
                Ward {w.code}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            className="input md:col-span-2"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All Categories</option>
            {requestGestures.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            className="input md:col-span-2"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by source"
            className="input md:col-span-2"
            value={source}
            onChange={(e) => {
              setSource(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All Sources</option>
            <option value="Gesture">Gesture</option>
            <option value="Manual">Manual</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DDE9] pt-3 text-xs dark:border-[#3B334D]">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[#667085] dark:text-[#B8AEC9]">
              From
              <input
                type="date"
                className="input !w-auto !py-1.5 !text-xs"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value)
                  setPage(1)
                }}
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#667085] dark:text-[#B8AEC9]">
              To
              <input
                type="date"
                className="input !w-auto !py-1.5 !text-xs"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value)
                  setPage(1)
                }}
              />
            </label>
            <button
              type="button"
              className="btn !py-1.5 !text-xs"
              onClick={() => setSortOrder((s) => (s === 'oldest' ? 'newest' : 'oldest'))}
            >
              Sort: {sortOrder === 'oldest' ? 'Oldest first' : 'Newest first'}
            </button>
          </div>
          {(q || ward || category || status || source || from || to) && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <RequestTable items={pageItems} readOnly={adminView} />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#B8AEC9]">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn !py-1.5 !text-xs"
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn !py-1.5 !text-xs"
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
