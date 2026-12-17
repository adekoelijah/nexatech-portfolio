import type { CourseLevel } from '@nexatech/shared';

/** Who signs certificates. */
export const SIGNATORY = { name: 'Adeko Ayomide', title: 'Founder', signature: 'Ayomide' };

export const LEVELS: Record<CourseLevel, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};

/** Day, month in words, year: read the same way in every country. */
export const certificateDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Africa/Lagos' }).format(
    new Date(iso),
  );

/** Opens LinkedIn's "add a certification" form, filled in. The holder still has to save it. */
export function linkedInUrl(certificate: {
  courseTitle: string;
  serial: string;
  issuedAt: string;
  verifyUrl: string;
}): string {
  const issued = new Date(certificate.issuedAt);
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: certificate.courseTitle,
    organizationName: 'NexaTech Institute',
    issueYear: String(issued.getUTCFullYear()),
    issueMonth: String(issued.getUTCMonth() + 1),
    certUrl: certificate.verifyUrl,
    certId: certificate.serial,
  });
  return `https://www.linkedin.com/profile/add?${params}`;
}
