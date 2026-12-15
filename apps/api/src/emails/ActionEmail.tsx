import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from 'react-email';

export interface ActionEmailProps {
  heading: string;
  message: string;
  actionLabel: string;
  actionUrl: string;
  footnote: string;
}

// Email clients do not support CSS variables, so the brand colors are inlined here.
const colors = { bg: '#0B0D12', surface: '#141821', text: '#F4F5F7', muted: '#A3ABBD' };
const lime = '#C6F432';

export function ActionEmail({
  heading,
  message,
  actionLabel,
  actionUrl,
  footnote,
}: ActionEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{heading}</Preview>
      <Body
        style={{ backgroundColor: colors.bg, fontFamily: 'Arial, sans-serif', padding: '24px 0' }}
      >
        <Container style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 32 }}>
          <Text style={{ color: lime, fontWeight: 700, margin: 0 }}>NexaTech Institute</Text>
          <Heading style={{ color: colors.text, fontSize: 24 }}>{heading}</Heading>
          <Text style={{ color: colors.text, fontSize: 16, lineHeight: '26px' }}>{message}</Text>
          <Section style={{ margin: '24px 0' }}>
            <Button
              href={actionUrl}
              style={{
                backgroundColor: lime,
                color: colors.bg,
                borderRadius: 999,
                padding: '14px 24px',
                fontWeight: 700,
              }}
            >
              {actionLabel}
            </Button>
          </Section>
          <Text style={{ color: colors.muted, fontSize: 14 }}>{footnote}</Text>
        </Container>
      </Body>
    </Html>
  );
}
