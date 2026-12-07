import { useState, useEffect } from 'react';
import {
  fetchSectionHeaders,
  getCachedSectionHeader,
  SectionHeaderInfo,
} from '@/services/api';

/**
 * Custom React hook to dynamically load section Title and Short Description (Subtitle)
 * configured in the Admin Dashboard.
 * 
 * If subtitle is empty or whitespace, components can cleanly hide the subtitle element.
 */
export function useSectionHeader(sectionKey: string): SectionHeaderInfo {
  const [headerInfo, setHeaderInfo] = useState<SectionHeaderInfo>(() =>
    getCachedSectionHeader(sectionKey)
  );

  useEffect(() => {
    let isMounted = true;
    fetchSectionHeaders().then((headers) => {
      if (isMounted && headers && headers[sectionKey]) {
        setHeaderInfo(headers[sectionKey]);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [sectionKey]);

  return headerInfo;
}
