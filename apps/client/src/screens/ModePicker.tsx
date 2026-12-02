import type { ShotMode } from '@mathbattles/sim';
import { t } from '../i18n';
import { Dropdown } from './Dropdown';

/** The shot modes a match can use: y = f(x), polar r(theta), and parametric x(t), y(t). */
export const PLAYABLE_MODES: ShotMode[] = ['fn', 'polar', 'param'];

export function ModePicker({ value, onChange, disabled }: { value: ShotMode; onChange: (m: ShotMode) => void; disabled?: boolean }) {
  return (
    <span class="dd-field">{t('mode.label')}{' '}
      <Dropdown
        label={t('mode.label')}
        disabled={disabled}
        value={PLAYABLE_MODES.includes(value) ? value : 'fn'}
        onChange={(v) => onChange(v as ShotMode)}
        options={[
          { value: 'fn', label: t('mode.fn') },
          { value: 'polar', label: t('mode.polar') },
          { value: 'param', label: t('mode.param') },
        ]}
      />
    </span>
  );
}
