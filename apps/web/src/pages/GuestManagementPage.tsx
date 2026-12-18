import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  UserPlus,
  Upload,
  Search,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Copy,
  Globe,
  Trash2,
  Edit,
  Loader2,
  MessageCircle,
  AlertTriangle,
  Check,
  Eye,
  RotateCcw,
  Download,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/services/api';
import { useProject, useProjects } from '@/hooks/useProjects';
import { useToast } from '@/components/Toast';
import type {
  Guest,
  GuestCategory,
  InvitationStatus,
  RSVPStats,
  RSVPEntry,
  PublishResponse,
} from '@/types';

const CATEGORIES: GuestCategory[] = [
  'Immediate family',
  'Family',
  'Relatives',
  'Friends',
  'Colleagues',
  'Other',
];

const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  not_prepared: 'Not prepared',
  ready_to_send: 'Ready',
  whatsapp_opened: 'WhatsApp opened',
  marked_sent: 'Manually marked as sent',
  failed_to_prepare: 'Failed to prepare',
};

const MESSAGE_PRESETS: Record<'english' | 'hindi' | 'bilingual', string> = {
  english:
    'Dear {{guest_name}},\n\n' +
    'With immense joy, we invite you to celebrate the wedding of {{bride_name}} and {{groom_name}}.\n\n' +
    'Date: {{wedding_date}}\n' +
    'Venue: {{venue}}\n\n' +
    'Your presence and blessings would make our celebration special.\n\n' +
    'View your wedding invitation:\n{{invitation_link}}\n\n' +
    'With love,\n{{family_name}}',
  hindi:
    'प्रिय {{guest_name}} जी,\n\n' +
    'अत्यंत हर्ष के साथ हम आपको {{bride_name}} और {{groom_name}} के शुभ विवाह में सादर आमंत्रित करते हैं।\n\n' +
    'दिनांक: {{wedding_date}}\n' +
    'स्थान: {{venue}}\n\n' +
    'आपकी उपस्थिति और आशीर्वाद हमारे उत्सव को अविस्मरणीय बनाएंगे।\n\n' +
    'विवाह निमंत्रण देखें:\n{{invitation_link}}\n\n' +
    'सस्नेह,\n{{family_name}}',
  bilingual:
    '✨ Namaste {{guest_name}}! ✨\n\n' +
    'सस्नेह निमंत्रण — With immense joy, we invite you to the wedding of {{bride_name}} & {{groom_name}}.\n\n' +
    '📅 Date: {{wedding_date}}\n' +
    '🏰 Venue: {{venue}}\n\n' +
    '💌 View your wedding invitation:\n{{invitation_link}}\n\n' +
    'With love,\n{{family_name}}',
};

const DEFAULT_MESSAGE_TEMPLATE = MESSAGE_PRESETS.english;

