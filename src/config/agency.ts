import type { AgencyPublicConfig } from '../types';

export const AGENCY_BRAND = {
  name: 'Webnix',
  tagline: 'WE BUILD DIGITAL EXPERIENCES THAT MOVE BUSINESSES FORWARD.',
  footerTagline: 'BUILDING THE FUTURE, ONE DIGITAL EXPERIENCE AT A TIME.',
  alternativeHeadline: 'Your Business Deserves More Than Just a Website.',
  description:
    'Webnix is a modern web design and digital development agency helping businesses establish an authoritative online presence through responsive, purposeful engineering.',
  defaultConfig: {
    whatsappNumber: '0249736777',
    contactEmail: 'alijohnkwameanonkati@gmail.com',
    agencyLocation: 'Accra · Remote Worldwide',
  } satisfies AgencyPublicConfig,
};

export const NAV_ITEMS = [
  { label: 'Home', path: '/' as const },
  { label: 'About', path: '/about' as const },
  { label: 'Services', path: '/services' as const },
  { label: 'Portfolio', path: '/portfolio' as const },
  { label: 'Contact', path: '/contact' as const },
];

export const WEBSITE_TYPE_OPTIONS = [
  'Business Website Development',
  'Restaurant Website Development',
  'E-Commerce Development',
  'Portfolio Website',
  'Landing Page Development',
  'Website Redesign',
  'Website Maintenance & Support',
  'Custom Web Application',
];

export interface BudgetTierConfig {
  maxLabel: string;
  options: string[];
}

export const DEFAULT_BUDGET_CONFIG: BudgetTierConfig = {
  maxLabel: 'GH₵ 500 – GH₵ 30,000+',
  options: [
    'GH₵ 500 – GH₵ 1,500',
    'GH₵ 1,500 – GH₵ 3,500',
    'GH₵ 3,500 – GH₵ 7,500',
    'GH₵ 7,500 – GH₵ 15,000',
    'GH₵ 15,000 – GH₵ 30,000+',
  ],
};

export const WEBSITE_BUDGET_MAP: Record<string, BudgetTierConfig> = {
  'Landing Page Development': {
    maxLabel: 'GH₵ 500 – GH₵ 3,500',
    options: [
      'GH₵ 500 – GH₵ 1,200',
      'GH₵ 1,200 – GH₵ 2,200',
      'GH₵ 2,200 – GH₵ 3,500',
    ],
  },
  'Portfolio Website': {
    maxLabel: 'GH₵ 500 – GH₵ 4,500',
    options: [
      'GH₵ 500 – GH₵ 1,500',
      'GH₵ 1,500 – GH₵ 2,800',
      'GH₵ 2,800 – GH₵ 4,500',
    ],
  },
  'Restaurant Website Development': {
    maxLabel: 'GH₵ 500 – GH₵ 7,500',
    options: [
      'GH₵ 500 – GH₵ 2,000',
      'GH₵ 2,000 – GH₵ 4,500',
      'GH₵ 4,500 – GH₵ 7,500',
    ],
  },
  'Website Redesign': {
    maxLabel: 'GH₵ 500 – GH₵ 8,000',
    options: [
      'GH₵ 500 – GH₵ 2,000',
      'GH₵ 2,000 – GH₵ 4,500',
      'GH₵ 4,500 – GH₵ 8,000',
    ],
  },
  'Business Website Development': {
    maxLabel: 'GH₵ 500 – GH₵ 10,000',
    options: [
      'GH₵ 500 – GH₵ 2,500',
      'GH₵ 2,500 – GH₵ 5,500',
      'GH₵ 5,500 – GH₵ 10,000',
    ],
  },
  'E-Commerce Development': {
    maxLabel: 'GH₵ 500 – GH₵ 18,000',
    options: [
      'GH₵ 500 – GH₵ 3,500',
      'GH₵ 3,500 – GH₵ 8,000',
      'GH₵ 8,000 – GH₵ 18,000',
    ],
  },
  'Custom Web Application': {
    maxLabel: 'GH₵ 500 – GH₵ 30,000+',
    options: [
      'GH₵ 500 – GH₵ 5,000',
      'GH₵ 5,000 – GH₵ 12,000',
      'GH₵ 12,000 – GH₵ 30,000+',
    ],
  },
  'Website Maintenance & Support': {
    maxLabel: 'GH₵ 500 – GH₵ 5,000 / month',
    options: [
      'GH₵ 500 – GH₵ 1,000 / month',
      'GH₵ 1,000 – GH₵ 2,500 / month',
      'GH₵ 2,500 – GH₵ 5,000 / month',
    ],
  },
};

export function getBudgetConfigForWebsiteType(websiteType: string): BudgetTierConfig {
  return WEBSITE_BUDGET_MAP[websiteType] || DEFAULT_BUDGET_CONFIG;
}

export function buildWhatsAppUrl(number: string, customMessage?: string): string {
  const digitsOnly = number.replace(/[^\d]/g, '');
  const e164 =
    digitsOnly.startsWith('0') && digitsOnly.length === 10
      ? `233${digitsOnly.slice(1)}`
      : digitsOnly;
  const message =
    customMessage ||
    'Hello Webnix, I would like to discuss a website or digital development project.';
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(email: string, subject?: string, body?: string): string {
  const cleanSubject = subject?.trim() || 'Project Inquiry — Webnix';
  const params = new URLSearchParams();
  params.set('subject', cleanSubject);
  if (body?.trim()) {
    params.set('body', body.trim());
  }
  return `mailto:${email}?${params.toString().replace(/\+/g, '%20')}`;
}
