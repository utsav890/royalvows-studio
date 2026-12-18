/**
 * ============================================================================
 * UDAIPUR LAKE PALACE — CENTRALIZED INVITATION STATE (SINGLE SOURCE OF TRUTH)
 * ============================================================================
 * `window.DEFAULT_INVITE` defines the fallback configuration.
 * All runtime edits are stored in `localStorage` and can be exported/imported
 * as `wedding-invite-config.json`.
 */

window.DEFAULT_INVITE = {
  theme: 'royal-palace', // 'royal-palace' | 'pastel-floral'

  opening: {
    enabled: true,
    skipLabel: 'Skip opening',
  },

  music: {
    enabled: true,
    url: '', // Optional direct MP3/OGG URL; empty uses built-in ambient Web Audio
    title: 'Royal Lake Pichola Ambience',
  },

  hero: {
    tagline: 'Together with their families',
    coupleNames: 'Ananya & Aarav',
    symbol: '&',
    inviteText:
      'Request the honour of your gracious presence as we begin our forever amidst the shimmering waters of Lake Pichola.',
    dateISO: '2027-02-14T18:30:00+05:30',
    displayDate: 'Sunday, 14 February 2027',
    venue: 'Taj Lake Palace, Udaipur, Rajasthan',
  },

  moments: [
    {
      id: 'moment-1',
      caption: 'The First Yes',
      imageUrl:
        'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 'moment-2',
      caption: 'Golden Hour',
      imageUrl:
        'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 'moment-3',
      caption: 'Udaipur Sunset',
      imageUrl:
        'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 'moment-4',
      caption: 'Written in Stars',
      imageUrl:
        'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 'moment-5',
      caption: 'Forever Begins',
      imageUrl:
        'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=700&q=80',
    },
  ],

  festivities: {
    eyebrow: 'Royal Celebrations',
    heading: 'Wedding Festivities',
    description:
      'Four days of vibrant traditions, lakeside music, and timeless rituals in Udaipur.',
    events: [
      {
        id: 'ev-haldi',
        icon: 'sun',
        title: 'Haldi Ceremony',
        subtitle: 'Rays of Turmeric & Joy',
        date: 'Friday, 12 February 2027',
        time: '10:30 AM Onwards',
        venue: 'Mewar Courtyard, Taj Lake Palace',
        dressCode: 'Marigold Yellow & Ivory',
        mapUrl: 'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur+Rajasthan',
      },
      {
        id: 'ev-mehendi',
        icon: 'leaf',
        title: 'Mehendi Soirée',
        subtitle: 'Henna, Folk Songs & Lakeside Breeze',
        date: 'Friday, 12 February 2027',
        time: '4:00 PM Onwards',
        venue: 'Lily Pond Terrace, Taj Lake Palace',
        dressCode: 'Emerald Green & Floral',
        mapUrl: 'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur+Rajasthan',
      },
      {
        id: 'ev-sangeet',
        icon: 'music',
        title: 'Royal Sangeet',
        subtitle: 'An Evening of Music, Dance & Starlight',
        date: 'Saturday, 13 February 2027',
        time: '7:30 PM Onwards',
        venue: 'Jagmandir Island Palace, Lake Pichola',
        dressCode: 'Indo-Western Glam & Shimmer',
        mapUrl: 'https://maps.google.com/?q=Jagmandir+Island+Palace+Udaipur',
      },
      {
        id: 'ev-wedding',
        icon: 'crown',
        title: 'Wedding Ceremony',
        subtitle: 'Baraat, Varmala & Sacred Pheras',
        date: 'Sunday, 14 February 2027',
        time: '6:30 PM Onwards',
        venue: 'Taj Lake Palace, Udaipur, Rajasthan',
        dressCode: 'Royal Traditional / Crimson & Gold',
        mapUrl: 'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur+Rajasthan',
      },
      {
        id: 'ev-reception',
        icon: 'sparkles',
        title: 'Grand Reception',
        subtitle: 'Royal Banquet & Candlelit Toast',
        date: 'Monday, 15 February 2027',
        time: '8:00 PM Onwards',
        venue: 'Zenana Mahal, City Palace, Udaipur',
        dressCode: 'Black Tie / Regal Evening Wear',
        mapUrl: 'https://maps.google.com/?q=City+Palace+Udaipur+Rajasthan',
      },
    ],
  },

  venueSection: {
    eyebrow: 'Destination',
    heading: 'Venue Map',
    primaryVenue: 'Taj Lake Palace, Udaipur, Rajasthan',
    note: 'Accessible by private royal boat transfer from Bansi Ghat Jetty, Lake Pichola.',
    mapUrl: 'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur+Rajasthan',
  },

  rsvp: {
    eyebrow: 'Counting Down to Forever',
    heading: 'The Royal Union',
    deadlineText:
      'Kindly bless us with your presence and confirm your attendance by 15 January 2027.',
    buttonLabel: 'RSVP Now',
    enabled: true,
    webhookUrl: '', // Optional Formspree (https://formspree.io/f/xxx) or Google Sheets Web App URL
    whatsappNumber: '', // Optional host WhatsApp number with country code (e.g., 919876543210)
    targetUrlOrEmail: '', // Optional fallback external URL or email
  },

  sharing: {
    ogTitle: 'Ananya & Aarav — Royal Wedding Invitation',
    ogDescription:
      'Join us at Taj Lake Palace, Udaipur · Sunday, 14 February 2027. Tap to open your royal invitation & RSVP.',
  },

  footer: {
    monogram: 'A & A',
    text: 'With love & blessings · Taj Lake Palace, Udaipur',
  },
};
