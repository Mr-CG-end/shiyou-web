import { Env } from '@/libs/Env';

const RESPONSE_HEADER_ALLOWLIST = new Set(['content-type', 'set-cookie']);

function buildBackendUrl(path: string[], requestUrl: string, apiBaseUrl: string): URL {
  const base = apiBaseUrl.endsWith('/') ? apiBaseUrl : `${apiBaseUrl}/`;
  const target = new URL(path.map(encodeURIComponent).join('/'), base);
  target.search = new URL(requestUrl).search;
  return target;
}

function buildRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  const cookie = request.headers.get('cookie');
  if (contentType) {
    headers.set('content-type', contentType);
  }
  if (cookie) {
    headers.set('cookie', cookie);
  }
  return headers;
}

function buildResponseHeaders(response: Response): Headers {
  const headers = new Headers();
  for (const [name, value] of response.headers) {
    if (RESPONSE_HEADER_ALLOWLIST.has(name.toLowerCase())) {
      headers.set(name, value);
    }
  }
  return headers;
}

function backendProxyUnavailable(): Response {
  return Response.json(
    {
      code: 500,
      message: '测试环境地址未配置',
      data: null,
    },
    { status: 500 },
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  if (!Env.NEXT_PUBLIC_API_BASE_URL) {
    return backendProxyUnavailable();
  }

  const { path } = await context.params;
  const target = buildBackendUrl(path, request.url, Env.NEXT_PUBLIC_API_BASE_URL);

  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: buildRequestHeaders(request),
      body: await request.text(),
      cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: buildResponseHeaders(response),
    });
  } catch {
    return Response.json(
      {
        code: 500,
        message: '网络异常，请检查网络后重试',
        data: null,
      },
      { status: 502 },
    );
  }
}
