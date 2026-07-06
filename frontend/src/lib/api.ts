export const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    if (!port || port === '80' || port === '443') {
      return '/api/v1';
    }
    return `${protocol}//${hostname}:5000/api/v1`;
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
};

export const BASE_URL = getBaseUrl();
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  console.log("API URL:", `${BASE_URL}${path}`);

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'omit', // Standard CORS token setup is cleaner via localStorage
  });

  if (!response.ok) {
    let errMsg = 'Something went wrong';
    try {
      const data = await response.json();
      errMsg = data.message || errMsg;
    } catch {
      // ignore parsing error
    }
    throw new ApiError(errMsg, response.status);
  }

  // Handle empty responses
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('text/csv')) {
    return (await response.text()) as unknown as T;
  }

  try {
    return await response.json();
  } catch {
    return {} as T;
  }
}
