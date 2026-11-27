import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, MoreHorizontal, Pencil, Play, Trash2 } from 'lucide-react';
import type { RepoEntry } from '../types/repo';

interface PlanCardProps {
  plan: RepoEntry;
  onOpen: (id: string) => void;
  onPromote: (id: string) => void;
  onEdit: (plan: RepoEntry) => void;
  onDelete: (plan: RepoEntry) => void;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  onOpen,
  onPromote,
  onEdit,
  onDelete,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(plan.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(plan.id);
        }
      }}
      className="bento-card rounded-[24px] p-4 flex flex-col justify-between min-h-[164px] relative transition-all hover:-translate-y-0.5 cursor-pointer"
    >
      {/* Top Row: Icon + Context Menu */}
      <div className="flex items-start justify-between gap-2">
        <div
          className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
          style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)' }}
        >
          <Lightbulb size={17} />
        </div>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`Opsi untuk rencana ${plan.name}`}
            aria-expanded={menuOpen}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:opacity-75"
            style={{ color: 'var(--text-secondary)' }}
          >
            <MoreHorizontal size={18} />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-9 z-30 w-44 rounded-2xl p-1.5 shadow-xl"
              style={{
                background: 'var(--surface-hero)',
                color: 'var(--text-on-hero)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPromote(plan.id);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] hover:bg-white/10 transition-colors text-left"
              >
                <span>Mulai Kerjakan</span>
                <Play size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(plan);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] hover:bg-white/10 transition-colors text-left"
              >
                <span>Edit Rencana</span>
                <Pencil size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(plan);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] hover:bg-white/10 transition-colors text-left text-red-300"
              >
                <span>Hapus</span>
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Middle: Title & Brief */}
      <div className="my-2.5">
        <h3 className="text-[14.5px] font-semibold leading-snug line-clamp-2">{plan.name}</h3>
        <p className="text-[12px] mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
          {plan.description ||
            (plan.checklist.length > 0
              ? `${plan.checklist.length} rencana fitur tercatat`
              : 'Klik untuk menambahkan rencana fitur')}
        </p>
      </div>

      {/* Bottom: Meta + Quick Start Corner Action (matching reference card footer button) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          {plan.checklist.length > 0
            ? `${plan.checklist.length} ide fitur`
            : new Date(plan.createdAt).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
              })}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPromote(plan.id);
          }}
          title="Mulai kerjakan rencana ini sebagai Project Repo"
          aria-label={`Mulai kerjakan ${plan.name}`}
          className="h-9 px-3 rounded-2xl inline-flex items-center gap-1.5 text-[11.5px] font-semibold transition-transform active:scale-95"
          style={{
            background: 'var(--accent-solid)',
            color: 'var(--accent-solid-text)',
          }}
        >
          <Play size={12} fill="currentColor" />
          <span>Mulai</span>
        </button>
      </div>
    </div>
  );
};
