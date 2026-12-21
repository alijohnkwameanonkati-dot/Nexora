import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageSquare,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';
import {
  WEBSITE_TYPE_OPTIONS,
  buildMailtoUrl,
  buildWhatsAppUrl,
  getBudgetConfigForWebsiteType,
} from '../config/agency';
import { useRouter } from '../context/RouterContext';
import {
  InquiryApiError,
  fetchSecuritySession,
  submitProjectInquiry,
} from '../services/inquiryService';
import type {
  AgencyPublicConfig,
  InquirySubmissionResponse,
  SpamChallenge,
} from '../types';
import {
  type InquiryFieldErrors,
  type InquiryFormFields,
  validateInquiryFields,
} from '../utils/validation';

interface ContactPageProps {
  config: AgencyPublicConfig;
}

const INITIAL_FIELDS: InquiryFormFields = {
  fullName: '',
  businessName: '',
  email: '',
  phone: '',
  websiteType: '',
  budget: '',
  description: '',
  additionalRequirements: '',
  websiteConfirm: '',
  humanCheck: '',
};

export function ContactPage({ config }: ContactPageProps) {
  const { preselectedService, clearPreselectedService } = useRouter();

  const [fields, setFields] = useState<InquiryFormFields>(() => ({
    ...INITIAL_FIELDS,
    websiteType: preselectedService || '',
  }));
  const [fieldErrors, setFieldErrors] = useState<InquiryFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [securityToken, setSecurityToken] = useState<string>('');
  const [spamChallenge, setSpamChallenge] = useState<SpamChallenge | null>(null);
  const [loadingChallenge, setLoadingChallenge] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<InquirySubmissionResponse | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Quick composer state for Email & WhatsApp
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [whatsappSubject, setWhatsappSubject] = useState('');
  const [whatsappBody, setWhatsappBody] = useState('');

  const budgetConfig = useMemo(
    () => getBudgetConfigForWebsiteType(fields.websiteType),
    [fields.websiteType]
  );

  useEffect(() => {
    if (preselectedService) {
      const matched = WEBSITE_TYPE_OPTIONS.includes(preselectedService)
        ? preselectedService
        : 'Business Website Development';
      setFields((prev) => ({
        ...prev,
        websiteType: matched,
        budget: getBudgetConfigForWebsiteType(matched).options.includes(prev.budget)
          ? prev.budget
          : '',
      }));
    }
  }, [preselectedService]);

  const loadSecurityChallenge = async () => {
    setLoadingChallenge(true);
    try {
      const session = await fetchSecuritySession();
      setSecurityToken(session.token);
      setSpamChallenge(session.challenge);
      setFields((prev) => ({ ...prev, humanCheck: '' }));
      setFieldErrors((prev) => {
        if (!prev.humanCheck) return prev;
        const next = { ...prev };
        delete next.humanCheck;
        return next;
      });
    } catch {
      setSecurityToken('');
      setSpamChallenge(null);
    } finally {
      setLoadingChallenge(false);
    }
  };

  useEffect(() => {
    loadSecurityChallenge();
  }, []);

  const updateField = <K extends keyof InquiryFormFields>(key: K, value: InquiryFormFields[K]) => {
    setFields((prev) => {
      const next: InquiryFormFields = { ...prev, [key]: value };
      if (key === 'websiteType') {
        const nextTier = getBudgetConfigForWebsiteType(value);
        if (!nextTier.options.includes(prev.budget)) {
          next.budget = '';
        }
      }
      return next;
    });

    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (key === 'websiteType' && fieldErrors.budget) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.budget;
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(config.contactEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  const composedEmailHref = useMemo(() => {
    const subject =
      emailSubject.trim() ||
      (fields.websiteType ? `Project Inquiry: ${fields.websiteType}` : 'Project Inquiry — Webnix');
    const body =
      emailBody.trim() ||
      `Hello Webnix,\n\nI would like to discuss ${
        fields.websiteType || 'a website project'
      }.\n\n`;
    return buildMailtoUrl(config.contactEmail, subject, body);
  }, [config.contactEmail, emailSubject, emailBody, fields.websiteType]);

  const composedWhatsAppHref = useMemo(() => {
    const topic = whatsappSubject.trim() || fields.websiteType || 'New Website Project';
    const message = whatsappBody.trim();
    const combined = message
      ? `Subject: ${topic}\n\n${message}`
      : `Hello Webnix,\nSubject: ${topic}\n\nI would like to discuss this project with your team.`;
    return buildWhatsAppUrl(config.whatsappNumber, combined);
  }, [config.whatsappNumber, whatsappSubject, whatsappBody, fields.websiteType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateInquiryFields(fields);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please review the highlighted fields below before submitting.');
      return;
    }

    if (!securityToken || !spamChallenge) {
      setFormError('Please wait for the anti-spam question to load or click Refresh.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitProjectInquiry({
        ...fields,
        securityToken,
      });

      setSubmission(result);
      clearPreselectedService();
    } catch (err) {
      if (err instanceof InquiryApiError) {
        setFormError(err.message);
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors as InquiryFieldErrors);
        }
        // Automatically refresh the challenge if verification failed
        if (err.fieldErrors?.humanCheck) {
          loadSecurityChallenge();
        }
      } else {
        setFormError(
          'A network error occurred while submitting your project brief. Please try again or reach us directly via WhatsApp.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmission(null);
    setFields(INITIAL_FIELDS);
    setFieldErrors({});
    setFormError(null);
    loadSecurityChallenge();
  };

  const inputBaseClass =
    'w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#06070F] text-white placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400/50';

  return (
    <div>
      {/* Header */}
      <section className="relative overflow-hidden bg-webnix-hero text-white border-b border-white/10">
        <div className="absolute inset-0 bg-architectural-grid pointer-events-none" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-22">
          <p className="text-xs font-semibold tracking-wider uppercase text-cyan-400">
            Start a Project
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white max-w-3xl leading-[1.1]">
            LET&apos;S BUILD YOUR{' '}
            <span className="text-webnix-gradient">NEXT BIG IDEA.</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Tell us about your business, timeline, and goals. Every project inquiry is reviewed directly by our engineering and design team.
          </p>
        </div>
      </section>

      {/* Main Contact Grid */}
      <section>
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Direct Contact Channels with Composers */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl bg-webnix-surface border border-white/10 p-6 sm:p-7 space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Direct Communication Channels
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                    Enter your subject and message below to launch a pre-filled WhatsApp chat or email directly to Webnix.
                  </p>
                </div>

                {/* WhatsApp Composer Card */}
                <div className="p-4 rounded-xl bg-black/45 border border-fuchsia-500/25 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-5 h-5 text-fuchsia-400 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        WhatsApp Business Composer
                      </p>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        {config.whatsappNumber}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label htmlFor="waSubject" className="block text-[11px] font-medium text-slate-300 mb-1">
                        Subject / Topic
                      </label>
                      <input
                        id="waSubject"
                        type="text"
                        value={whatsappSubject}
                        onChange={(e) => setWhatsappSubject(e.target.value)}
                        placeholder="e.g., E-Commerce Website Quote"
                        className="w-full min-h-[40px] px-3 py-2 text-xs rounded-lg border border-white/15 bg-[#06070F] text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="waBody" className="block text-[11px] font-medium text-slate-300 mb-1">
                        Message / Details
                      </label>
                      <textarea
                        id="waBody"
                        rows={2}
                        value={whatsappBody}
                        onChange={(e) => setWhatsappBody(e.target.value)}
                        placeholder="Write your message to send on WhatsApp..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-white/15 bg-[#06070F] text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <a
                    href={composedWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-fuchsia-600 hover:bg-fuchsia-500 rounded-lg transition-colors"
                  >
                    <span>Message on WhatsApp</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                {/* Email Client Composer Card */}
                <div className="p-4 rounded-xl bg-black/45 border border-cyan-500/25 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-5 h-5 text-cyan-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-white">
                        Direct Email Composer
                      </p>
                      <p className="text-xs text-slate-400 truncate">{config.contactEmail}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label htmlFor="mailSubject" className="block text-[11px] font-medium text-slate-300 mb-1">
                        Email Subject
                      </label>
                      <input
                        id="mailSubject"
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="e.g., Business Website Project Inquiry"
                        className="w-full min-h-[40px] px-3 py-2 text-xs rounded-lg border border-white/15 bg-[#06070F] text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="mailBody" className="block text-[11px] font-medium text-slate-300 mb-1">
                        Email Message / Info
                      </label>
                      <textarea
                        id="mailBody"
                        rows={2}
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        placeholder="Write your message to compose in your email app..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-white/15 bg-[#06070F] text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <a
                      href={composedEmailHref}
                      className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-black bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
                    >
                      <span>Open Email Client</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 text-xs text-slate-400 space-y-1.5">
                  <p>
                    <strong className="text-slate-200 font-medium">Coverage:</strong> {config.agencyLocation}
                  </p>
                  <p>
                    <strong className="text-slate-200 font-medium">Response Time:</strong> Within 1 business day for structured project briefs.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 text-slate-300 border border-white/10 p-6 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-white">Secure &amp; Private Submission</p>
                  <p className="mt-1 text-slate-400">
                    Your inquiry details are validated server-side, protected with randomized HMAC-signed verification challenges, and used solely to prepare your project proposal.
                  </p>
                </div>
              </div>
            </aside>

            {/* Project Inquiry Form Column */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-[#090B14]/90 border border-white/10 p-6 sm:p-9">
                {submission ? (
                  <div role="status" aria-live="polite" className="space-y-6">
                    <div className="inline-flex items-center gap-2 text-cyan-300 font-semibold text-sm">
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Project Inquiry Recorded</span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-bold text-white">
                        Thank you, {submission.summary.fullName}.
                      </h2>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                        Your project brief for <strong className="text-white">{submission.summary.businessName}</strong> has been validated and logged on our server.
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/50 border border-white/10 p-5 space-y-2.5 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-400">Reference ID</span>
                        <span className="font-mono font-semibold text-cyan-300">
                          {submission.referenceId}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-400">Website Type</span>
                        <span className="font-medium text-white">
                          {submission.summary.websiteType}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-400">Estimated Budget</span>
                        <span className="font-medium text-fuchsia-300">
                          {submission.summary.budget}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-400">Reply Email</span>
                        <span className="font-medium text-white">{submission.summary.email}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <a
                        href={buildWhatsAppUrl(
                          config.whatsappNumber,
                          `Hello Webnix, I just submitted inquiry ${submission.referenceId} for ${submission.summary.businessName} (${submission.summary.websiteType}, ${submission.summary.budget}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold btn-webnix-primary rounded-lg transition-colors"
                      >
                        <span>Reference via WhatsApp</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={handleResetForm}
                        className="min-h-[44px] inline-flex items-center px-4 py-2.5 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
                      >
                        Submit Another Inquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                        Project Inquiry Form
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Fields marked with <span className="text-fuchsia-400">*</span> are required. Budgets are estimated in Ghana Cedis (GH₵).
                      </p>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-sm flex items-start gap-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
                        <span>{formError}</span>
                      </div>
                    )}

                    {/* Honeypot field hidden from human users */}
                    <div className="hidden" aria-hidden="true">
                      <label htmlFor="websiteConfirm">Leave this field empty</label>
                      <input
                        id="websiteConfirm"
                        name="websiteConfirm"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={fields.websiteConfirm}
                        onChange={(e) => updateField('websiteConfirm', e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="fullName"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Full Name <span className="text-fuchsia-400">*</span>
                        </label>
                        <input
                          id="fullName"
                          name="fullName"
                          type="text"
                          required
                          autoComplete="name"
                          value={fields.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.fullName)}
                          aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                          placeholder="Kwame Mensah"
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.fullName ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        />
                        {fieldErrors.fullName && (
                          <p id="fullName-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="businessName"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Business Name <span className="text-fuchsia-400">*</span>
                        </label>
                        <input
                          id="businessName"
                          name="businessName"
                          type="text"
                          required
                          autoComplete="organization"
                          value={fields.businessName}
                          onChange={(e) => updateField('businessName', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.businessName)}
                          aria-describedby={fieldErrors.businessName ? 'businessName-error' : undefined}
                          placeholder="Accra Hospitality Ltd"
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.businessName ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        />
                        {fieldErrors.businessName && (
                          <p id="businessName-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.businessName}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="email"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Email Address <span className="text-fuchsia-400">*</span>
                        </label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          value={fields.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                          placeholder="you@company.com"
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.email ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        />
                        {fieldErrors.email && (
                          <p id="email-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="phone"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Phone Number
                        </label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={fields.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.phone)}
                          aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                          placeholder="024 000 0000"
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.phone ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        />
                        {fieldErrors.phone && (
                          <p id="phone-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="websiteType"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Type of Website Required <span className="text-fuchsia-400">*</span>
                        </label>
                        <select
                          id="websiteType"
                          name="websiteType"
                          required
                          value={fields.websiteType}
                          onChange={(e) => updateField('websiteType', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.websiteType)}
                          aria-describedby={fieldErrors.websiteType ? 'websiteType-error' : undefined}
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.websiteType ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        >
                          <option value="">Select website type...</option>
                          {WEBSITE_TYPE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.websiteType && (
                          <p id="websiteType-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.websiteType}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="budget"
                          className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                          Estimated Budget (GH₵) <span className="text-fuchsia-400">*</span>
                        </label>
                        <select
                          id="budget"
                          name="budget"
                          required
                          value={fields.budget}
                          onChange={(e) => updateField('budget', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.budget)}
                          aria-describedby={fieldErrors.budget ? 'budget-error' : 'budget-range-hint'}
                          className={`min-h-[44px] ${inputBaseClass} ${
                            fieldErrors.budget ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                          }`}
                        >
                          <option value="">Select GH₵ budget tier...</option>
                          {budgetConfig.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.budget ? (
                          <p id="budget-error" className="mt-1.5 text-xs text-rose-400">
                            {fieldErrors.budget}
                          </p>
                        ) : (
                          <p id="budget-range-hint" className="mt-1.5 text-[11px] text-cyan-300/90 font-mono">
                            {fields.websiteType
                              ? `Range for ${fields.websiteType}: ${budgetConfig.maxLabel}`
                              : `Starts from GH₵ 500 · Select a website type for tailored tiers`}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="description"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                      >
                        Project Description <span className="text-fuchsia-400">*</span>
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        rows={4}
                        required
                        value={fields.description}
                        onChange={(e) => updateField('description', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.description)}
                        aria-describedby={fieldErrors.description ? 'description-error' : undefined}
                        placeholder="Describe your business, key pages or features needed, and your ideal launch window..."
                        className={`${inputBaseClass} ${
                          fieldErrors.description ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                        }`}
                      />
                      {fieldErrors.description && (
                        <p id="description-error" className="mt-1.5 text-xs text-rose-400">
                          {fieldErrors.description}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="additionalRequirements"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                      >
                        Additional Requirements (Optional)
                      </label>
                      <textarea
                        id="additionalRequirements"
                        name="additionalRequirements"
                        rows={2}
                        value={fields.additionalRequirements}
                        onChange={(e) => updateField('additionalRequirements', e.target.value)}
                        placeholder="Existing website URL, integrations, booking tools, or branding assets..."
                        className={`${inputBaseClass} border-white/15 focus:border-cyan-400`}
                      />
                    </div>

                    {/* Randomized Human Spam Verification */}
                    <div className="p-4 rounded-xl bg-black/50 border border-cyan-500/25 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="humanCheck"
                          className="text-xs font-semibold text-slate-200"
                        >
                          Spam Protection:{' '}
                          <span className="text-cyan-300 font-mono">
                            {loadingChallenge
                              ? 'Generating question...'
                              : spamChallenge
                                ? spamChallenge.prompt
                                : 'Unable to load — click refresh'}
                          </span>{' '}
                          <span className="text-fuchsia-400">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={loadSecurityChallenge}
                          disabled={loadingChallenge}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RotateCw className={`w-3 h-3 ${loadingChallenge ? 'animate-spin' : ''}`} aria-hidden="true" />
                          <span>New Question</span>
                        </button>
                      </div>

                      <input
                        id="humanCheck"
                        name="humanCheck"
                        type="text"
                        inputMode="numeric"
                        required
                        value={fields.humanCheck}
                        onChange={(e) => updateField('humanCheck', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.humanCheck)}
                        aria-describedby={fieldErrors.humanCheck ? 'humanCheck-error' : undefined}
                        placeholder="Enter answer"
                        className={`w-40 min-h-[42px] px-3.5 py-2 text-sm rounded-lg border bg-[#06070F] text-white font-mono placeholder:text-slate-500 focus:outline-none ${
                          fieldErrors.humanCheck ? 'border-rose-500' : 'border-white/15 focus:border-cyan-400'
                        }`}
                      />
                      {fieldErrors.humanCheck && (
                        <p id="humanCheck-error" className="text-xs text-rose-400">
                          {fieldErrors.humanCheck}
                        </p>
                      )}
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={isSubmitting || loadingChallenge}
                        className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold btn-webnix-primary disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-all cursor-pointer"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Submitting Project Brief...</span>
                          </>
                        ) : (
                          <span>Submit Project Inquiry</span>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
