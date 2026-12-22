import React, { useState } from 'react';
import { Phone, MessageCircle, MapPin, Navigation, Send, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { BUSINESS, INDIAN_PHONE_REGEX, normalizeIndianPhone } from '../utils/constants';
import { addEnquiry } from '../firebase/services';

export default function ContactPage() {
  const [form, setForm] = useState({ customerName: '', phoneNumber: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = normalizeIndianPhone(form.phoneNumber);
    if (form.customerName.trim().length < 2) {
      toast.error('Please enter your full name.');
      return;
    }
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.message.trim().length < 5) {
      toast.error('Please write a short message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await addEnquiry({
        customerName: form.customerName.trim(),
        phoneNumber: cleanPhone,
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm({ customerName: '', phoneNumber: '', message: '' });
      toast.success('Enquiry sent! We will get back to you shortly.');
    } catch (err) {
      toast.error(err.message || 'Unable to submit enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY;
  const mapSrc = mapsKey
    ? `https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${BUSINESS.mapsEmbedQuery}`
    : `https://maps.google.com/maps?q=${BUSINESS.mapsEmbedQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="bg-navy-50/50 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-badge">
            <Phone className="h-3.5 w-3.5" />
            Direct Support
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
            CONTACT AYYAGARU RENTAL
          </h1>
          <p className="mt-3 text-sm text-navy-600 sm:text-base">
            Have questions about availability, pickup timing, or packages? Call, WhatsApp, or visit
            us right near Parul University.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Contact Details & Map */}
          <div className="space-y-6 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              {BUSINESS.phones.map((p, i) => (
                <div key={p.number} className="card-surface p-6">
                  <div className="text-xs font-bold uppercase tracking-wider text-navy-400">
                    Phone Number {i + 1}
                  </div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-navy-900">
                    {p.number}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <a href={p.tel} className="btn-navy flex-1 px-4 py-2.5 text-xs">
                      <Phone className="h-3.5 w-3.5" />
                      Call Now
                    </a>
                    <a
                      href={p.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Now
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div className="card-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-100 p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brandYellow-100 text-navy-900">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900">
                      Business Location
                    </h2>
                    <p className="mt-0.5 text-sm text-navy-600">{BUSINESS.address}</p>
                  </div>
                </div>
                <a
                  href={BUSINESS.mapsDirectionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary py-2.5 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Get Directions
                </a>
              </div>
              <div className="h-[320px] w-full bg-navy-100">
                <iframe
                  title="AYYAGARU RENTAL Location Map"
                  src={mapSrc}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>

          {/* Contact Enquiry Form */}
          <div className="lg:col-span-5">
            <div className="card-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl font-extrabold text-navy-900">
                Send an Enquiry
              </h2>
              <p className="mt-1.5 text-sm text-navy-600">
                Leave your details and our team will contact you promptly.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h3 className="mt-3 font-display text-lg font-bold text-emerald-900">
                    Enquiry Received!
                  </h3>
                  <p className="mt-1 text-sm text-emerald-700">
                    Thank you for reaching out to AYYAGARU RENTAL. We will call or message you soon.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="btn-navy mt-5 text-xs"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      placeholder="Enter your full name"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phoneNumber}
                      onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      placeholder="10-digit Indian mobile number"
                      className="input-field"
                      maxLength={13}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Ask about availability, group rentals, pickup timings..."
                      className="input-field resize-none"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit Enquiry
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
