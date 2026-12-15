import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Adeko Ayomide James, full-stack developer and founder of NexaTech Institute';

export default function OpenGraphImage() {
  // The image renderer cannot read CSS variables, so token values are repeated here.
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: '#0B0D12',
          color: '#F4F5F7',
        }}
      >
        <div style={{ fontSize: 36, color: '#C6F432' }}>NexaTech Institute</div>
        <div style={{ fontSize: 80, marginTop: 24 }}>Adeko Ayomide James</div>
        <div style={{ fontSize: 36, marginTop: 24, color: '#A3ABBD' }}>
          I build software that works, and teach others to build it too.
        </div>
      </div>
    ),
    size,
  );
}
