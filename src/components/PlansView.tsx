import React from 'react';
import { Lightbulb, Plus } from 'lucide-react';
import type { RepoEntry, SortOption } from '../types/repo';
import { PlanCard } from './PlanCard';

interface PlansViewProps {
  plans: RepoEntry[];
  sortBy: SortOption;
  onChangeSort: (sort: SortOption) => void;
  onOpenPlan: (id: string) => void;
  onCreatePlan: () => void;
  onPromotePlan: (id: string) => void;
  onEditPlan: (plan: RepoEntry) => void;
  onDeletePlan: (plan: RepoEntry) => void;
}

export const PlansView: React.FC<PlansViewProps> = ({
  plans,
  sortBy,
  onChangeSort,
  onOpenPlan,
  onCreatePlan,
  onPromotePlan,
  onEditPlan,
  onDeletePlan,
}) => {
  return (
    <div className="flex flex-col gap-5 pb-6">
      <div className="bento-card rounded-[24px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-2xl inline-flex items-center justify-center"
            style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)' }}
          >
            <Lightbulb size={18} />
          </div>
          <div>
            <div className="text-[14.5px] font-semibold">
              {plans.length} Rencana Repo Tersimpan
            </div>
            <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              Klik <strong>Mulai</strong> kapan saja untuk memindahkan rencana menjadi Project Repo
              aktif.
            </p>
          </div>
        </div>

        <select
          value={sortBy}
          onChange={(e) => onChangeSort(e.target.value as SortOption)}
          aria-label="Urutkan rencana repo"
          className="h-9 px-3.5 rounded-full text-[12.5px] font-medium outline-none cursor-pointer"
          style={{
            background: 'var(--surface-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <option value="updated">Terakhir diubah</option>
          <option value="newest">Terbaru dibuat</option>
          <option value="name">Nama A–Z</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            onOpen={onOpenPlan}
            onPromote={onPromotePlan}
            onEdit={onEditPlan}
            onDelete={onDeletePlan}
          />
        ))}

        {/* Signature Dashed Add Plan Card */}
        <button
          type="button"
          onClick={onCreatePlan}
          className="rounded-[24px] p-6 min-h-[164px] flex flex-col items-center justify-center gap-2 transition-colors hover:opacity-90"
          style={{
            border: '1.75px dashed var(--border-dashed)',
            background: 'var(--surface-frosted)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold">
            <Plus size={18} />
            <span>Tambah Rencana Repo</span>
          </span>
          <span className="text-[12px] text-center" style={{ color: 'var(--text-secondary)' }}>
            Simpan ide repo + daftar fitur yang ingin dibangun
          </span>
        </button>
      </div>
    </div>
  );
};
