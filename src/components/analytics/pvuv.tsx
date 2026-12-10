// PVUV analytics — native <script> so the tag lands in SSR HTML (same
// rationale as google-analytics.tsx / plausible.tsx).
export function Pvuv({
  siteId,
  api = 'https://in.pvuv.ai',
}: {
  siteId: string;
  api?: string;
}) {
  if (!siteId) return null;
  return (
    <script
      id="pvuv-loader"
      defer
      src="https://www.pvuv.ai/f.js"
      data-site={siteId}
      data-api={api}
    />
  );
}
