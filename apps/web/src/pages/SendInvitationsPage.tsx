import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  CheckCircle2,
  Pause,
  Play,
  SkipForward,
  AlertTriangle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/services/api';
import { useProject, useProjects } from '@/hooks/useProjects';
import { useToast } from '@/components/Toast';
import type { Guest } from '@/types';

const DEFAULT_MSG =
  'Dear {{guest_name}},\n\n' +
  'With immense joy, we invite you to celebrate the wedding of {{bride_name}} and {{groom_name}}.\n\n' +
  'Date: {{wedding_date}}\nVenue: {{venue}}\n\n' +
  'Your presence and blessings would make our celebration special.\n\n' +
  'View your wedding invitation:\n{{invitation_link}}\n\n' +
  'With love,\n{{family_name}}';

export function SendInvitationsPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { data: projectsData } = useProjects(1, 50);
  const id = paramId || projectsData?.items?.[0]?.id || '';
  const { data: project } = useProject(id);

  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [messageBody, setMessageBody] = useState(DEFAULT_MSG);

  // Sequential queue state
  const [queue, setQueue] = useState<Guest[]>([]);
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [failedPrep, setFailedPrep] = useState<{ id: string; reason: string }[]>([]);
  const [previewText, setPreviewText] = useState('');
  const [previewWaUrl, setPreviewWaUrl] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.getProjectGuests(id),
      api.listMessageTemplates(id).catch(() => []),
    ])
      .then(([gRes, tpls]) => {
        setGuests(gRes.items);
        const def = tpls.find((t) => t.is_default) || tpls[0];
        if (def) setMessageBody(def.message_body);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const groups = useMemo(() => {
    const set = new Set<string>();
    guests.forEach((g) => {
      if (g.group_name) set.add(g.group_name);
    });
    return Array.from(set);
  }, [guests]);

  const filtered = useMemo(() => {
    return guests.filter((g) => {
      if (categoryFilter !== 'ALL' && g.category !== categoryFilter) return false;
      if (groupFilter !== 'ALL' && (g.group_name || '') !== groupFilter) return false;
      return true;
    });
  }, [guests, categoryFilter, groupFilter]);

  const currentGuest = queue[index] || null;

  useEffect(() => {
    if (!id || !currentGuest) return;
    api
      .previewMessage(id, {
        guest_id: currentGuest.id,
        message_body: messageBody,
        base_url: project?.public_base_url || window.location.origin,
      })
      .then((res) => {
        setPreviewText(res.rendered_message);
        setPreviewWaUrl(res.whatsapp_url || '');
      })
      .catch(() => {});
  }, [id, currentGuest, messageBody, project?.public_base_url]);

  const handleStartSharing = async () => {
    if (!id || selectedIds.length === 0) return;
    setIsPreparing(true);
    try {
      const prep = await api.prepareInvitations(id, selectedIds);
      setFailedPrep(prep.failed);
      const readyGuests = guests.filter((g) => prep.prepared_ids.includes(g.id));
      if (readyGuests.length === 0) {
        toastError('No valid guests to send', 'All selected guests failed phone validation.');
        return;
      }
      setQueue(readyGuests);
      setIndex(0);
      setIsPaused(false);
    } catch (err) {
      toastError('Failed to prepare invitations', err instanceof Error ? err.message : '');
    } finally {
      setIsPreparing(false);
    }
  };

  const handleOpenWhatsApp = async () => {
    if (!id || !currentGuest || !previewWaUrl) return;
    window.open(previewWaUrl, '_blank', 'noopener,noreferrer');
    await api.updateGuestInvitationStatus(id, currentGuest.id, 'whatsapp_opened').catch(() => {});
  };

  const handleMarkSentAndNext = async () => {
    if (!id || !currentGuest) return;
    await api.updateGuestInvitationStatus(id, currentGuest.id, 'marked_sent');
    setGuests((prev) =>
      prev.map((g) => (g.id === currentGuest.id ? { ...g, invitation_status: 'marked_sent' } : g))
    );
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
    } else {
      success('All done!', 'Finished stepping through your selected guests.');
      setQueue([]);
    }
  };

  const handleSkip = () => {
    if (index + 1 < queue.length) setIndex((i) => i + 1);
    else setQueue([]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-antique-gold-950" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button onClick={() => navigate(`/projects/${id}/guests`)} className="btn-ghost px-2 py-1 mb-1 text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Guest Dashboard
          </button>
          <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Send Invitations</h1>
          <p className="text-xs text-champagne-600 mt-1">
            Official click-to-chat sequential workflow · Opens one WhatsApp chat at a time for you to review and send.
          </p>
        </div>
      </div>

      {!project?.is_published && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>
            This project is not published yet. Publish it from the Guest Dashboard so guests receive a live invitation link.
          </span>
        </div>
      )}

      {failedPrep.length > 0 && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {failedPrep.length} guest(s) could not be prepared due to invalid phone numbers.
        </div>
      )}

      {queue.length === 0 ? (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <select
                className="input-field py-2 text-xs w-44"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                <option value="Immediate family">Immediate family</option>
                <option value="Family">Family</option>
                <option value="Relatives">Relatives</option>
                <option value="Friends">Friends</option>
                <option value="Colleagues">Colleagues</option>
                <option value="Other">Other</option>
              </select>
              <select
                className="input-field py-2 text-xs w-44"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
              >
                <option value="ALL">All Family Groups</option>
                {groups.map((grp) => (
                  <option key={grp} value={grp}>
                    {grp}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleStartSharing}
              disabled={selectedIds.length === 0 || isPreparing}
              className="btn-primary py-2 px-5 text-xs"
            >
              {isPreparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Start Sharing ({selectedIds.length} Selected)
            </button>
          </div>

          <div className="divide-y divide-champagne-100 max-h-96 overflow-y-auto border border-champagne-200 rounded-xl">
            <label className="flex items-center gap-3 p-3 bg-champagne-50 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={filtered.length > 0 && selectedIds.length === filtered.length}
                onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((g) => g.id) : [])}
              />
              Select All ({filtered.length})
            </label>
            {filtered.map((g) => (
              <label key={g.id} className="flex items-center justify-between p-3 text-sm cursor-pointer hover:bg-champagne-50/60">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(g.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, g.id] : prev.filter((x) => x !== g.id)
                      )
                    }
                  />
                  <div>
                    <p className="font-medium text-burgundy-950">{g.name}</p>
                    <p className="text-xs text-champagne-600 font-mono">{g.phone_number}</p>
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-champagne-100 text-burgundy-950">
                  {g.invitation_status.replace(/_/g, ' ')}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="card p-6 space-y-5">
          {/* Progress Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs uppercase tracking-widest text-champagne-600 font-semibold">
                Guest {index + 1} of {queue.length} · {queue.length - index - 1} remaining
              </span>
              <h2 className="font-heading text-2xl font-semibold text-burgundy-950 mt-0.5">
                {currentGuest.name}
              </h2>
              <p className="text-xs font-mono text-champagne-700">{currentGuest.phone_number}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsPaused((p) => !p)}
                className="btn-secondary py-2 px-3 text-xs"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {isPaused ? 'Resume' : 'Pause'}
              </button>
              <button onClick={() => setQueue([])} className="btn-ghost py-2 px-3 text-xs">
                End Session
              </button>
            </div>
          </div>

          <div className="h-2 rounded-full bg-champagne-200 overflow-hidden">
            <div
              className="h-full bg-burgundy-950 transition-all duration-300"
              style={{ width: `${Math.round(((index + 1) / queue.length) * 100)}%` }}
            />
          </div>

          {!isPaused && (
            <>
              <div className="p-4 rounded-xl bg-[#efeae2] border border-champagne-200">
                <p className="text-[11px] font-semibold text-champagne-700 mb-2 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Personalized Message Preview
                </p>
                <div className="bg-[#d9fdd3] text-[#111b21] p-3.5 rounded-xl text-xs whitespace-pre-wrap leading-relaxed shadow-sm">
                  {previewText}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button onClick={handleOpenWhatsApp} className="btn-primary flex-1 py-3 text-sm">
                  <MessageCircle className="w-4 h-4" />
                  1. Open WhatsApp Chat
                </button>
                <button onClick={handleMarkSentAndNext} className="btn-secondary flex-1 py-3 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  2. Mark as Sent &amp; Next
                </button>
                <button onClick={handleSkip} className="btn-ghost py-3 px-4 text-sm">
                  <SkipForward className="w-4 h-4" />
                  Skip
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
