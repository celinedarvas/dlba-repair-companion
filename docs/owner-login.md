# Purchase-issued owner login

The owner portal accepts a private owner ID and property address directly. Public browsing does not require login. There is no second approval request for an active issued credential.

The class sample is DLBA-DEMO-2026 / 123 Demo Street, Detroit, MI 48200. It creates an isolated demo session with fictional review/contact data. It never approves a real account, reads live homeowner reviews, or writes to the live directory or saved-record tables. Sample phone numbers use the fictional 555-01xx range.

Live credentials are not issued by this prototype. A future authorized DLBA purchase workflow must generate a cryptographically random private code (DLBA- followed by at least 32 base64url characters), associate it with a stable internal owner identity and purchased property, and deliver it privately to that buyer. Public parcel IDs, sequential buyer IDs, names and addresses must never be used as secrets. Do not publish live codes in source, demo text, URLs, or logs.

An authorized server provisions `dlba_owner_credentials`: SHA-256 of the exact trimmed code as `code_hash`, a stable internal `owner_id`, SHA-256 of the normalized address as `address_hash`, and `revoked=0`. Address normalization trims, lowercases, removes commas/periods, and collapses whitespace. The login module exports its hash helper. No provisioning endpoint is exposed to visitors.

The server validates the matching active credential and issues a random, one-hour HttpOnly/Secure/SameSite=Lax session cookie; only the token hash is stored. Set revoked=1 on every credential for an owner to revoke their code-based access. Session resolution rechecks revocation on every request. Revoking an old manually approved platform account is a separate administrative action.

The issued owner identity is server-scoped as `dlba-issued:<internal identity>` for existing record handlers. A public demo session is never converted to this identity. Existing platform account records remain separate; linking or migration needs an explicit account-linking workflow.
