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
six-digit authenticator code on the preview screen. The client sends the code
as `twoFactorToken` in the existing currency-specific payout request. Codes are
not persisted. After an unsuccessful attempt, review the error and transfer
status before retrying with a new authenticator code. If the code is invalid or
has already been used, the preview displays an error and asks for a fresh code.
