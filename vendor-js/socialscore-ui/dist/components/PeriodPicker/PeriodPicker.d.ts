import type { ReactElement } from 'react';
import type { PeriodValue } from './period.js';
export interface PeriodPickerProps {
    value: PeriodValue;
    onChange: (value: PeriodValue) => void;
    label?: string;
    className?: string;
}
export declare function PeriodPicker({ value, onChange, label, className, }: PeriodPickerProps): ReactElement;
