# Apas-client
A repository for the prune api as a service client side

## Two-factor authentication

Dashboard users and administrators must enroll an authenticator app when they
first sign in or register. Scan the displayed QR code or enter the manual key,
then verify the six-digit code. Save the backup codes before continuing: they
are shown only once and can each be used for one sign-in.

Subsequent sign-ins require an authenticator code or an unused backup code.
If a challenge expires, return to login and start again. Onboarding-business
accounts use a separate login flow.

Password reset requires the token from the email and an authenticator or
backup code. Administrators should use the admin reset page. Users who have not
enrolled must contact support for account recovery.

## Sending money

Individual and company transfers in EUR, GBP, GHS, and USD require a fresh
six-digit authenticator code on the preview screen. The client submits the code,
currency, and exact transfer body to `/auth/transfer/authorize`, then includes
the issued `data.twoFactorToken` in the payout request. It does not reuse the
login JWT or challenge as transfer authorization.

The authorization is single-use and expires after 120 seconds. Codes and
transfer tokens are not persisted. After an unsuccessful attempt, review the
error and transfer status before retrying with a new authenticator code.
If you just signed in or authorized another transfer, wait for the next code.
An environment change during authorization stops submission.

Deploy the authentication endpoint and payout-side token verification before
deploying this client. The configured auth URL must expose
`/auth/transfer/authorize` and return `data.twoFactorToken` and `data.expiresIn`.
