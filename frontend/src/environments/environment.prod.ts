export const environment = {
  /** The SPA is served from GitHub Pages, so the API lives on its own subdomain. */
  apiUrl: 'https://keshav-animstudio-ai.onrender.com',
  idpUrl: 'https://id.keshavsingh.in/api',
  adminUrl: 'https://admin.keshavsingh.in',
  appKey: 'studio',
  /**
   * The optional people tracker (services/people-tracker), run on the user's own computer: the
   * hosted page reaches it on localhost (Chrome asks it first, Private Network Access). null turns it off.
   */
  trackerUrl: 'http://localhost:5190' as string | null,
};
