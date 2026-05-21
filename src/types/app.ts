// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kalenderanfrage2027 {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    kurztitel?: string;
    ort?: string;
    kontakt_vorname?: string;
    kontakt_nachname?: string;
    kontakt_email?: string;
    kontakt_telefon?: string;
    veranstalter_name?: string;
    veranstalter_anmerkungen?: string;
  };
}

export const APP_IDS = {
  KALENDERANFRAGE_2027: '6a0eace1484acb7d92a242e2',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kalenderanfrage_2027': {
    'datum': 'date/datetimeminute',
    'kurztitel': 'string/text',
    'ort': 'string/text',
    'kontakt_vorname': 'string/text',
    'kontakt_nachname': 'string/text',
    'kontakt_email': 'string/email',
    'kontakt_telefon': 'string/tel',
    'veranstalter_name': 'string/text',
    'veranstalter_anmerkungen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKalenderanfrage2027 = StripLookup<Kalenderanfrage2027['fields']>;