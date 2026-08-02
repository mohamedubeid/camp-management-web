import { useLiveQuery } from 'dexie-react-hooks'

import { reportService } from '@/services/report.service'

export function useFamilyReportContexts() {
  const query = useLiveQuery(() => reportService.buildFamilyContexts(), [])
  return {
    contexts: query ?? [],
    isLoading: query === undefined,
  }
}
