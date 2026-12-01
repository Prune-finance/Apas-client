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
