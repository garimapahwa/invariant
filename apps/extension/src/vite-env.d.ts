/// <reference types="vite/client" />

/**
 * So `import.meta.env.VITE_*` typechecks in the service worker. The only build
 * variable we read is the server's origin; there is no key in here, and there
 * never will be — see src/background.ts.
 */
