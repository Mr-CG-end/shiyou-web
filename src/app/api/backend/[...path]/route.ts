import { Env } from '@/libs/Env';

const RESPONSE_HEADER_ALLOWLIST = new Set(['content-type', 'set-cookie']);

function buildBackendUrl(path: string[], requestUrl: string, apiBaseUrl: string): URL {
  const base = apiBaseUrl.endsWith('/') ? apiBaseUrl : `${apiBaseUrl}/`;
  const incomingUrl = new URL(requestUrl);
  const joinedPath = path.map(encodeURIComponent).join('/');
  const targetPath = incomingUrl.pathname.endsWith('/') ? `${joinedPath}/` : joinedPath;
  const target = new URL(targetPath, base);
  target.search = incomingUrl.search;
  return target;
}

function buildRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  const authorization = request.headers.get('authorization');
  const contentType = request.headers.get('content-type');
  const cookie = request.headers.get('cookie');
  if (authorization) {
    headers.set('authorization', authorization);
  }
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

function readForwardBody(
  request: Request,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
): Promise<BodyInit> | undefined {
  if (method === 'POST') {
    const contentType = request.headers.get('content-type') ?? '';
    if (contentType.includes('multipart/form-data')) {
      // POST 可能携带 multipart/form-data 二进制（如评价图片上传），按字节透传避免被当文本破坏。
      return request.arrayBuffer();
    }
    return request.text();
  }
  if (method === 'PUT') {
    return request.text();
  }
  return undefined;
}

async function proxyBackendRequest(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
): Promise<Response> {
  if (!Env.NEXT_PUBLIC_API_BASE_URL) {
    return backendProxyUnavailable();
  }

  const { path } = await context.params;
  const target = buildBackendUrl(path, request.url, Env.NEXT_PUBLIC_API_BASE_URL);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 10_000);

  try {
    const forwardBody = await readForwardBody(request, method);
    const response = await fetch(target, {
      method,
      headers: buildRequestHeaders(request),
      ...(forwardBody === undefined ? {} : { body: forwardBody }),
      cache: 'no-store',
      signal: controller.signal,
    });

    const buffer = await response.arrayBuffer();
    clearTimeout(timeoutId);

    return new Response(buffer, {
      status: response.status,
      headers: buildResponseHeaders(response),
    });
  } catch {
    clearTimeout(timeoutId);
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

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const response = await proxyBackendRequest(request, context, 'POST');
  return response;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const response = await proxyBackendRequest(request, context, 'GET');
  return response;
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const response = await proxyBackendRequest(request, context, 'PUT');
  return response;
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const response = await proxyBackendRequest(request, context, 'DELETE');
  return response;
}
