import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '@/services/api';
import { buildInitialWebsiteState } from '@/website/defaults';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import type { PublicInviteData } from '@/types';

export function PublicInvitePage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('t');

  const [data, setData] = useState<PublicInviteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [guestName, setGuestName] = useState('');
  const [response, setResponse] = useState<'yes' | 'no'>('yes');
  const [attendeeCount, setAttendeeCount] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getPublicInvite(slug, token)
      .then((res) => {
        setData(res);
        if (res.guest_name) setGuestName(res.guest_name);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Invitation not found');
      })
      .finally(() => setLoading(false));
  }, [slug, token]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitPublicRsvp(slug, {
        guest_name: guestName.trim(),
        response,
        attendee_count: response === 'yes' ? attendeeCount : 1,
        message: message.trim() || undefined,
        token,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit RSVP');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-antique-gold-950 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-ivory-50 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
        <h1 className="font-heading text-2xl text-burgundy-950 mb-1">Invitation Unavailable</h1>
        <p className="text-sm text-champagne-600">{error || 'This invitation link is not published.'}</p>
      </div>
    );
  }

  const { theme, content } = buildInitialWebsiteState(data.project, data.events);

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.backgroundColor }}>
      {data.guest_name && (
        <div
          className="py-3 px-4 text-center text-sm font-medium border-b"
          style={{
            backgroundColor: theme.primaryColor,
            color: theme.accentColor,
            borderColor: theme.secondaryColor,
          }}
        >
          Warmly prepared for <strong>{data.guest_name}</strong>
          {data.personalized_greeting ? ` — ${data.personalized_greeting}` : ''}
        </div>
      )}

      <RoyalBurgundyWebsite project={data.project} theme={theme} content={content} />

      {/* Public Guest RSVP Section */}
      <section id="public-rsvp" className="py-16 px-4">
        <div
          className="max-w-lg mx-auto bg-white rounded-2xl border-2 p-8 shadow-lg"
          style={{ borderColor: theme.secondaryColor }}
        >
          <div className="text-center mb-6">
            <p className="text-xs uppercase tracking-[0.22em] font-semibold" style={{ color: theme.primaryColor }}>
              Kindly Respond
            </p>
            <h2 className="font-heading text-3xl font-semibold mt-1" style={{ color: theme.primaryColor }}>
              RSVP
            </h2>
          </div>

          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="font-heading text-2xl text-burgundy-950">Thank You, {guestName}!</h3>
              <p className="text-sm text-dark-brown-600">
                {response === 'yes'
                  ? `We are delighted to welcome you (${attendeeCount} ${attendeeCount === 1 ? 'guest' : 'guests'}) to our celebration.`
                  : 'Thank you for letting us know. You will be warmly missed.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleRsvpSubmit} className="space-y-4">
              {submitError && (
                <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{submitError}</p>
              )}
              <div>
                <label className="label-field text-xs">Guest Name *</label>
                <input
                  required
                  className="input-field py-2.5 text-sm"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="label-field text-xs">Will you attend? *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setResponse('yes')}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium ${
                      response === 'yes'
                        ? 'bg-burgundy-950 text-ivory-50 border-burgundy-950'
                        : 'bg-white text-dark-brown-700 border-champagne-200'
                    }`}
                  >
                    Yes, Joyfully
                  </button>
                  <button
                    type="button"
                    onClick={() => setResponse('no')}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium ${
                      response === 'no'
                        ? 'bg-burgundy-950 text-ivory-50 border-burgundy-950'
                        : 'bg-white text-dark-brown-700 border-champagne-200'
                    }`}
                  >
                    Regretfully No
                  </button>
                </div>
              </div>

              {response === 'yes' && (
                <div>
                  <label className="label-field text-xs">Number of Attendees</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="input-field py-2.5 text-sm"
                    value={attendeeCount}
                    onChange={(e) => setAttendeeCount(Number(e.target.value))}
                  />
                </div>
              )}

              <div>
                <label className="label-field text-xs">Optional Message</label>
                <textarea
                  rows={3}
                  className="input-field py-2 text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Blessings or dietary notes..."
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Submitting...' : 'Submit RSVP'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
