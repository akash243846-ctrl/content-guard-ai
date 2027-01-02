import { Calendar, Eye, FilterX, RefreshCw, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { ContentRepairPlanCard } from '../components/ContentRepairPlanCard';
import { CrossModalInlineBadge, CrossModalReportCard } from '../components/CrossModalReportCard';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { FilterDropdown } from '../components/FilterDropdown';
import { GlassCard } from '../components/GlassCard';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { SearchBar } from '../components/SearchBar';
import { StatusBadge } from '../components/StatusBadge';
import { StudioHeroScene } from '../components/StudioHeroScene';
import { VideoModalityInlineBadges } from '../components/VideoModalitySummary';
import { useAppContext } from '../hooks/useAppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { ModerationRecord } from '../types';
import { formatDateTime } from '../utils/formatters';

export function ModerationHistoryPage() {
  const {
    records,
    loadingRecords,
    repairPlanError,
    settings,
    refreshRecords,
  } = useAppContext();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [repairModalRecord, setRepairModalRecord] =
    useState<ModerationRecord | null>(null);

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
        <span className="font-semibold text-[#EDE3D5]">{r.contentName}</span>
      ),
    },
    {
      key: 'contentType',
      header: 'Content Type',
      sortable: true,
      sortValue: (r) => r.contentType,
      render: (r) => (
        <span className="rounded-lg border border-[#EDE3D5]/12 bg-[#26221D] px-2.5 py-1 text-xs font-semibold capitalize text-[#D6C7B3]">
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
        <span className="text-xs text-[#C8B9A6]">
          {formatDateTime(r.uploadDate)}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Moderation Status',
      sortable: true,
      sortValue: (r) => r.decision,
      render: (r) => (
        <div>
          <StatusBadge status={r.decision} />
          <VideoModalityInlineBadges record={r} showSummaryNote />
          <CrossModalInlineBadge report={r.crossModalReport} />
        </div>
      ),
    },
    {
      key: 'primaryCategory',
      header: 'Detected Finding',
      sortable: true,
      sortValue: (r) => r.primaryCategory,
      render: (r) => (
        <span
          className={`text-xs font-medium ${
            r.primaryCategory === 'None' ? 'text-[#A79986]' : 'text-[#EDE3D5]'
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
        <div className="flex flex-wrap items-center gap-2">
          {r.repairPlan && (
            <AnimatedButton
              size="sm"
              leftIcon={<Wrench className="h-3.5 w-3.5" />}
              onClick={() => setRepairModalRecord(r)}
            >
              {r.repairPlan.repairedStoragePath
                ? 'Repaired Video'
                : r.repairPlan.status.toUpperCase() === 'NOT_REPAIRABLE'
                  ? 'Blocked Reason'
                  : 'Repair Plan'}
            </AnimatedButton>
          )}
          <AnimatedButton
            variant="outline"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/app/reports/${r.id}`)}
          >
            View Report
          </AnimatedButton>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/history-studio.jpg"
          sceneWord="ARCHIVE"
          eyebrow="Verification Archive Vault"
          title="Moderation History"
          subtitle="Review Approved, Blocked, and selective AI-Repaired uploads with downloadable repaired videos and full diagnostic timelines."
          iconSrc="/photos/icon-vault.png"
          compact
          actions={
            <>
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
              <AnimatedButton
                variant="lowkey"
                size="sm"
                onClick={() => navigate('/app/scanner')}
              >
                New Scan
              </AnimatedButton>
            </>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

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
              <Calendar className="hidden h-4 w-4 shrink-0 text-[#C8B9A6] sm:block" />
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
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/15 bg-[#151311] px-3 text-xs font-semibold text-red-400 hover:bg-red-500/10"
                >
                  <FilterX className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </GlassCard>

        {repairPlanError && (
          <div className="rounded-2xl border border-[#D2AA77]/35 bg-[#D2AA77]/12 p-4 text-xs text-[#E6C79C]">
            <p className="font-bold">Repair information unavailable</p>
            <p className="mt-1">{repairPlanError}</p>
          </div>
        )}

        {/* Table */}
        <DataTable
          data={filteredRecords}
          columns={columns}
          rowKey={(r) => r.id}
          loading={loadingRecords}
          pageSize={6}
          compact={settings.preferences.compactTables}
          emptyTitle={
            hasActiveFilters
              ? 'No matching moderation records'
              : 'No moderation uploads yet'
          }
          emptyDescription={
            hasActiveFilters
              ? 'No records matched your search or filter combination.'
              : 'Upload an image, video, audio file, or text in the Content Scanner to see your history here.'
          }
          emptyActionLabel={
            hasActiveFilters ? 'Reset Filters' : 'Open Content Scanner'
          }
          onEmptyAction={() => {
            if (hasActiveFilters) resetFilters();
            else navigate('/app/scanner');
          }}
        />

        <Modal
          open={Boolean(repairModalRecord)}
          onClose={() => setRepairModalRecord(null)}
          title={
            repairModalRecord
              ? `Repair Details — ${repairModalRecord.contentName}`
              : 'AI Content Repair'
          }
          description="Exact visual blur and audio mute steps applied for safety compliance."
          size="lg"
          footer={
            <div className="flex items-center gap-2">
              {repairModalRecord && (
                <AnimatedButton
                  size="sm"
                  onClick={() => {
                    const id = repairModalRecord.id;
                    setRepairModalRecord(null);
                    navigate(`/app/reports/${id}`);
                  }}
                >
                  Open Full Report
                </AnimatedButton>
              )}
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => setRepairModalRecord(null)}
              >
                Close
              </AnimatedButton>
            </div>
          }
        >
          {repairModalRecord?.repairPlan && (
            <ContentRepairPlanCard plan={repairModalRecord.repairPlan} />
          )}
          {repairModalRecord?.crossModalReport && (
            <div className="mt-4">
              <CrossModalReportCard report={repairModalRecord.crossModalReport} compact />
            </div>
          )}
        </Modal>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
