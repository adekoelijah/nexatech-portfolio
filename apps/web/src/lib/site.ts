/** Everything personal about the site. Edit these values to update every page. */
export const site = {
  name: 'Adeko Ayomide James',
  city: 'Lagos, Nigeria',
  /** Your GitHub username, e.g. 'octocat'. Turns on repository and profile links. */
  github: 'adekoelijah',
  /** Shown on the contact page once set. */
  email: 'adekoelijah@gmail.com',
  /** Digits only with the country code, e.g. '2348012345678'. Shown on the contact page. */
  whatsapp: '2347088294012',
  /** A scheduling link, e.g. a Calendly page. For now it opens an email asking for a call. */
  bookingUrl: 'mailto:adekoelijah@gmail.com?subject=30-minute%20intro%20call',
  /** How quickly you really answer, e.g. '24 hours'. Shown on the contact page. */
  replyTime: '24 hours',
  linkedin: '',
  x: '',
  /** Path or URL of your CV, e.g. '/cv.pdf' (put the file in public/). Shows "Download CV". */
  cv: '',
};

export const githubProfile = site.github ? `https://github.com/${site.github}` : '';

/** Every "get in touch" button goes to the form, where the message is saved. */
export const contactHref = '/contact';

/** Rows on the contact page. Only the ones you have filled in above are shown. */
export const contactChannels: { label: string; value: string; href: string }[] = [
  ...(site.email ? [{ label: 'Email', value: site.email, href: `mailto:${site.email}` }] : []),
  ...(site.bookingUrl
    ? [{ label: 'Book a call', value: '30-minute intro call', href: site.bookingUrl }]
    : []),
  ...(site.whatsapp
    ? [{ label: 'WhatsApp', value: `+${site.whatsapp}`, href: `https://wa.me/${site.whatsapp}` }]
    : []),
];

export const socialLinks = [
  { label: 'GitHub', href: githubProfile },
  { label: 'LinkedIn', href: site.linkedin },
  { label: 'X', href: site.x },
].filter((link) => link.href !== '');
