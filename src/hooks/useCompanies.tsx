import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CompanyOpportunity } from '../data/placementData';

export interface UseCompaniesResult {
  companies: CompanyOpportunity[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  errorCode: string | null;
  lastUpdated: string | null;
  refresh: (force?: boolean) => Promise<void>;
}

const CompaniesContext = createContext<UseCompaniesResult | null>(null);

interface CompaniesApiSuccess {
  companies?: CompanyOpportunity[];
  updatedAt?: string;
}

interface CompaniesApiError {
  error?: string;
  code?: string;
}

export function CompaniesProvider({ children }: { children: ReactNode }) {
  const [companies, setCompanies] = useState<CompanyOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const hasLoadedOnceRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCompanies = useCallback(async (force = false) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (hasLoadedOnceRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const endpoint = force ? '/api/companies?refresh=1' : '/api/companies';
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const body = isJson ? await response.json() : null;

      if (!response.ok) {
        const errPayload = body as CompaniesApiError | null;
        setError(
          errPayload?.error ||
            'Unable to load live campus drives right now. Please try refreshing.'
        );
        setErrorCode(errPayload?.code || `HTTP_${response.status}`);
        return;
      }

      const data = body as CompaniesApiSuccess | null;
      if (!data || !Array.isArray(data.companies)) {
        setError('Received an unexpected response while loading campus drives.');
        setErrorCode('INVALID_RESPONSE');
        return;
      }

      setCompanies(data.companies);
      setLastUpdated(data.updatedAt ?? new Date().toISOString());
      setError(null);
      setErrorCode(null);
      hasLoadedOnceRef.current = true;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setError(
        'Could not reach the placement server. Please check your connection and try again.'
      );
      setErrorCode('NETWORK_ERROR');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchCompanies(false);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchCompanies]);

  const value = useMemo<UseCompaniesResult>(
    () => ({
      companies,
      loading,
      refreshing,
      error,
      errorCode,
      lastUpdated,
      refresh: fetchCompanies,
    }),
    [companies, loading, refreshing, error, errorCode, lastUpdated, fetchCompanies]
  );

  return (
    <CompaniesContext.Provider value={value}>{children}</CompaniesContext.Provider>
  );
}

/**
 * Shared hook providing live company listings fetched from Google Sheets via
 * Express `GET /api/companies`, shared across Home, Opportunities, and Eligibility.
 */
export function useCompanies(): UseCompaniesResult {
  const ctx = useContext(CompaniesContext);
  if (!ctx) {
    throw new Error('useCompanies must be used within a CompaniesProvider');
  }
  return ctx;
}
