import { createEnv } from '@t3-oss/env-nextjs';
import * as z from 'zod';

export const Env = createEnv({
  server: {},
  client: {
    NEXT_PUBLIC_AMAP_JS_API_KEY: z.string().optional(),
    NEXT_PUBLIC_AMAP_SECURITY_JS_CODE: z.string().optional(),
    NEXT_PUBLIC_API_BASE_URL: z.url().optional(),
    NEXT_PUBLIC_APP_URL: z.url().optional(),
  },
  shared: {
    NODE_ENV: z.enum(['test', 'development', 'production']).optional(),
  },
  runtimeEnv: {
    NEXT_PUBLIC_AMAP_JS_API_KEY: process.env.NEXT_PUBLIC_AMAP_JS_API_KEY,
    NEXT_PUBLIC_AMAP_SECURITY_JS_CODE: process.env.NEXT_PUBLIC_AMAP_SECURITY_JS_CODE,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  },
});
