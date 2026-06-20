'use client';

import { useState } from 'react';
import { Filter } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  startDate?: string;
  endDate?: string;
};

export function DisposalDateFilterForm({ startDate = '', endDate = '' }: Props) {
  const [from, setFrom] = useState(startDate);
  const [to, setTo] = useState(endDate);

  return (
    <Card className="mb-5">
      <CardContent className="p-4">
        <form className="flex items-end gap-3 flex-wrap" action="" method="get">
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-[var(--text-tertiary)] block mb-1">از تاریخ</label>
            <JalaliDateInput
              name="start_date"
              value={from}
              onChange={setFrom}
              className="w-full"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-[var(--text-tertiary)] block mb-1">تا تاریخ</label>
            <JalaliDateInput
              name="end_date"
              value={to}
              onChange={setTo}
              className="w-full"
            />
          </div>
          <Button type="submit" iconStart={<Filter size={13} />}>اعمال فیلتر</Button>
        </form>
      </CardContent>
    </Card>
  );
}
