import type { SessionClassName } from './pixel.js';
export type ConfidenceLevel = 'strong' | 'medium' | 'weak';
/**
 * Where a value came from. The API now sends only `request`, `derived` or `observed`; the older
 * values stay in the type so a response from before that change still parses. The UI never prints it.
 */
export type FieldSource = 'request' | 'observed' | 'derived' | 'collector' | 'vendor' | 'own_data' | 'unknown';
/**
 * `source`, `sourceDetail`, `reason` and `collectedAt` are provenance the API stops sending (D1): every
 * one is optional and nothing in the UI reads it.
 */
export interface ProfileField<T = unknown> {
    value?: T;
    source?: FieldSource;
    sourceDetail?: string;
    confidence?: number;
    confidenceLevel?: ConfidenceLevel;
    reason?: string;
    collectedAt?: string;
    masked: boolean;
    /** Score fields only: 70/40 on the value itself. */
    valueLevel?: ConfidenceLevel;
}
export type FraudRisk = 'low' | 'medium' | 'high';
export type CategoryStatus = 'available' | 'empty' | 'not_available' | 'disabled';
export interface ProfileCategory<F> {
    status: CategoryStatus;
    fields: Partial<F>;
}
export interface HistoryEntry {
    companyName?: string;
    schoolName?: string;
    title?: string;
    degreeName?: string;
    fieldOfStudy?: string;
    startEndDate?: string | {
        start?: {
            year?: number;
        };
        end?: {
            year?: number;
        };
    };
    companyLocation?: string;
    schoolLocation?: string;
    linkedInUrl?: string;
}
export interface PlatformEntry {
    platform: string;
    checkType: 'email' | 'phone';
    categories?: string[];
    registered: ProfileField<boolean>;
    /** Provenance the API stops sending (D1). */
    sources?: {
        sourceDetail: string;
        registered?: boolean;
    }[];
}
export interface IdentityFields {
    names: ProfileField<string>[];
    photos: ProfileField<string>[];
    locations: ProfileField<string>[];
    profileUrls: ProfileField<string>[];
    language?: ProfileField<string>;
    currency?: ProfileField<string>;
}
export interface ContactFields {
    emailDomain: ProfileField<string>;
    emailDeliverable: ProfileField<boolean>;
    phoneValid: ProfileField<boolean>;
    phoneCountry: ProfileField<string>;
    phoneCarrier: ProfileField<string>;
}
export interface DigitalFootprintFields {
    platforms: PlatformEntry[];
    registeredCount: ProfileField<number>;
    socialMediaAccountsCount: ProfileField<number>;
    chatAccountsCount: ProfileField<number>;
    /** Breaches are not shown (D3); the key may still arrive. */
    breachesCount?: ProfileField<number>;
}
export interface InterestsFields {
    categories: {
        category: string;
        score: ProfileField<number>;
        differenceToAverage?: number;
    }[];
    studiedLanguages: ProfileField<{
        title?: string;
        xp?: number;
    }>[];
}
export interface ProfessionalFields {
    jobTitle: ProfileField<string>;
    employer: ProfileField<string>;
    summary: ProfileField<string>;
    employmentHistory: ProfileField<HistoryEntry>[];
    educationHistory: ProfileField<HistoryEntry>[];
    skills: ProfileField<string>[];
    connections: ProfileField<number>;
}
export interface B2bFields {
    isBusinessEmail: ProfileField<boolean>;
    employer: ProfileField<string>;
    companyDomain: ProfileField<string>;
}
export interface HealthSignalsFields {
    socialScore: ProfileField<number>;
    emailScore: ProfileField<number>;
    phoneScore: ProfileField<number>;
    fraudScore: ProfileField<number>;
    /** `low`, `medium` or `high`. Absent until the API sends it: the UI then derives it from `fraudScore`. */
    fraudRisk?: ProfileField<FraudRisk>;
    emailDisposable: ProfileField<boolean>;
    phoneDisposable: ProfileField<boolean>;
    eSignature: ProfileField<boolean>;
}
export interface SegmentsFields {
    similarity: {
        segmentId?: number;
        segmentLabel?: string;
        score: ProfileField<number>;
        /** Strong from 70, medium from 40: the server's word. Absent on a score from before segments. */
        matchLevel?: ConfidenceLevel;
        /** Absent on a score from before segments. */
        segmentStatus?: 'building' | 'ready' | 'failed';
    }[];
}
export interface OnSiteBehaviorFields {
    lastClass: ProfileField<SessionClassName>;
    lastSignals?: ProfileField<string[]>;
    lastAgentSystem?: ProfileField<string>;
    sessions30d: ProfileField<number>;
    lastSeenAt: ProfileField<string>;
    deviceFarm: ProfileField<boolean>;
    channel?: ProfileField<string>;
    deviceType?: ProfileField<string>;
}
export interface ProfileCategories {
    identity?: ProfileCategory<IdentityFields>;
    contact?: ProfileCategory<ContactFields>;
    digitalFootprint?: ProfileCategory<DigitalFootprintFields>;
    interests?: ProfileCategory<InterestsFields>;
    professional?: ProfileCategory<ProfessionalFields>;
    b2b?: ProfileCategory<B2bFields>;
    healthSignals?: ProfileCategory<HealthSignalsFields>;
    segments?: ProfileCategory<SegmentsFields>;
    ownData?: ProfileCategory<Record<string, never>>;
    /** Present only where the Pixel is on. */
    onSiteBehavior?: ProfileCategory<OnSiteBehaviorFields>;
}
export interface ProfileSubject {
    profileId?: number;
    transactionId?: number;
    email?: ProfileField<string>;
    phone?: ProfileField<string>;
    country: string;
    builtAt: string;
    storage: 'stored' | 'not_stored';
    /** Provenance the API stops sending (D1). */
    provenance?: 'captured' | 'derived_legacy';
}
export interface Profile {
    schemaVersion: string;
    subject: ProfileSubject;
    categories: ProfileCategories;
    coverage?: {
        /** Provenance the API stops sending (D1). */
        collectors?: {
            collectedAt?: string;
        };
        vendor?: {
            collectedAt?: string;
        };
        disabledCategories?: string[];
    };
}
