import type { ConfidenceLevel, FraudRisk } from '../types/index.js';
/** Display name of an interest category, for example `adult` becomes "LifeStyle" and `home_garden` "Home garden". */
export declare function interestLabel(category: string): string;
/** Weak risk is low, strong risk is high: the old level words of the fraud signal (D2). */
export declare function fraudRiskFromLevel(level: ConfidenceLevel | undefined): FraudRisk | undefined;
/** The same bands as the signal levels: 70 and up is high, 40 and up is medium. */
export declare function fraudRiskFromScore(score: number | undefined): FraudRisk | undefined;
export declare const FRAUD_CHIP_LEVEL: {
    readonly low: "ok";
    readonly medium: "warning";
    readonly high: "stop";
};
/** 0.5 and 50 both mean half; the API may send either. */
export declare function segmentShare(share: number): string;
export declare function initialsOf(name: string | undefined, fallback: string): string;
