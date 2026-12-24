import React, { useState } from 'react';
import { Icon, IconBadge, SocialIconButton } from '../components/icons/LuxuryIcons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import {
  buildMailtoHref,
  validateContactForm,
} from '../utils/portfolioLogic';
import { MagneticButton } from '../components/MagneticButton';
import { copyTextSafely } from '../utils/clipboard';

type SubmitState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'sent' }
  | { status: 'fallback'; message: string; mailtoHref: string }
  | { status: 'error'; message: string };

export const ContactSection: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  }>({});
  const [copied, setCopied] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const handleCopyEmail = async () => {
    const ok = await copyTextSafely(PORTFOLIO_PROFILE.email);
    setCopied(ok);
    window.dispatchEvent(
      new CustomEvent('db:email-action', {
        detail: { email: PORTFOLIO_PROFILE.email, copied: ok },
      })
    );
    if (ok) {
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateContactForm({ name, email, message });
    if (!validation.valid) {
      setErrors(validation.errors);
      setSubmitState({ status: 'idle' });
      return;
    }

    setErrors({});
    setSubmitState({ status: 'sending' });

    const mailtoFallback = buildMailtoHref({
      recipient: PORTFOLIO_PROFILE.email,
      name,
      email,
      subject,
      message,
    });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          website,
        }),
      });

      let payload: {
        ok?: boolean;
        code?: string;
        error?: string;
        errors?: typeof errors;
      } = {};
      try {
        payload = await response.json();
      } catch {
        payload = {};
      }

      if (response.ok && payload.ok) {
        setSubmitState({ status: 'sent' });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setWebsite('');
        return;
      }

      if (response.status === 400 && payload.errors) {
        setErrors(payload.errors);
        setSubmitState({
          status: 'error',
          message: payload.error || 'Please review the highlighted fields.',
        });
        return;
      }

      if (payload.code === 'EMAIL_NOT_CONFIGURED' || response.status === 503) {
        setSubmitState({
          status: 'fallback',
          message:
            payload.error ||
            'Direct email delivery is not configured yet. Open your email client to send this message directly.',
          mailtoHref: mailtoFallback,
        });
        return;
      }

      setSubmitState({
        status: 'fallback',
        message:
          payload.error ||
          'Could not send automatically right now. You can open your email app directly with your draft ready.',
        mailtoHref: mailtoFallback,
      });
    } catch {
      setSubmitState({
        status: 'fallback',
        message:
          'Network error reaching the mail service. You can still send your message via your email app below.',
        mailtoHref: mailtoFallback,
      });
    }
  };

  return (
    <section
      id="contact"
      className="relative py-16 sm:py-24 lg:py-32 px-5 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        {/* Left Direct Contact */}
        <div className="lg:col-span-6 flex flex-col gap-7 sm:gap-8">
          <div>
            <p className="luxury-eyebrow mb-3">
              07. Contact
            </p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Let’s build intelligent software.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#525D54] leading-relaxed max-w-lg">
              Open to AI/ML engineering roles, Python FastAPI backend collaborations, and generative AI product development. Messages sent here go straight to my inbox.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <a
              href={`mailto:${PORTFOLIO_PROFILE.email}`}
              onClick={() => void handleCopyEmail()}
              className="group inline-flex items-center gap-3 font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1A211C] hover:text-[#4E6140] transition-colors break-all"
            >
              <span className="relative">
                {PORTFOLIO_PROFILE.email}
                <span
                  aria-hidden="true"
                  className="block h-[2px] bg-gradient-to-r from-[#4E6140] to-[#9CAF88] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"
                />
              </span>
            </a>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#9CAF88]/50 bg-[#FCFAF5] text-xs font-mono-label text-[#2E3830] hover:text-[#4E6140] hover:border-[#4E6140] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Icon name="check" size={14} tone="sage" />
                    <span className="text-[#4E6140] font-medium">Email copied</span>
                  </>
                ) : (
                  <>
                    <Icon name="copy" size={14} tone="sage" />
                    <span>Copy email address</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2" aria-label="Quick social links">
                <SocialIconButton
                  href={PORTFOLIO_PROFILE.github}
                  icon="github"
                  label="Visit GitHub profile"
                  tooltip="GitHub"
                />
                <SocialIconButton
                  href={PORTFOLIO_PROFILE.linkedin}
                  icon="linkedin"
                  label="Visit LinkedIn profile"
                  tooltip="LinkedIn"
                />
                <SocialIconButton
                  href={`mailto:${PORTFOLIO_PROFILE.email}`}
                  icon="mail"
                  label="Send email to Deep Butani"
                  tooltip="Email"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#9CAF88]/30">
            <a
              href={`tel:${PORTFOLIO_PROFILE.phone.replace(/\s+/g, '')}`}
              className="group observatory-panel rounded-xl p-4 flex items-center gap-3 text-sm text-[#1A211C] hover:border-[#4E6140]/60 transition-colors"
            >
              <IconBadge size="sm" variant="glass">
                <Icon name="phone" size={15} tone="sage" glow />
              </IconBadge>
              <span className="font-mono-label tabular-nums">
                {PORTFOLIO_PROFILE.phone}
              </span>
            </a>

            <div className="group observatory-panel rounded-xl p-4 flex items-center gap-3 text-sm text-[#1A211C]">
              <IconBadge size="sm" variant="glass">
                <Icon name="map-pin" size={15} tone="sage" glow />
              </IconBadge>
              <span>{PORTFOLIO_PROFILE.location}</span>
            </div>

            <a
              href={PORTFOLIO_PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="group observatory-panel rounded-xl p-4 flex items-center gap-3 text-sm text-[#1A211C] hover:border-[#4E6140]/60 transition-colors"
            >
              <IconBadge size="sm" variant="glass">
                <Icon name="linkedin" size={15} tone="sage" glow />
              </IconBadge>
              <span>LinkedIn Profile</span>
            </a>

            <a
              href={PORTFOLIO_PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="group observatory-panel rounded-xl p-4 flex items-center gap-3 text-sm text-[#1A211C] hover:border-[#4E6140]/60 transition-colors"
            >
              <IconBadge size="sm" variant="glass">
                <Icon name="github" size={15} tone="sage" glow />
              </IconBadge>
              <span>GitHub (@DEEP639936)</span>
            </a>
          </div>
        </div>

        {/* Right Resend-Backed Contact Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-6 observatory-panel-gold rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-mono-label tracking-wider text-[#4E6140]">
            <span className="inline-flex items-center gap-2">
              <Icon name="mail" size={16} tone="sage" />
              <span>Direct Message</span>
            </span>
            <span className="text-[11px] text-[#525D54]">
              Replies via email
            </span>
          </div>

          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="contact-name"
                className="text-xs font-medium text-[#2E3830]"
              >
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contact-name-error' : undefined}
                className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#9CAF88]/50 text-base sm:text-sm text-[#1A211C] placeholder:text-[#5E6B60] focus:border-[#4E6140] transition-colors"
              />
              {errors.name && (
                <p id="contact-name-error" role="alert" className="text-xs text-[#9A3412]">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="contact-email"
                className="text-xs font-medium text-[#2E3830]"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contact-email-error' : undefined}
                className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#9CAF88]/50 text-base sm:text-sm text-[#1A211C] placeholder:text-[#5E6B60] focus:border-[#4E6140] transition-colors"
              />
              {errors.email && (
                <p id="contact-email-error" role="alert" className="text-xs text-[#9A3412]">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="contact-subject"
              className="text-xs font-medium text-[#2E3830]"
            >
              Subject (optional)
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Project collaboration or role inquiry"
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
              className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#9CAF88]/50 text-base sm:text-sm text-[#1A211C] placeholder:text-[#5E6B60] focus:border-[#4E6140] transition-colors"
            />
            {errors.subject && (
              <p id="contact-subject-error" role="alert" className="text-xs text-[#9A3412]">
                {errors.subject}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="contact-message"
              className="text-xs font-medium text-[#2E3830]"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share details about your team, timeline, or project..."
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'contact-message-error' : undefined}
              className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#9CAF88]/50 text-base sm:text-sm text-[#1A211C] placeholder:text-[#5E6B60] focus:border-[#4E6140] resize-y transition-colors"
            />
            {errors.message && (
              <p id="contact-message-error" role="alert" className="text-xs text-[#9A3412]">
                {errors.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <MagneticButton
              type="submit"
              variant="primary"
              disabled={submitState.status === 'sending'}
              className={submitState.status === 'sending' ? '' : 'cursor-pointer'}
            >
              {submitState.status === 'sending' ? (
                <>
                  <Icon name="loader" size={16} tone="light" />
                  <span>Sending Message...</span>
                </>
              ) : (
                <>
                  <Icon name="send" size={16} tone="light" />
                  <span>Send Message</span>
                </>
              )}
            </MagneticButton>
          </div>

          {submitState.status === 'sent' && (
            <div
              role="status"
              className="rounded-xl border border-[#4E6140]/40 bg-[#EDF1E8] px-4 py-3 flex items-start gap-3 text-sm text-[#1A211C]"
            >
              <Icon name="check-circle" size={18} tone="sage" glow className="mt-0.5" />
              <p>
                Message delivered to Deep Butani. Thank you for reaching out — I will reply to your email shortly.
              </p>
            </div>
          )}

          {submitState.status === 'fallback' && (
            <div
              role="status"
              className="rounded-xl border border-[#9CAF88]/60 bg-[#EDF1E8] px-4 py-3 flex flex-col gap-2 text-xs text-[#2E3830] leading-relaxed"
            >
              <p>{submitState.message}</p>
              <a
                href={submitState.mailtoHref}
                className="inline-flex items-center gap-1.5 font-mono-label font-semibold text-[#4E6140] hover:text-[#1A211C] underline underline-offset-4 self-start"
              >
                <Icon name="mail" size={14} tone="sage" />
                <span>Open draft in email app</span>
              </a>
            </div>
          )}

          {submitState.status === 'error' && (
            <p role="alert" className="text-xs text-[#9A3412]">
              {submitState.message}
            </p>
          )}
        </form>
      </div>
    </section>
  );
};
