export const environment = {
  /** Local backend. Production builds swap in environment.prod.ts. */
  apiUrl: 'http://localhost:5172',
  idpUrl: 'https://id.keshavsingh.in/api',
  adminUrl: 'https://admin.keshavsingh.in',
  appKey: 'studio',
  /** The optional people tracker (services/people-tracker) on this computer; null turns it off. */
  trackerUrl: 'http://localhost:5190' as string | null,
};
