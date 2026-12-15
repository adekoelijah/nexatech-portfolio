/** Everything personal about the site. Edit these values to update every page. */
export const site = {
  name: 'Adeko Ayomide James',
  city: 'Lagos, Nigeria',
  /** Your GitHub username, e.g. 'octocat'. Turns on repository and profile links. */
  github: 'adekoelijah',
  /** Shown as a button in the contact band once set. */
  email: '',
  linkedin: '',
  x: '',
};

export const githubProfile = site.github ? `https://github.com/${site.github}` : '';

export const contactHref = site.email ? `mailto:${site.email}` : '#contact';

export const socialLinks = [
  { label: 'GitHub', href: githubProfile },
  { label: 'LinkedIn', href: site.linkedin },
  { label: 'X', href: site.x },
].filter((link) => link.href !== '');
