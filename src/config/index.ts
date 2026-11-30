export const AUTH_SECRET_PLACEHOLDER =
  'shipany-dev-secret-change-in-production';

// Isomorphic env access:
// - Public (client-visible) vars are VITE_-prefixed and read from
//   import.meta.env (statically injected into the client bundle by Vite).
// - Server-only vars (secrets) are read from process.env and resolve to ''
//   in the browser — they never reach the client bundle.
const metaEnv: Record<string, string | undefined> =
  (import.meta as any).env ?? {};
const procEnv: Record<string, string | undefined> =
  typeof process !== 'undefined' && process.env ? process.env : {};

const publicEnv = (key: string) => metaEnv[key] ?? procEnv[key];

export const envConfigs: Record<string, string> = {
  // App (public)
  app_url: publicEnv('VITE_APP_URL') ?? 'http://localhost:3000',
  app_name: publicEnv('VITE_APP_NAME') ?? 'Genjutsu AI',
  app_description:
    publicEnv('VITE_APP_DESCRIPTION') ??
    'Genjutsu AI restyles any video without changing who or what is in it — new scenes, styles, and objects while keeping the original motion.',
  app_logo: publicEnv('VITE_APP_LOGO') ?? '/logo.webp',
  app_support_email:
    publicEnv('VITE_APP_SUPPORT_EMAIL') ?? 'support@genjutsuai.net',
  hotel_lobby_example_video_url:
    publicEnv('VITE_HOTEL_LOBBY_EXAMPLE_VIDEO_URL') ?? '',
  hotel_lobby_example_thumbnail_url:
    publicEnv('VITE_HOTEL_LOBBY_EXAMPLE_THUMBNAIL_URL') ?? '',
  hotel_lobby_example_upload_date:
    publicEnv('VITE_HOTEL_LOBBY_EXAMPLE_UPLOAD_DATE') ?? '',
  hotel_lobby_example_duration:
    publicEnv('VITE_HOTEL_LOBBY_EXAMPLE_DURATION') ?? '',
  // Android Chrome image materialize grayscale (client). Unset = disabled (opt-in).
  android_chrome_materialize_uploads:
    publicEnv('VITE_ANDROID_CHROME_MATERIALIZE_UPLOADS') ?? '',

  // Database
  database_url: procEnv.DATABASE_URL ?? '',
  database_auth_token: procEnv.DATABASE_AUTH_TOKEN ?? '',
  database_provider: procEnv.DATABASE_PROVIDER ?? 'sqlite',
  db_schema: procEnv.DB_SCHEMA ?? 'public',
  db_singleton_enabled: procEnv.DB_SINGLETON_ENABLED ?? 'false',
  db_max_connections: procEnv.DB_MAX_CONNECTIONS ?? '1',

  // Auth
  auth_url: procEnv.AUTH_URL ?? publicEnv('VITE_APP_URL') ?? '',
  auth_secret: procEnv.AUTH_SECRET ?? '',

  // Optional: Bearer secret for /api/cron/* (unset = cron routes return 503)
  cron_secret: procEnv.CRON_SECRET ?? '',

  // Payment - Stripe
  stripe_secret_key: procEnv.STRIPE_SECRET_KEY ?? '',
  stripe_publishable_key: procEnv.STRIPE_PUBLISHABLE_KEY ?? '',
  stripe_signing_secret: procEnv.STRIPE_SIGNING_SECRET ?? '',

  // Payment - Waffo Pancake
  waffo_enabled: procEnv.WAFFO_ENABLED ?? '',
  waffo_merchant_id: procEnv.WAFFO_MERCHANT_ID ?? '',
  waffo_private_key: procEnv.WAFFO_PRIVATE_KEY ?? '',
  waffo_store_id: procEnv.WAFFO_STORE_ID ?? '',
  waffo_product_ids_mapping: procEnv.WAFFO_PRODUCT_IDS_MAPPING ?? '',
  default_payment_provider: procEnv.DEFAULT_PAYMENT_PROVIDER ?? '',

  // Payment - PayPal
  paypal_client_id: procEnv.PAYPAL_CLIENT_ID ?? '',
  paypal_client_secret: procEnv.PAYPAL_CLIENT_SECRET ?? '',
  paypal_webhook_id: procEnv.PAYPAL_WEBHOOK_ID ?? '',
  paypal_environment: procEnv.PAYPAL_ENVIRONMENT ?? 'production',

  // Payment - Alipay
  alipay_app_id: procEnv.ALIPAY_APP_ID ?? '',
  alipay_private_key: procEnv.ALIPAY_PRIVATE_KEY ?? '',
  alipay_public_key: procEnv.ALIPAY_PUBLIC_KEY ?? '',
  alipay_notify_url: procEnv.ALIPAY_NOTIFY_URL ?? '',

  // Payment - WeChat Pay
  wechat_app_id: procEnv.WECHAT_APP_ID ?? '',
  wechat_mch_id: procEnv.WECHAT_MCH_ID ?? '',
  wechat_api_v3_key: procEnv.WECHAT_API_V3_KEY ?? '',
  wechat_private_key: procEnv.WECHAT_PRIVATE_KEY ?? '',
  wechat_serial_no: procEnv.WECHAT_SERIAL_NO ?? '',
  wechat_notify_url: procEnv.WECHAT_NOTIFY_URL ?? '',
  wechat_platform_cert: procEnv.WECHAT_PLATFORM_CERT ?? '',

  // Email - Resend
  resend_api_key: procEnv.RESEND_API_KEY ?? '',
  resend_sender_email:
    procEnv.RESEND_SENDER_EMAIL ?? procEnv.RESEND_EMAIL_FROM ?? '',

  // Storage - S3/R2
  storage_endpoint: procEnv.STORAGE_ENDPOINT ?? '',
  storage_region: procEnv.STORAGE_REGION ?? 'auto',
  storage_access_key: procEnv.STORAGE_ACCESS_KEY ?? '',
  storage_secret_key: procEnv.STORAGE_SECRET_KEY ?? '',
  storage_bucket: procEnv.STORAGE_BUCKET ?? '',
  storage_public_domain: procEnv.STORAGE_PUBLIC_DOMAIN ?? '',
  inline_image_max_kb: procEnv.INLINE_IMAGE_MAX_KB ?? '2048',

  // AI
  // OpenAI / Anthropic are admin-panel-only (like Gemini/Fal). No env fallback:
  // OPENAI_API_KEY / ANTHROPIC_API_KEY are common ambient vars, and falling back
  // to them would let the admin "Test" silently pass on the machine's own key.
  replicate_api_token: procEnv.REPLICATE_API_TOKEN ?? '',
  fal_api_key: procEnv.FAL_KEY ?? '',

  // Higgsfield (server-only)
  higgsfield_api_key:
    procEnv.HF_API_KEY ??
    procEnv.HIGGSFIELD_API_KEY ??
    procEnv.HF_CREDENTIALS ??
    '',
  higgsfield_api_base_url:
    procEnv.HF_API_BASE_URL ?? 'https://api.higgsfield.ai',
  higgsfield_genjutsu_motion_model:
    procEnv.HIGGSFIELD_GENJUTSU_MOTION_MODEL ??
    'higgsfield/genjutsu/motion-transfer/v1.0',
  higgsfield_genjutsu_object_swap_model:
    procEnv.HIGGSFIELD_GENJUTSU_OBJECT_SWAP_MODEL ??
    'higgsfield/genjutsu/object-swap/v1.0',

  // Genjutsu workflow routing. Keep Higgsfield as the safe default; Seedance
  // can be enabled independently per workflow for controlled rollout/A-B tests.
  genjutsu_motion_provider: procEnv.GENJUTSU_MOTION_PROVIDER ?? 'higgsfield',
  genjutsu_object_swap_provider:
    procEnv.GENJUTSU_OBJECT_SWAP_PROVIDER ?? 'higgsfield',
  seedance_genjutsu_model:
    procEnv.SEEDANCE_GENJUTSU_MODEL ??
    'bytedance/seedance-2.5/us/reference-to-video',
  seedance_genjutsu_generate_audio:
    procEnv.SEEDANCE_GENJUTSU_GENERATE_AUDIO ?? 'true',
  // Higgsfield-hosted Seedance 2.5 (real-people allowed vs fal Seedance).
  seedance_higgsfield_model:
    procEnv.SEEDANCE_HIGGSFIELD_MODEL ??
    'bytedance/seedance-2.5/reference-to-video',

  // Volcengine Ark Seedance 2.5 (server-only). Keep fal Seedance as a
  // distinct provider identity so historical tasks always poll the backend
  // that originally created them.
  ark_api_key: procEnv.ARK_API_KEY ?? '',
  ark_api_base_url:
    procEnv.ARK_API_BASE_URL ?? 'https://ark.cn-beijing.volces.com/api/v3',
  seedance_volcengine_model:
    procEnv.SEEDANCE_VOLCENGINE_MODEL ?? 'doubao-seedance-2-5-260628',
  seedance_volcengine_video_input_rate_cny_per_million_tokens:
    procEnv.SEEDANCE_VOLCENGINE_VIDEO_INPUT_RATE_CNY_PER_MILLION_TOKENS ?? '42',
  seedance_volcengine_cny_per_usd:
    procEnv.SEEDANCE_VOLCENGINE_CNY_PER_USD ?? '7',

  // SeeAPI Seedance 2.5 (server-only). Unified gateway; provider=seedance-seeapi.
  // Docs: https://www.seeapi.com/docs/seedance-2-5/reference-to-video/
  seeapi_api_key: procEnv.SEEAPI_API_KEY ?? '',
  seeapi_api_base_url: procEnv.SEEAPI_API_BASE_URL ?? 'https://api.seeapi.com',
  seedance_seeapi_model: procEnv.SEEDANCE_SEEAPI_MODEL ?? 'seedance-2-5',
  // seeapi | byteplus — applies to motion-transfer and objects-swap alike.
  seedance_seeapi_upstream_provider:
    procEnv.SEEDANCE_SEEAPI_UPSTREAM_PROVIDER ?? 'seeapi',
  seedance_seeapi_nsfw_checker: procEnv.SEEDANCE_SEEAPI_NSFW_CHECKER ?? 'true',
  seedance_seeapi_usd_per_credit:
    procEnv.SEEDANCE_SEEAPI_USD_PER_CREDIT ?? '0.0037',

  // WaveSpeed Seedance 2.5 (server-only). provider=seedance-wavespeed.
  // Motion → motion-control; objects-swap → video-edit.
  // Docs: https://wavespeed.ai/models/bytedance/seedance-2.5/motion-control
  wavespeed_api_key: procEnv.WAVESPEED_API_KEY ?? '',
  wavespeed_api_base_url:
    procEnv.WAVESPEED_API_BASE_URL ?? 'https://api.wavespeed.ai/api/v3',
  seedance_wavespeed_motion_model:
    procEnv.SEEDANCE_WAVESPEED_MOTION_MODEL ??
    'bytedance/seedance-2.5/motion-control',
  seedance_wavespeed_edit_model:
    procEnv.SEEDANCE_WAVESPEED_EDIT_MODEL ??
    'bytedance/seedance-2.5/video-edit',

  // Optional: override only Crazy Frog / Smalltown (homepage still uses
  // GENJUTSU_MOTION_PROVIDER / GENJUTSU_OBJECT_SWAP_PROVIDER).
  genjutsu_product_provider: procEnv.GENJUTSU_PRODUCT_PROVIDER ?? '',

  genjutsu_e2e_mock: procEnv.GENJUTSU_E2E_MOCK ?? 'false',

  // Hotel Lobby preset (server-only). Store the licensed/default template in R2
  // under this key; the page can still replace it with a user-uploaded clip.
  hotel_lobby_template_video_key:
    procEnv.HOTEL_LOBBY_TEMPLATE_VIDEO_KEY ??
    'hotel-lobby/templates/default.mp4',

  // Kairo Bad Times preset (server-only). Fixed motion templates in R2.
  kairo_bad_times_template_video_key:
    procEnv.KAIRO_BAD_TIMES_TEMPLATE_VIDEO_KEY ??
    'kairo-bad-times/templates/v2.mp4',
  kairo_bad_times_preview_template_video_key:
    procEnv.KAIRO_BAD_TIMES_PREVIEW_TEMPLATE_VIDEO_KEY ??
    'kairo-bad-times/templates/v2-preview.mp4',
  kairo_bad_times_pet_template_video_key:
    procEnv.KAIRO_BAD_TIMES_PET_TEMPLATE_VIDEO_KEY ??
    'kairo-bad-times/templates/pet-v3.mp4',
  kairo_bad_times_pet_preview_template_video_key:
    procEnv.KAIRO_BAD_TIMES_PET_PREVIEW_TEMPLATE_VIDEO_KEY ??
    'kairo-bad-times/templates/pet-v3-preview.mp4',

  // AI Zombie Hug preset (server-only). Motion-transfer source clips in R2.
  zombie_hug_template_video_key:
    procEnv.ZOMBIE_HUG_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/zombie-hug.mp4',
  zombie_hug_template_video_key_9x16:
    procEnv.ZOMBIE_HUG_TEMPLATE_VIDEO_KEY_9X16 ??
    'genjutsu/templates/zombie-hug-9x16.mp4',

  // Smalltown Boy Dance (server-only). Fixed R2 template; client uploads images only.
  smalltown_boy_dance_template_video_key:
    procEnv.SMALLTOWN_BOY_DANCE_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/smalltown-boy-dance-v1.mp4',

  // Crazy Frog (server-only). Fixed R2 template; client uploads images only.
  crazy_frog_template_video_key:
    procEnv.CRAZY_FROG_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/crazy-frog-v1.mp4',

  // A2O Lite AI (server-only). Fixed R2 template; client uploads two images.
  a2o_lite_ai_template_video_key:
    procEnv.A2O_LITE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/a2o-lite-ai-v2.mp4',

  // Enzo Fernandez AI (server-only). Fixed R2 template; client uploads one image.
  enzo_fernandez_ai_template_video_key:
    procEnv.ENZO_FERNANDEZ_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/enzo-fernandez-ai-v1.mp4',

  // Flying Car AI (server-only). Fixed R2 template; client uploads one image.
  flying_car_ai_template_video_key:
    procEnv.FLYING_CAR_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/flying-car-ai-v2.mp4',

  // Coldplay Kiss Cam (server-only). Fixed R2 template; client uploads two images.
  coldplay_kiss_cam_template_video_key:
    procEnv.COLDPLAY_KISS_CAM_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/coldplay-kiss-cam-v3.mp4',

  // Gangnam Style AI (server-only). Fixed R2 template; client uploads three images.
  gangnam_style_ai_template_video_key:
    procEnv.GANGNAM_STYLE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/gangnam-style-ai-v1.mp4',

  // Gas Station Dance AI (server-only). Seeds from homepage long-trival; three images.
  gas_station_dance_ai_template_video_key:
    procEnv.GAS_STATION_DANCE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/gas-station-dance-ai-v1.mp4',

  // Glow Stick AI (server-only). Homepage Genjutsu Light objects-swap; three images.
  glow_stick_ai_template_video_key:
    procEnv.GLOW_STICK_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/glow-stick-v1.mp4',

  // Chipmunks Dance (server-only). Homepage Genjutsu Light objects-swap; three images.
  chipmunks_dance_template_video_key:
    procEnv.CHIPMUNKS_DANCE_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/chipmunks-dance-v1.mp4',

  // Bicep Heart (server-only). Homepage Genjutsu Light objects-swap; one image.
  bicep_heart_template_video_key:
    procEnv.BICEP_HEART_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/bicep-heart-v1.mp4',

  // Wassup in a Minute AI (server-only). Homepage Genjutsu Light; 1–3 sparse slots.
  wassup_in_a_minute_ai_template_video_key:
    procEnv.WASSUP_IN_A_MINUTE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/wassup-in-a-minute-ai.mp4',

  // In This Town AI Video (server-only). Duo studio + solo station R2 templates.
  in_this_town_ai_video_template_video_key:
    procEnv.IN_THIS_TOWN_AI_VIDEO_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/in-this-town-ai-video.mp4',
  in_this_town_ai_video_solo_template_video_key:
    procEnv.IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/in-this-town-ai-video-solo.mp4',

  // Burning Bridges AI (server-only). Fixed R2 template; client uploads one image.
  burning_bridges_ai_template_video_key:
    procEnv.BURNING_BRIDGES_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/burning-bridges-ai-v2.mp4',

  // GTA 5 Goodbye AI Video (server-only). Fixed R2 template; client uploads one image.
  gta_5_goodbye_ai_video_template_video_key:
    procEnv.GTA_5_GOODBYE_AI_VIDEO_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/gta-5-goodbye-ai-video-v2.mp4',

  // Say It Right AI (server-only). Seeds from homepage say-it-right-dance; one image.
  say_it_right_ai_template_video_key:
    procEnv.SAY_IT_RIGHT_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/say-it-right-ai-v1.mp4',

  // Deck the Halls Dance AI (server-only). Solo + duo fixed R2 templates.
  deck_the_halls_dance_ai_template_video_key:
    procEnv.DECK_THE_HALLS_DANCE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/deck-the-halls-dance-ai.mp4',
  deck_the_halls_dance_ai_duo_template_video_key:
    procEnv.DECK_THE_HALLS_DANCE_AI_DUO_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/deck-the-halls-dance-ai-duo.mp4',

  // Can I Ride Dance AI (server-only). Solo + duo fixed R2 templates.
  can_i_ride_dance_ai_template_video_key:
    procEnv.CAN_I_RIDE_DANCE_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/can-i-ride-dance-ai.mp4',
  can_i_ride_dance_ai_duo_template_video_key:
    procEnv.CAN_I_RIDE_DANCE_AI_DUO_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/can-i-ride-dance-ai-duo.mp4',
  // Tiny Desk AI (server-only). Fixed R2 template; client uploads one lead-singer image.
  tiny_desk_ai_template_video_key:
    procEnv.TINY_DESK_AI_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/tiny-desk-ai-v2.mp4',

  // Shan Shen Bu (server-only). Fixed R2 template; client uploads one image.
  shan_shen_bu_template_video_key:
    procEnv.SHAN_SHEN_BU_TEMPLATE_VIDEO_KEY ??
    'genjutsu/templates/shan-shen-bu-v1.mp4',

  // Locale (public)
  locale: publicEnv('VITE_DEFAULT_LOCALE') ?? 'en',
};
