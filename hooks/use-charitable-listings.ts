import { useMemo } from 'react';
import { trpc } from '@/lib/trpc';

/** Listing ids that still have a charitable portion set aside. */
export function useCharitableListing() {
  const query = trpc.charitable.openListings.useQuery(undefined, { retry: false, staleTime: 15000 });
  const ids = useMemo(() => new Set(query.data ?? []), [query.data]);
  return (id?: string | null) => Boolean(id && ids.has(id));
}
