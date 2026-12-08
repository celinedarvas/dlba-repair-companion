declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    DLBA_PRIVACY_ADMIN_EMAIL?: string;
    BUCKET?: R2Bucket;
  }
}