export function GuestManagementPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { data: projectsData } = useProjects(1, 50);
  const allProjects = projectsData?.items || [];
  const id = paramId || allProjects[0]?.id;
  const { data: project, isLoading: projectLoading } = useProject(id || '');

  const [guests, setGuests] = useState<Guest[]>([]);
  const [rsvps, setRsvps] = useState<RSVPEntry[]>([]);
  const [stats, setStats] = useState<RSVPStats>({
    total_invited: 0,
    confirmed_guests: 0,
    declined_guests: 0,
    pending_responses: 0,
    total_expected_attendees: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Publishing
  const [publishInfo, setPublishInfo] = useState<PublishResponse | null>(null);
  const [publicBaseUrl, setPublicBaseUrl] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  // Message template
  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_MESSAGE_TEMPLATE);
  const [previewGuestId, setPreviewGuestId] = useState<string>('');

  // Add/Edit guest modal
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [formName, setFormName] = useState('');
  const [formCountryCode, setFormCountryCode] = useState('+91');
  const [formPhone, setFormPhone] = useState('');
  const [formCategory, setFormCategory] = useState<GuestCategory>('Immediate family');
  const [formGroup, setFormGroup] = useState('');
  const [formGreeting, setFormGreeting] = useState('');
  const [isSavingGuest, setIsSavingGuest] = useState(false);

  // Guest Details Modal & Token Revocation
  const [detailGuest, setDetailGuest] = useState<Guest | null>(null);

  // CSV Import Wizard Modal
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState({
    name: 'name',
    phone_number: 'phone_number',
    category: 'category',
    group_name: 'group_name',
    personalized_greeting: 'personalized_greeting',
  });
  const [csvSummary, setCsvSummary] = useState<{ imported: number; skipped_duplicates: number } | null>(null);

  // Bulk selection & step-by-step send queue
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkQueue, setBulkQueue] = useState<Guest[]>([]);
  const [bulkIndex, setBulkIndex] = useState(0);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [gRes, rRes] = await Promise.all([
        api.getProjectGuests(id, {
          search: search || undefined,
          category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        }),
        api.getProjectRsvps(id),
      ]);
      setGuests(gRes.items);
      setStats(gRes.stats);
      setRsvps(rRes.items);
    } catch (err) {
      toastError('Failed to load guests', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, categoryFilter]);

  useEffect(() => {
    if (project) {
      setPublicBaseUrl(project.public_base_url || '');
      if (project.is_published && project.publish_slug) {
        const localPath = `/invite/${project.publish_slug}`;
        setPublishInfo({
          project_id: project.id,
          publish_slug: project.publish_slug,
          is_published: true,
          public_base_url: project.public_base_url,
          public_url: project.public_base_url ? `${project.public_base_url}${localPath}` : null,
          local_preview_path: localPath,
          hosting_configured: Boolean(project.public_base_url),
        });
      }
    }
  }, [project]);

  const filteredGuests = useMemo(() => {
    if (!search.trim()) return guests;
    const q = search.trim().toLowerCase();
    return guests.filter(
      (g) => g.name.toLowerCase().includes(q) || g.phone_number.includes(q.replace(/[^\d]/g, '') || q)
    );
  }, [guests, search]);

  const buildInviteUrlForGuest = (guest?: Guest) => {
    const slugPath = publishInfo?.local_preview_path || (project?.publish_slug ? `/invite/${project.publish_slug}` : '');
    if (!slugPath) return '(Publish invitation first to generate link)';
    const base =
      publishInfo?.public_url
        ? publishInfo.public_url
        : `${window.location.origin}${slugPath}`;
    return guest?.rsvp_token ? `${base}?t=${guest.rsvp_token}` : base;
  };

  const buildPersonalizedMessage = (guest: Guest) => {
    const greeting = guest.personalized_greeting ? `${guest.personalized_greeting}\n\n` : '';
    const family = `${project?.bride_name || 'Bride'} & ${project?.groom_name || 'Groom'}'s Families`;
    const link = buildInviteUrlForGuest(guest);
    const raw = messageTemplate
      .replace(/\{\{guest_name\}\}|\{guest_name\}/g, guest.name)
      .replace(/\{\{bride_name\}\}|\{bride_name\}/g, project?.bride_name || 'Bride')
      .replace(/\{\{groom_name\}\}|\{groom_name\}/g, project?.groom_name || 'Groom')
      .replace(/\{\{wedding_date\}\}|\{wedding_date\}/g, project?.wedding_date || 'Date TBD')
      .replace(/\{\{venue\}\}|\{venue\}/g, project?.venue_name || 'Venue TBD')
      .replace(/\{\{family_name\}\}/g, family)
      .replace(/\{\{invitation_link\}\}|\{invite_url\}/g, link);
    return greeting + raw;
  };

  const buildWhatsAppUrl = (guest: Guest) => {
    const digits = guest.phone_number.replace(/[^\d]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(buildPersonalizedMessage(guest))}`;
  };

  const handlePublish = async () => {
    if (!id) return;
    setIsPublishing(true);
    try {
      const res = await api.publishProject(id, publicBaseUrl.trim() || undefined);
      setPublishInfo(res);
      success('Invitation Published', `Slug: ${res.publish_slug}`);
    } catch (err) {
      toastError('Publish failed', err instanceof Error ? err.message : 'Invalid hosting URL');
    } finally {
      setIsPublishing(false);
    }
  };

  const openAddGuest = () => {
    setEditingGuest(null);
    setFormName('');
    setFormCountryCode('+91');
    setFormPhone('');
    setFormCategory('Immediate family');
    setFormGroup('');
    setFormGreeting('');
    setShowGuestModal(true);
  };

  const openEditGuest = (g: Guest) => {
    setEditingGuest(g);
    setFormName(g.name);
    setFormCountryCode('');
    setFormPhone(g.phone_number);
    setFormCategory(g.category);
    setFormGroup(g.group_name || '');
    setFormGreeting(g.personalized_greeting || '');
    setShowGuestModal(true);
  };

  const buildE164Phone = () => {
    const raw = formPhone.trim();
    if (raw.startsWith('+')) return `+${raw.replace(/[^\d]/g, '')}`;
    const cc = formCountryCode.replace(/[^\d]/g, '');
    const digits = raw.replace(/[^\d]/g, '');
    return `+${cc}${digits}`;
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setIsSavingGuest(true);
    const e164 = buildE164Phone();
    try {
      if (editingGuest) {
        await api.updateGuest(id, editingGuest.id, {
          name: formName,
          phone_number: e164,
          category: formCategory,
          group_name: formGroup || undefined,
          personalized_greeting: formGreeting || undefined,
        });
        success('Guest updated', `${formName} (${e164}) updated.`);
      } else {
        await api.createGuest(id, {
          name: formName,
          phone_number: e164,
          category: formCategory,
          group_name: formGroup || undefined,
          personalized_greeting: formGreeting || undefined,
          invitation_status: 'ready_to_send',
        });
        success('Guest added', `${formName} (${e164}) added to guest list.`);
      }
      setShowGuestModal(false);
      await loadData();
    } catch (err) {
      toastError('Could not save guest', err instanceof Error ? err.message : 'Check phone format');
    } finally {
      setIsSavingGuest(false);
    }
  };

  const handleDeleteGuest = async (guest: Guest) => {
    if (!id || !confirm(`Remove ${guest.name} from the guest list?`)) return;
    try {
      await api.deleteGuest(id, guest.id);
      setSelectedIds((prev) => prev.filter((x) => x !== guest.id));
      await loadData();
    } catch (err) {
      toastError('Delete failed', err instanceof Error ? err.message : 'Please try again');
    }
  };

  const handleCsvFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      toastError('CSV empty', 'Include a header row and at least one guest row.');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] || '';
      });
      return obj;
    });
    setCsvHeaders(headers);
    setCsvRows(rows);
    setCsvSummary(null);
    setColMap({
      name: headers.find((h) => /name/i.test(h)) || headers[0] || '',
      phone_number: headers.find((h) => /phone|whatsapp|mobile/i.test(h)) || headers[1] || '',
      category: headers.find((h) => /cat/i.test(h)) || '',
      group_name: headers.find((h) => /group|family/i.test(h)) || '',
      personalized_greeting: headers.find((h) => /greet|note/i.test(h)) || '',
    });
    e.target.value = '';
  };

  const downloadSampleCsv = () => {
    const sample =
      'name,phone_number,category,group_name,personalized_greeting\n' +
      'Meera Rathore,+919876543210,Immediate family,Bride Side,We cannot wait to celebrate with you!\n' +
      'Rohan Kapoor,+919123456789,Friends,College Friends,See you on the sangeet dance floor!\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-guests.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleOpenWhatsApp = async (guest: Guest) => {
    if (!id) return;
    window.open(buildWhatsAppUrl(guest), '_blank', 'noopener,noreferrer');
    try {
      await api.updateGuest(id, guest.id, { invitation_status: 'whatsapp_opened' });
      await loadData();
    } catch {
      // ignore status sync error
    }
  };

  const handleMarkSent = async (guest: Guest) => {
    if (!id) return;
    try {
      await api.updateGuest(id, guest.id, { invitation_status: 'marked_sent' });
      await loadData();
    } catch (err) {
      toastError('Failed to update status', err instanceof Error ? err.message : '');
    }
  };

  const startBulkWorkflow = () => {
    const chosen = guests.filter((g) => selectedIds.includes(g.id));
    if (chosen.length === 0) return;
    setBulkQueue(chosen);
    setBulkIndex(0);
  };

  const previewGuest: Guest =
    guests.find((g) => g.id === previewGuestId) ||
    filteredGuests[0] || {
      id: 'preview',
      project_id: id || '',
      name: 'Aarav Sharma',
      phone_number: '+919876543210',
      category: 'Immediate family',
      invitation_status: 'ready_to_send',
      rsvp_status: 'pending',
      rsvp_token: 'sample',
      created_at: new Date().toISOString(),
    };

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-antique-gold-950 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button onClick={() => navigate('/')} className="btn-ghost px-2 py-1 mb-2 text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="font-heading text-3xl font-semibold text-burgundy-950">
            WhatsApp Guest Invitations
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <p className="text-champagne-600 text-sm">
              {project?.bride_name || 'Bride'} &amp; {project?.groom_name || 'Groom'}
            </p>
            {allProjects.length > 0 && (
              <select
                className="input-field py-1 px-3 text-xs w-auto"
                value={id || ''}
                onChange={(e) => navigate(`/projects/${e.target.value}/guests`)}
                aria-label="Select wedding project"
              >
                {allProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`/projects/${id}/send`)}
            className="btn-secondary text-sm py-2 px-4"
          >
            <Send className="w-4 h-4" />
            Send Invitations
          </button>
          <a
            href={`/api/projects/${id}/guests/export`}
            className="btn-secondary text-sm py-2 px-4"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </a>
          <button onClick={() => setShowCsvModal(true)} className="btn-secondary text-sm py-2 px-4">
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button onClick={openAddGuest} className="btn-primary text-sm py-2 px-4">
            <UserPlus className="w-4 h-4" />
            Add Guest
          </button>
        </div>
      </div>

      {/* RSVP Analytics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total Invited', value: stats.total_invited, icon: Users, color: 'text-burgundy-950' },
          { label: 'Confirmed', value: stats.confirmed_guests, icon: CheckCircle2, color: 'text-emerald-700' },
          { label: 'Declined', value: stats.declined_guests, icon: XCircle, color: 'text-red-600' },
          { label: 'Pending', value: stats.pending_responses, icon: Clock, color: 'text-amber-700' },
          { label: 'Expected Attendees', value: stats.total_expected_attendees, icon: Users, color: 'text-burgundy-950' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-champagne-600 font-medium">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className={`font-heading text-2xl font-semibold ${card.color}`}>{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Publishing Workflow */}
      <section className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950 flex items-center gap-2">
              <Globe className="w-5 h-5 text-antique-gold-950" />
              Publish Guest Invitation Website
            </h2>
            <p className="text-xs text-champagne-600 mt-1">
              Generate a clean guest-only link with built-in RSVP (zero creator controls).
            </p>
          </div>
          <button onClick={handlePublish} disabled={isPublishing} className="btn-primary text-sm py-2 px-5">
            {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            {publishInfo?.is_published ? 'Update Published Settings' : 'Publish Invitation'}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="label-field text-xs">Deployed Public Base URL (optional)</label>
            <input
              type="url"
              className="input-field py-2 text-sm"
              placeholder="https://your-wedding-site.netlify.app"
              value={publicBaseUrl}
              onChange={(e) => setPublicBaseUrl(e.target.value)}
            />
          </div>
          {publishInfo && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={publishInfo.local_preview_path}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs py-2 px-3"
              >
                Open Guest Preview
              </a>
              <button
                onClick={() => {
                  const link = publishInfo.public_url || `${window.location.origin}${publishInfo.local_preview_path}`;
                  navigator.clipboard.writeText(link);
                  success('Link copied', link);
                }}
                className="btn-secondary text-xs py-2 px-3"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
            </div>
          )}
        </div>

        {publishInfo && !publishInfo.hosting_configured && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              Public hosting URL is not configured yet. The preview works locally at{' '}
              <code>{publishInfo.local_preview_path}</code>, but you must deploy the app or exported HTML online and enter your public URL above before sharing a public link with guests.
            </span>
          </div>
        )}
      </section>

      {/* Message Editor + Live WhatsApp Preview */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">
              WhatsApp Message Studio
            </h2>
            <div className="flex gap-1.5">
              {(['english', 'hindi', 'bilingual'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setMessageTemplate(MESSAGE_PRESETS[lang])}
                  className="px-2.5 py-1 rounded-full text-xs border border-champagne-200 hover:bg-burgundy-50 capitalize"
                >
                  {lang}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMessageTemplate(DEFAULT_MESSAGE_TEMPLATE)}
                className="px-2.5 py-1 rounded-full text-xs border border-champagne-200 hover:bg-champagne-50 flex items-center gap-1"
                title="Restore default message"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>
          <p className="text-xs text-champagne-600">
            Variables: <code>{'{{guest_name}}'}</code>, <code>{'{{bride_name}}'}</code>,{' '}
            <code>{'{{groom_name}}'}</code>, <code>{'{{wedding_date}}'}</code>, <code>{'{{venue}}'}</code>,{' '}
            <code>{'{{family_name}}'}</code>, <code>{'{{invitation_link}}'}</code>
          </p>
          <textarea
            rows={8}
            className="input-field text-sm font-body"
            value={messageTemplate}
            onChange={(e) => setMessageTemplate(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['✨', '💍', '💐', '🏰', '📅', '💌', '🙏'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setMessageTemplate((t) => t + emoji)}
                  className="px-2.5 py-1 rounded-lg border border-champagne-200 hover:bg-champagne-50 text-sm"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!id) return;
                await api.saveMessageTemplate(id, {
                  name: 'Saved Custom Template',
                  language: 'custom',
                  message_body: messageTemplate,
                  is_default: true,
                });
                success('Template saved', 'Your WhatsApp message template is saved.');
              }}
              className="btn-secondary text-xs py-1.5 px-3"
            >
              Save Template
            </button>
          </div>
        </div>

        <div className="card p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">
              Live WhatsApp Preview
            </h2>
            {guests.length > 0 && (
              <select
                className="input-field py-1 px-2.5 text-xs w-44"
                value={previewGuest.id}
                onChange={(e) => setPreviewGuestId(e.target.value)}
                aria-label="Select guest for preview"
              >
                {guests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="p-4 rounded-xl bg-[#efeae2] border border-champagne-200">
            <div className="max-w-sm bg-[#d9fdd3] text-[#111b21] p-3 rounded-xl shadow-sm text-xs whitespace-pre-wrap leading-relaxed">
              {buildPersonalizedMessage(previewGuest)}
            </div>
          </div>
        </div>
      </section>

      {/* Guest List Table */}
      <section className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-champagne-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                className="input-field pl-9 py-2 text-sm w-64"
                placeholder="Search name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input-field py-2 text-sm w-40"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {selectedIds.length > 0 && (
            <button onClick={startBulkWorkflow} className="btn-primary text-xs py-2 px-4">
              <Send className="w-3.5 h-3.5" />
              Send to Selected ({selectedIds.length})
            </button>
          )}
        </div>

        <p className="text-xs text-champagne-600">
          CSV columns supported: <code>name, phone_number, category, group_name, personalized_greeting</code>
        </p>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-antique-gold-950" />
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="py-12 text-center text-champagne-600 text-sm">
            No guests found. Add a guest manually or import a CSV file.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-champagne-200 text-xs uppercase text-champagne-600">
                <tr>
                  <th className="py-3 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredGuests.length && filteredGuests.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filteredGuests.map((g) => g.id) : [])
                      }
                    />
                  </th>
                  <th className="py-3 px-2">Guest</th>
                  <th className="py-3 px-2">WhatsApp</th>
                  <th className="py-3 px-2">Category / Group</th>
                  <th className="py-3 px-2">Invite Status</th>
                  <th className="py-3 px-2">RSVP</th>
                  <th className="py-3 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-champagne-100">
                {filteredGuests.map((g) => (
                  <tr key={g.id} className="hover:bg-champagne-50/50">
                    <td className="py-3 pr-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(g.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, g.id] : prev.filter((x) => x !== g.id)
                          )
                        }
                      />
                    </td>
                    <td className="py-3 px-2 font-medium text-burgundy-950">{g.name}</td>
                    <td className="py-3 px-2 font-mono text-xs">{g.phone_number}</td>
                    <td className="py-3 px-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-champagne-100 text-burgundy-950 font-medium">
                        {g.category}
                      </span>
                      {g.group_name && <span className="ml-1 text-champagne-600">· {g.group_name}</span>}
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-ivory-200 text-dark-brown-800">
                        {INVITATION_STATUS_LABELS[g.invitation_status]}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          g.rsvp_status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : g.rsvp_status === 'declined'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {g.rsvp_status}
                      </span>
                    </td>
                    <td className="py-3 pl-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleOpenWhatsApp(g)}
                          className="btn-primary text-xs py-1.5 px-2.5"
                          title="Open WhatsApp chat with pre-filled invitation"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Send Invitation
                        </button>
                        {g.invitation_status !== 'marked_sent' && (
                          <button
                            onClick={() => handleMarkSent(g)}
                            className="btn-ghost text-xs p-1.5 text-emerald-700"
                            title="Manually mark as sent"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setDetailGuest(g)}
                          className="btn-ghost p-1.5"
                          title="View guest details & token"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditGuest(g)}
                          className="btn-ghost p-1.5"
                          title="Edit guest"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteGuest(g)}
                          className="btn-ghost p-1.5 text-red-600"
                          title="Delete guest"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RSVP Responses Log */}
      {rsvps.length > 0 && (
        <section className="card p-6 space-y-3">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950">Recent RSVP Responses</h2>
          <div className="space-y-2">
            {rsvps.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-champagne-50 border border-champagne-200 text-sm">
                <div>
                  <span className="font-medium text-burgundy-950">{r.guest_name}</span>
                  <span className="ml-2 text-xs text-champagne-600">
                    ({r.response === 'yes' ? `Attending · ${r.attendee_count} guests` : 'Declined'})
                  </span>
                  {r.message && <p className="text-xs text-dark-brown-600 mt-1">“{r.message}”</p>}
                </div>
                <span className="text-xs text-champagne-500">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Guest Modal */}
      {showGuestModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveGuest} className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">
              {editingGuest ? 'Edit Guest' : 'Add Guest'}
            </h3>
            <div>
              <label className="label-field text-xs">Guest Name *</label>
              <input
                required
                className="input-field py-2 text-sm"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Meera & Vikram Rathore"
              />
            </div>
            <div>
              <label className="label-field text-xs">WhatsApp Number (E.164) *</label>
              <div className="flex gap-2">
                {!editingGuest && (
                  <select
                    className="input-field py-2 text-sm w-24"
                    value={formCountryCode}
                    onChange={(e) => setFormCountryCode(e.target.value)}
                    aria-label="Country code"
                  >
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                    <option value="+971">+971</option>
                    <option value="+61">+61</option>
                  </select>
                )}
                <input
                  required
                  className="input-field py-2 text-sm flex-1"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
              <p className="text-[11px] text-champagne-600 mt-1">Normalized E.164: <code>{buildE164Phone()}</code></p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-field text-xs">Category</label>
                <select
                  className="input-field py-2 text-sm"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as GuestCategory)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field text-xs">Family / Group</label>
                <input
                  className="input-field py-2 text-sm"
                  value={formGroup}
                  onChange={(e) => setFormGroup(e.target.value)}
                  placeholder="e.g., Bride's Cousins"
                />
              </div>
            </div>
            <div>
              <label className="label-field text-xs">Personalized Greeting (optional)</label>
              <textarea
                rows={2}
                className="input-field py-2 text-sm"
                value={formGreeting}
                onChange={(e) => setFormGreeting(e.target.value)}
                placeholder="Special note for this guest..."
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowGuestModal(false)} className="btn-secondary flex-1 py-2 text-sm">
                Cancel
              </button>
              <button type="submit" disabled={isSavingGuest} className="btn-primary flex-1 py-2 text-sm">
                {isSavingGuest ? 'Saving...' : 'Save Guest'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Guest Details & Token Revocation Modal */}
      {detailGuest && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">{detailGuest.name}</h3>
            <div className="space-y-2 text-xs text-dark-brown-700">
              <p><strong>WhatsApp (E.164):</strong> <code>{detailGuest.phone_number}</code></p>
              <p><strong>Category:</strong> {detailGuest.category} {detailGuest.group_name ? `· ${detailGuest.group_name}` : ''}</p>
              <p><strong>Invitation Status:</strong> {INVITATION_STATUS_LABELS[detailGuest.invitation_status]}</p>
              {detailGuest.sent_at && (
                <p><strong>Marked Sent At:</strong> {new Date(detailGuest.sent_at).toLocaleString()}</p>
              )}
              <div>
                <strong>Guest-Specific Invitation Link:</strong>
                <p className="mt-1 p-2 rounded bg-champagne-50 border border-champagne-200 font-mono text-[11px] break-all">
                  {buildInviteUrlForGuest(detailGuest)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={async () => {
                  if (!id) return;
                  const updated = await api.revokeGuestToken(id, detailGuest.id);
                  setDetailGuest(updated);
                  await loadData();
                  success('Token rotated', 'Previous guest link has been revoked.');
                }}
                className="btn-secondary text-xs py-2 px-3"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Revoke &amp; Regenerate Token
              </button>
              <button onClick={() => setDetailGuest(null)} className="btn-primary text-xs py-2 px-4 ml-auto">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive CSV Import Wizard Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-champagne-200 max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold text-burgundy-950">Import Guests from CSV</h3>
              <button onClick={downloadSampleCsv} className="btn-ghost text-xs py-1 px-2">
                <Download className="w-3.5 h-3.5" />
                Sample CSV
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 py-4 border-2 border-dashed border-antique-gold-950 rounded-xl text-xs font-medium cursor-pointer hover:bg-champagne-50">
              <Upload className="w-4 h-4" />
              Choose CSV File to Preview &amp; Map Columns
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFileSelect} />
            </label>

            {csvHeaders.length > 0 && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {(['name', 'phone_number', 'category', 'group_name', 'personalized_greeting'] as const).map((field) => (
                    <div key={field}>
                      <label className="label-field text-[11px]">{field}</label>
                      <select
                        className="input-field py-1.5 text-xs"
                        value={colMap[field]}
                        onChange={(e) => setColMap((m) => ({ ...m, [field]: e.target.value }))}
                      >
                        <option value="">-- Skip --</option>
                        {csvHeaders.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="max-h-52 overflow-y-auto border border-champagne-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-champagne-50 border-b border-champagne-200">
                      <tr>
                        <th className="p-2">Name</th>
                        <th className="p-2">Phone (Edit if invalid)</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-champagne-100">
                      {csvRows.map((r, i) => {
                        const rawName = r[colMap.name] || '';
                        const rawPhone = r[colMap.phone_number] || '';
                        const digits = rawPhone.replace(/[^\d]/g, '');
                        const isValid = rawName.trim().length > 0 && digits.length >= 8 && digits.length <= 15;
                        return (
                          <tr key={i}>
                            <td className="p-2">{rawName || <span className="text-red-600">Missing</span>}</td>
                            <td className="p-2">
                              <input
                                className="input-field py-1 px-2 text-xs"
                                value={rawPhone}
                                onChange={(e) =>
                                  setCsvRows((prev) =>
                                    prev.map((row, idx) =>
                                      idx === i ? { ...row, [colMap.phone_number]: e.target.value } : row
                                    )
                                  )
                                }
                              />
                            </td>
                            <td className="p-2">
                              <span className={isValid ? 'text-emerald-700' : 'text-red-600'}>
                                {isValid ? 'Valid' : 'Invalid (skip or fix)'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={async () => {
                      if (!id) return;
                      const validGuests = csvRows
                        .map((r) => {
                          const name = (r[colMap.name] || '').trim();
                          const digits = (r[colMap.phone_number] || '').replace(/[^\d]/g, '');
                          const catRaw = (r[colMap.category] || 'Other').trim();
                          const cat = CATEGORIES.find((c) => c.toLowerCase() === catRaw.toLowerCase()) || 'Other';
                          return {
                            name,
                            phone_number: `+${digits}`,
                            category: cat,
                            group_name: colMap.group_name ? r[colMap.group_name] : undefined,
                            personalized_greeting: colMap.personalized_greeting ? r[colMap.personalized_greeting] : undefined,
                            _ok: name.length > 0 && digits.length >= 8 && digits.length <= 15,
                          };
                        })
                        .filter((g) => g._ok)
                        .map(({ _ok, ...rest }) => rest);

                      const res = await api.importGuestsBatch(id, validGuests);
                      setCsvSummary({ imported: res.imported, skipped_duplicates: res.skipped_duplicates });
                      await loadData();
                    }}
                    className="btn-primary text-xs py-2 px-4"
                  >
                    Import Valid Rows
                  </button>
                </div>
              </>
            )}

            {csvSummary && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                Imported <strong>{csvSummary.imported}</strong> guests · Skipped{' '}
                <strong>{csvSummary.skipped_duplicates}</strong> duplicates.
              </div>
            )}

            <div className="flex justify-end">
              <button onClick={() => setShowCsvModal(false)} className="btn-ghost text-xs py-1.5 px-3">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Send One-by-One Modal */}
      {bulkQueue.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-champagne-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">
              Send Invitations ({bulkIndex + 1} of {bulkQueue.length})
            </h3>
            <p className="text-xs text-champagne-600">
              WhatsApp requires you to confirm and send each message manually in its chat window.
            </p>
            <div className="p-4 rounded-xl bg-champagne-50 border border-champagne-200 space-y-1">
              <p className="font-medium text-burgundy-950">{bulkQueue[bulkIndex].name}</p>
              <p className="text-xs font-mono text-champagne-700">+{bulkQueue[bulkIndex].phone_number}</p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleOpenWhatsApp(bulkQueue[bulkIndex])}
                className="btn-primary w-full py-2.5 text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp for {bulkQueue[bulkIndex].name}
              </button>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await handleMarkSent(bulkQueue[bulkIndex]);
                    if (bulkIndex + 1 < bulkQueue.length) setBulkIndex((i) => i + 1);
                    else setBulkQueue([]);
                  }}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Mark Sent &amp; Next
                </button>
                <button onClick={() => setBulkQueue([])} className="btn-ghost py-2 px-4 text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
