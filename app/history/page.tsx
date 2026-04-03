'use client';

import { useEffect, useState } from 'react';
import { PageShell } from '../../components/PageShell';
import { TimelineItem } from '../../components/TimelineItem';

interface TimelineRecord {
  file: string;
  language: string;
  timestamp: string;
}

const initialTimeline: TimelineRecord[] = [];

export default function HistoryPage() {
  const [timeline, setTimeline] = useState<TimelineRecord[]>(initialTimeline);

  useEffect(() => {
    async function loadTimeline() {
      const response = await fetch('/api/history');
      if (!response.ok) return;
      const data = await response.json();
      setTimeline(data.timeline);
    }

    loadTimeline();
  }, []);

  return (
    <PageShell title="Translation History" subtitle="Review your latest localizations">
      <div className="grid gap-6 md:grid-cols-2">
        {timeline.map((item) => (
          <TimelineItem key={item.file} file={item.file} language={item.language} timestamp={item.timestamp} />
        ))}
      </div>
    </PageShell>
  );
}
