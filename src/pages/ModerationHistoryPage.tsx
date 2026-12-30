import { Calendar, Eye, FilterX, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { FilterDropdown } from '../components/FilterDropdown';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { SearchBar } from '../components/SearchBar';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { ModerationRecord } from '../types';
import { formatDateTime } from '../utils/formatters';

export function ModerationHistoryPage() {
  const { records, loadingRecords, showDemoData, settings, refreshRecords } =
    useAppContext();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const referenceDate = Date.now();

    return records.filter((item) => {
      if (q) {
        const matchesQuery =
          item.contentName.toLowerCase().includes(q) ||
          item.primaryCategory.toLowerCase().includes(q) ||
          item.contentType.toLowerCase().includes(q) ||
          item.decision.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (typeFilter !== 'all') {
        if (typeFilter === 'video_audio') {
          if (item.contentType !== 'video' && item.contentType !== 'audio') {
            return false;
          }
        } else if (item.contentType !== typeFilter) {
          return false;
        }
      }

      if (statusFilter !== 'all' && item.decision !== statusFilter) {
        return false;
      }

      if (dateFilter !== 'all') {
        const itemTime = new Date(item.uploadDate).getTime();
        const diffDays = (referenceDate - itemTime) / (1000 * 60 * 60 * 24);
        if (dateFilter === '2d' && diffDays > 2) return false;
        if (dateFilter === '5d' && diffDays > 5) return false;
        if (dateFilter === '7d' && diffDays > 7) return false;
      }

      return true;
    });
  }, [records, search, typeFilter, statusFilter, dateFilter]);

  const hasActiveFilters =
    search !== '' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
  };

  const columns: DataTableColumn<ModerationRecord>[] = [
    {
      key: 'contentName',
      header: 'Content Name',
      sortable: true,
      sortValue: (r) => r.contentName,
      render: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#0F172A]">{r.contentName}</span>
          {r.isDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
        </div>
      ),
    },
    {
      key: 'contentType',
      header: 'Content Type',
      sortable: true,
      sortValue: (r) => r.contentType,
      render: (r) => (
        <span className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold capitalize text-[#475569]">
          {r.contentType}
        </span>
      ),
    },
    {
      key: 'uploadDate',
      header: 'Upload Date',
      sortable: true,
      sortValue: (r) => r.uploadDate,
      render: (r) => (
        <span className="text-xs text-[#64748B]">
          {formatDateTime(r.uploadDate)}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Moderation Status',
      sortable: true,
      sortValue: (r) => r.decision,
      render: (r) => <StatusBadge status={r.decision} />,
    },
    {
      key: 'primaryCategory',
      header: 'Violation Category',
      sortable: true,
      sortValue: (r) => r.primaryCategory,
      render: (r) => (
        <span
          className={`text-xs font-medium ${
            r.primaryCategory === 'None' ? 'text-[#64748B]' : 'text-[#0F172A]'
          }`}
        >
          {r.primaryCategory === 'None' ? 'None detected' : r.primaryCategory}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <AnimatedButton
          variant="outline"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => navigate(`/app/reports/${r.id}`)}
        >
          View Report
        </AnimatedButton>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                Moderation History
              </h2>
              {showDemoData && <StatusBadge status="DEMO DATA" size="md" />}
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              Search, filter, sort, and inspect structured moderation logs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingRecords ? 'animate-spin' : ''}`}
                />
              }
              onClick={() => void refreshRecords()}
            >
              Refresh
            </AnimatedButton>
            <AnimatedButton size="sm" onClick={() => navigate('/app/scanner')}>
              New Scan
            </AnimatedButton>
          </div>
        </div>

        {/* Search & Filters */}
        <GlassCard padding="sm">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search filename, category, status..."
              />
            </div>

            <div className="md:col-span-2">
              <FilterDropdown
                value={typeFilter}
                onChange={setTypeFilter}
                className="w-full"
                options={[
                  { label: 'All Types', value: 'all' },
                  { label: 'Video & Audio', value: 'video_audio' },
                  { label: 'Image', value: 'image' },
                  { label: 'Video', value: 'video' },
                  { label: 'Audio', value: 'audio' },
                  { label: 'Text', value: 'text' },
                ]}
              />
            </div>

            <div className="md:col-span-3">
              <FilterDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-full"
                options={[
                  { label: 'All Statuses', value: 'all' },
                  { label: 'Pending / Queued', value: 'PENDING' },
                  { label: 'Approved', value: 'APPROVED' },
                  { label: 'Blocked', value: 'BLOCKED' },
                  { label: 'Needs Review', value: 'NEEDS REVIEW' },
                  { label: 'Failed', value: 'FAILED' },
                ]}
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-3">
              <Calendar className="hidden h-4 w-4 shrink-0 text-[#64748B] sm:block" />
              <FilterDropdown
                value={dateFilter}
                onChange={setDateFilter}
                className="w-full"
                options={[
                  { label: 'All Dates', value: 'all' },
                  { label: 'Last 48 Hours', value: '2d' },
                  { label: 'Last 5 Days', value: '5d' },
                  { label: 'Last 7 Days', value: '7d' },
                ]}
              />
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Clear all filters"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]/40"
                >
                  <FilterX className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Table */}
        <DataTable
          data={filteredRecords}
          columns={columns}
          rowKey={(r) => r.id}
          loading={loadingRecords && !showDemoData}
          pageSize={6}
          compact={settings.preferences.compactTables}
          emptyTitle={
            showDemoData
              ? 'No matching moderation records'
              : 'No moderation uploads yet'
          }
          emptyDescription={
            showDemoData
              ? 'No records matched your search or filter combination.'
              : 'Upload an image, video, audio file, or text in the Content Scanner to see your Supabase records here.'
          }
          emptyActionLabel={
            showDemoData ? 'Reset Filters' : 'Open Content Scanner'
          }
          onEmptyAction={() => {
            if (showDemoData) resetFilters();
            else navigate('/app/scanner');
          }}
        />
      </PageTransition>
    </DashboardLayout>
  );
}
