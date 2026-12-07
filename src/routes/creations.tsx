import { useEffect, useMemo, useRef, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import {
  Film,
  LoaderCircle,
  Play,
  Radio,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { apiGet, type PageResult } from '@/lib/api-client';
import { formatDateTime } from '@/lib/time';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { SiteFooter } from '@/components/landing/SiteFooter';
import { SiteHeader } from '@/components/landing/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  MediaViewer,
  type MediaItem,
} from '@/components/ui/chatcn/media-gallery';

type LiveSessionHistory = {
  state: 'completed' | 'starting' | 'unconfirmed' | 'review' | 'not-started';
  billedSeconds: number | null;
  finalCredits: number | null;
  returnedCredits: number | null;
  endedAtMs: number | null;
};

interface Generation {
  id: string;
  scene: string;
  mediaType?: 'image' | 'video';
  resultUrls?: string[];
  prompt: string;
  status: string;
  mode: string | null;
  resolution: string | null;
  aspectRatio: string | null;
  duration: number | null;
  costCredits: number;
  liveSession?: LiveSessionHistory;
  sourceVideoUrl: string | null;
  videoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

interface GenerationStatus {
  status: string;
}

interface MediaViewerState {
  items: MediaItem[];
  index: number;
}

const PAGE_SIZE = 12;
const AUTO_POLL_INTERVAL_MS = 4_000;
/** Match server min-interval on status routes (per pathname + user). */
const STATUS_ROUTE_GAP_MS = 1_100;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const PROCESSING_STATUSES = new Set([
  'processing',
  'review',
  'initiated',
  'sealing',
  'ready',
  'reserving',
  'reserved',
  'submitting',
  'submitted',
  'completing',
  'submission_unknown',
  'refunding',
]);

function isProcessingStatus(status: string) {
  return PROCESSING_STATUSES.has(status);
}

function statusPathFor(generation: Pick<Generation, 'id' | 'scene'>) {
  if (generation.scene === 'generic-generator') {
    return `/api/generator/status?generationId=${encodeURIComponent(generation.id)}`;
  }
  if (generation.scene === 'hotel-lobby') {
    return `/api/hotel-lobby/status?generationId=${encodeURIComponent(generation.id)}`;
  }
  if (generation.scene === 'kairo-bad-times') {
    return `/api/kairo-bad-times/status?generationId=${encodeURIComponent(generation.id)}`;
  }
  return `/api/genjutsu/status?generationId=${encodeURIComponent(generation.id)}`;
}

function sceneLabel(generation: Pick<Generation, 'scene' | 'mode'>) {
  if (generation.scene === 'generic-generator') return 'AI Generator';
  if (generation.scene === 'hotel-lobby') {
    return generation.mode || m['creations.scene.hotel_lobby']();
  }
  if (generation.scene === 'kairo-bad-times') {
    return m['creations.scene.kairo_bad_times']();
  }
  return m['creations.scene.genjutsu']();
}

function statusLabel(status: string) {
  if (status === 'completed') return m['creations.status.completed']();
  // Query lookup failed repeatedly, but upstream generation/billing is
  // unconfirmed. Display review, not failure or indefinite Processing.
  if (
    status === 'query_review' ||
    status === 'persistence_review' ||
    status === 'refund_review_required'
  ) {
    return m['creations.live_review']();
  }
  if (
    status === 'failed' ||
    status === 'refunded' ||
    status === 'failed_preflight' ||
    status === 'insufficient_credits'
  ) {
    return m['creations.status.failed']();
  }
  if (isProcessingStatus(status)) {
    return m['creations.status.processing']();
  }
  return m['creations.status.unknown']();
}

function statusVariant(status: string) {
  if (status === 'completed') return 'default' as const;
  if (
    status === 'failed' ||
    status === 'refunded' ||
    status === 'refund_review_required' ||
    status === 'failed_preflight' ||
    status === 'insufficient_credits'
  ) {
    return 'destructive' as const;
  }
  return 'secondary' as const;
}

function VideoThumb({
  src,
  label,
  onOpen,
  className,
}: {
  src: string;
  label: string;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={m['creations.open_video']()}
      className={cn(
        'group relative block size-full overflow-hidden bg-black text-left',
        className
      )}
    >
      <video
        src={src}
        muted
        playsInline
        preload="metadata"
        className="size-full object-cover transition duration-200 group-hover:scale-[1.02]"
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-2 py-1.5 text-[11px] font-medium text-white">
        {label}
      </span>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25">
        <span className="bg-background/90 text-foreground flex size-9 items-center justify-center rounded-full opacity-0 shadow transition group-hover:opacity-100">
          <Play className="size-4 fill-current" />
        </span>
      </span>
    </button>
  );
}

/**
 * Live Face Swap is preview-only. Render a metadata-only history card rather
 * than a fake video thumbnail, permanent "processing" spinner, or download.
 */
function LiveSessionCard({
  generation,
  onRefresh,
  refreshing,
}: {
  generation: Generation;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const history = generation.liveSession;
  const state = history?.state ?? 'review';
  const label =
    state === 'completed'
      ? m['creations.status.completed']()
      : state === 'unconfirmed'
        ? m['creations.live_unconfirmed']()
        : state === 'starting'
          ? m['creations.live_starting']()
          : state === 'not-started'
            ? m['creations.live_not_started']()
            : m['creations.live_review']();

  return (
    <Card className="overflow-hidden py-0">
      <div className="bg-muted/40 relative flex aspect-video flex-col items-center justify-center gap-3 p-6 text-center">
        <Radio className="text-muted-foreground size-10" />
        <span className="text-muted-foreground max-w-56 text-sm">
          {m['creations.live_no_recording']()}
        </span>
        <Badge
          variant={state === 'completed' ? 'default' : 'secondary'}
          className="absolute top-3 right-3 z-10"
        >
          {label}
        </Badge>
      </div>
      <CardContent className="space-y-4 p-4">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">
            {m['creations.live_title']()}
          </h2>
          <div className="text-muted-foreground space-y-1 text-xs">
            {state === 'completed' && history ? (
              <>
                {history.endedAtMs !== null ? (
                  <div className="flex justify-between gap-3">
                    <span>{m['creations.live_ended_at']()}</span>
                    <span>
                      {formatDateTime(
                        new Date(history.endedAtMs).toISOString()
                      )}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3">
                  <span>{m['creations.live_duration']()}</span>
                  <span className="tabular-nums">{history.billedSeconds}s</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>{m['creations.live_final_charge']()}</span>
                  <span className="tabular-nums">
                    {m['creations.credits']({
                      count: history.finalCredits ?? 0,
                    })}
                  </span>
                </div>
                {history.returnedCredits !== null &&
                history.returnedCredits > 0 ? (
                  <div className="flex justify-between gap-3">
                    <span>{m['creations.live_credits_returned']()}</span>
                    <span className="tabular-nums">
                      {m['creations.credits']({
                        count: history.returnedCredits,
                      })}
                    </span>
                  </div>
                ) : null}
              </>
            ) : (
              <p>{label}</p>
            )}
          </div>
        </div>
        <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
          <span>{formatDateTime(generation.createdAt)}</span>
          <span className="font-mono">{generation.id.slice(0, 8)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/live-face-swap"
            className={buttonVariants({ variant: 'outline' })}
          >
            <Radio className="size-4" />
            {m['creations.live_new_session']()}
          </Link>
          {state !== 'completed' && state !== 'not-started' ? (
            <Button variant="outline" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw
                className={refreshing ? 'size-4 animate-spin' : 'size-4'}
              />
              {m['creations.refresh_status']()}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function mediaItemsForGeneration(generation: Generation): MediaItem[] {
  const resultUrl = generation.videoUrl;
  if (!resultUrl) return [];

  if (generation.mediaType === 'image') {
    const urls = generation.resultUrls?.length
      ? generation.resultUrls
      : [resultUrl];
    return urls.map((src, index) => ({
      id: `${generation.id}:image:${index}`,
      kind: 'image' as const,
      src,
      alt: m['creations.view_image'](),
    }));
  }

  const items: MediaItem[] = [];
  if (generation.sourceVideoUrl) {
    items.push({
      id: `${generation.id}:source`,
      kind: 'video',
      src: generation.sourceVideoUrl,
      alt: m['creations.source_video'](),
    });
  }
  items.push({
    id: `${generation.id}:result`,
    kind: 'video',
    src: resultUrl,
    alt: m['creations.generated_video'](),
  });
  return items;
}

function GenerationCard({
  generation,
  onRefresh,
  refreshing,
  onPreview,
}: {
  generation: Generation;
  onRefresh: (generation: Generation) => void;
  refreshing: boolean;
  onPreview: (items: MediaItem[], index: number) => void;
}) {
  const completed = generation.status === 'completed' && generation.videoUrl;
  const failed =
    generation.status === 'failed' ||
    generation.status === 'refunded' ||
    generation.status === 'refund_review_required' ||
    generation.status === 'failed_preflight' ||
    generation.status === 'insufficient_credits';
  const sourceUrl = generation.sourceVideoUrl;
  const resultUrl = generation.videoUrl;
  const mediaItems = mediaItemsForGeneration(generation);
  const imageUrls = generation.resultUrls?.length
    ? generation.resultUrls
    : resultUrl
      ? [resultUrl]
      : [];
  const openAt = (index: number) => {
    if (mediaItems.length === 0) return;
    onPreview(mediaItems, Math.max(0, Math.min(index, mediaItems.length - 1)));
  };

  return (
    <Card className="overflow-hidden py-0">
      <div className="bg-muted relative aspect-video overflow-hidden">
        {completed && generation.mediaType === 'image' && resultUrl ? (
          <div
            className={
              'grid size-full gap-1 ' +
              (imageUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1')
            }
          >
            {imageUrls.map((url, index) => (
              <button
                key={url}
                type="button"
                onClick={() => openAt(index)}
                className="group relative block min-h-0 min-w-0 cursor-zoom-in overflow-hidden"
                aria-label={m['creations.open_image']({ index: index + 1 })}
              >
                <img
                  src={url}
                  alt=""
                  className="size-full object-contain transition duration-200 group-hover:scale-[1.02]"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        ) : completed && sourceUrl && resultUrl ? (
          <div className="grid size-full grid-cols-2">
            <VideoThumb
              src={sourceUrl}
              label={m['creations.source_video']()}
              onOpen={() => openAt(0)}
            />
            <VideoThumb
              src={resultUrl}
              label={m['creations.generated_video']()}
              onOpen={() => openAt(1)}
            />
          </div>
        ) : completed && resultUrl ? (
          <VideoThumb
            src={resultUrl}
            label={m['creations.generated_video']()}
            onOpen={() => openAt(0)}
          />
        ) : failed && sourceUrl ? (
          <VideoThumb
            src={sourceUrl}
            label={m['creations.source_video']()}
            onOpen={() =>
              onPreview(
                [
                  {
                    id: `${generation.id}:source`,
                    kind: 'video',
                    src: sourceUrl,
                    alt: m['creations.source_video'](),
                  },
                ],
                0
              )
            }
          />
        ) : (
          <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
            {failed ? (
              <Film className="size-9 opacity-60" />
            ) : (
              <LoaderCircle className="size-9 animate-spin opacity-60" />
            )}
            <span className="text-sm font-medium">
              {statusLabel(generation.status)}
            </span>
          </div>
        )}
        <Badge
          variant={statusVariant(generation.status)}
          className="absolute top-3 right-3 z-10"
        >
          {statusLabel(generation.status)}
        </Badge>
      </div>

      <CardContent className="space-y-4 p-4">
        <div className="min-w-0">
          <h2
            className="line-clamp-2 min-h-10 text-sm font-semibold"
            title={generation.prompt || undefined}
          >
            {generation.prompt || m['creations.untitled']()}
          </h2>
          <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <span>{sceneLabel(generation)}</span>
            {generation.mode &&
            generation.scene !== 'hotel-lobby' &&
            generation.scene !== 'kairo-bad-times' ? (
              <span>{generation.mode}</span>
            ) : null}
            {generation.resolution ? (
              <span>{generation.resolution}</span>
            ) : null}
            {generation.aspectRatio ? (
              <span>{generation.aspectRatio}</span>
            ) : null}
            {generation.duration != null ? (
              <span>{generation.duration}s</span>
            ) : null}
            <span>
              {m['creations.credits']({ count: generation.costCredits })}
            </span>
          </div>
        </div>

        <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
          <span>{formatDateTime(generation.createdAt)}</span>
          <span className="font-mono">{generation.id.slice(0, 8)}</span>
        </div>

        <div className="flex gap-2">
          {completed && resultUrl && generation.mediaType === 'image' ? (
            <Button variant="outline" onClick={() => openAt(0)}>
              {m['creations.view_image']()}
            </Button>
          ) : completed && resultUrl ? (
            <Button
              variant="outline"
              onClick={() => openAt(mediaItems.length > 1 ? 1 : 0)}
            >
              <Play className="size-4" />
              {m['creations.view_video']()}
            </Button>
          ) : failed ? (
            <Link href="/" className={buttonVariants({ variant: 'outline' })}>
              <Sparkles className="size-4" />
              {m['creations.create']()}
            </Link>
          ) : (
            <Button
              variant="outline"
              onClick={() => onRefresh(generation)}
              disabled={refreshing}
            >
              <RefreshCw
                className={refreshing ? 'size-4 animate-spin' : 'size-4'}
              />
              {refreshing
                ? m['creations.refreshing']()
                : m['creations.refresh_status']()}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CreationsPage() {
  const [page, setPage] = useState(1);
  const [viewer, setViewer] = useState<MediaViewerState | null>(null);
  const { data: session, isPending: sessionPending } = useSession();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;

  const query = useQuery({
    queryKey: ['user-generations', userId, page],
    queryFn: () =>
      apiGet<PageResult<Generation>>(
        `/api/user/generations?page=${page}&pageSize=${PAGE_SIZE}`
      ),
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });

  const processingGenerations = useMemo(
    () =>
      (query.data?.items ?? []).filter(
        (generation) =>
          generation.scene !== 'live-face-swap' &&
          isProcessingStatus(generation.status)
      ),
    [query.data?.items]
  );

  const processingKey = useMemo(
    () =>
      processingGenerations
        .map((generation) => `${generation.scene}:${generation.id}`)
        .join('|'),
    [processingGenerations]
  );

  const pollingRef = useRef(false);

  useEffect(() => {
    if (!userId || processingGenerations.length === 0) return;

    let cancelled = false;

    const pollOnce = async () => {
      if (
        cancelled ||
        pollingRef.current ||
        (typeof document !== 'undefined' &&
          document.visibilityState === 'hidden')
      ) {
        return;
      }

      pollingRef.current = true;
      try {
        // Sequential + ≥1s gap per status pathname so multi-job users do not
        // trip enforceMinIntervalRateLimit (keyed by method+pathname+user).
        const lastRequestAtByPath = new Map<string, number>();
        for (const generation of processingGenerations) {
          if (cancelled) return;
          const statusPath = statusPathFor(generation);
          const pathname = statusPath.split('?', 1)[0] || statusPath;
          const lastAt = lastRequestAtByPath.get(pathname) ?? 0;
          const waitMs = STATUS_ROUTE_GAP_MS - (Date.now() - lastAt);
          if (waitMs > 0) await sleep(waitMs);
          if (cancelled) return;
          try {
            await apiGet<GenerationStatus>(statusPath);
          } catch {
            // Keep polling; transient provider/network/429 errors are expected.
          }
          lastRequestAtByPath.set(pathname, Date.now());
        }
        if (!cancelled) {
          await queryClient.invalidateQueries({
            queryKey: ['user-generations', userId],
          });
        }
      } finally {
        pollingRef.current = false;
      }
    };

    void pollOnce();
    const timer = window.setInterval(() => {
      void pollOnce();
    }, AUTO_POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void pollOnce();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // processingKey captures identity of in-flight rows; avoid resetting on
    // every list refetch that returns the same processing set.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [userId, processingKey, queryClient]);

  const refreshMutation = useMutation({
    mutationFn: (generation: Generation) =>
      apiGet<GenerationStatus>(statusPathFor(generation)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-generations', userId] });
    },
  });

  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 md:px-5 md:py-14">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {m['creations.title']()}
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm md:text-base">
              {m['creations.description']()}
            </p>
          </div>
          {userId ? (
            <Link href="/" className={buttonVariants()}>
              <Sparkles className="size-4" />
              {m['creations.create']()}
            </Link>
          ) : null}
        </div>

        {sessionPending ? (
          <div className="text-muted-foreground flex min-h-64 items-center justify-center">
            <LoaderCircle className="size-6 animate-spin" />
          </div>
        ) : !userId ? (
          <Card className="mx-auto max-w-xl">
            <CardContent className="flex flex-col items-center gap-4 p-8 text-center md:p-10">
              <Film className="text-muted-foreground size-10" />
              <div>
                <h2 className="text-xl font-semibold">
                  {m['creations.sign_in_title']()}
                </h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  {m['creations.sign_in_description']()}
                </p>
              </div>
              <Link href="/sign-in" className={buttonVariants()}>
                {m['creations.sign_in']()}
              </Link>
            </CardContent>
          </Card>
        ) : query.isPending ? (
          <div className="text-muted-foreground flex min-h-64 items-center justify-center">
            <LoaderCircle className="size-6 animate-spin" />
          </div>
        ) : query.isError ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive text-sm">
                {m['creations.load_error']()}
              </p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => query.refetch()}
              >
                <RefreshCw className="size-4" />
                {m['creations.refresh_status']()}
              </Button>
            </CardContent>
          </Card>
        ) : total === 0 ? (
          <Card>
            <CardContent className="flex min-h-72 flex-col items-center justify-center gap-4 p-8 text-center">
              <Film className="text-muted-foreground size-12" />
              <div>
                <h2 className="text-xl font-semibold">
                  {m['creations.empty_title']()}
                </h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  {m['creations.empty_description']()}
                </p>
              </div>
              <Link href="/" className={buttonVariants()}>
                <Sparkles className="size-4" />
                {m['creations.create']()}
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(query.data?.items ?? []).map((generation) =>
                generation.scene === 'live-face-swap' ? (
                  <LiveSessionCard
                    key={generation.id}
                    generation={generation}
                    onRefresh={() => void query.refetch()}
                    refreshing={query.isFetching}
                  />
                ) : (
                  <GenerationCard
                    key={generation.id}
                    generation={generation}
                    onPreview={(items, index) => setViewer({ items, index })}
                    onRefresh={(item) => refreshMutation.mutate(item)}
                    refreshing={
                      refreshMutation.isPending &&
                      refreshMutation.variables?.id === generation.id
                    }
                  />
                )
              )}
            </div>

            {totalPages > 1 ? (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  disabled={page <= 1 || query.isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  {m['creations.previous']()}
                </Button>
                <span className="text-muted-foreground text-sm">
                  {m['creations.page']({ page, pages: totalPages })}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= totalPages || query.isFetching}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                >
                  {m['creations.next']()}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </main>
      <SiteFooter />

      {viewer ? (
        <MediaViewer
          items={viewer.items}
          index={viewer.index}
          open
          onIndexChange={(index) =>
            setViewer((current) => (current ? { ...current, index } : current))
          }
          onOpenChange={(open) => {
            if (!open) setViewer(null);
          }}
        />
      ) : null}
    </div>
  );
}

export const Route = createFileRoute('/creations')({
  head: () => ({
    meta: [
      { title: 'My Creations — Genjutsu AI' },
      {
        name: 'description',
        content:
          'View your Genjutsu AI video generations and their current status.',
      },
    ],
  }),
  component: CreationsPage,
});
