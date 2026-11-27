import React from 'react';
import { Moon, Plus, Search, Settings, Sun, X } from 'lucide-react';
import type { NavSection, ThemeMode } from '../types/repo';

interface TopBarProps {
  activeSection: NavSection;
  displayName: string;
  unfinishedCount: number;
  searchQuery: string;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  theme: ThemeMode;
  onSearchChange: (value: string) => void;
  onCreatePrimary: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  displayName,
  unfinishedCount,
  searchQuery,
  searchInputRef,
  theme,
  onSearchChange,
  onCreatePrimary,
  onToggleTheme,
  onOpenSettings,
}) => {
  const title =
    activeSection === 'dashboard'
      ? `Halo, ${displayName}!`
      : activeSection === 'projects'
        ? 'Project Repo'
        : 'Rencana Repo';

  const subtitle =
    activeSection === 'dashboard'
      ? unfinishedCount > 0
        ? `${unfinishedCount} repo belum selesai menunggu dilanjutkan`
        : 'Semua project repo Anda terkendali dengan rapi'
      : activeSection === 'projects'
        ? 'Pisahkan repo yang belum selesai dan sudah selesai beserta sub-task checklist'
        : 'Simpan ide repo masa depan dan mulai kerjakan dalam 1 klik';

  const primaryButtonLabel = activeSection === 'plans' ? 'Tambah Rencana' : 'Tambah Repo';

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold tracking-tight leading-tight truncate">
          {title}
        </h1>
        <p className="text-[13px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Compact Expandable Search Field */}
        <div
          className="relative flex items-center rounded-full px-3.5 h-10 transition-all w-[210px] focus-within:w-[260px]"
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <Search size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0 mr-2" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari repo... (Ctrl+K)"
            aria-label="Cari project atau rencana repo"
            className="w-full bg-transparent border-none text-[13px] outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: 'var(--text-primary)' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="ml-1 p-0.5 rounded-full hover:opacity-75"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Primary Pill Action Button (+ Create style from reference) */}
        <button
          type="button"
          onClick={onCreatePrimary}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-[13px] font-semibold transition-transform active:scale-[0.98]"
          style={{
            background: 'var(--accent-solid)',
            color: 'var(--accent-solid-text)',
            boxShadow: 'var(--shadow-card)',
          }}
          title="Pintasan keyboard: Ctrl+N"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>{primaryButtonLabel}</span>
        </button>

        {/* Theme Switcher Circular Button */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          className="w-10 h-10 rounded-full inline-flex items-center justify-center transition-transform active:scale-95"
          style={{
            background: 'var(--surface-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Settings Circular Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Pengaturan"
          title="Pengaturan"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center transition-transform active:scale-95"
          style={{
            background: 'var(--surface-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <Settings size={17} />
        </button>
      </div>
    </header>
  );
};
