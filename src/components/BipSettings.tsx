import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import type { Bip, Mucus, Sensation } from '../lib/types';
import { Card, SectionTitle } from './ui/Card';
import { ChoiceGroup } from './ui/Choice';
import { SelectField } from './ui/Field';
import { useToast } from './ui/Toast';

const DRY: Bip = { sensation: 'DRY', mucus: 'NONE' };
const DEFAULT_DISCHARGE: Bip = { sensation: 'MOIST', mucus: 'STICKY' };

/** Basic Infertile Pattern editor. `endpoint` is /charting (own) or /admin/users/:id/charting (instructor). */
export function BipSettings({ endpoint, invalidate }: { endpoint: string; invalidate: unknown[][] }) {
  const { t } = useTranslation();
  const toast = useToast();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['charting', endpoint], queryFn: async () => (await api.get<{ bip: Bip }>(endpoint)).bip });
  const [bip, setBip] = useState<Bip>(DRY);
  useEffect(() => {
    if (query.data) setBip(query.data);
  }, [query.data]);

  const save = useMutation({
    mutationFn: (next: Bip) => api.put<{ bip: Bip }>(endpoint, { bip: next }),
    onSuccess: ({ bip: saved }) => {
      qc.setQueryData(['charting', endpoint], saved);
      for (const key of invalidate) void qc.invalidateQueries({ queryKey: key });
      toast(t('bipSettings.saved'));
    },
  });
  const update = (next: Bip) => {
    setBip(next);
    save.mutate(next);
  };

  const type = bip.sensation === 'DRY' && bip.mucus === 'NONE' ? 'DRY' : 'DISCHARGE';
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <SectionTitle>{t('bipSettings.title')}</SectionTitle>
        <p className="mt-1 text-sm text-muted">{t('bipSettings.subtitle')}</p>
      </div>
      <ChoiceGroup<'DRY' | 'DISCHARGE'>
        label={t('bipSettings.title')}
        value={type}
        onChange={(v) => update(v === 'DRY' ? DRY : DEFAULT_DISCHARGE)}
        options={[
          { value: 'DRY', title: t('bipSettings.dry'), desc: t('bipSettings.dryDesc') },
          { value: 'DISCHARGE', title: t('bipSettings.discharge'), desc: t('bipSettings.dischargeDesc') },
        ]}
      />
      {type === 'DISCHARGE' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('bipSettings.sensation')}
            value={bip.sensation}
            onChange={(e) => update({ ...bip, sensation: e.target.value as Sensation })}
            options={(['DRY', 'MOIST', 'WET'] as const).map((v) => ({ value: v, label: t(`observation.sensation.${v}.title`) }))}
          />
          <SelectField
            label={t('bipSettings.mucus')}
            value={bip.mucus}
            onChange={(e) => update({ ...bip, mucus: e.target.value as Mucus })}
            options={(['STICKY', 'CRUMBLY', 'CREAMY', 'CLOUDY', 'CLOUDY_STRETCHY'] as const).map((v) => ({ value: v, label: t(`observation.mucus.${v}.title`) }))}
          />
        </div>
      )}
    </Card>
  );
}
