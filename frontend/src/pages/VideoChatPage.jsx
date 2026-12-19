import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVideoChatEngine } from '../hooks/useVideoChatEngine';
import { profileApi, safetyApi } from '../api/services';
import { extractApiError } from '../api/client';
import { AppShell } from '../components/layout/AppShell';
import { Modal } from '../components/common/Modal';
import { ConcentricRings, ScallopBadge, SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { ErrorBanner, SuccessBanner, UserAvatar } from '../components/common/StateViews';
import {
  BlockIcon,
  ChatIcon,
  FlagIcon,
  GlobePinIcon,
  MicIcon,
  MicOffIcon,
  NextIcon,
  PlayIcon,
  SendIcon,
  ShieldIcon,
  StopIcon,
  VideoIcon,
  VideoOffIcon,
} from '../components/icons/Icons';

const SCOPE_OPTIONS = [
  { value: 'city', label: 'Kabupaten / Kota', hint: 'Negara, provinsi, dan kab/kota sama' },
  { value: 'province', label: 'Provinsi', hint: 'Negara dan provinsi sama' },
  { value: 'country', label: 'Negara', hint: 'Negara yang sama' },
  { value: 'global', label: 'Global', hint: 'Seluruh negara aktif' },
];

const REPORT_REASONS = [
  { value: 'nudity_sexual', label: 'Konten seksual / ketelanjangan' },
  { value: 'harassment', label: 'Pelecehan atau intimidasi' },
  { value: 'hate_speech', label: 'Ujaran kebencian' },
  { value: 'spam_scam', label: 'Spam / promosi penipuan' },
  { value: 'underage', label: 'Dugaan pengguna di bawah umur (18-)' },
  { value: 'violence', label: 'Kekerasan atau ancaman' },
  { value: 'impersonation', label: 'Peniruan identitas' },
  { value: 'other', label: 'Pelanggaran lainnya' },
];

const STORAGE_VIDEO_DEVICE_KEY = 'jilie_video_device_id';
const STORAGE_AUDIO_DEVICE_KEY = 'jilie_audio_device_id';

export function VideoChatPage() {
  const { user, token, setUser } = useAuth();
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const chatScrollRef = useRef(null);
  const pipContainerRef = useRef(null);

  const eligibility = user?.video_chat_eligibility || { eligible: false, checks: {} };
  const realtimeEngine = useVideoChatEngine({
    token,
    user,
    enabled: Boolean(token && eligibility.eligible),
  });

  const [scope, setScope] = useState(user?.profile?.preferred_scope || 'country');
  const [localStream, setLocalStream] = useState(null);
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(() => localStorage.getItem(STORAGE_VIDEO_DEVICE_KEY) || '');
  const [selectedAudioId, setSelectedAudioId] = useState(() => localStorage.getItem(STORAGE_AUDIO_DEVICE_KEY) || '');
  const [deviceMenuTab, setDeviceMenuTab] = useState(null);
  const [switchingDevice, setSwitchingDevice] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [consentPendingStart, setConsentPendingStart] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(Boolean(user?.profile?.privacy?.allow_text_chat ?? true));
  const [draftMessage, setDraftMessage] = useState('');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: 'harassment', description: '', also_block: true });
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (user?.profile?.preferred_scope) {
      setScope(user.profile.preferred_scope);
    }
    if (typeof user?.profile?.privacy?.allow_text_chat === 'boolean') {
      setChatEnabled(user.profile.privacy.allow_text_chat);
    }
  }, [user?.profile?.preferred_scope, user?.profile?.privacy?.allow_text_chat]);

  const engineState = realtimeEngine?.status || 'idle';
  const transitionMode = realtimeEngine?.transitionMode || null;
  const socketConnected = realtimeEngine?.socketConnected ?? false;
  const partner = realtimeEngine?.partner || null;
  const sessionUuid = realtimeEngine?.sessionUuid || null;
  const remoteStream = realtimeEngine?.remoteStream || null;
  const messages = realtimeEngine?.messages || [];
  const unreadCount = realtimeEngine?.unreadCount || 0;
  const searchTimedOut = realtimeEngine?.searchTimedOut || false;
  const engineNotice = realtimeEngine?.notice || '';
  const engineError = realtimeEngine?.error || '';
  const partnerChatDisabled = realtimeEngine?.partnerChatDisabled || false;
  const callSeconds = realtimeEngine?.callSeconds || 0;
  const searchSeconds = realtimeEngine?.searchSeconds || 0;

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (chatOpen) {
      realtimeEngine?.clearUnread?.();
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    }
  }, [chatOpen, messages.length, realtimeEngine]);

  const refreshMediaDevices = useCallback(async (streamForActiveSync = null) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((d) => d.kind === 'videoinput');
      const mics = devices.filter((d) => d.kind === 'audioinput');
      setVideoDevices(cameras);
      setAudioDevices(mics);

      const activeStream = streamForActiveSync || localStream;
      const activeVideoId = activeStream?.getVideoTracks?.()[0]?.getSettings?.()?.deviceId;
      const activeAudioId = activeStream?.getAudioTracks?.()[0]?.getSettings?.()?.deviceId;

      if (activeVideoId) {
        setSelectedVideoId(activeVideoId);
        localStorage.setItem(STORAGE_VIDEO_DEVICE_KEY, activeVideoId);
      } else if (cameras.length > 0 && !cameras.some((c) => c.deviceId === selectedVideoId)) {
        setSelectedVideoId(cameras[0].deviceId);
      }

      if (activeAudioId) {
        setSelectedAudioId(activeAudioId);
        localStorage.setItem(STORAGE_AUDIO_DEVICE_KEY, activeAudioId);
      } else if (mics.length > 0 && !mics.some((m) => m.deviceId === selectedAudioId)) {
        setSelectedAudioId(mics[0].deviceId);
      }
    } catch {
      // Ignore enumeration errors before permission is granted.
    }
  }, [localStream, selectedVideoId, selectedAudioId]);

  useEffect(() => {
    refreshMediaDevices();
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.addEventListener) return undefined;

    const handleDeviceChange = () => {
      refreshMediaDevices();
    };
    mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => mediaDevices.removeEventListener('devicechange', handleDeviceChange);
  }, [refreshMediaDevices]);

  useEffect(() => {
    if (!deviceMenuTab) return undefined;
    const handlePointerDown = (event) => {
      if (pipContainerRef.current && !pipContainerRef.current.contains(event.target)) {
        setDeviceMenuTab(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setDeviceMenuTab(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [deviceMenuTab]);

  const stopLocalMedia = useCallback(() => {
    setLocalStream((prev) => {
      if (prev) {
        prev.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopLocalMedia();
    };
  }, [stopLocalMedia]);

  const acquireLocalMedia = useCallback(async (overrideDevices = {}) => {
    if (localStream && !overrideDevices.forceNew) return localStream;
    setMediaError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaError('Browser tidak mendukung akses kamera/mikrofon atau halaman belum berjalan di konteks aman (HTTPS / localhost).');
      return null;
    }

    const targetVideoId = overrideDevices.videoDeviceId ?? selectedVideoId;
    const targetAudioId = overrideDevices.audioDeviceId ?? selectedAudioId;

    const videoConstraint = targetVideoId
      ? { deviceId: { exact: targetVideoId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' };

    const audioConstraint = targetAudioId
      ? { deviceId: { exact: targetAudioId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: audioConstraint });
      } catch (exactErr) {
        // Fall back to default devices if a saved external/virtual device is no longer attached.
        if ((exactErr?.name === 'OverconstrainedError' || exactErr?.name === 'NotFoundError') && (targetVideoId || targetAudioId)) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          });
        } else {
          throw exactErr;
        }
      }

      setLocalStream(stream);
      setMicMuted(false);
      setCamOff(false);
      await refreshMediaDevices(stream);
      return stream;
    } catch (err) {
      if (err?.name === 'NotAllowedError') {
        setMediaError('Izin kamera atau mikrofon ditolak oleh browser. Aktifkan izin perangkat pada address bar lalu coba lagi.');
      } else if (err?.name === 'NotFoundError') {
        setMediaError('Kamera atau mikrofon tidak ditemukan pada perangkat ini.');
      } else {
        setMediaError('Tidak dapat mengakses kamera/mikrofon. Pastikan tidak sedang dipakai aplikasi lain.');
      }
      return null;
    }
  }, [localStream, selectedVideoId, selectedAudioId, refreshMediaDevices]);

  const handleSelectVideoDevice = async (deviceId) => {
    setMediaError('');

    if (!deviceId) {
      await acquireLocalMedia({ forceNew: true });
      return;
    }

    setSelectedVideoId(deviceId);
    localStorage.setItem(STORAGE_VIDEO_DEVICE_KEY, deviceId);

    if (!localStream) {
      await acquireLocalMedia({ videoDeviceId: deviceId, forceNew: true });
      setDeviceMenuTab(null);
      return;
    }

    setSwitchingDevice(true);
    try {
      // Release current camera first so Windows drivers do not reject switching between devices.
      localStream.getVideoTracks().forEach((track) => track.stop());

      const videoOnlyStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      const newVideoTrack = videoOnlyStream.getVideoTracks()[0];
      if (!newVideoTrack) throw new Error('Track video baru tidak tersedia.');

      const preservedAudioTracks = localStream.getAudioTracks();
      const updatedStream = new MediaStream([newVideoTrack, ...preservedAudioTracks]);

      setLocalStream(updatedStream);
      setCamOff(false);
      await realtimeEngine?.replaceLocalTrack?.('video', newVideoTrack, updatedStream);
      await refreshMediaDevices(updatedStream);
      setDeviceMenuTab(null);
    } catch {
      setMediaError('Gagal berpindah ke kamera tersebut. Pastikan kamera aktif (misal Start Virtual Camera di OBS) dan tidak dipakai aplikasi lain.');
    } finally {
      setSwitchingDevice(false);
    }
  };

  const handleSelectAudioDevice = async (deviceId) => {
    setMediaError('');

    if (!deviceId) {
      await acquireLocalMedia({ forceNew: true });
      return;
    }

    setSelectedAudioId(deviceId);
    localStorage.setItem(STORAGE_AUDIO_DEVICE_KEY, deviceId);

    if (!localStream) {
      await acquireLocalMedia({ audioDeviceId: deviceId, forceNew: true });
      setDeviceMenuTab(null);
      return;
    }

    setSwitchingDevice(true);
    try {
      localStream.getAudioTracks().forEach((track) => track.stop());

      const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });

      const newAudioTrack = audioOnlyStream.getAudioTracks()[0];
      if (!newAudioTrack) throw new Error('Track mikrofon baru tidak tersedia.');
      newAudioTrack.enabled = !micMuted;

      const preservedVideoTracks = localStream.getVideoTracks();
      const updatedStream = new MediaStream([...preservedVideoTracks, newAudioTrack]);

      setLocalStream(updatedStream);
      await realtimeEngine?.replaceLocalTrack?.('audio', newAudioTrack, updatedStream);
      await refreshMediaDevices(updatedStream);
      setDeviceMenuTab(null);
    } catch {
      setMediaError('Gagal berpindah ke mikrofon tersebut. Periksa koneksi perangkat audio Anda.');
    } finally {
      setSwitchingDevice(false);
    }
  };

  const handleOpenDeviceMenu = async (tab) => {
    const nextTab = deviceMenuTab === tab ? null : tab;
    setDeviceMenuTab(nextTab);
    if (nextTab) {
      await refreshMediaDevices();
    }
  };

  const scopeRequirementError = (() => {
    const profile = user?.profile;
    if (scope === 'city' && (!profile?.country_id || !profile?.province_id || !profile?.city_id)) {
      return 'Lengkapi Negara, Provinsi, dan Kabupaten/Kota di halaman Profil untuk menggunakan filter Kabupaten/Kota.';
    }
    if (scope === 'province' && (!profile?.country_id || !profile?.province_id)) {
      return 'Lengkapi Negara dan Provinsi di halaman Profil untuk menggunakan filter Provinsi.';
    }
    if (scope === 'country' && !profile?.country_id) {
      return 'Pilih Negara di halaman Profil untuk menggunakan filter Negara.';
    }
    return '';
  })();

  const handleStart = async () => {
    setActionError('');
    setNotice('');

    if (scopeRequirementError) {
      setActionError(scopeRequirementError);
      return;
    }

    if (!user?.profile?.media_consent_acknowledged_at && !localStream) {
      setConsentPendingStart(true);
      setConsentModalOpen(true);
      return;
    }

    const stream = await acquireLocalMedia();
    if (!stream) return;

    if (realtimeEngine?.startMatching) {
      await realtimeEngine.startMatching({ scope, localStream: stream });
    } else {
      setNotice('Kamera lokal aktif. Server signaling Socket.IO & WebRTC akan dihubungkan pada tahap berikutnya.');
    }
  };

  const handleAcceptMediaConsent = async () => {
    setConsentModalOpen(false);
    try {
      const result = await profileApi.acknowledgeMediaConsent();
      setUser(result.user);
    } catch {
      // Proceed locally if consent API transiently fails.
    }

    const stream = await acquireLocalMedia();
    if (stream && consentPendingStart && realtimeEngine?.startMatching) {
      await realtimeEngine.startMatching({ scope, localStream: stream });
    }
    setConsentPendingStart(false);
  };

  const handleNext = async () => {
    setActionError('');
    if (scopeRequirementError) {
      setActionError(scopeRequirementError);
      return;
    }
    const stream = localStream || (await acquireLocalMedia());
    if (!stream) return;
    realtimeEngine?.nextPartner?.({ scope, localStream: stream });
  };

  const handleStop = () => {
    realtimeEngine?.stopAll?.();
    stopLocalMedia();
    setNotice('Sesi dihentikan dan kamera dimatikan.');
  };

  const handleToggleMic = () => {
    if (!localStream) return;
    const nextMuted = !micMuted;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
  };

  const handleToggleCamera = () => {
    if (!localStream) return;
    const nextOff = !camOff;
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = !nextOff;
    });
    setCamOff(nextOff);
  };

  const handleToggleChatSetting = () => {
    const nextEnabled = !chatEnabled;
    setChatEnabled(nextEnabled);
    realtimeEngine?.toggleChatEnabled?.(nextEnabled);
    profileApi
      .updatePrivacy({ allow_text_chat: nextEnabled })
      .then((res) => setUser(res.user))
      .catch(() => {});
  };

  const handleSendChat = (event) => {
    event.preventDefault();
    const trimmed = draftMessage.trim();
    if (!trimmed || !chatEnabled || partnerChatDisabled || !sessionUuid) return;
    realtimeEngine?.sendMessage?.(trimmed);
    setDraftMessage('');
  };

  const handleSubmitReport = async (event) => {
    event.preventDefault();
    if (!partner?.id) return;
    setSafetyBusy(true);
    setActionError('');

    try {
      await safetyApi.report({
        reported_user_id: partner.id,
        session_uuid: sessionUuid,
        reason: reportForm.reason,
        description: reportForm.description || null,
        also_block: reportForm.also_block,
      });
      setReportModalOpen(false);
      setReportForm({ reason: 'harassment', description: '', also_block: true });
      realtimeEngine?.handleSafetyTerminated?.('reported');
      setNotice('Laporan dikirim ke moderator dan sesi langsung dihentikan.');
    } catch (err) {
      setActionError(extractApiError(err, 'Gagal mengirim laporan.'));
    } finally {
      setSafetyBusy(false);
    }
  };

  const handleConfirmBlock = async () => {
    if (!partner?.id) return;
    setSafetyBusy(true);
    setActionError('');

    try {
      await safetyApi.block({
        blocked_user_id: partner.id,
        session_uuid: sessionUuid,
        reason: 'Diblokir dari ruang video chat',
      });
      setBlockModalOpen(false);
      realtimeEngine?.handleSafetyTerminated?.('blocked');
      setNotice('Pengguna telah diblokir dan tidak akan dipertemukan lagi.');
    } catch (err) {
      setActionError(extractApiError(err, 'Gagal memblokir pengguna.'));
    } finally {
      setSafetyBusy(false);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const partnerLocationText = (() => {
    if (!partner?.location) return '';
    return [partner.location.city, partner.location.province, partner.location.country].filter(Boolean).join(', ');
  })();

  const isSearching = engineState === 'searching';
  const isConnecting = engineState === 'connecting';
  const isInCall = engineState === 'in_call';
  const isActiveFlow = isSearching || isConnecting || isInCall;

  if (!eligibility.eligible) {
    const checks = eligibility.checks || {};
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
          <div className="rounded-2xl border border-[#2563EB]/50 bg-[#0E1525] p-6 sm:p-8">
            <div className="flex items-center gap-3 text-[#60A5FA]">
              <ShieldIcon className="h-6 w-6" />
              <h1 className="text-xl font-bold text-[#F8FAFC]">Verifikasi Keamanan Diperlukan</h1>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Jilie bukan layanan video chat anonim bebas. Lengkapi semua persyaratan berikut sebelum masuk ke antrean panggilan:
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              {[
                { ok: checks.account_active, label: 'Status akun aktif (tidak sedang ditangguhkan atau diblokir)' },
                { ok: checks.email_verified, label: 'Alamat email sudah terverifikasi' },
                { ok: checks.age_verified, label: 'Pemeriksaan usia minimal 18 tahun selesai' },
                { ok: checks.safety_policy_accepted, label: 'Kebijakan keamanan dan pedoman komunitas disetujui' },
                { ok: checks.location_configured, label: 'Wilayah profil (minimal negara) sudah dipilih' },
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#1C2A45] bg-[#0A101D] px-4 py-3"
                >
                  <span className="text-[#E2E8F0]">{item.label}</span>
                  <span
                    className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      item.ok ? 'bg-[#0B2620] text-[#6EE7B7]' : 'bg-[#291B0A] text-[#FCD34D]'
                    }`}
                  >
                    {item.ok ? 'Lengkap' : 'Belum'}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap gap-3">
              {!checks.email_verified && (
                <Link
                  to="/profile"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Verifikasi Email di Profil
                </Link>
              )}
              <Link
                to="/settings"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#26385C] bg-[#0A101D] px-5 text-sm font-medium text-[#E2E8F0] hover:border-[#3B82F6]"
              >
                Lengkapi Usia & Lokasi di Pengaturan
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const activeScopeOption = SCOPE_OPTIONS.find((s) => s.value === scope) || SCOPE_OPTIONS[0];
  const isSkippingTransition = transitionMode === 'skipping_self' || transitionMode === 'skipped_by_partner';

  return (
    <AppShell fullWidth hideFooter>
      <div className="mx-auto flex h-[calc(100dvh-4.5rem)] max-w-[1600px] flex-col gap-3 p-3 sm:p-4 lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {(mediaError || actionError || engineError) && (
            <ErrorBanner message={mediaError || actionError || engineError} />
          )}
          {(notice || engineNotice) && !mediaError && !actionError && !engineError && (
            <SuccessBanner message={notice || engineNotice} />
          )}

          <div className="relative flex min-h-[360px] flex-1 items-center justify-center overflow-hidden rounded-[28px] border border-[#223354] bg-[#080E1C]">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              width={1280}
              height={720}
              className={`h-full w-full object-cover ${remoteStream && !isSkippingTransition ? 'block' : 'hidden'}`}
            />

            {(!remoteStream || isSkippingTransition) && (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden px-6 text-center">
                {(isSkippingTransition || isSearching || isConnecting) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#3B82F6]/14 to-transparent animate-jilie-sweep"
                  />
                )}

                {isSkippingTransition ? (
                  <div key={transitionMode} role="status" aria-live="polite" className="animate-jilie-stage-enter relative z-10 mx-auto max-w-md">
                    <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-full border-2 animate-jilie-radar ${
                          transitionMode === 'skipped_by_partner' ? 'border-[#FACC15]' : 'border-[#3B82F6]'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-[#60A5FA] animate-jilie-radar-delay"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-2 rounded-full border-2 border-dashed border-[#60A5FA]/70 animate-jilie-orbit"
                      />
                      <ScallopBadge
                        bg={transitionMode === 'skipped_by_partner' ? '#FACC15' : '#1D4ED8'}
                        className="h-16 w-16"
                      >
                        <NextIcon
                          className={`h-7 w-7 ${
                            transitionMode === 'skipped_by_partner' ? 'text-[#091229]' : 'text-white'
                          }`}
                        />
                      </ScallopBadge>
                    </div>

                    <span
                      className={`mt-5 inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold ${
                        transitionMode === 'skipped_by_partner'
                          ? 'bg-[#FACC15] text-[#091229]'
                          : 'bg-[#DBEAFE] text-[#091229]'
                      }`}
                    >
                      {transitionMode === 'skipped_by_partner'
                        ? 'Partner melewati sesi'
                        : 'Berpindah ke lawan bicara berikutnya'}
                    </span>

                    <h1 className="mt-3 text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
                      {transitionMode === 'skipped_by_partner' ? (
                        <>
                          Mencarikan{' '}
                          <span className="font-serif-accent font-normal text-[#FACC15]">pasangan baru</span>...
                        </>
                      ) : (
                        <>
                          Mengganti{' '}
                          <span className="font-serif-accent font-normal text-[#60A5FA]">lawan bicara</span>...
                        </>
                      )}
                    </h1>

                    <p className="mt-2 text-sm text-[#CBD5E1]">
                      {transitionMode === 'skipped_by_partner'
                        ? `Partner beralih ke sesi lain. Jilie otomatis mencari pengganti di cakupan ${activeScopeOption.label}.`
                        : `Menutup koneksi sebelumnya dan menyambungkan ke antrean ${activeScopeOption.label}.`}
                    </p>
                  </div>
                ) : isSearching ? (
                  <div role="status" aria-live="polite" className="animate-jilie-stage-enter relative z-10 mx-auto max-w-md">
                    <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
                      <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-[#3B82F6] animate-jilie-radar" />
                      <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-[#93C5FD] animate-jilie-radar-delay" />
                      <span aria-hidden="true" className="absolute inset-2 rounded-full border-2 border-dashed border-[#60A5FA]/65 animate-jilie-orbit" />
                      <ScallopBadge bg="#1D4ED8" className="h-16 w-16">
                        <GlobePinIcon className="h-7 w-7 text-white" />
                      </ScallopBadge>
                    </div>

                    <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/60 bg-[#122244] px-3.5 py-1 text-xs font-semibold text-[#DBEAFE]">
                      <span>#{activeScopeOption.label}</span>
                      <span className="font-mono text-[#FACC15]">{formatTimer(searchSeconds)}</span>
                    </div>

                    <h1 className="mt-3 text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
                      Mencari{' '}
                      <span className="font-serif-accent font-normal text-[#60A5FA]">lawan bicara</span>...
                    </h1>
                    <p className="mt-1.5 text-sm text-[#CBD5E1]">
                      Mesin pencocokan regional sedang memindai pengguna aktif sesuai filter wilayah Anda.
                    </p>

                    {searchTimedOut && (
                      <div className="mt-4 rounded-2xl border border-[#FACC15]/50 bg-[#0D162B] p-4 text-xs text-[#E2E8F0]">
                        <p>Belum ada partner online pada cakupan {activeScopeOption.label}. Perluas cakupan agar lebih cepat bertemu.</p>
                        {scope !== 'global' && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextScope = scope === 'city' ? 'province' : scope === 'province' ? 'country' : 'global';
                              setScope(nextScope);
                              realtimeEngine?.updateQueueScope?.(nextScope);
                            }}
                            className="mt-3 min-h-[44px] rounded-full bg-[#FACC15] px-5 text-xs font-bold text-[#091229] hover:bg-[#FDE047]"
                          >
                            Perluas cakupan sekarang
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : isConnecting ? (
                  <div role="status" aria-live="polite" className="animate-jilie-stage-enter relative z-10 mx-auto max-w-md">
                    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                      <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-[#FACC15] animate-jilie-radar" />
                      <span aria-hidden="true" className="absolute inset-1 rounded-full border-2 border-[#3B82F6] border-t-transparent animate-jilie-orbit" />
                      <UserAvatar src={partner?.avatar_url} name={partner?.display_name} size="lg" />
                    </div>
                    <span className="mt-4 inline-flex rounded-full bg-[#DBEAFE] px-3.5 py-1 text-xs font-bold text-[#091229]">
                      Partner ditemukan
                    </span>
                    <h1 className="mt-2.5 text-2xl font-extrabold text-[#F8FAFC]">
                      Menyambungkan dengan{' '}
                      <span className="font-serif-accent font-normal text-[#FACC15]">
                        {partner?.display_name || 'partner'}
                      </span>
                    </h1>
                    <p className="mt-1.5 text-sm text-[#CBD5E1]">
                      Menyiapkan jalur video & audio WebRTC peer-to-peer...
                    </p>
                  </div>
                ) : (
                  <div className="relative z-10 mx-auto max-w-md">
                    <ConcentricRings color="#1D4ED8" className="pointer-events-none mx-auto mb-4 h-20 w-20 opacity-90" />
                    <h1 className="text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
                      Siap{' '}
                      <span className="relative inline-block font-serif-accent font-normal text-[#60A5FA]">
                        ngobrol
                        <SquiggleUnderline color="#FACC15" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
                      </span>{' '}
                      di Jilie?
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                      Pilih jangkauan wilayah di panel samping lalu tekan <strong className="text-white">Start</strong> untuk mulai mencari lawan bicara secara langsung.
                    </p>
                    <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#223354] bg-[#0D1528] px-3.5 py-1.5 font-mono text-xs text-[#93C5FD]">
                      Status signaling: {socketConnected ? 'Terhubung' : 'Menyambungkan...'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {partner && (isConnecting || isInCall) && !isSkippingTransition && (
              <div className="absolute left-3 top-3 z-10 flex items-center gap-2.5 rounded-full border border-[#263B63] bg-[#070C18]/85 py-1.5 pl-2 pr-4 backdrop-blur-md">
                <UserAvatar src={partner.avatar_url} name={partner.display_name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#F8FAFC]">{partner.display_name}</p>
                  <p className="truncate text-xs text-[#93C5FD]">
                    {partnerLocationText || 'Lokasi disembunyikan oleh pengguna'}
                  </p>
                </div>
                {isInCall && (
                  <span className="ml-2 rounded-full bg-[#0B2620] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#6EE7B7]">
                    {formatTimer(callSeconds)}
                  </span>
                )}
              </div>
            )}

            <div
              ref={pipContainerRef}
              className={`group absolute bottom-20 right-3 aspect-video w-40 sm:bottom-22 sm:w-56 ${
                deviceMenuTab ? 'z-30' : 'z-10'
              }`}
            >
              {deviceMenuTab && (
                <div
                  role="dialog"
                  aria-label="Pilih perangkat kamera dan mikrofon"
                  className="absolute bottom-full right-0 mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#26385C] bg-[#0B1222]/95 p-3 shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-center gap-1.5 border-b border-[#1D2B47] pb-2.5">
                    <button
                      type="button"
                      onClick={() => setDeviceMenuTab('video')}
                      className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                        deviceMenuTab === 'video'
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#121D34] text-[#CBD5E1] hover:bg-[#192846]'
                      }`}
                    >
                      <VideoIcon className="h-3.5 w-3.5" />
                      <span>Kamera ({videoDevices.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeviceMenuTab('audio')}
                      className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                        deviceMenuTab === 'audio'
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#121D34] text-[#CBD5E1] hover:bg-[#192846]'
                      }`}
                    >
                      <MicIcon className="h-3.5 w-3.5" />
                      <span>Mikrofon ({audioDevices.length})</span>
                    </button>
                  </div>

                  <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-0.5">
                    {!localStream && !videoDevices.some((d) => d.label) && !audioDevices.some((d) => d.label) ? (
                      <div className="space-y-2 px-1 py-2 text-center">
                        <p className="text-xs text-[#94A3B8]">
                          Izinkan akses kamera & mikrofon dulu agar browser menampilkan nama perangkat (misal Integrated Camera / OBS).
                        </p>
                        <button
                          type="button"
                          onClick={() => acquireLocalMedia({ forceNew: true })}
                          className="min-h-[40px] w-full rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                        >
                          Aktifkan Preview & Muat Perangkat
                        </button>
                      </div>
                    ) : deviceMenuTab === 'video' ? (
                      videoDevices.length === 0 ? (
                        <p className="px-2 py-3 text-xs text-[#94A3B8]">
                          Belum ada daftar kamera. Klik Start atau muat ulang perangkat setelah memberi izin browser.
                        </p>
                      ) : (
                        videoDevices.map((device, index) => {
                          const isSelected = device.deviceId === selectedVideoId;
                          const label = device.label || `Kamera ${index + 1}`;
                          return (
                            <button
                              key={device.deviceId || index}
                              type="button"
                              disabled={switchingDevice}
                              onClick={() => handleSelectVideoDevice(device.deviceId)}
                              className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors disabled:opacity-60 ${
                                isSelected
                                  ? 'border-[#2563EB] bg-[#16274A] font-semibold text-white'
                                  : 'border-transparent bg-[#0E1628] text-[#CBD5E1] hover:border-[#26385C] hover:bg-[#142038]'
                              }`}
                            >
                              <span className="truncate">{label}</span>
                              {isSelected && (
                                <span className="shrink-0 rounded bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  Aktif
                                </span>
                              )}
                            </button>
                          );
                        })
                      )
                    ) : audioDevices.length === 0 ? (
                      <p className="px-2 py-3 text-xs text-[#94A3B8]">
                        Belum ada daftar mikrofon. Beri izin mikrofon di browser lalu muat ulang perangkat.
                      </p>
                    ) : (
                      audioDevices.map((device, index) => {
                        const isSelected = device.deviceId === selectedAudioId;
                        const label = device.label || `Mikrofon ${index + 1}`;
                        return (
                          <button
                            key={device.deviceId || index}
                            type="button"
                            disabled={switchingDevice}
                            onClick={() => handleSelectAudioDevice(device.deviceId)}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors disabled:opacity-60 ${
                              isSelected
                                ? 'border-[#2563EB] bg-[#16274A] font-semibold text-white'
                                : 'border-transparent bg-[#0E1628] text-[#CBD5E1] hover:border-[#26385C] hover:bg-[#142038]'
                            }`}
                          >
                            <span className="truncate">{label}</span>
                            {isSelected && (
                              <span className="shrink-0 rounded bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                Aktif
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-[#1D2B47] pt-2">
                    <span className="text-[11px] text-[#94A3B8]">
                      {switchingDevice ? 'Mengganti perangkat...' : 'Bisa diganti saat panggilan aktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => refreshMediaDevices()}
                      className="rounded px-2 py-1 text-[11px] font-medium text-[#60A5FA] hover:bg-[#152442]"
                    >
                      Muat ulang
                    </button>
                  </div>
                </div>
              )}

              <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#26385C] bg-[#0B1120] shadow-lg">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  width={320}
                  height={180}
                  className={`h-full w-full -scale-x-100 object-cover ${localStream && !camOff ? 'block' : 'hidden'}`}
                />
                {(!localStream || camOff) && (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center text-xs text-[#94A3B8]">
                    <VideoOffIcon className="h-5 w-5 text-[#94A3B8]" />
                    <span>{localStream ? 'Kamera mati' : 'Preview kamera Anda'}</span>
                  </div>
                )}

                <div
                  className={`absolute right-1.5 top-1.5 z-10 flex items-center gap-1 transition-opacity duration-150 ${
                    deviceMenuTab
                      ? 'opacity-100'
                      : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenDeviceMenu('video')}
                    aria-label="Pilih perangkat kamera"
                    aria-expanded={deviceMenuTab === 'video'}
                    title="Ganti kamera (Integrated / OBS / Webcam)"
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      deviceMenuTab === 'video'
                        ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                        : 'border-[#26385C] bg-[#070B14]/85 text-[#E2E8F0] hover:border-[#3B82F6] hover:bg-[#152442]'
                    }`}
                  >
                    <VideoIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDeviceMenu('audio')}
                    aria-label="Pilih perangkat mikrofon"
                    aria-expanded={deviceMenuTab === 'audio'}
                    title="Ganti mikrofon"
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      deviceMenuTab === 'audio'
                        ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                        : 'border-[#26385C] bg-[#070B14]/85 text-[#E2E8F0] hover:border-[#3B82F6] hover:bg-[#152442]'
                    }`}
                  >
                    <MicIcon className="h-4 w-4" />
                  </button>
                </div>

                <span className="absolute bottom-1.5 left-1.5 rounded bg-[#070B14]/80 px-1.5 py-0.5 text-[11px] font-medium text-[#E2E8F0]">
                  Anda {micMuted ? '(Bisukan)' : ''}
                </span>
              </div>
            </div>

            <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#263B63] bg-[#070C18]/86 px-3 py-2 backdrop-blur-md">
              {!isActiveFlow ? (
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1D4ED8] px-6 text-sm font-bold text-white transition-colors hover:bg-[#2563EB]"
                >
                  <PlayIcon className="h-4 w-4" />
                  <span>Start</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={transitionMode === 'skipping_self'}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FACC15] px-5 text-sm font-bold text-[#091229] transition-colors hover:bg-[#FDE047] disabled:opacity-70"
                  >
                    <NextIcon className="h-4 w-4" />
                    <span>{transitionMode === 'skipping_self' ? 'Switching...' : 'Next'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#DC2626] px-5 text-sm font-bold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <StopIcon className="h-4 w-4" />
                    <span>Stop</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleToggleMic}
                disabled={!localStream}
                aria-pressed={micMuted}
                aria-label={micMuted ? 'Aktifkan mikrofon' : 'Bisukan mikrofon'}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors disabled:opacity-45 ${
                  micMuted
                    ? 'border-[#DC2626] bg-[#2B1117] text-[#FECACA]'
                    : 'border-[#263B63] bg-[#0D1528] text-[#E2E8F0] hover:border-[#60A5FA]'
                }`}
              >
                {micMuted ? <MicOffIcon className="h-4 w-4" /> : <MicIcon className="h-4 w-4" />}
                <span className="hidden sm:inline">{micMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleCamera}
                disabled={!localStream}
                aria-pressed={camOff}
                aria-label={camOff ? 'Nyalakan kamera' : 'Matikan kamera'}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors disabled:opacity-45 ${
                  camOff
                    ? 'border-[#DC2626] bg-[#2B1117] text-[#FECACA]'
                    : 'border-[#263B63] bg-[#0D1528] text-[#E2E8F0] hover:border-[#60A5FA]'
                }`}
              >
                {camOff ? <VideoOffIcon className="h-4 w-4" /> : <VideoIcon className="h-4 w-4" />}
                <span className="hidden sm:inline">{camOff ? 'Cam Off' : 'Cam On'}</span>
              </button>

              <button
                type="button"
                onClick={() => setChatOpen((prev) => !prev)}
                aria-expanded={chatOpen}
                aria-label="Buka atau tutup text chat"
                className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                  chatOpen
                    ? 'border-[#3B82F6] bg-[#16274A] text-white'
                    : 'border-[#263B63] bg-[#0D1528] text-[#E2E8F0] hover:border-[#60A5FA]'
                }`}
              >
                <ChatIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Text Chat</span>
                {unreadCount > 0 && !chatOpen && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FACC15] px-1 text-[11px] font-bold text-[#091229]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={!partner}
                onClick={() => setReportModalOpen(true)}
                aria-label="Laporkan pengguna"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#263B63] bg-[#0D1528] px-3.5 text-sm font-semibold text-[#FACC15] transition-colors hover:border-[#FACC15] disabled:opacity-40"
              >
                <FlagIcon className="h-4 w-4" />
                <span className="hidden md:inline">Report</span>
              </button>

              <button
                type="button"
                disabled={!partner}
                onClick={() => setBlockModalOpen(true)}
                aria-label="Blokir pengguna"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#263B63] bg-[#0D1528] px-3.5 text-sm font-semibold text-[#F87171] transition-colors hover:border-[#DC2626] disabled:opacity-40"
              >
                <BlockIcon className="h-4 w-4" />
                <span className="hidden md:inline">Block</span>
              </button>
            </div>
          </div>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-80 xl:w-96">
          <section className="rounded-[24px] border border-[#223354] bg-[#0D1528] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GlobePinIcon className="h-4 w-4 text-[#60A5FA]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">Filter Wilayah</h2>
              </div>
              <Link to="/profile" className="text-xs font-semibold text-[#60A5FA] hover:underline">
                Ubah lokasi
              </Link>
            </div>

            <p className="mt-1.5 text-xs text-[#94A3B8]">
              Lokasi profil:{' '}
              <span className="font-medium text-[#E2E8F0]">
                {[user?.profile?.city?.name, user?.profile?.province?.name, user?.profile?.country?.name]
                  .filter(Boolean)
                  .join(', ') || 'Belum diatur'}
              </span>
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {SCOPE_OPTIONS.map((option) => {
                const active = scope === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setScope(option.value);
                      if (isSearching) {
                        realtimeEngine?.updateQueueScope?.(option.value);
                      }
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-2 text-center transition-all ${
                      active
                        ? 'border-[#FACC15] bg-[#FACC15] font-bold text-[#091229]'
                        : 'border-[#223354] bg-[#080E1C] font-semibold text-[#CBD5E1] hover:border-[#60A5FA] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs">{option.label}</span>
                  </button>
                );
              })}
            </div>
            {scopeRequirementError && (
              <p className="mt-2 text-xs text-[#FCD34D]">{scopeRequirementError}</p>
            )}
          </section>

          <section
            className={`flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-[24px] border border-[#223354] bg-[#0D1528] ${
              chatOpen ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#1D2B47] px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Text Chat Sesi</h2>
                <p className="text-xs text-[#94A3B8]">
                  {!chatEnabled
                    ? 'Text chat Anda nonaktif'
                    : partnerChatDisabled
                    ? 'Partner menonaktifkan text chat'
                    : isInCall
                    ? 'Terhubung real-time'
                    : 'Aktif saat panggilan tersambung'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={chatEnabled}
                onClick={handleToggleChatSetting}
                className="min-h-[44px] rounded-full border border-[#263B63] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#60A5FA]"
              >
                {chatEnabled ? 'Matikan chat' : 'Aktifkan chat'}
              </button>
            </div>

            <div ref={chatScrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#94A3B8]">
                  {isInCall
                    ? 'Belum ada pesan teks pada sesi ini. Sapa lawan bicara Anda.'
                    : 'Pesan teks selama video call akan tampil di sini.'}
                </p>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === user?.id;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-[#1D4ED8] text-white'
                            : 'border border-[#263B63] bg-[#142038] text-[#F8FAFC]'
                        }`}
                      >
                        <p className="break-words">{msg.message}</p>
                      </div>
                      <span className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                        {new Date(msg.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-2 border-t border-[#1D2B47] p-3">
              <label htmlFor="session-chat-input" className="sr-only">
                Tulis pesan teks
              </label>
              <input
                id="session-chat-input"
                type="text"
                maxLength={500}
                disabled={!isInCall || !chatEnabled || partnerChatDisabled}
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                placeholder={
                  !chatEnabled
                    ? 'Aktifkan text chat terlebih dahulu'
                    : partnerChatDisabled
                    ? 'Partner menonaktifkan text chat'
                    : isInCall
                    ? 'Ketik pesan...'
                    : 'Mulai panggilan untuk mengirim pesan'
                }
                className="min-h-[44px] flex-1 rounded-full border border-[#263B63] bg-[#080E1C] px-4 text-sm text-[#F8FAFC] placeholder-[#94A3B8] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!isInCall || !chatEnabled || partnerChatDisabled || !draftMessage.trim()}
                aria-label="Kirim pesan"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white transition-colors hover:bg-[#2563EB] disabled:opacity-45"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
          </section>
        </aside>
      </div>

      <Modal
        open={consentModalOpen}
        onClose={() => {
          setConsentModalOpen(false);
          setConsentPendingStart(false);
        }}
        title="Persetujuan Akses Kamera & Mikrofon"
        description="Konfirmasi sebelum browser mengaktifkan perangkat media Anda."
      >
        <div className="space-y-3 text-sm leading-relaxed text-[#CBD5E1]">
          <p>
            Jilie membutuhkan izin kamera dan mikrofon untuk komunikasi video chat langsung (WebRTC peer-to-peer).
          </p>
          <p>
            Rekaman video dan audio tidak disimpan oleh server secara default. Anda dapat mematikan kamera, membisukan mikrofon, atau menghentikan sesi kapan saja.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setConsentModalOpen(false);
              setConsentPendingStart(false);
            }}
            className="min-h-[44px] rounded-lg border border-[#26385C] px-4 text-sm font-medium text-[#CBD5E1] hover:border-[#3B82F6]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleAcceptMediaConsent}
            className="min-h-[44px] rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Izinkan & Lanjutkan
          </button>
        </div>
      </Modal>

      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title={`Laporkan ${partner?.display_name || 'Pengguna'}`}
        description="Laporan akan segera dikirim ke tim moderasi dan memutus panggilan aktif."
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium text-[#E2E8F0]">
              Alasan Pelanggaran
            </label>
            <select
              id="report-reason"
              value={reportForm.reason}
              onChange={(e) => setReportForm((p) => ({ ...p, reason: e.target.value }))}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#26385C] bg-[#0A101D] px-3 text-sm text-[#F1F5F9]"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="report-desc" className="block text-sm font-medium text-[#E2E8F0]">
              Detail Tambahan (opsional)
            </label>
            <textarea
              id="report-desc"
              rows={3}
              maxLength={1000}
              value={reportForm.description}
              onChange={(e) => setReportForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Jelaskan pelanggaran yang terjadi"
              className="mt-1.5 w-full rounded-lg border border-[#26385C] bg-[#0A101D] p-3 text-sm text-[#F1F5F9] placeholder-[#64748B]"
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#E2E8F0]">
            <input
              type="checkbox"
              checked={reportForm.also_block}
              onChange={(e) => setReportForm((p) => ({ ...p, also_block: e.target.checked }))}
              className="h-4 w-4 accent-[#2563EB]"
            />
            <span>Sekaligus blokir pengguna ini agar tidak pernah bertemu kembali</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="min-h-[44px] rounded-lg border border-[#26385C] px-4 text-sm text-[#CBD5E1]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={safetyBusy}
              className="min-h-[44px] rounded-lg bg-[#DC2626] px-5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {safetyBusy ? 'Mengirim...' : 'Kirim Laporan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title={`Blokir ${partner?.display_name || 'Pengguna'}?`}
        description="Panggilan akan diakhiri seketika dan Anda tidak akan dipasangkan lagi dengan akun ini."
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setBlockModalOpen(false)}
            className="min-h-[44px] rounded-lg border border-[#26385C] px-4 text-sm text-[#CBD5E1]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={safetyBusy}
            onClick={handleConfirmBlock}
            className="min-h-[44px] rounded-lg bg-[#DC2626] px-5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {safetyBusy ? 'Memblokir...' : 'Ya, Blokir Pengguna'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
