# SMS sign-in status

The storefront has a phone number entry dialog, but sign-in is deliberately unavailable. `/api/auth/request-code` always returns 503 and does not send a code or create an account. Do not enable it as authentication.

When the SMS provider is chosen, implement its server-side adapter and a complete OTP flow: normalize phone numbers on the server, rate-limit requests and guesses across instances, expire and invalidate codes, store only a keyed hash of each code, create users only after successful verification, and use secure, HttpOnly, SameSite session cookies over HTTPS. Configure provider credentials through environment variables, never in the repository. Add database migrations, logout and session handling, and tests before enabling the feature.
