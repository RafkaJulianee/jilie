import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/services';
import { extractApiError } from '../api/client';
import { AppShell } from '../components/layout/AppShell';
import { Modal } from '../components/common/Modal';
import { SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '../components/common/StateViews';

const TABS = [
  { key: 'overview', label: 'Ringkasan & Statistik' },
  { key: 'reports', label: 'Laporan Moderasi' },
  { key: 'users', label: 'Manajemen Pengguna' },
  { key: 'regions', label: 'Kelola Wilayah' },
];

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [usersData, setUsersData] = useState({ data: [], total: 0 });
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [statusModalUser, setStatusModalUser] = useState(null);
  const [statusForm, setStatusForm] = useState({ account_status: 'suspended', suspended_until: '', ban_reason: '' });

  const [reportsData, setReportsData] = useState({ data: [], total: 0 });
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportStatusFilter, setReportStatusFilter] = useState('pending');
  const [reviewReport, setReviewReport] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'resolved', action_taken: 'warning', moderator_notes: '', suspended_until: '' });

  const [countries, setCountries] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedCountryId, setSelectedCountryId] = useState('');
  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [regionsLoading, setRegionsLoading] = useState(false);
  const [newCountry, setNewCountry] = useState({ code: '', name: '' });
  const [newProvince, setNewProvince] = useState({ name: '', code: '' });
  const [newCity, setNewCity] = useState({ name: '', type: 'kota' });

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await adminApi.stats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat statistik admin.'));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const data = await adminApi.users({
        search: userSearch || undefined,
        account_status: userStatusFilter || undefined,
        per_page: 25,
      });
      setUsersData(data);
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat daftar pengguna.'));
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, userStatusFilter]);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const data = await adminApi.reports({
        status: reportStatusFilter || undefined,
        per_page: 25,
      });
      setReportsData(data);
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat daftar laporan.'));
    } finally {
      setReportsLoading(false);
    }
  }, [reportStatusFilter]);

  const loadRegions = useCallback(async () => {
    setRegionsLoading(true);
    try {
      const countryList = await adminApi.countries();
      setCountries(countryList);
      const cid = selectedCountryId || (countryList[0] ? String(countryList[0].id) : '');
      if (!selectedCountryId && cid) setSelectedCountryId(cid);

      if (cid) {
        const provinceList = await adminApi.provinces(cid);
        setProvinces(provinceList);
        const pid =
          selectedProvinceId && provinceList.some((p) => String(p.id) === selectedProvinceId)
            ? selectedProvinceId
            : provinceList[0]
            ? String(provinceList[0].id)
            : '';
        if (pid !== selectedProvinceId) setSelectedProvinceId(pid);
        if (pid) {
          const cityList = await adminApi.cities(pid);
          setCities(cityList);
        } else {
          setCities([]);
        }
      }
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat data wilayah admin.'));
    } finally {
      setRegionsLoading(false);
    }
  }, [selectedCountryId, selectedProvinceId]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'regions') loadRegions();
  }, [activeTab, loadUsers, loadReports, loadRegions]);

  const handleOpenUserStatus = (item) => {
    setStatusModalUser(item);
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16);
    setStatusForm({
      account_status: item.account_status === 'active' ? 'suspended' : 'active',
      suspended_until: tomorrow,
      ban_reason: item.ban_reason || '',
    });
  };

  const handleSaveUserStatus = async (event) => {
    event.preventDefault();
    if (!statusModalUser) return;
    setError('');
    setSuccess('');

    try {
      await adminApi.updateUserStatus(statusModalUser.id, {
        account_status: statusForm.account_status,
        suspended_until: statusForm.account_status === 'suspended' ? statusForm.suspended_until : null,
        ban_reason: statusForm.account_status === 'active' ? null : statusForm.ban_reason,
      });
      setStatusModalUser(null);
      setSuccess('Status akun pengguna diperbarui.');
      loadUsers();
      loadStats();
    } catch (err) {
      setError(extractApiError(err, 'Gagal memperbarui status akun.'));
    }
  };

  const handleOpenReport = async (item) => {
    setError('');
    try {
      const detail = await adminApi.reportDetail(item.id);
      setReviewReport(detail);
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16);
      setReviewForm({
        status: detail.status === 'pending' ? 'resolved' : detail.status,
        action_taken: detail.action_taken || 'warning',
        moderator_notes: detail.moderator_notes || '',
        suspended_until: tomorrow,
      });
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat detail laporan.'));
    }
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!reviewReport) return;
    setError('');
    setSuccess('');

    try {
      await adminApi.reviewReport(reviewReport.id, {
        status: reviewForm.status,
        action_taken: reviewForm.action_taken,
        moderator_notes: reviewForm.moderator_notes || null,
        suspended_until: reviewForm.action_taken === 'suspended' ? reviewForm.suspended_until : null,
      });
      setReviewReport(null);
      setSuccess('Laporan berhasil ditindaklanjuti.');
      loadReports();
      loadStats();
    } catch (err) {
      setError(extractApiError(err, 'Gagal menindaklanjuti laporan.'));
    }
  };

  const handleAddCountry = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminApi.createCountry(newCountry);
      setNewCountry({ code: '', name: '' });
      setSuccess('Negara berhasil ditambahkan.');
      loadRegions();
    } catch (err) {
      setError(extractApiError(err, 'Gagal menambahkan negara.'));
    }
  };

  const handleAddProvince = async (e) => {
    e.preventDefault();
    if (!selectedCountryId) return;
    setError('');
    setSuccess('');
    try {
      await adminApi.createProvince({ ...newProvince, country_id: Number(selectedCountryId) });
      setNewProvince({ name: '', code: '' });
      setSuccess('Provinsi berhasil ditambahkan.');
      loadRegions();
    } catch (err) {
      setError(extractApiError(err, 'Gagal menambahkan provinsi.'));
    }
  };

  const handleAddCity = async (e) => {
    e.preventDefault();
    if (!selectedProvinceId) return;
    setError('');
    setSuccess('');
    try {
      await adminApi.createCity({ ...newCity, province_id: Number(selectedProvinceId) });
      setNewCity({ name: '', type: 'kota' });
      setSuccess('Kabupaten/kota berhasil ditambahkan.');
      loadRegions();
    } catch (err) {
      setError(extractApiError(err, 'Gagal menambahkan kabupaten/kota.'));
    }
  };

  const handleDeleteRegion = async (type, id) => {
    setError('');
    setSuccess('');
    try {
      if (type === 'country') await adminApi.deleteCountry(id);
      if (type === 'province') await adminApi.deleteProvince(id);
      if (type === 'city') await adminApi.deleteCity(id);
      setSuccess('Data wilayah dihapus.');
      loadRegions();
    } catch (err) {
      setError(extractApiError(err, 'Wilayah tidak dapat dihapus karena masih digunakan.'));
    }
  };

  const summary = stats?.summary || {};
  const inputClass =
    'min-h-[44px] rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3 text-base text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)] sm:text-sm';

  return (
    <AppShell fullWidth>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-4 border-b border-[var(--jilie-border)] pb-5 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--jilie-text)] sm:text-3xl">
              Dashboard{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                Admin & Moderasi
                <SquiggleUnderline color="#FFE07D" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
              </span>
            </h1>
            <p className="mt-2 text-sm text-[var(--jilie-text-secondary)]">
              Pantau aktivitas platform, tindak lanjuti laporan pelanggaran, kelola akun, dan atur master wilayah.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              loadStats();
              if (activeTab === 'users') loadUsers();
              if (activeTab === 'reports') loadReports();
              if (activeTab === 'regions') loadRegions();
            }}
            className="min-h-[44px] w-full rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-5 text-sm font-semibold text-[var(--jilie-text)] transition-all hover:border-[#5B4BDB] active:scale-[0.97] sm:w-auto"
          >
            Muat ulang data
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Bagian dashboard admin"
          className="mt-5 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:mt-6 sm:flex-wrap sm:overflow-visible"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.key);
                  setError('');
                  setSuccess('');
                }}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-bold transition-all sm:px-5 sm:text-sm ${
                  active
                    ? 'border-[#FFE07D] bg-[#FFE07D] text-[#16171F]'
                    : 'border-[var(--jilie-border)] bg-[var(--jilie-surface)] text-[var(--jilie-text-secondary)] hover:border-[#5B4BDB] hover:text-[var(--jilie-text)]'
                }`}
              >
                {tab.label}
                {tab.key === 'reports' && summary.pending_reports > 0 && (
                  <span className="ml-2 rounded-full bg-[#DC2626] px-2 py-0.5 font-mono text-xs text-white">
                    {summary.pending_reports}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-3">
          <ErrorBanner message={error} />
          <SuccessBanner message={success} />
        </div>

        {activeTab === 'overview' && (
          <div className="mt-6 space-y-6">
            {statsLoading ? (
              <LoadingState message="Memuat statistik aktivitas platform..." />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: 'Total Pengguna',
                      value: summary.total_users ?? 0,
                      sub: `${summary.active_users ?? 0} terverifikasi aktif`,
                      cardClass: 'bg-[#EAE6FD] text-[#16171F] border-transparent',
                      subClass: 'text-[#5B4BDB]',
                    },
                    {
                      label: 'Pengguna Online',
                      value: summary.online_users ?? 0,
                      sub: `${summary.in_call_users ?? 0} sedang panggilan`,
                      cardClass: 'bg-[#5B4BDB] text-white border-transparent',
                      subClass: 'text-[#EAE6FD]',
                    },
                    {
                      label: 'Total Sesi Video',
                      value: summary.total_sessions ?? 0,
                      sub: `${summary.active_sessions ?? 0} sesi berlangsung`,
                      cardClass: 'bg-[var(--jilie-surface)] text-[var(--jilie-text)] border-[var(--jilie-border)]',
                      subClass: 'text-[var(--jilie-accent-text)]',
                    },
                    {
                      label: 'Laporan & Diblokir',
                      value: summary.total_reports ?? 0,
                      sub: `${summary.pending_reports ?? 0} menunggu | ${summary.restricted_users ?? 0} dibatasi`,
                      cardClass: 'bg-[#FFE07D] text-[#16171F] border-transparent',
                      subClass: 'text-[#1E293B]',
                    },
                  ].map((card) => (
                    <div key={card.label} className={`rounded-[28px] border p-5 shadow-sm ${card.cardClass}`}>
                      <p className="text-xs font-bold uppercase tracking-wide opacity-80">{card.label}</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold">{card.value}</p>
                      <p className={`mt-1 text-xs font-semibold ${card.subClass}`}>{card.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <section className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm">
                    <h2 className="text-base font-bold text-[var(--jilie-text)]">Distribusi Pengguna Berdasarkan Negara</h2>
                    <div className="mt-4 space-y-2.5">
                      {(stats?.users_by_country || []).length === 0 ? (
                        <EmptyState title="Belum ada data negara" description="Distribusi negara akan muncul setelah pengguna mengatur lokasi profil." />
                      ) : (
                        stats.users_by_country.map((row) => (
                          <div
                            key={row.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] px-3.5 py-2.5 text-sm"
                          >
                            <span className="text-[var(--jilie-text)]">
                              <span className="mr-2 font-mono text-xs font-bold text-[var(--jilie-accent-text)]">{row.code}</span>
                              {row.name}
                            </span>
                            <span className="font-mono font-bold text-[var(--jilie-text)]">{row.users_count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm">
                    <h2 className="text-base font-bold text-[var(--jilie-text)]">Sesi Video Berdasarkan Cakupan Wilayah</h2>
                    <div className="mt-4 space-y-2.5">
                      {['city', 'province', 'country', 'global'].map((scopeKey) => (
                        <div
                          key={scopeKey}
                          className="flex items-center justify-between rounded-xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] px-3.5 py-2.5 text-sm"
                        >
                          <span className="capitalize font-medium text-[var(--jilie-text)]">{scopeKey}</span>
                          <span className="font-mono font-bold text-[var(--jilie-accent-text)]">
                            {stats?.sessions_by_scope?.[scopeKey] ?? 0} sesi
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="filter-report-status" className="text-sm font-medium text-[var(--jilie-text-secondary)]">
                Filter status:
              </label>
              <select
                id="filter-report-status"
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">Semua status</option>
                <option value="pending">Pending</option>
                <option value="reviewing">Reviewing</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>

            {reportsLoading ? (
              <LoadingState message="Memuat antrean laporan..." />
            ) : reportsData.data.length === 0 ? (
              <EmptyState title="Tidak ada laporan pada filter ini" description="Semua laporan pada kategori ini telah ditangani." />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {reportsData.data.map((rep) => (
                    <article
                      key={rep.id}
                      className="rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[var(--jilie-text)]">@{rep.reported_user?.username}</p>
                          <p className="text-xs text-[var(--jilie-text-muted)]">Pelapor: @{rep.reporter?.username}</p>
                        </div>
                        <span className="rounded-full bg-[var(--jilie-accent-soft-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--jilie-accent-soft-text)]">
                          {rep.status}
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs font-semibold text-[var(--jilie-warn-text)]">
                        Kategori: {rep.reason}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleOpenReport(rep)}
                        className="mt-3 min-h-[44px] w-full rounded-full bg-[#5B4BDB] px-4 text-xs font-bold text-white hover:bg-[#5B4BDB]"
                      >
                        Tinjau & Tindak
                      </button>
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] shadow-sm md:block">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] text-xs uppercase text-[var(--jilie-text-muted)]">
                      <tr>
                        <th className="px-4 py-3">Terlapor</th>
                        <th className="px-4 py-3">Pelapor</th>
                        <th className="px-4 py-3">Kategori</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--jilie-border)]">
                      {reportsData.data.map((rep) => (
                        <tr key={rep.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--jilie-text)]">@{rep.reported_user?.username}</p>
                            <p className="text-xs text-[var(--jilie-text-muted)]">{rep.reported_user?.account_status}</p>
                          </td>
                          <td className="px-4 py-3 text-[var(--jilie-text-secondary)]">@{rep.reporter?.username}</td>
                          <td className="px-4 py-3 font-medium text-[var(--jilie-warn-text)]">{rep.reason}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[var(--jilie-accent-soft-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--jilie-accent-soft-text)]">
                              {rep.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleOpenReport(rep)}
                              className="min-h-[44px] rounded-full bg-[#5B4BDB] px-4 text-xs font-semibold text-white hover:bg-[#5B4BDB]"
                            >
                              Tinjau & Tindak
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="admin-user-search" className="sr-only">
                Cari pengguna
              </label>
              <input
                id="admin-user-search"
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari nama, username, atau email..."
                className="min-h-[44px] w-full max-w-xs rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-4 text-sm text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)]"
              />
              <select
                aria-label="Filter status akun"
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">Semua status akun</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="banned">Banned</option>
              </select>
              <button
                type="button"
                onClick={loadUsers}
                className="min-h-[44px] rounded-full bg-[#5B4BDB] px-5 text-sm font-semibold text-white hover:bg-[#5B4BDB]"
              >
                Cari
              </button>
            </div>

            {usersLoading ? (
              <LoadingState message="Memuat daftar pengguna..." />
            ) : usersData.data.length === 0 ? (
              <EmptyState title="Tidak ada pengguna ditemukan" description="Ubah kata kunci pencarian atau filter status." />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {usersData.data.map((u) => (
                    <article
                      key={u.id}
                      className="rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--jilie-text)]">
                            {u.name} (@{u.username})
                          </p>
                          <p className="truncate text-xs text-[var(--jilie-text-muted)]">{u.email}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            u.account_status === 'active'
                              ? 'bg-[var(--jilie-success-bg)] text-[var(--jilie-success-text)]'
                              : u.account_status === 'suspended'
                              ? 'bg-[var(--jilie-warn-bg)] text-[var(--jilie-warn-text)]'
                              : 'bg-[var(--jilie-error-bg)] text-[var(--jilie-error-text)]'
                          }`}
                        >
                          {u.account_status}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[var(--jilie-text-secondary)]">
                        Wilayah:{' '}
                        {[u.profile?.city?.name, u.profile?.province?.name, u.profile?.country?.name].filter(Boolean).join(', ') || '-'}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--jilie-text-muted)]">
                        <span className="font-bold uppercase text-[var(--jilie-accent-text)]">{u.role}</span>
                        <span className="font-mono">{u.reports_received_count ?? 0} laporan</span>
                      </div>
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleOpenUserStatus(u)}
                          className="mt-3 min-h-[44px] w-full rounded-full border border-[var(--jilie-border-strong)] px-4 text-xs font-semibold text-[var(--jilie-text)] hover:border-[#5B4BDB]"
                        >
                          Ubah Status Akun
                        </button>
                      )}
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] shadow-sm md:block">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] text-xs uppercase text-[var(--jilie-text-muted)]">
                      <tr>
                        <th className="px-4 py-3">Pengguna</th>
                        <th className="px-4 py-3">Wilayah</th>
                        <th className="px-4 py-3">Peran</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Laporan</th>
                        <th className="px-4 py-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--jilie-border)]">
                      {usersData.data.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--jilie-text)]">
                              {u.name} (@{u.username})
                            </p>
                            <p className="text-xs text-[var(--jilie-text-muted)]">{u.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--jilie-text-secondary)]">
                            {[u.profile?.city?.name, u.profile?.province?.name, u.profile?.country?.name].filter(Boolean).join(', ') || '-'}
                          </td>
                          <td className="px-4 py-3 text-xs font-bold uppercase text-[var(--jilie-accent-text)]">{u.role}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                u.account_status === 'active'
                                  ? 'bg-[var(--jilie-success-bg)] text-[var(--jilie-success-text)]'
                                  : u.account_status === 'suspended'
                                  ? 'bg-[var(--jilie-warn-bg)] text-[var(--jilie-warn-text)]'
                                  : 'bg-[var(--jilie-error-bg)] text-[var(--jilie-error-text)]'
                              }`}
                            >
                              {u.account_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--jilie-text-secondary)]">
                            {u.reports_received_count ?? 0}
                          </td>
                          <td className="px-4 py-3">
                            {u.role !== 'admin' ? (
                              <button
                                type="button"
                                onClick={() => handleOpenUserStatus(u)}
                                className="min-h-[44px] rounded-full border border-[var(--jilie-border-strong)] px-3.5 text-xs font-semibold text-[var(--jilie-text)] hover:border-[#5B4BDB]"
                              >
                                Ubah Status
                              </button>
                            ) : (
                              <span className="text-xs font-medium text-[var(--jilie-text-muted)]">Admin</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'regions' && (
          <div className="mt-6">
            {regionsLoading ? (
              <LoadingState message="Memuat master wilayah..." />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                <section className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm">
                  <h2 className="text-base font-bold text-[var(--jilie-text)]">Negara ({countries.length})</h2>
                  <form onSubmit={handleAddCountry} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      required
                      maxLength={2}
                      value={newCountry.code}
                      onChange={(e) => setNewCountry((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                      placeholder="ID"
                      aria-label="Kode ISO negara"
                      className="min-h-[44px] w-16 rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-2.5 text-center font-mono text-sm uppercase text-[var(--jilie-text)]"
                    />
                    <input
                      type="text"
                      required
                      value={newCountry.name}
                      onChange={(e) => setNewCountry((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Nama negara"
                      aria-label="Nama negara"
                      className="min-h-[44px] flex-1 rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3 text-sm text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)]"
                    />
                    <button type="submit" className="min-h-[44px] rounded-full bg-[#5B4BDB] px-4 text-xs font-semibold text-white">
                      Tambah
                    </button>
                  </form>
                  <div className="mt-4 max-h-96 space-y-1.5 overflow-y-auto">
                    {countries.map((c) => (
                      <div
                        key={c.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
                          String(c.id) === selectedCountryId
                            ? 'border-[#5B4BDB] bg-[var(--jilie-accent-soft-bg)] font-semibold text-[var(--jilie-accent-soft-text)]'
                            : 'border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] text-[var(--jilie-text)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCountryId(String(c.id))}
                          className="min-h-[44px] flex-1 text-left"
                        >
                          <span className="mr-2 font-mono text-xs font-bold text-[var(--jilie-accent-text)]">{c.code}</span>
                          {c.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRegion('country', c.id)}
                          className="ml-2 min-h-[44px] px-2.5 text-xs font-semibold text-[#DC2626] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm">
                  <h2 className="text-base font-bold text-[var(--jilie-text)]">Provinsi ({provinces.length})</h2>
                  <form onSubmit={handleAddProvince} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      required
                      value={newProvince.name}
                      onChange={(e) => setNewProvince((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Nama provinsi baru"
                      aria-label="Nama provinsi"
                      className="min-h-[44px] flex-1 rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3 text-sm text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)]"
                    />
                    <button
                      type="submit"
                      disabled={!selectedCountryId}
                      className="min-h-[44px] rounded-full bg-[#5B4BDB] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Tambah
                    </button>
                  </form>
                  <div className="mt-4 max-h-96 space-y-1.5 overflow-y-auto">
                    {provinces.map((p) => (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
                          String(p.id) === selectedProvinceId
                            ? 'border-[#5B4BDB] bg-[var(--jilie-accent-soft-bg)] font-semibold text-[var(--jilie-accent-soft-text)]'
                            : 'border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] text-[var(--jilie-text)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProvinceId(String(p.id))}
                          className="min-h-[44px] flex-1 text-left"
                        >
                          {p.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRegion('province', p.id)}
                          className="ml-2 min-h-[44px] px-2.5 text-xs font-semibold text-[#DC2626] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm">
                  <h2 className="text-base font-bold text-[var(--jilie-text)]">Kabupaten / Kota ({cities.length})</h2>
                  <form onSubmit={handleAddCity} className="mt-3 flex gap-2">
                    <select
                      aria-label="Tipe wilayah"
                      value={newCity.type}
                      onChange={(e) => setNewCity((p) => ({ ...p, type: e.target.value }))}
                      className="min-h-[44px] rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-2 text-xs text-[var(--jilie-text)]"
                    >
                      <option value="kota">Kota</option>
                      <option value="kabupaten">Kab</option>
                      <option value="city">City</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={newCity.name}
                      onChange={(e) => setNewCity((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Nama kab/kota"
                      aria-label="Nama kabupaten atau kota"
                      className="min-h-[44px] flex-1 rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3 text-sm text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)]"
                    />
                    <button
                      type="submit"
                      disabled={!selectedProvinceId}
                      className="min-h-[44px] rounded-full bg-[#5B4BDB] px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Tambah
                    </button>
                  </form>
                  <div className="mt-4 max-h-96 space-y-1.5 overflow-y-auto">
                    {cities.map((city) => (
                      <div
                        key={city.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] px-3 py-2 text-sm text-[var(--jilie-text)]"
                      >
                        <span className="py-2">{city.name}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRegion('city', city.id)}
                          className="ml-2 min-h-[44px] px-2.5 text-xs font-semibold text-[#DC2626] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(statusModalUser)}
        onClose={() => setStatusModalUser(null)}
        title={`Atur Status Akun: @${statusModalUser?.username || ''}`}
        description="Suspend atau Ban akan memutus sesi aktif pengguna seketika."
      >
        <form onSubmit={handleSaveUserStatus} className="space-y-4">
          <div>
            <label htmlFor="admin-status-select" className="block text-sm font-semibold text-[var(--jilie-text)]">
              Status Akun
            </label>
            <select
              id="admin-status-select"
              value={statusForm.account_status}
              onChange={(e) => setStatusForm((p) => ({ ...p, account_status: e.target.value }))}
              className={`mt-1.5 w-full ${inputClass}`}
            >
              <option value="active">Active (Aktifkan kembali)</option>
              <option value="suspended">Suspended (Tangguhkan sementara)</option>
              <option value="banned">Banned (Blokir permanen)</option>
            </select>
          </div>
          {statusForm.account_status === 'suspended' && (
            <div>
              <label htmlFor="admin-suspend-until" className="block text-sm font-semibold text-[var(--jilie-text)]">
                Ditangguhkan Hingga
              </label>
              <input
                id="admin-suspend-until"
                type="datetime-local"
                required
                value={statusForm.suspended_until}
                onChange={(e) => setStatusForm((p) => ({ ...p, suspended_until: e.target.value }))}
                className={`mt-1.5 w-full ${inputClass}`}
              />
            </div>
          )}
          {statusForm.account_status !== 'active' && (
            <div>
              <label htmlFor="admin-ban-reason" className="block text-sm font-semibold text-[var(--jilie-text)]">
                Alasan Moderasi
              </label>
              <textarea
                id="admin-ban-reason"
                rows={3}
                required
                value={statusForm.ban_reason}
                onChange={(e) => setStatusForm((p) => ({ ...p, ban_reason: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] p-3 text-sm text-[var(--jilie-text)]"
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusModalUser(null)}
              className="min-h-[44px] rounded-full border border-[var(--jilie-border-strong)] px-4 text-sm text-[var(--jilie-text)]"
            >
              Batal
            </button>
            <button type="submit" className="min-h-[44px] rounded-full bg-[#5B4BDB] px-5 text-sm font-semibold text-white hover:bg-[#5B4BDB]">
              Simpan Status
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewReport)}
        onClose={() => setReviewReport(null)}
        title={`Tinjau Laporan #${reviewReport?.id || ''}`}
        description={`Terlapor: @${reviewReport?.reported_user?.username || ''} | Alasan: ${reviewReport?.reason || ''}`}
        maxWidth="max-w-2xl"
      >
        {reviewReport && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-3.5 text-sm text-[var(--jilie-text-secondary)]">
              <p className="text-xs font-bold uppercase text-[var(--jilie-text-muted)]">Deskripsi Pelapor</p>
              <p className="mt-1">{reviewReport.description || 'Tidak ada catatan tambahan.'}</p>
            </div>

            {reviewReport.video_session?.messages?.length > 0 && (
              <div className="max-h-40 overflow-y-auto rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-3.5 text-xs">
                <p className="mb-2 font-bold uppercase text-[var(--jilie-text-muted)]">Log Pesan Teks Sesi</p>
                <div className="space-y-1.5">
                  {reviewReport.video_session.messages.map((m) => (
                    <p key={m.id} className={m.is_flagged ? 'text-[var(--jilie-error-text)]' : 'text-[var(--jilie-text)]'}>
                      <span className="font-semibold">@{m.sender?.username}:</span> {m.message}{' '}
                      {m.is_flagged && <span className="rounded bg-[#DC2626] px-1 text-[10px] text-white">flagged</span>}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-status" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Status Laporan
                  </label>
                  <select
                    id="rev-status"
                    value={reviewForm.status}
                    onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}
                    className={`mt-1.5 w-full ${inputClass}`}
                  >
                    <option value="reviewing">Reviewing</option>
                    <option value="resolved">Resolved</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rev-action" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Tindakan ke Akun Terlapor
                  </label>
                  <select
                    id="rev-action"
                    value={reviewForm.action_taken}
                    onChange={(e) => setReviewForm((p) => ({ ...p, action_taken: e.target.value }))}
                    className={`mt-1.5 w-full ${inputClass}`}
                  >
                    <option value="none">Tidak ada tindakan</option>
                    <option value="warning">Peringatan tercatat</option>
                    <option value="suspended">Suspend akun</option>
                    <option value="banned">Ban permanen</option>
                  </select>
                </div>
              </div>

              {reviewForm.action_taken === 'suspended' && (
                <div>
                  <label htmlFor="rev-until" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Suspend Hingga
                  </label>
                  <input
                    id="rev-until"
                    type="datetime-local"
                    required
                    value={reviewForm.suspended_until}
                    onChange={(e) => setReviewForm((p) => ({ ...p, suspended_until: e.target.value }))}
                    className={`mt-1.5 w-full ${inputClass}`}
                  />
                </div>
              )}

              <div>
                <label htmlFor="rev-notes" className="block text-sm font-semibold text-[var(--jilie-text)]">
                  Catatan Moderator
                </label>
                <textarea
                  id="rev-notes"
                  rows={2}
                  value={reviewForm.moderator_notes}
                  onChange={(e) => setReviewForm((p) => ({ ...p, moderator_notes: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] p-3 text-sm text-[var(--jilie-text)]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewReport(null)}
                  className="min-h-[44px] rounded-full border border-[var(--jilie-border-strong)] px-4 text-sm text-[var(--jilie-text)]"
                >
                  Batal
                </button>
                <button type="submit" className="min-h-[44px] rounded-full bg-[#5B4BDB] px-5 text-sm font-semibold text-white hover:bg-[#5B4BDB]">
                  Simpan Keputusan
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
