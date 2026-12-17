import { z } from 'zod';

export const TEACH_TOPICS = [
  'React and frontend',
  'Node.js and APIs',
  'UI/UX design',
  'Python and data',
  'Mobile apps',
  'Cloud and DevOps',
  'Databases',
  'Career and interviews',
] as const;

/**
 * Common Nigerian banks and their CBN codes. A stand-in until the bank list is read from Paystack,
 * so the codes must match what Paystack returns before payouts go live.
 */
export const BANKS = [
  { code: '044', name: 'Access Bank' },
  { code: '011', name: 'First Bank of Nigeria' },
  { code: '058', name: 'Guaranty Trust Bank' },
  { code: '057', name: 'Zenith Bank' },
  { code: '033', name: 'United Bank for Africa' },
  { code: '070', name: 'Fidelity Bank' },
  { code: '214', name: 'First City Monument Bank' },
  { code: '221', name: 'Stanbic IBTC Bank' },
  { code: '232', name: 'Sterling Bank' },
  { code: '032', name: 'Union Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '076', name: 'Polaris Bank' },
  { code: '050', name: 'Ecobank Nigeria' },
  { code: '50211', name: 'Kuda Microfinance Bank' },
  { code: '50515', name: 'Moniepoint Microfinance Bank' },
  { code: '100004', name: 'OPay' },
  { code: '100033', name: 'PalmPay' },
] as const;

const httpsUrl = (message: string) =>
  z
    .string()
    .trim()
    .max(300, 'That link is too long')
    .refine((value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, message);

export const teachApplicationSchema = z.strictObject({
  headline: z.string().trim().min(10, 'Add a short headline (10+ characters)').max(120),
  bio: z.string().trim().min(60, 'Tell us a little more (60+ characters)').max(1500),
  portfolioUrl: httpsUrl('Enter a link starting with https://'),
  topics: z
    .array(z.enum(TEACH_TOPICS))
    .min(1, 'Choose at least one topic')
    .max(TEACH_TOPICS.length),
  courseIdea: z.string().trim().min(40, 'Describe the course (40+ characters)').max(2000),
  sampleVideoUrl: httpsUrl('Enter a link starting with https://'),
  bankCode: z.enum(BANKS.map((bank) => bank.code) as [string, ...string[]], 'Choose your bank'),
  accountNumber: z.string().regex(/^\d{10}$/, 'Account numbers have 10 digits'),
  accountName: z.string().trim().min(3, 'Enter the name on the account').max(100),
  terms: z.literal(true, 'Accept the instructor terms to continue'),
});
export type TeachApplicationInput = z.infer<typeof teachApplicationSchema>;

export const teachApplicationStatusSchema = z.object({
  status: z.enum(['NONE', 'PENDING', 'APPROVED', 'DECLINED']),
});
export type TeachApplicationStatus = z.infer<typeof teachApplicationStatusSchema>;
